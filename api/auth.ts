import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, clearActorCache, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, safeInternalError, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { mapUserRoleRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { validateRoleAssignmentInput } from '../src/shared/validators.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const actor = await authenticateRequest(req);
  if (!actor) {
    return sendError(res, 401, 'Authentication required.');
  }

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    if (req.query.action === 'list') {
      if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
        return sendError(res, 403, 'Forbidden: role roster requires super_admin or faculty_coordinator.');
      }
      const { data, error } = await supabase
        .from('user_roles')
        .select('*')
        .neq('role', 'member')
        .order('created_at', { ascending: true });
      if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load role roster.'));
      return sendJson(res, 200, { ok: true, actor, roles: (data || []).map(mapUserRoleRow) });
    }
    return sendJson(res, 200, { ok: true, actor });
  }

  if (req.method === 'POST') {
    const body = parseJsonBody<{
      action?: string;
      targetEmail?: string;
      role?: string;
      leadDomain?: string;
      title?: string;
    }>(req);

    if (body.action === 'refresh') {
      const freshActor = await authenticateRequest(req, { bypassCache: true });
      if (!freshActor) return sendError(res, 401, 'Authentication required.');
      return sendJson(res, 200, { ok: true, actor: freshActor });
    }

    if (body.action === 'assign_role') {
      if (actor.role !== 'super_admin') {
        return sendError(res, 403, 'Forbidden: only super_admin can assign or revoke roles.');
      }

      // Look up target user in Supabase Auth (require them to have signed in at least once)
      const { data: existingUsersPage, error: listErr } = await supabase.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      if (listErr) return sendError(res, 500, safeInternalError(listErr, 'Failed to look up user.'));

      const targetEmailNorm = (body.targetEmail || '').trim().toLowerCase();
      const targetAuthUser = existingUsersPage?.users.find(
        (u) => (u.email || '').toLowerCase() === targetEmailNorm
      );

      const validation = validateRoleAssignmentInput({
        callerEmail: actor.email,
        callerUid: actor.uid,
        targetEmail: targetEmailNorm,
        targetUid: targetAuthUser?.id ?? null,
        role: body.role || '',
        leadDomain: body.leadDomain || 'None',
      });
      if (!validation.ok) {
        return sendError(res, 400, validation.error);
      }

      if (!targetAuthUser) {
        return sendError(
          res,
          404,
          'Target user has not signed in yet. Ask them to sign in once via SSO before assigning a role.'
        );
      }

      const assignedTitle =
        (body.title || '').trim() ||
        (validation.role === 'super_admin'
          ? 'Executive Super Admin'
          : validation.role === 'faculty_coordinator'
            ? 'Faculty Coordinator'
            : validation.role === 'team_lead'
              ? `${validation.leadDomain} Lead`
              : 'Member');

      // Update Supabase Auth app_metadata custom claims
      const { error: metaErr } = await supabase.auth.admin.updateUserById(targetAuthUser.id, {
        app_metadata: {
          ...(targetAuthUser.app_metadata || {}),
          app_role: validation.role,
          lead_domain: validation.leadDomain,
          app_title: assignedTitle,
        },
      });
      if (metaErr) return sendError(res, 500, safeInternalError(metaErr, 'Failed to update user metadata.'));

      const isActive = validation.role !== 'member';
      const targetName = String(
        targetAuthUser.user_metadata?.full_name ||
          targetAuthUser.user_metadata?.name ||
          validation.targetEmail.split('@')[0]
      );

      const { data: upserted, error: upsertErr } = await supabase
        .from('user_roles')
        .upsert(
          {
            user_id: targetAuthUser.id,
            email: validation.targetEmail,
            full_name: targetName,
            role: validation.role,
            lead_domain: validation.leadDomain,
            title: assignedTitle,
            is_active: isActive,
            assigned_by_email: actor.email,
          },
          { onConflict: 'email' }
        )
        .select('*')
        .single();

      if (upsertErr) return sendError(res, 500, safeInternalError(upsertErr, 'Failed to save user role.'));

      clearActorCache();
      await writeAuditLog({
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: actor.role,
        actionType: validation.role === 'member' ? 'REVOKE_ROLE' : 'ASSIGN_ROLE',
        targetModule: 'user_roles',
        targetEntityId: upserted.id,
        details: {
          targetEmail: validation.targetEmail,
          role: validation.role,
          leadDomain: validation.leadDomain,
          title: assignedTitle,
        },
      });

      return sendJson(res, 200, { ok: true, userRole: mapUserRoleRow(upserted) });
    }

    return sendError(res, 400, 'Unsupported auth action.');
  }

  return sendError(res, 405, 'Method not allowed.');
}
