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
import { mapRegistrationRow } from './_lib/mappers.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  COMMUNITY_DAY_FREE_CAP,
  COMMUNITY_DAY_PAID_CAP,
  type ParticipantDetails,
  type PassType,
  type PublicTicketVerification,
  type RegistrationMode,
} from '../src/shared/types.js';
import {
  generateRegistrationCode,
  getEffectiveEventCapacity,
  isCommunityDayEvent,
  isValidCloudinaryProofUrl,
  isValidEmail,
  maskName,
  maskRegNumber,
  normalizeEmail,
  replaceLegacyCommunityDayCopy,
  validateParticipant,
} from '../src/shared/validators.js';

function toPublicVerification(row: Record<string, any>): PublicTicketVerification {
  return {
    registrationCode: row.registration_code,
    eventTitle: replaceLegacyCommunityDayCopy(row.event_title ?? ''),
    passType: row.pass_type === 'paid' ? 'paid' : 'free',
    passLabel: row.pass_label ?? (row.pass_type === 'paid' ? 'Premium Pass' : 'Free Pass'),
    registrationMode: row.registration_mode,
    registrationStatus: row.registration_status,
    paymentStatus: row.payment_status,
    maskedName: maskName(row.full_name || ''),
    maskedRegNumber: maskRegNumber(row.reg_number || ''),
    checkedIn: Boolean(row.checked_in),
    confirmedAt: row.confirmed_at ?? null,
    createdAt: row.created_at,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabase = getSupabaseAdmin();

  // GET:
  //   - ?mine=1 -> authenticated @vitbhopal.ac.in student's own registrations
  //   - ?code=AWSSBG-... -> public masked verification OR full record for admin / owner
  //   - ?id=... | ?email=... -> admin / faculty_coordinator only (never unauthenticated)
  //   - (no params) -> admin / faculty_coordinator roster
  if (req.method === 'GET') {
    const mine = String(req.query.mine || '') === '1';
    const id = String(req.query.id || '').trim();
    const code = String(req.query.code || '').trim().toUpperCase();
    const email = normalizeEmail(String(req.query.email || ''));

    if (mine) {
      const studentAuth = await authenticateStudentRequest(req);
      if (!studentAuth.ok) {
        return sendError(res, studentAuth.status, studentAuth.error);
      }
      const { data, error } = await supabase
        .from('registrations')
        .select('*')
        .eq('email', studentAuth.email)
        .order('created_at', { ascending: false });
      if (error) return sendError(res, 500, safeInternalError(error));
      return sendJson(res, 200, {
        ok: true,
        registrations: (data || []).map(mapRegistrationRow),
      });
    }

    if (code) {
      if (!checkRateLimit(req, res, 'reg_verify_code', 180, 60_000)) return;
      if (!/^[A-Z0-9-]{6,40}$/.test(code)) {
        return sendError(res, 400, 'Invalid pass code format.');
      }

      const { data, error } = await supabase
        .from('registrations')
        .select('*')
        .eq('registration_code', code)
        .maybeSingle();
      if (error) return sendError(res, 500, safeInternalError(error));
      if (!data) return sendError(res, 404, 'Ticket not found.');

      const actor = await authenticateRequest(req);
      if (
        actor &&
        (actor.role === 'super_admin' ||
          actor.role === 'faculty_coordinator' ||
          actor.email === normalizeEmail(data.email || ''))
      ) {
        return sendJson(res, 200, {
          ok: true,
          registration: mapRegistrationRow(data),
          verification: toPublicVerification(data),
        });
      }

      return sendJson(res, 200, {
        ok: true,
        verification: toPublicVerification(data),
      });
    }

    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
      return sendError(
        res,
        403,
        'Forbidden: registrations management requires super_admin or faculty_coordinator.'
      );
    }

    if (id || email) {
      let query = supabase.from('registrations').select('*');
      if (id) {
        query = query.eq('id', id);
      } else {
        if (!isValidEmail(email)) return sendError(res, 400, 'Valid email is required for lookup.');
        query = query.eq('email', email).order('created_at', { ascending: false }).limit(1);
      }
      const { data, error } = await query.maybeSingle();
      if (error) return sendError(res, 400, error.message);
      if (!data) return sendError(res, 404, 'Registration not found.');
      return sendJson(res, 200, { ok: true, registration: mapRegistrationRow(data) });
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
    if (error) return sendError(res, 500, safeInternalError(error));
    return sendJson(res, 200, { ok: true, registrations: (data || []).map(mapRegistrationRow) });
  }

  // POST: Authenticated @vitbhopal.ac.in Student Event Registration (Manual Verification Only -> on_hold)
  if (req.method === 'POST') {
    // High per-IP ceiling so 250 students sharing campus/hostel NAT Wi-Fi are never blocked
    if (!checkRateLimit(req, res, 'reg_create_ip', 300, 60_000)) return;

    const studentAuth = await authenticateStudentRequest(req);
    if (!studentAuth.ok) {
      return sendError(res, studentAuth.status, studentAuth.error);
    }

    if (!checkRateLimit(req, res, 'reg_create_student', 10, 60_000, studentAuth.email)) return;

    const body = parseJsonBody<Record<string, any>>(req);
    const eventId = String(body.eventId || '').trim();
    const mode: RegistrationMode = body.registrationMode === 'team' ? 'team' : 'individual';
    const passType: PassType = body.passType === 'paid' ? 'paid' : 'free';
    if (!eventId) return sendError(res, 400, 'eventId is required.');

    // Lock primary participant email to authenticated @vitbhopal.ac.in identity
    const requestedEmail = normalizeEmail(String(body.email || studentAuth.email));
    if (requestedEmail !== studentAuth.email) {
      return sendError(
        res,
        403,
        'Registration email must match your signed-in @vitbhopal.ac.in account.'
      );
    }

    const leaderPayload: Partial<ParticipantDetails> = {
      ...(body as Partial<ParticipantDetails>),
      email: studentAuth.email,
    };
    const leaderErr = validateParticipant(leaderPayload, 'Participant', { requireVitBhopal: true });
    if (leaderErr) return sendError(res, 400, leaderErr);

    let teamName: string | null = null;
    let teamSize = 1;
    const teammates: ParticipantDetails[] = [];

    if (mode === 'team') {
      teamName = String(body.teamName || '').trim();
      if (teamName.length < 2 || teamName.length > 80) {
        return sendError(res, 400, 'Team name must be between 2 and 80 characters.');
      }
      teamSize = Number.parseInt(String(body.teamSize ?? 2), 10);
      if (Number.isNaN(teamSize) || teamSize < 2 || teamSize > 5) {
        return sendError(res, 400, 'Team size must be between 2 and 5.');
      }
      const rawMates = Array.isArray(body.teammates) ? body.teammates : [];
      if (rawMates.length !== teamSize - 1) {
        return sendError(res, 400, `Expected exactly ${teamSize - 1} teammate record(s).`);
      }
      for (let i = 0; i < rawMates.length; i++) {
        const errMsg = validateParticipant(rawMates[i], `Teammate ${i + 1}`, {
          requireVitBhopal: true,
        });
        if (errMsg) return sendError(res, 400, errMsg);
        teammates.push({
          ...rawMates[i],
          email: normalizeEmail(rawMates[i].email),
        });
      }
    }

    const paymentProofUrl = String(body.paymentProofUrl || '').trim().slice(0, 500);
    const paymentProofPublicId = String(body.paymentProofPublicId || '').trim().slice(0, 200);
    const transactionRef = String(body.transactionRef || '').trim().slice(0, 80);

    if (passType === 'paid') {
      if (!isValidCloudinaryProofUrl(paymentProofUrl)) {
        return sendError(
          res,
          400,
          'Please upload your payment screenshot to Cloudinary before submitting the Premium Pass.'
        );
      }
      if (!transactionRef) {
        return sendError(
          res,
          400,
          'UPI Transaction ID / UTR is required for the Premium Pass.'
        );
      }
    }

    const [{ data: eventRow, error: evtErr }, { data: settingsRow }] = await Promise.all([
      supabase
        .from('events')
        .select('id, slug, category, max_capacity, current_registrations')
        .eq('id', eventId)
        .single(),
      supabase.from('system_settings').select('organization_short, is_premium_pass_open, is_free_pass_open').eq('id', 'global').maybeSingle(),
    ]);
    if (evtErr || !eventRow) return sendError(res, 404, 'Event not found.');

    // Check if pass type is closed via settings
    if (passType === 'paid' && settingsRow?.is_premium_pass_open === false) {
      return sendError(
        res,
        403,
        'PREMIUM_CLOSED: Premium Pass registrations are currently closed by administrators.'
      );
    }
    if (passType === 'free' && settingsRow?.is_free_pass_open === false) {
      return sendError(
        res,
        403,
        'FREE_CLOSED: Free Pass registrations are currently closed by administrators.'
      );
    }

    const effectiveCap = getEffectiveEventCapacity({
      id: eventRow.id,
      slug: eventRow.slug,
      category: eventRow.category,
      maxCapacity: Number(eventRow.max_capacity ?? 0),
    });
    if (effectiveCap > 0) {
      const { count: activeCount, error: countErr } = await supabase
        .from('registrations')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .in('registration_status', ['confirmed', 'pending_verification', 'on_hold', 'waitlisted']);
      const occupied = countErr
        ? Number(eventRow.current_registrations ?? 0)
        : Number(activeCount ?? 0);
      if (occupied >= effectiveCap) {
        return sendError(
          res,
          409,
          `CAPACITY_FULL: Registration closed — all ${effectiveCap} seats for this event are currently filled.`
        );
      }
    }
    if (isCommunityDayEvent({ id: eventRow.id, slug: eventRow.slug, category: eventRow.category })) {
      const tierLimit = passType === 'paid' ? COMMUNITY_DAY_PAID_CAP : COMMUNITY_DAY_FREE_CAP;
      const { count: tierCount, error: tierErr } = await supabase
        .from('registrations')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .eq('pass_type', passType)
        .in('registration_status', ['confirmed', 'pending_verification', 'on_hold', 'waitlisted']);
      if (!tierErr && typeof tierCount === 'number' && tierCount >= tierLimit) {
        return sendError(
          res,
          409,
          `CAPACITY_FULL: All ${tierLimit} ${passType === 'paid' ? 'Premium' : 'Free'} Passes are currently filled.`
        );
      }
    }

    const orgShort = settingsRow?.organization_short || 'AWSSBG';

    const registrationCode = generateRegistrationCode(orgShort, eventRow.category, mode);
    const leaderEmail = studentAuth.email;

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
      p_branch: String(body.branch || '').trim(),
      p_year_semester: String(body.yearSemester || '').trim(),
      p_department: String(body.department || '').trim(),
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
      return sendError(
        res,
        403,
        'Forbidden: only super_admin can verify, hold, revoke, or override registrations.'
      );
    }

    if (body.action === 'verify' || body.action === 'hold' || body.action === 'revoke') {
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('rpc_admin_manage_registration', {
        p_registration_id: body.id,
        p_action: body.action,
        p_actor_email: actor.email,
        p_actor_name: actor.name,
        p_admin_notes: String(body.adminNotes || body.reason || '').slice(0, 500),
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
        p_admin_notes: String(body.reason || 'Admin override cancellation').slice(0, 500),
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
    if (typeof body.adminNotes === 'string') updates.admin_notes = body.adminNotes.slice(0, 500);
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
