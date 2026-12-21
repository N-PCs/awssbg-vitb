import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, safeInternalError, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { mapApplicationRow, mapRecruitmentDomainRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import type { ActiveDomain, ApplicationStatus } from '../src/shared/types.js';
import {
  canRoleTransitionApplication,
  generateApplicationCode,
  normalizeEmail,
  validateApplicationSubmission,
} from '../src/shared/validators.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    // Public domains list
    if (req.query.resource === 'domains') {
      const { data, error } = await supabase
        .from('recruitment_domains')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load domains.'));
      return sendJson(res, 200, { ok: true, domains: (data || []).map(mapRecruitmentDomainRow) });
    }

    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');

    if (actor.role === 'member') {
      return sendError(res, 403, 'Forbidden: members cannot access recruitment pipeline.');
    }

    let query = supabase
      .from('applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (actor.role === 'team_lead') {
      if (actor.leadDomain === 'None') {
        return sendJson(res, 200, { ok: true, applications: [] });
      }
      // Server-side scoped query using Postgres array contains operator
      query = query.contains('teams', [actor.leadDomain]);
    }

    const { data, error } = await query;
    if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load applications.'));
    return sendJson(res, 200, { ok: true, applications: (data || []).map(mapApplicationRow) });
  }

  // POST: Public application submission OR signed resume upload URL request
  if (req.method === 'POST') {
    if (!checkRateLimit(req, res, 'recruitment_post', 15, 60_000)) return;
    const body = parseJsonBody<Record<string, any>>(req);

    if (body.action === 'resume_upload_url') {
      const filename = String(body.fileName || 'resume.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
      const mime = String(body.mimeType || 'application/pdf');
      const size = Number(body.fileSize || 0);
      const allowedMimes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ];
      if (!allowedMimes.includes(mime)) {
        return sendError(res, 400, 'Resume must be PDF, DOC, or DOCX.');
      }
      if (size <= 0 || size > 5 * 1024 * 1024) {
        return sendError(res, 400, 'Resume file size must be under 5 MB.');
      }
      const objectPath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${filename}`;
      const { data: signed, error: signErr } = await supabase.storage
        .from('resumes')
        .createSignedUploadUrl(objectPath);
      if (signErr) return sendError(res, 500, safeInternalError(signErr, 'Failed to create upload URL.'));
      return sendJson(res, 200, {
        ok: true,
        path: objectPath,
        signedUrl: signed.signedUrl,
        token: signed.token,
      });
    }

    // Check global hiring status
    const { data: settingsRow } = await supabase
      .from('system_settings')
      .select('is_hiring_open, hiring_deadline')
      .eq('id', 'global')
      .single();

    if (!settingsRow?.is_hiring_open) {
      return sendError(res, 403, 'Recruitment is currently closed.');
    }
    if (
      settingsRow.hiring_deadline &&
      new Date(settingsRow.hiring_deadline).getTime() < Date.now()
    ) {
      return sendError(res, 403, 'Recruitment deadline has passed.');
    }

    const validation = validateApplicationSubmission(body);
    if (!validation.ok) return sendError(res, 400, validation.error);

    const primaryTeam = body.primaryTeam as ActiveDomain;
    const secondaryTeam = (body.secondaryTeam || null) as ActiveDomain | null;
    const teams: ActiveDomain[] = secondaryTeam ? [primaryTeam, secondaryTeam] : [primaryTeam];

    const applicationCode = generateApplicationCode();
    const email = normalizeEmail(String(body.email));

    const { data: created, error } = await supabase
      .from('applications')
      .insert({
        application_code: applicationCode,
        full_name: String(body.fullName).trim(),
        reg_number: String(body.regNumber).trim().toUpperCase(),
        email,
        phone: String(body.phone || '').trim(),
        branch: String(body.branch || '').trim(),
        year_semester: String(body.yearSemester || '').trim(),
        primary_team: primaryTeam,
        secondary_team: secondaryTeam,
        teams,
        portfolio_url: String(body.portfolioUrl || '').trim(),
        github_url: String(body.githubUrl || '').trim(),
        linkedin_url: String(body.linkedinUrl || '').trim(),
        statement_of_purpose: String(body.statementOfPurpose).trim(),
        resume_url: String(body.resumeUrl || '').trim(),
        resume_path: String(body.resumePath || '').trim(),
        domain_answers: body.domainAnswers || {},
        status: 'applied',
        reviewer_notes: '',
        interview_notes: '',
        evaluation_score: null,
      })
      .select('*')
      .single();

    if (error) {
      const status = error.code === '23505' ? 409 : 400;
      const msg =
        error.code === '23505'
          ? 'An application with this email has already been submitted.'
          : safeInternalError(error, 'Could not submit application.');
      return sendError(res, status, msg);
    }

    return sendJson(res, 201, { ok: true, application: mapApplicationRow(created) });
  }

  // PATCH: Evaluate candidate OR update domain configuration
  if (req.method === 'PATCH') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role === 'faculty_coordinator' || actor.role === 'member') {
      return sendError(res, 403, 'Forbidden: read-only / no write access to recruitment.');
    }

    const body = parseJsonBody<Record<string, any>>(req);

    // Domain config update (super_admin only)
    if (body.resource === 'domain') {
      if (actor.role !== 'super_admin') {
        return sendError(res, 403, 'Forbidden: only super_admin can edit recruitment domains.');
      }
      const domainId = String(body.id || '');
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.isOpen === 'boolean') updates.is_open = body.isOpen;
      if (typeof body.description === 'string') updates.description = body.description;
      if (typeof body.tagline === 'string') updates.tagline = body.tagline;
      if (Array.isArray(body.requiredSkills)) updates.required_skills = body.requiredSkills;
      if (Array.isArray(body.questions)) updates.questions = body.questions;

      const { data, error } = await supabase
        .from('recruitment_domains')
        .update(updates)
        .eq('id', domainId)
        .select('*')
        .single();
      if (error) return sendError(res, 500, safeInternalError(error, 'Could not update domain.'));
      await writeAuditLog({
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: actor.role,
        actionType: 'UPDATE_RECRUITMENT_DOMAIN',
        targetModule: 'recruitment_domains',
        targetEntityId: domainId,
        details: updates,
      });
      return sendJson(res, 200, { ok: true, domain: mapRecruitmentDomainRow(data) });
    }

    // Candidate evaluation update
    const appId = String(body.id || '').trim();
    if (!appId) return sendError(res, 400, 'Application id is required.');

    const { data: existing, error: readErr } = await supabase
      .from('applications')
      .select('*')
      .eq('id', appId)
      .single();
    if (readErr || !existing) return sendError(res, 404, 'Application not found.');

    if (actor.role === 'team_lead') {
      const teams: string[] = Array.isArray(existing.teams) ? existing.teams : [];
      if (actor.leadDomain === 'None' || !teams.includes(actor.leadDomain)) {
        return sendError(
          res,
          403,
          'Forbidden: team_lead can only evaluate candidates who applied to their leadDomain.'
        );
      }
    }

    if (body.status && !canRoleTransitionApplication(actor.role, body.status as ApplicationStatus)) {
      return sendError(
        res,
        403,
        `Forbidden: ${actor.role} cannot transition application to "${body.status}". Only super_admin can set selected or rejected.`
      );
    }

    // Enforce strict immutability of candidate identity, contact, resume, timestamp, and teams
    const updates: Record<string, unknown> = {
      evaluated_by_email: actor.email,
      version: Number(existing.version) + 1,
    };
    if (typeof body.reviewerNotes === 'string') updates.reviewer_notes = body.reviewerNotes;
    if (typeof body.interviewNotes === 'string') updates.interview_notes = body.interviewNotes;
    if (body.evaluationScore !== undefined) {
      if (body.evaluationScore === null || body.evaluationScore === '') {
        updates.evaluation_score = null;
      } else {
        const score = Number(body.evaluationScore);
        if (Number.isNaN(score) || score < 0 || score > 100) {
          return sendError(res, 400, 'evaluationScore must be between 0 and 100.');
        }
        updates.evaluation_score = Math.round(score);
      }
    }
    if (body.status) updates.status = body.status;

    const { data: updated, error: updErr } = await supabase
      .from('applications')
      .update(updates)
      .eq('id', appId)
      .select('*')
      .single();
    if (updErr) return sendError(res, 500, safeInternalError(updErr, 'Could not update application.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'EVALUATE_APPLICATION',
      targetModule: 'applications',
      targetEntityId: appId,
      details: {
        applicationCode: updated.application_code,
        previousStatus: existing.status,
        newStatus: updated.status,
        evaluationScore: updated.evaluation_score,
      },
    });

    return sendJson(res, 200, { ok: true, application: mapApplicationRow(updated) });
  }

  if (req.method === 'DELETE') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can delete applications.');
    }
    const appId = String(req.query.id || parseJsonBody<Record<string, any>>(req).id || '').trim();
    if (!appId) return sendError(res, 400, 'Application id is required.');

    const { data: existing } = await supabase
      .from('applications')
      .select('application_code, email')
      .eq('id', appId)
      .maybeSingle();

    const { error } = await supabase.from('applications').delete().eq('id', appId);
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not delete application.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'DELETE_APPLICATION',
      targetModule: 'applications',
      targetEntityId: appId,
      details: existing || {},
    });
    return sendJson(res, 200, { ok: true, deleted: true });
  }

  return sendError(res, 405, 'Method not allowed.');
}
