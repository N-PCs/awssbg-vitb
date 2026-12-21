import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, safeInternalError, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { mapContactRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { isValidEmail, normalizeEmail } from '../src/shared/validators.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
      return sendError(res, 403, 'Forbidden.');
    }
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load messages.'));
    return sendJson(res, 200, { ok: true, messages: (data || []).map(mapContactRow) });
  }

  if (req.method === 'POST') {
    if (!checkRateLimit(req, res, 'contact_post', 10, 60_000)) return;
    const body = parseJsonBody<Record<string, any>>(req);
    const fullName = String(body.fullName || '').trim();
    const email = normalizeEmail(String(body.email || ''));
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();

    if (fullName.length < 2 || fullName.length > 120) return sendError(res, 400, 'Full name is required (2-120 chars).');
    if (!isValidEmail(email) || email.length > 160) return sendError(res, 400, 'Valid email is required.');
    if (subject.length < 3 || subject.length > 160) return sendError(res, 400, 'Subject is required (3-160 chars).');
    if (message.length < 10 || message.length > 4000) return sendError(res, 400, 'Message must be 10-4000 characters.');

    const { data, error } = await supabase
      .from('contact_messages')
      .insert({ full_name: fullName, email, subject, message, status: 'unread' })
      .select('*')
      .single();
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not submit message.'));
    return sendJson(res, 201, { ok: true, contactMessage: mapContactRow(data) });
  }

  if (req.method === 'PATCH') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') return sendError(res, 403, 'Forbidden.');

    const body = parseJsonBody<{ id?: string; status?: 'unread' | 'replied' | 'archived' }>(req);
    if (!body.id || !body.status) return sendError(res, 400, 'id and status are required.');
    if (!['unread', 'replied', 'archived'].includes(body.status)) {
      return sendError(res, 400, 'Invalid contact message status.');
    }
    const { data, error } = await supabase
      .from('contact_messages')
      .update({ status: body.status, replied_by_email: actor.email })
      .eq('id', body.id)
      .select('*')
      .single();
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not update message.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'UPDATE_CONTACT_STATUS',
      targetModule: 'contact_messages',
      targetEntityId: body.id,
      details: { status: body.status },
    });

    return sendJson(res, 200, { ok: true, contactMessage: mapContactRow(data) });
  }

  if (req.method === 'DELETE') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') return sendError(res, 403, 'Forbidden.');

    const id = String(req.query.id || parseJsonBody<Record<string, any>>(req).id || '').trim();
    if (!id) return sendError(res, 400, 'Contact message id is required.');

    const { error } = await supabase.from('contact_messages').delete().eq('id', id);
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not delete message.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'DELETE_CONTACT_MESSAGE',
      targetModule: 'contact_messages',
      targetEntityId: id,
      details: {},
    });

    return sendJson(res, 200, { ok: true, deleted: true });
  }

  return sendError(res, 405, 'Method not allowed.');
}
