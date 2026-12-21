import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, safeInternalError, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { mapSponsorRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  generateSponsorCode,
  isSafeHttpUrl,
  normalizeEmail,
  SPONSOR_STATUSES,
  validateSponsorInquiry,
} from '../src/shared/validators.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
      return sendError(res, 403, 'Forbidden: sponsor pipeline requires super_admin or faculty_coordinator.');
    }

    const { data, error } = await supabase
      .from('sponsor_inquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load sponsors.'));
    return sendJson(res, 200, { ok: true, sponsors: (data || []).map(mapSponsorRow) });
  }

  // POST: Public Sponsor Reach-Out submission
  if (req.method === 'POST') {
    if (!checkRateLimit(req, res, 'sponsor_post', 10, 60_000)) return;
    const body = parseJsonBody<Record<string, any>>(req);

    // Honeypot anti-spam trap
    if (body.websiteTrap && String(body.websiteTrap).trim() !== '') {
      return sendError(res, 400, 'Spam submission rejected.');
    }
    const website = String(body.websiteOrLinkedin || '').trim();
    if (website && !isSafeHttpUrl(website)) {
      return sendError(res, 400, 'Website or LinkedIn must be a valid HTTPS URL.');
    }

    const err = validateSponsorInquiry({
      organizationName: String(body.organizationName || ''),
      contactName: String(body.contactName || ''),
      email: String(body.email || ''),
      tier: String(body.tier || ''),
      message: String(body.message || ''),
    });
    if (err) return sendError(res, 400, err);

    const inquiryCode = generateSponsorCode();
    const { data, error } = await supabase
      .from('sponsor_inquiries')
      .insert({
        inquiry_code: inquiryCode,
        organization_name: String(body.organizationName).trim(),
        contact_name: String(body.contactName).trim(),
        email: normalizeEmail(String(body.email)),
        phone: String(body.phone || '').trim(),
        website_or_linkedin: String(body.websiteOrLinkedin || '').trim(),
        tier: body.tier,
        budget_range: String(body.budgetRange || '').trim(),
        event_interest: String(body.eventInterest || 'General Club Partnership').trim(),
        message: String(body.message).trim(),
        status: 'new',
      })
      .select('*')
      .single();

    if (error) return sendError(res, 500, safeInternalError(error, 'Could not submit sponsor inquiry.'));
    return sendJson(res, 201, { ok: true, inquiry: mapSponsorRow(data) });
  }

  if (req.method === 'PATCH') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can update sponsor inquiries.');
    }

    const body = parseJsonBody<Record<string, any>>(req);
    const id = String(body.id || '').trim();
    if (!id) return sendError(res, 400, 'Sponsor inquiry id is required.');

    const { data: existing, error: readErr } = await supabase
      .from('sponsor_inquiries')
      .select('*')
      .eq('id', id)
      .single();
    if (readErr || !existing) return sendError(res, 404, 'Sponsor inquiry not found.');

    const updates: Record<string, unknown> = {
      handled_by_email: actor.email,
      version: Number(existing.version) + 1,
    };

    if (body.status) {
      if (!SPONSOR_STATUSES.includes(body.status)) {
        return sendError(res, 400, 'Invalid sponsor status.');
      }
      updates.status = body.status;
    }
    if (typeof body.internalNotes === 'string') updates.internal_notes = body.internalNotes;
    if (body.pledgedAmount !== undefined) {
      updates.pledged_amount =
        body.pledgedAmount === null || body.pledgedAmount === ''
          ? null
          : Math.max(0, Number(body.pledgedAmount));
    }

    // Optional one-click sync confirmed sponsorship into Finance Treasury
    if (body.syncToFinance === true && !existing.synced_finance_tx_id) {
      const amount = Number(updates.pledged_amount ?? existing.pledged_amount ?? 0);
      if (!Number.isFinite(amount) || amount <= 0) {
        return sendError(res, 400, 'Enter a positive pledgedAmount before syncing to Finance.');
      }
      const { data: tx, error: txErr } = await supabase
        .from('finance_transactions')
        .insert({
          sheet_id: 'general',
          sheet_name: 'General Club Treasury',
          event_id: null,
          type: 'income',
          amount,
          category: 'Sponsorship',
          payment_mode: body.paymentMode || 'Bank Transfer',
          transaction_ref: existing.inquiry_code,
          transaction_date: new Date().toISOString().slice(0, 10),
          description: `Sponsorship (${existing.tier}) — ${existing.organization_name}`,
          added_by_email: actor.email,
          sponsor_inquiry_id: existing.id,
        })
        .select('*')
        .single();
      if (txErr) return sendError(res, 500, safeInternalError(txErr, 'Could not sync sponsor to finance.'));
      updates.synced_finance_tx_id = tx.id;
      updates.status = 'confirmed';
    }

    const { data: updated, error: updErr } = await supabase
      .from('sponsor_inquiries')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (updErr) return sendError(res, 500, safeInternalError(updErr, 'Could not update sponsor inquiry.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: body.syncToFinance ? 'SYNC_SPONSOR_TO_FINANCE' : 'UPDATE_SPONSOR_INQUIRY',
      targetModule: 'sponsors',
      targetEntityId: id,
      details: {
        inquiryCode: updated.inquiry_code,
        organizationName: updated.organization_name,
        status: updated.status,
        pledgedAmount: updated.pledged_amount,
      },
    });

    return sendJson(res, 200, { ok: true, inquiry: mapSponsorRow(updated) });
  }

  if (req.method === 'DELETE') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can delete sponsor inquiries.');
    }
    const id = String(req.query.id || parseJsonBody<Record<string, any>>(req).id || '').trim();
    if (!id) return sendError(res, 400, 'Sponsor inquiry id is required.');

    const { data: existing } = await supabase
      .from('sponsor_inquiries')
      .select('inquiry_code, organization_name')
      .eq('id', id)
      .maybeSingle();

    const { error } = await supabase.from('sponsor_inquiries').delete().eq('id', id);
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not delete sponsor inquiry.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'DELETE_SPONSOR_INQUIRY',
      targetModule: 'sponsors',
      targetEntityId: id,
      details: existing || {},
    });

    return sendJson(res, 200, { ok: true, deleted: true });
  }

  return sendError(res, 405, 'Method not allowed.');
}
