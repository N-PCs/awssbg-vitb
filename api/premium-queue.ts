import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  authenticateRequest,
  authenticateStudentRequest,
  writeAuditLog,
} from './_lib/auth.js';
import {
  parseJsonBody,
  safeInternalError,
  sendError,
  sendJson,
  setCorsHeaders,
} from './_lib/http.js';
import { mapPremiumQueueRow } from './_lib/mappers.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  COMMUNITY_DAY_EVENT_ID,
  type ParticipantDetails,
  type PremiumQueuePublicSummary,
  type PremiumQueueStatus,
  type ResidenceType,
} from '../src/shared/types.js';
import {
  isValidCloudinaryProofUrl,
  normalizeEmail,
  validateParticipant,
} from '../src/shared/validators.js';

const VALID_QUEUE_STATUSES: PremiumQueueStatus[] = ['waiting', 'invited', 'converted', 'removed'];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  let supabase;
  try {
    supabase = getSupabaseAdmin();
  } catch (err) {
    return sendError(res, 500, safeInternalError(err, 'Database service unavailable.'));
  }

  if (req.method === 'GET') {
    const scope = String(req.query.scope || '').trim();
    const eventId = String(req.query.eventId || COMMUNITY_DAY_EVENT_ID).trim();

    if (scope === 'admin') {
      const actor = await authenticateRequest(req);
      if (!actor) return sendError(res, 401, 'Admin authentication required.');
      if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
        return sendError(
          res,
          403,
          'Forbidden: premium queue management requires super_admin or faculty_coordinator.'
        );
      }

      let query = supabase
        .from('premium_queue')
        .select('*')
        .order('created_at', { ascending: true });
      if (eventId && eventId !== 'all') {
        query = query.eq('event_id', eventId);
      }

      const { data, error } = await query;
      if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load premium queue.'));

      const entries = (data ?? []).map(mapPremiumQueueRow);
      return sendJson(res, 200, { entries });
    }

    // Public / student summary
    const [{ data: settingsRow }, { data: queueRows, error: qErr }] = await Promise.all([
      supabase
        .from('system_settings')
        .select('is_premium_queue_open')
        .eq('id', 'global')
        .maybeSingle(),
      supabase
        .from('premium_queue')
        .select('id, email, status, already_paid, transaction_ref, created_at')
        .eq('event_id', eventId)
        .in('status', ['waiting', 'invited'])
        .order('created_at', { ascending: true }),
    ]);

    if (qErr) return sendError(res, 500, safeInternalError(qErr, 'Failed to load queue summary.'));

    const activeRows = queueRows ?? [];
    const studentAuth = await authenticateStudentRequest(req);
    const studentEmail = studentAuth.ok ? normalizeEmail(studentAuth.email) : '';

    let myEntry: PremiumQueuePublicSummary['myEntry'] = null;
    if (studentEmail) {
      const idx = activeRows.findIndex((r) => normalizeEmail(String(r.email || '')) === studentEmail);
      if (idx >= 0) {
        const mine = activeRows[idx];
        myEntry = {
          id: mine.id,
          status: mine.status as PremiumQueueStatus,
          position: idx + 1,
          alreadyPaid: Boolean(mine.already_paid),
          transactionRef: mine.transaction_ref ?? '',
          createdAt: mine.created_at,
        };
      }
    }

    const summary: PremiumQueuePublicSummary = {
      isOpen: Boolean(settingsRow?.is_premium_queue_open ?? false),
      waitingCount: activeRows.length,
      alreadyPaidCount: activeRows.filter((r) => Boolean(r.already_paid)).length,
      myEntry,
    };

    return sendJson(res, 200, { summary });
  }

  if (req.method === 'POST') {
    if (!checkRateLimit(req, res, 'premium-queue:join', 15, 60_000)) return;

    const studentAuth = await authenticateStudentRequest(req);
    if (!studentAuth.ok) {
      return sendError(res, studentAuth.status, studentAuth.error);
    }

    const body = parseJsonBody<Record<string, any>>(req);
    const eventId = String(body.eventId || COMMUNITY_DAY_EVENT_ID).trim();

    const { data: settingsRow } = await supabase
      .from('system_settings')
      .select('is_premium_queue_open')
      .eq('id', 'global')
      .maybeSingle();

    if (!settingsRow?.is_premium_queue_open) {
      return sendError(res, 403, 'Premium Pass Queue is currently closed by administrators.');
    }

    const participant: ParticipantDetails = {
      fullName: String(body.fullName || studentAuth.name || '').trim(),
      regNumber: String(body.regNumber || '').trim().toUpperCase(),
      email: normalizeEmail(studentAuth.email),
      phone: String(body.phone || '').trim(),
      branch: String(body.branch || '').trim(),
      yearSemester: String(body.yearSemester || '').trim(),
      department: String(body.department || '').trim(),
      residenceType: (String(body.residenceType || 'Hosteller').trim() === 'Day Scholar'
        ? 'Day Scholar'
        : 'Hosteller') as ResidenceType,
    };

    const validationErr = validateParticipant(participant, 'Participant', { requireVitBhopal: true });
    if (validationErr) return sendError(res, 400, validationErr);

    const alreadyPaid = Boolean(body.alreadyPaid);
    const transactionRef = String(body.transactionRef || '').trim();
    const paymentProofUrl = String(body.paymentProofUrl || '').trim();
    const notes = String(body.notes || '').trim().slice(0, 500);

    if (paymentProofUrl && !isValidCloudinaryProofUrl(paymentProofUrl)) {
      return sendError(res, 400, 'Payment proof URL must be a valid Cloudinary upload.');
    }

    if (alreadyPaid && !transactionRef) {
      return sendError(res, 400, 'Please enter your UPI Transaction ID / UTR if you have already paid.');
    }

    const { data: existing } = await supabase
      .from('premium_queue')
      .select('id')
      .eq('event_id', eventId)
      .eq('email', participant.email)
      .neq('status', 'removed')
      .maybeSingle();

    if (existing) {
      return sendError(res, 409, 'You are already in the Premium Pass Queue for this event.');
    }

    const { data: inserted, error: insErr } = await supabase
      .from('premium_queue')
      .insert({
        event_id: eventId,
        full_name: participant.fullName,
        reg_number: participant.regNumber,
        email: participant.email,
        phone: participant.phone,
        branch: participant.branch,
        year_semester: participant.yearSemester,
        department: participant.department,
        residence_type: participant.residenceType,
        already_paid: alreadyPaid,
        transaction_ref: transactionRef,
        payment_proof_url: paymentProofUrl,
        status: 'waiting',
        notes,
      })
      .select('*')
      .single();

    if (insErr) {
      if (insErr.code === '23505') {
        return sendError(res, 409, 'You are already in the Premium Pass Queue for this event.');
      }
      return sendError(res, 500, safeInternalError(insErr, 'Failed to join premium queue.'));
    }

    const { data: activeRows } = await supabase
      .from('premium_queue')
      .select('id, already_paid')
      .eq('event_id', eventId)
      .in('status', ['waiting', 'invited'])
      .order('created_at', { ascending: true });

    const list = activeRows ?? [];
    const position = list.findIndex((r) => r.id === inserted.id) + 1;

    return sendJson(res, 201, {
      ok: true,
      entry: mapPremiumQueueRow(inserted),
      waitingCount: list.length,
      alreadyPaidCount: list.filter((r) => Boolean(r.already_paid)).length,
      position: position > 0 ? position : list.length,
    });
  }

  if (req.method === 'PATCH') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Admin authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Only Super Admins can update Premium Queue entries.');
    }

    const body = parseJsonBody<Record<string, any>>(req);
    const id = String(body.id || '').trim();
    if (!id) return sendError(res, 400, 'Queue entry id is required.');

    const updates: Record<string, any> = {};
    if (typeof body.status === 'string') {
      const status = body.status.trim() as PremiumQueueStatus;
      if (!VALID_QUEUE_STATUSES.includes(status)) {
        return sendError(res, 400, 'Invalid queue status.');
      }
      updates.status = status;
    }
    if (typeof body.notes === 'string') {
      updates.notes = body.notes.trim().slice(0, 500);
    }

    if (Object.keys(updates).length === 0) {
      return sendError(res, 400, 'No valid update fields provided.');
    }

    const { data: updated, error: updErr } = await supabase
      .from('premium_queue')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (updErr) return sendError(res, 500, safeInternalError(updErr, 'Failed to update queue entry.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'UPDATE_PREMIUM_QUEUE',
      targetModule: 'premium_queue',
      targetEntityId: id,
      details: updates,
    });

    return sendJson(res, 200, { ok: true, entry: mapPremiumQueueRow(updated) });
  }

  if (req.method === 'DELETE') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Admin authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Only Super Admins can remove Premium Queue entries.');
    }

    const body = parseJsonBody<Record<string, any>>(req);

    // Bulk clear: ?action=clear&eventId=... or body { action: 'clear', eventId: '...' }
    const action = String(req.query.action || body.action || '').trim();
    if (action === 'clear') {
      const eventId = String(req.query.eventId || body.eventId || COMMUNITY_DAY_EVENT_ID).trim();

      const { count, error: delErr } = await supabase
        .from('premium_queue')
        .delete({ count: 'exact' })
        .eq('event_id', eventId);

      if (delErr) return sendError(res, 500, safeInternalError(delErr, 'Failed to clear queue.'));

      await writeAuditLog({
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: actor.role,
        actionType: 'CLEAR_PREMIUM_QUEUE',
        targetModule: 'premium_queue',
        targetEntityId: eventId,
        details: { cleared: count ?? 0 },
      });

      return sendJson(res, 200, { ok: true, cleared: count ?? 0 });
    }

    // Single entry delete
    const id = String(req.query.id || body.id || '').trim();
    if (!id) return sendError(res, 400, 'Queue entry id is required.');

    const { error: delErr } = await supabase
      .from('premium_queue')
      .delete()
      .eq('id', id);

    if (delErr) return sendError(res, 500, safeInternalError(delErr, 'Failed to delete queue entry.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'DELETE_PREMIUM_QUEUE',
      targetModule: 'premium_queue',
      targetEntityId: id,
      details: {},
    });

    return sendJson(res, 200, { ok: true });
  }

  return sendError(res, 405, 'Method not allowed.');
}
