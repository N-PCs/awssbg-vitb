import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { mapRegistrationRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import type { ParticipantDetails, PassType, RegistrationMode } from '../src/shared/types.js';
import {
  generateRegistrationCode,
  isValidCloudinaryProofUrl,
  isValidEmail,
  normalizeEmail,
  validateParticipant,
} from '../src/shared/validators.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabase = getSupabaseAdmin();

  // GET: public lookup (?id=UUID | ?code=AWSSBG-... | ?email=...) OR admin/faculty roster
  if (req.method === 'GET') {
    const id = String(req.query.id || '').trim();
    const code = String(req.query.code || '').trim().toUpperCase();
    const email = normalizeEmail(String(req.query.email || ''));

    if (id || code || email) {
      let query = supabase.from('registrations').select('*');
      if (id) {
        query = query.eq('id', id);
      } else if (code) {
        query = query.eq('registration_code', code);
      } else {
        if (!isValidEmail(email)) return sendError(res, 400, 'Valid email is required for lookup.');
        query = query.eq('email', email).order('created_at', { ascending: false }).limit(1);
      }
      const { data, error } = await query.maybeSingle();
      if (error) return sendError(res, 400, error.message);
      if (!data) return sendError(res, 404, 'Registration not found.');
      return sendJson(res, 200, { ok: true, registration: mapRegistrationRow(data) });
    }

    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
      return sendError(res, 403, 'Forbidden: registrations management requires super_admin or faculty_coordinator.');
    }

    let listQuery = supabase.from('registrations').select('*').order('created_at', { ascending: false });
    if (req.query.eventId) listQuery = listQuery.eq('event_id', String(req.query.eventId));
    if (req.query.registrationStatus) {
      listQuery = listQuery.eq('registration_status', String(req.query.registrationStatus));
    }
    if (req.query.paymentStatus) {
      listQuery = listQuery.eq('payment_status', String(req.query.paymentStatus));
    }
    if (req.query.passType) {
      listQuery = listQuery.eq('pass_type', String(req.query.passType));
    }

    const { data, error } = await listQuery;
    if (error) return sendError(res, 500, error.message);
    return sendJson(res, 200, { ok: true, registrations: (data || []).map(mapRegistrationRow) });
  }

  // POST: Public Event Registration Intake (Free Pass OR Paid QR + Cloudinary Proof)
  if (req.method === 'POST') {
    const body = parseJsonBody<Record<string, any>>(req);
    const eventId = String(body.eventId || '').trim();
    const mode: RegistrationMode = body.registrationMode === 'team' ? 'team' : 'individual';
    const passType: PassType = body.passType === 'paid' ? 'paid' : 'free';
    if (!eventId) return sendError(res, 400, 'eventId is required.');

    const leaderErr = validateParticipant(body as Partial<ParticipantDetails>, 'Participant');
    if (leaderErr) return sendError(res, 400, leaderErr);

    let teamName: string | null = null;
    let teamSize = 1;
    const teammates: ParticipantDetails[] = [];

    if (mode === 'team') {
      teamName = String(body.teamName || '').trim();
      if (teamName.length < 2) return sendError(res, 400, 'Team name is required for team registrations.');
      teamSize = Number.parseInt(String(body.teamSize ?? 2), 10);
      if (Number.isNaN(teamSize) || teamSize < 2 || teamSize > 5) {
        return sendError(res, 400, 'Team size must be between 2 and 5.');
      }
      const rawMates = Array.isArray(body.teammates) ? body.teammates : [];
      if (rawMates.length !== teamSize - 1) {
        return sendError(res, 400, `Expected exactly ${teamSize - 1} teammate record(s).`);
      }
      for (let i = 0; i < rawMates.length; i++) {
        const errMsg = validateParticipant(rawMates[i], `Teammate ${i + 1}`);
        if (errMsg) return sendError(res, 400, errMsg);
        teammates.push({
          ...rawMates[i],
          email: normalizeEmail(rawMates[i].email),
        });
      }
    }

    const paymentProofUrl = String(body.paymentProofUrl || '').trim();
    const paymentProofPublicId = String(body.paymentProofPublicId || '').trim();
    const transactionRef = String(body.transactionRef || '').trim();

    if (passType === 'paid') {
      if (!isValidCloudinaryProofUrl(paymentProofUrl)) {
        return sendError(
          res,
          400,
          'Please upload your payment screenshot to Cloudinary before submitting the Premium Pass.'
        );
      }
    }

    const { data: eventRow, error: evtErr } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .single();
    if (evtErr || !eventRow) return sendError(res, 404, 'Event not found.');

    const { data: settingsRow } = await supabase
      .from('system_settings')
      .select('organization_short')
      .eq('id', 'global')
      .maybeSingle();
    const orgShort = settingsRow?.organization_short || 'AWSSBG';

    const registrationCode = generateRegistrationCode(orgShort, eventRow.category, mode);
    const leaderEmail = normalizeEmail(body.email);

    const { data: regData, error: rpcErr } = await supabase.rpc('rpc_create_event_registration', {
      p_event_id: eventId,
      p_registration_code: registrationCode,
      p_registration_mode: mode,
      p_pass_type: passType,
      p_team_name: teamName,
      p_team_size: teamSize,
      p_full_name: String(body.fullName).trim(),
      p_reg_number: String(body.regNumber).trim().toUpperCase(),
      p_email: leaderEmail,
      p_phone: String(body.phone).trim(),
      p_branch: String(body.branch).trim(),
      p_year_semester: String(body.yearSemester).trim(),
      p_department: String(body.department).trim(),
      p_residence_type: body.residenceType,
      p_teammates: teammates,
      p_payment_proof_url: passType === 'paid' ? paymentProofUrl : '',
      p_payment_proof_public_id: passType === 'paid' ? paymentProofPublicId : '',
      p_transaction_ref: passType === 'paid' ? transactionRef : '',
    });

    if (rpcErr) {
      const status =
        rpcErr.message.includes('DUPLICATE') || rpcErr.message.includes('CAPACITY_FULL')
          ? 409
          : 400;
      return sendError(res, status, rpcErr.message);
    }

    return sendJson(res, 201, {
      ok: true,
      registration: mapRegistrationRow(regData),
    });
  }

  // PATCH: Check-in OR Admin Verify / Hold / Revoke / Override
  if (req.method === 'PATCH') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');

    const body = parseJsonBody<{
      id?: string;
      action?: 'checkin' | 'verify' | 'hold' | 'revoke' | 'cancel' | 'override';
      registrationStatus?: string;
      paymentStatus?: string;
      checkedIn?: boolean;
      reason?: string;
      adminNotes?: string;
    }>(req);

    if (!body.id) return sendError(res, 400, 'Registration id is required.');

    if (body.action === 'checkin') {
      if (actor.role !== 'super_admin' && actor.role !== 'team_lead') {
        return sendError(res, 403, 'Forbidden: check-in requires super_admin or team_lead.');
      }
      const nextCheckedIn = body.checkedIn !== false;
      const { data: updated, error } = await supabase
        .from('registrations')
        .update({
          checked_in: nextCheckedIn,
          checked_in_at: nextCheckedIn ? new Date().toISOString() : null,
          checked_in_by: nextCheckedIn ? actor.email : null,
        })
        .eq('id', body.id)
        .select('*')
        .single();
      if (error) return sendError(res, 400, error.message);

      await writeAuditLog({
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: actor.role,
        actionType: nextCheckedIn ? 'CHECKIN_ATTENDEE' : 'UNDO_CHECKIN',
        targetModule: 'registrations',
        targetEntityId: body.id,
        details: { registrationCode: updated.registration_code },
      });
      return sendJson(res, 200, { ok: true, registration: mapRegistrationRow(updated) });
    }

    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can verify, hold, revoke, or override registrations.');
    }

    if (body.action === 'verify' || body.action === 'hold' || body.action === 'revoke') {
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('rpc_admin_manage_registration', {
        p_registration_id: body.id,
        p_action: body.action,
        p_actor_email: actor.email,
        p_actor_name: actor.name,
        p_admin_notes: body.adminNotes || body.reason || '',
      });
      if (rpcErr) return sendError(res, 400, rpcErr.message);
      return sendJson(res, 200, {
        ok: true,
        registration: mapRegistrationRow(rpcRes.registration),
      });
    }

    if (body.action === 'cancel') {
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('rpc_admin_manage_registration', {
        p_registration_id: body.id,
        p_action: 'revoke',
        p_actor_email: actor.email,
        p_actor_name: actor.name,
        p_admin_notes: body.reason || 'Admin override cancellation',
      });
      if (rpcErr) return sendError(res, 400, rpcErr.message);
      return sendJson(res, 200, {
        ok: true,
        registration: mapRegistrationRow(rpcRes.registration),
        promoted: null,
      });
    }

    // Manual override
    const { data: existing, error: readErr } = await supabase
      .from('registrations')
      .select('*')
      .eq('id', body.id)
      .single();
    if (readErr || !existing) return sendError(res, 404, 'Registration not found.');

    const updates: Record<string, unknown> = { version: Number(existing.version) + 1 };
    if (body.registrationStatus) updates.registration_status = body.registrationStatus;
    if (body.paymentStatus) updates.payment_status = body.paymentStatus;
    if (typeof body.adminNotes === 'string') updates.admin_notes = body.adminNotes;
    if (body.registrationStatus === 'confirmed' && !existing.confirmed_at) {
      updates.confirmed_at = new Date().toISOString();
    }
    if (body.paymentStatus === 'paid' && !existing.paid_at) {
      updates.paid_at = new Date().toISOString();
    }

    const { data: updated, error: updErr } = await supabase
      .from('registrations')
      .update(updates)
      .eq('id', body.id)
      .select('*')
      .single();
    if (updErr) return sendError(res, 400, updErr.message);

    // Recalculate authoritative active seat count
    const { count } = await supabase
      .from('registrations')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', existing.event_id)
      .in('registration_status', ['confirmed', 'pending_verification', 'on_hold']);
    await supabase
      .from('events')
      .update({ current_registrations: count ?? 0 })
      .eq('id', existing.event_id);

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'OVERRIDE_REGISTRATION_STATUS',
      targetModule: 'registrations',
      targetEntityId: body.id,
      details: {
        registrationCode: updated.registration_code,
        previousStatus: existing.registration_status,
        newStatus: updated.registration_status,
        previousPayment: existing.payment_status,
        newPayment: updated.payment_status,
        reason: body.reason || '',
      },
    });

    return sendJson(res, 200, { ok: true, registration: mapRegistrationRow(updated) });
  }

  // DELETE: Permanently remove registration (super_admin only)
  if (req.method === 'DELETE') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can remove registrations.');
    }
    const id = String(req.query.id || parseJsonBody<Record<string, any>>(req).id || '').trim();
    if (!id) return sendError(res, 400, 'Registration id is required.');

    const { data: rpcRes, error: rpcErr } = await supabase.rpc('rpc_admin_manage_registration', {
      p_registration_id: id,
      p_action: 'remove',
      p_actor_email: actor.email,
      p_actor_name: actor.name,
      p_admin_notes: 'Removed by admin',
    });
    if (rpcErr) return sendError(res, 400, rpcErr.message);
    return sendJson(res, 200, { ok: true, removed: Boolean(rpcRes?.removed), id });
  }

  return sendError(res, 405, 'Method not allowed.');
}
