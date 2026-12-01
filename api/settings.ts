import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { mapSystemSettingsRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { isValidEmail } from '../src/shared/validators.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('system_settings')
      .select('*')
      .eq('id', 'global')
      .single();
    if (error) return sendError(res, 500, error.message);
    return sendJson(res, 200, { ok: true, settings: mapSystemSettingsRow(data) });
  }

  if (req.method === 'PATCH') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can modify system settings.');
    }

    const body = parseJsonBody<{
      organizationName?: string;
      organizationShort?: string;
      isHiringOpen?: boolean;
      hiringDeadline?: string | null;
      showAnnouncement?: boolean;
      announcementHeadline?: string;
      announcementCtaLabel?: string;
      announcementCtaTarget?: string;
      contactEmail?: string;
      paymentCurrency?: string;
      sponsorDeckUrl?: string;
      expectedVersion?: number;
    }>(req);

    if (body.contactEmail && !isValidEmail(body.contactEmail)) {
      return sendError(res, 400, 'Invalid contact email.');
    }

    const { data: current, error: readErr } = await supabase
      .from('system_settings')
      .select('*')
      .eq('id', 'global')
      .single();
    if (readErr || !current) return sendError(res, 500, readErr?.message || 'Settings missing.');

    if (typeof body.expectedVersion === 'number' && current.version !== body.expectedVersion) {
      return sendError(res, 409, 'Settings were modified concurrently. Refresh and retry.');
    }

    const updates: Record<string, unknown> = {
      updated_by_email: actor.email,
      version: Number(current.version) + 1,
    };
    if (typeof body.organizationName === 'string' && body.organizationName.trim()) {
      updates.organization_name = body.organizationName.trim();
    }
    if (typeof body.organizationShort === 'string' && body.organizationShort.trim()) {
      updates.organization_short = body.organizationShort.trim().toUpperCase().slice(0, 12);
    }
    if (typeof body.isHiringOpen === 'boolean') updates.is_hiring_open = body.isHiringOpen;
    if (body.hiringDeadline !== undefined) updates.hiring_deadline = body.hiringDeadline;
    if (typeof body.showAnnouncement === 'boolean') updates.show_announcement = body.showAnnouncement;
    if (typeof body.announcementHeadline === 'string') {
      updates.announcement_headline = body.announcementHeadline.trim();
    }
    if (typeof body.announcementCtaLabel === 'string') {
      updates.announcement_cta_label = body.announcementCtaLabel.trim();
    }
    if (typeof body.announcementCtaTarget === 'string') {
      updates.announcement_cta_target = body.announcementCtaTarget.trim();
    }
    if (typeof body.contactEmail === 'string') {
      updates.contact_email = body.contactEmail.trim().toLowerCase();
    }
    if (typeof body.paymentCurrency === 'string') {
      updates.payment_currency = body.paymentCurrency.trim().toUpperCase();
    }
    if (typeof body.sponsorDeckUrl === 'string') {
      updates.sponsor_deck_url = body.sponsorDeckUrl.trim();
    }

    const { data: updated, error: updErr } = await supabase
      .from('system_settings')
      .update(updates)
      .eq('id', 'global')
      .eq('version', current.version)
      .select('*')
      .single();

    if (updErr) return sendError(res, 409, updErr.message);

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'UPDATE_SYSTEM_SETTINGS',
      targetModule: 'system_settings',
      targetEntityId: 'global',
      details: updates,
    });

    return sendJson(res, 200, { ok: true, settings: mapSystemSettingsRow(updated) });
  }

  return sendError(res, 405, 'Method not allowed.');
}
