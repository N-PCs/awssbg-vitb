import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import {
  mapApplicationRow,
  mapAuditRow,
  mapContactRow,
  mapEventRow,
  mapFinanceRow,
  mapRecruitmentDomainRow,
  mapRegistrationRow,
  mapSponsorRow,
  mapSystemSettingsRow,
  mapUserRoleRow,
} from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const actor = await authenticateRequest(req);
  if (!actor) return sendError(res, 401, 'Authentication required.');

  if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
    return sendError(res, 403, 'Forbidden: restricted to super_admin and faculty_coordinator.');
  }

  const supabase = getSupabaseAdmin();
  const action = String(req.query.action || 'audit');

  if (req.method === 'GET') {
    if (action === 'audit') {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(500);
      if (error) return sendError(res, 500, error.message);
      return sendJson(res, 200, { ok: true, logs: (data || []).map(mapAuditRow) });
    }

    if (action === 'oversight') {
      const [eventsRes, regsRes, appsRes, finRes, sponsorsRes, rolesRes] = await Promise.all([
        supabase.from('events').select('*'),
        supabase.from('registrations').select('*'),
        supabase.from('applications').select('*'),
        supabase.from('finance_transactions').select('*'),
        supabase.from('sponsor_inquiries').select('*'),
        supabase.from('user_roles').select('*'),
      ]);

      const events = (eventsRes.data || []).map(mapEventRow);
      const registrations = (regsRes.data || []).map(mapRegistrationRow);
      const applications = (appsRes.data || []).map(mapApplicationRow);
      const finance = (finRes.data || []).map(mapFinanceRow);
      const sponsors = (sponsorsRes.data || []).map(mapSponsorRow);
      const roles = (rolesRes.data || []).map(mapUserRoleRow);

      let hostellers = 0;
      let dayScholars = 0;
      let teamRegistrations = 0;
      let individualRegistrations = 0;
      let checkedInCount = 0;

      for (const r of registrations) {
        if (r.registrationStatus === 'cancelled') continue;
        if (r.registrationMode === 'team') teamRegistrations += 1;
        else individualRegistrations += 1;
        if (r.checkedIn) checkedInCount += 1;
        if (r.residenceType === 'Hosteller') hostellers += 1;
        else dayScholars += 1;
        for (const mate of r.teammates) {
          if (mate.residenceType === 'Hosteller') hostellers += 1;
          else dayScholars += 1;
        }
      }

      const income = finance.filter((f) => f.type === 'income').reduce((a, b) => a + b.amount, 0);
      const expense = finance.filter((f) => f.type === 'expense').reduce((a, b) => a + b.amount, 0);

      return sendJson(res, 200, {
        ok: true,
        oversight: {
          events: {
            total: events.length,
            published: events.filter((e) => e.status === 'published').length,
            draft: events.filter((e) => e.status === 'draft').length,
            archived: events.filter((e) => e.status === 'archived').length,
          },
          registrations: {
            total: registrations.length,
            confirmed: registrations.filter((r) => r.registrationStatus === 'confirmed').length,
            waitlisted: registrations.filter((r) => r.registrationStatus === 'waitlisted').length,
            teamCount: teamRegistrations,
            individualCount: individualRegistrations,
            hostellers,
            dayScholars,
            checkedInCount,
          },
          recruitment: {
            total: applications.length,
            applied: applications.filter((a) => a.status === 'applied').length,
            shortlisted: applications.filter((a) => a.status === 'shortlisted').length,
            interview: applications.filter((a) => a.status === 'interview').length,
            selected: applications.filter((a) => a.status === 'selected').length,
            rejected: applications.filter((a) => a.status === 'rejected').length,
          },
          finance: {
            totalIncome: income,
            totalExpense: expense,
            netBalance: income - expense,
            transactionCount: finance.length,
          },
          sponsors: {
            total: sponsors.length,
            confirmed: sponsors.filter((s) => s.status === 'confirmed').length,
            negotiating: sponsors.filter((s) => s.status === 'negotiating').length,
          },
          activeRoleHolders: roles.filter((r) => r.isActive).length,
        },
      });
    }

    if (action === 'backup') {
      if (actor.role !== 'super_admin') {
        return sendError(res, 403, 'Forbidden: full backup export is restricted to super_admin.');
      }

      const [
        settingsRes,
        rolesRes,
        eventsRes,
        regsRes,
        domainsRes,
        appsRes,
        finRes,
        sponsorsRes,
        contactRes,
        logsRes,
      ] = await Promise.all([
        supabase.from('system_settings').select('*'),
        supabase.from('user_roles').select('*'),
        supabase.from('events').select('*'),
        supabase.from('registrations').select('*'),
        supabase.from('recruitment_domains').select('*'),
        supabase.from('applications').select('*'),
        supabase.from('finance_transactions').select('*'),
        supabase.from('sponsor_inquiries').select('*'),
        supabase.from('contact_messages').select('*'),
        supabase.from('activity_logs').select('*').order('timestamp', { ascending: false }),
      ]);

      await writeAuditLog({
        actorEmail: actor.email,
        actorName: actor.name,
        actorRole: actor.role,
        actionType: 'EXPORT_BACKUP_SNAPSHOT',
        targetModule: 'backup',
        targetEntityId: 'snapshot',
        details: { exportedAt: new Date().toISOString() },
      });

      return sendJson(res, 200, {
        ok: true,
        snapshot: {
          schemaVersion: '1.0.0',
          exportedAt: new Date().toISOString(),
          exportedBy: actor.email,
          collections: {
            systemSettings: (settingsRes.data || []).map(mapSystemSettingsRow),
            userRoles: (rolesRes.data || []).map(mapUserRoleRow),
            events: (eventsRes.data || []).map(mapEventRow),
            registrations: (regsRes.data || []).map(mapRegistrationRow),
            recruitmentDomains: (domainsRes.data || []).map(mapRecruitmentDomainRow),
            applications: (appsRes.data || []).map(mapApplicationRow),
            financeTransactions: (finRes.data || []).map(mapFinanceRow),
            sponsorInquiries: (sponsorsRes.data || []).map(mapSponsorRow),
            contactMessages: (contactRes.data || []).map(mapContactRow),
            activityLogs: (logsRes.data || []).map(mapAuditRow),
          },
        },
      });
    }

    return sendError(res, 400, 'Unknown admin GET action.');
  }

  // Safe Partial Restore (super_admin only)
  if (req.method === 'POST' && action === 'restore') {
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: restore is restricted to super_admin.');
    }

    const body = parseJsonBody<{ snapshot?: { collections?: Record<string, any[]> } }>(req);
    const collections = body?.snapshot?.collections;
    if (!collections || typeof collections !== 'object') {
      return sendError(res, 400, 'Invalid backup snapshot payload.');
    }

    let restoredSettings = false;
    let insertedFinance = 0;
    let skippedFinance = 0;
    const skippedProtectedCollections = ['events', 'registrations', 'applications', 'userRoles'];

    // 1. Restore system_settings
    if (Array.isArray(collections.systemSettings) && collections.systemSettings.length > 0) {
      const s = collections.systemSettings[0];
      const { error } = await supabase
        .from('system_settings')
        .update({
          organization_name: s.organizationName,
          organization_short: s.organizationShort,
          is_hiring_open: Boolean(s.isHiringOpen),
          hiring_deadline: s.hiringDeadline || null,
          show_announcement: Boolean(s.showAnnouncement),
          announcement_headline: s.announcementHeadline || '',
          announcement_cta_label: s.announcementCtaLabel || 'Explore',
          announcement_cta_target: s.announcementCtaTarget || 'events',
          contact_email: s.contactEmail || 'aws@vitbhopal.ac.in',
          payment_currency: s.paymentCurrency || 'INR',
          sponsor_deck_url: s.sponsorDeckUrl || '',
          updated_by_email: actor.email,
        })
        .eq('id', 'global');
      if (!error) restoredSettings = true;
    }

    // 2. Restore missing finance transactions (skip existing IDs)
    if (Array.isArray(collections.financeTransactions)) {
      const { data: existingIdsRows } = await supabase.from('finance_transactions').select('id');
      const existingIds = new Set((existingIdsRows || []).map((r: any) => r.id));

      for (const tx of collections.financeTransactions) {
        if (!tx.id || existingIds.has(tx.id)) {
          skippedFinance += 1;
          continue;
        }
        const { error } = await supabase.from('finance_transactions').insert({
          id: tx.id,
          sheet_id: tx.sheetId || 'general',
          sheet_name: tx.sheetName || 'General Club Treasury',
          event_id: null,
          type: tx.type,
          amount: tx.amount,
          category: tx.category,
          payment_mode: tx.paymentMode,
          transaction_ref: tx.transactionRef || '',
          transaction_date: tx.transactionDate,
          description: tx.description,
          added_by_email: tx.addedByEmail || actor.email,
          attachment_url: tx.attachmentUrl || '',
          attachment_path: tx.attachmentPath || '',
        });
        if (!error) insertedFinance += 1;
        else skippedFinance += 1;
      }
    }

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'RESTORE_BACKUP_SNAPSHOT',
      targetModule: 'backup',
      targetEntityId: 'snapshot',
      details: {
        restoredSettings,
        insertedFinance,
        skippedFinance,
        skippedProtectedCollections,
      },
    });

    return sendJson(res, 200, {
      ok: true,
      result: {
        restoredSettings,
        insertedFinance,
        skippedFinance,
        skippedProtectedCollections,
      },
    });
  }

  // Delete activity log (super_admin only per SPEC §9)
  if (req.method === 'DELETE' && action === 'audit') {
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can delete audit log entries.');
    }
    const logId = String(req.query.id || '').trim();
    if (!logId) return sendError(res, 400, 'Audit log id is required.');
    const { error } = await supabase.from('activity_logs').delete().eq('id', logId);
    if (error) return sendError(res, 400, error.message);
    return sendJson(res, 200, { ok: true, deleted: true });
  }

  return sendError(res, 405, 'Method not allowed.');
}
