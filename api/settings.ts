import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, safeInternalError, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { mapAnnouncementRow, mapEventRow, mapRecruitmentDomainRow, mapSystemSettingsRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { cacheDel, cacheGet, cacheSet, REDIS_KEYS } from './_lib/redis.js';
import { isSafeHttpUrl, isValidEmail } from '../src/shared/validators.js';

const VALID_TARGETS = ['events', 'community-day', 'recruitment', 'sponsors', 'contact', 'about', 'home'];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabase = getSupabaseAdmin();
  const isAnnouncementResource = req.query.resource === 'announcements';

  if (req.method === 'GET') {
    if (req.query.include === 'bootstrap') {
      if (!process.env.VITEST) {
        const cached = await cacheGet<Record<string, unknown>>(REDIS_KEYS.PUBLIC_BOOTSTRAP);
        if (cached) {
          res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=120');
          res.setHeader('X-Cache', 'HIT');
          return res.status(200).json(cached);
        }
      }
      const [settingsRes, annRes, eventsRes, domainsRes] = await Promise.all([
        supabase.from('system_settings').select('*').eq('id', 'global').single(),
        supabase
          .from('announcements')
          .select('*')
          .eq('is_active', true)
          .order('priority', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('events')
          .select('*')
          .eq('status', 'published')
          .order('start_date', { ascending: true }),
        supabase
          .from('recruitment_domains')
          .select('*')
          .order('sort_order', { ascending: true }),
      ]);
      if (settingsRes.error) return sendError(res, 500, safeInternalError(settingsRes.error, 'Failed to load settings.'));
      res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=120');
      const rawPublicSettings = mapSystemSettingsRow(settingsRes.data);
      const anyPaymentOpen = Boolean(
        rawPublicSettings.isShopOpen ||
          rawPublicSettings.isPremiumPassOpen ||
          rawPublicSettings.isPremiumQueueOpen
      );
      const publicSettings = {
        ...rawPublicSettings,
        updatedByEmail: null,
        paymentQrUrl: anyPaymentOpen ? rawPublicSettings.paymentQrUrl : '',
        paymentUpiId: anyPaymentOpen ? rawPublicSettings.paymentUpiId : '',
        paymentUpiName: anyPaymentOpen ? rawPublicSettings.paymentUpiName : '',
      };
      const publicAnnouncements = (annRes.data || []).map((row) => ({
        ...mapAnnouncementRow(row),
        createdByEmail: '',
      }));
      const publicEvents = (eventsRes.data || []).map((row) => ({
        ...mapEventRow(row),
        createdByUid: null,
        createdByEmail: '',
      }));
      const payload = {
        ok: true,
        settings: publicSettings,
        announcements: publicAnnouncements,
        events: publicEvents,
        domains: (domainsRes.data || []).map(mapRecruitmentDomainRow),
      };
      if (!process.env.VITEST) {
        await cacheSet(REDIS_KEYS.PUBLIC_BOOTSTRAP, payload, 20);
      }
      return res.status(200).json(payload);
    }

    if (isAnnouncementResource) {
      const actor = await authenticateRequest(req);
      let q = supabase
        .from('announcements')
        .select('*')
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false });

      if (!actor || (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator')) {
        q = q.eq('is_active', true);
      }
      const { data, error } = await q;
      if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load announcements.'));
      return sendJson(res, 200, { ok: true, announcements: (data || []).map(mapAnnouncementRow) });
    }

    const getActor = await authenticateRequest(req);
    const isPrivileged = Boolean(
      getActor && (getActor.role === 'super_admin' || getActor.role === 'faculty_coordinator')
    );
    const [{ data, error }, { data: annRows }] = await Promise.all([
      supabase.from('system_settings').select('*').eq('id', 'global').single(),
      supabase
        .from('announcements')
        .select('*')
        .eq('is_active', true)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false }),
    ]);
    if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load settings.'));
    const mappedSettings = mapSystemSettingsRow(data);
    const anyPaymentOpen = Boolean(
      mappedSettings.isShopOpen ||
        mappedSettings.isPremiumPassOpen ||
        mappedSettings.isPremiumQueueOpen
    );
    return sendJson(res, 200, {
      ok: true,
      settings: isPrivileged
        ? mappedSettings
        : {
            ...mappedSettings,
            updatedByEmail: null,
            paymentQrUrl: anyPaymentOpen ? mappedSettings.paymentQrUrl : '',
            paymentUpiId: anyPaymentOpen ? mappedSettings.paymentUpiId : '',
            paymentUpiName: anyPaymentOpen ? mappedSettings.paymentUpiName : '',
          },
      announcements: (annRows || []).map((row) => {
        const m = mapAnnouncementRow(row);
        return isPrivileged ? m : { ...m, createdByEmail: '' };
      }),
    });
  }

  const actor = await authenticateRequest(req);
  if (!actor) return sendError(res, 401, 'Authentication required.');
  if (actor.role !== 'super_admin') {
    return sendError(res, 403, 'Forbidden: only super_admin can modify settings or announcements.');
  }

  if (req.method === 'POST') {
    const body = parseJsonBody<Record<string, any>>(req);
    const title = String(body.title || '').trim();
    if (title.length < 3 || title.length > 160) {
      return sendError(res, 400, 'Announcement title must be between 3 and 160 characters.');
    }
    const ctaTarget = VALID_TARGETS.includes(String(body.ctaTarget || 'events'))
      ? String(body.ctaTarget)
      : 'events';

    const { data, error } = await supabase
      .from('announcements')
      .insert({
        title,
        body: String(body.body || '').trim(),
        badge: String(body.badge || 'Announcement').trim().slice(0, 32),
        cta_label: String(body.ctaLabel || 'Explore').trim().slice(0, 40),
        cta_target: ctaTarget,
        is_active: body.isActive !== false,
        priority: Number.isFinite(Number(body.priority)) ? Number(body.priority) : 1,
        expires_at: body.expiresAt || null,
        created_by_email: actor.email,
      })
      .select('*')
      .single();

    if (error) return sendError(res, 500, safeInternalError(error, 'Could not create announcement.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'CREATE_ANNOUNCEMENT',
      targetModule: 'announcements',
      targetEntityId: data.id,
      details: { title: data.title, isActive: data.is_active },
    });

    await cacheDel(REDIS_KEYS.PUBLIC_BOOTSTRAP);
    return sendJson(res, 201, { ok: true, announcement: mapAnnouncementRow(data) });
  }

  if (req.method === 'PATCH') {
    const body = parseJsonBody<Record<string, any>>(req);

    if (isAnnouncementResource || body.resource === 'announcement') {
      const id = String(body.id || '').trim();
      if (!id) return sendError(res, 400, 'Announcement id is required.');

      const updates: Record<string, unknown> = {};
      if (typeof body.title === 'string') {
        if (body.title.trim().length < 3 || body.title.trim().length > 160) {
          return sendError(res, 400, 'Title must be 3-160 characters.');
        }
        updates.title = body.title.trim();
      }
      if (typeof body.body === 'string') updates.body = body.body.trim();
      if (typeof body.badge === 'string') updates.badge = body.badge.trim().slice(0, 32);
      if (typeof body.ctaLabel === 'string') updates.cta_label = body.ctaLabel.trim().slice(0, 40);
      if (typeof body.ctaTarget === 'string' && VALID_TARGETS.includes(body.ctaTarget)) {
        updates.cta_target = body.ctaTarget;
      }
      if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;
      if (body.priority !== undefined) updates.priority = Number(body.priority) || 1;
      if (body.expiresAt !== undefined) updates.expires_at = body.expiresAt || null;

      const { data, error } = await supabase
        .from('announcements')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();
      if (error) return sendError(res, 500, safeInternalError(error, 'Could not update announcement.'));

      await writeAuditLog({
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: actor.role,
        actionType: 'UPDATE_ANNOUNCEMENT',
        targetModule: 'announcements',
        targetEntityId: id,
        details: updates,
      });

      await cacheDel(REDIS_KEYS.PUBLIC_BOOTSTRAP);
      return sendJson(res, 200, { ok: true, announcement: mapAnnouncementRow(data) });
    }

    if (body.contactEmail && !isValidEmail(String(body.contactEmail))) {
      return sendError(res, 400, 'Invalid contact email.');
    }

    const { data: current, error: readErr } = await supabase
      .from('system_settings')
      .select('*')
      .eq('id', 'global')
      .single();
    if (readErr || !current) return sendError(res, 500, safeInternalError(readErr, 'Settings missing.'));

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
    if (typeof body.paymentQrUrl === 'string') {
      const qr = body.paymentQrUrl.trim();
      if (qr && !isSafeHttpUrl(qr)) return sendError(res, 400, 'paymentQrUrl must be a valid HTTPS URL.');
      updates.payment_qr_url = qr;
    }
    if (typeof body.paymentUpiId === 'string') {
      updates.payment_upi_id = body.paymentUpiId.trim();
    }
    if (typeof body.paymentUpiName === 'string') {
      updates.payment_upi_name = body.paymentUpiName.trim();
    }
    if (typeof body.sponsorDeckUrl === 'string') {
      const deck = body.sponsorDeckUrl.trim();
      if (deck && !isSafeHttpUrl(deck)) return sendError(res, 400, 'sponsorDeckUrl must be a valid HTTPS URL.');
      updates.sponsor_deck_url = deck;
    }
    if (typeof body.premiumPassPrice === 'number') {
      const price = Number(body.premiumPassPrice);
      if (!Number.isInteger(price) || price < 0 || price > 10000) {
        return sendError(res, 400, 'premiumPassPrice must be an integer between 0 and 10000.');
      }
      updates.premium_pass_price = price;
    }
    if (typeof body.isPremiumPassOpen === 'boolean') {
      updates.is_premium_pass_open = body.isPremiumPassOpen;
    }
    if (typeof body.isFreePassOpen === 'boolean') {
      updates.is_free_pass_open = body.isFreePassOpen;
    }
    if (typeof body.isPremiumQueueOpen === 'boolean') {
      updates.is_premium_queue_open = body.isPremiumQueueOpen;
    }
    if (typeof body.isShopOpen === 'boolean') {
      updates.is_shop_open = body.isShopOpen;
    }

    const { data: updated, error: updErr } = await supabase
      .from('system_settings')
      .update(updates)
      .eq('id', 'global')
      .eq('version', current.version)
      .select('*')
      .single();

    if (updErr) return sendError(res, 409, 'Settings could not be updated. Refresh and retry.');

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'UPDATE_SYSTEM_SETTINGS',
      targetModule: 'system_settings',
      targetEntityId: 'global',
      details: updates,
    });

    await cacheDel(REDIS_KEYS.PUBLIC_BOOTSTRAP);
    return sendJson(res, 200, { ok: true, settings: mapSystemSettingsRow(updated) });
  }

  if (req.method === 'DELETE') {
    const id = String(req.query.id || parseJsonBody<Record<string, any>>(req).id || '').trim();
    if (!id) return sendError(res, 400, 'Announcement id is required.');

    const { data: existing } = await supabase
      .from('announcements')
      .select('title')
      .eq('id', id)
      .maybeSingle();

    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not delete announcement.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'DELETE_ANNOUNCEMENT',
      targetModule: 'announcements',
      targetEntityId: id,
      details: existing || {},
    });

    await cacheDel(REDIS_KEYS.PUBLIC_BOOTSTRAP);
    return sendJson(res, 200, { ok: true, deleted: true });
  }

  return sendError(res, 405, 'Method not allowed.');
}
