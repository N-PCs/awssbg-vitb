import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, safeInternalError, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import {
  mapAnnouncementRow,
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
    if (action === 'dashboard') {
      const [
        eventsRes,
        regsRes,
        appsRes,
        finRes,
        sponsorsRes,
        contactRes,
        annRes,
        rolesRes,
        logsRes,
      ] = await Promise.all([
        supabase.from('events').select('*').order('start_date', { ascending: true }),
        supabase.from('registrations').select('*').order('created_at', { ascending: false }),
        supabase.from('applications').select('*').order('created_at', { ascending: false }),
        supabase
          .from('finance_transactions')
          .select('*')
          .order('transaction_date', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('sponsor_inquiries').select('*').order('created_at', { ascending: false }),
        supabase.from('contact_messages').select('*').order('created_at', { ascending: false }),
        supabase
          .from('announcements')
          .select('*')
          .order('priority', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('user_roles').select('*').order('created_at', { ascending: true }),
        supabase.from('activity_logs').select('*').order('timestamp', { ascending: false }).limit(500),
      ]);

      const events = (eventsRes.data || []).map(mapEventRow);
      const registrations = (regsRes.data || []).map(mapRegistrationRow);
      const applications = (appsRes.data || []).map(mapApplicationRow);
      const transactions = (finRes.data || []).map(mapFinanceRow);
      const sponsors = (sponsorsRes.data || []).map(mapSponsorRow);
      const contacts = (contactRes.data || []).map(mapContactRow);
      const announcements = (annRes.data || []).map(mapAnnouncementRow);
      const roles = (rolesRes.data || []).map(mapUserRoleRow);
      const auditLogs = (logsRes.data || []).map(mapAuditRow);

      // Compute finance sheets & summary identically to /api/finance
      const sheetMap = new Map<
        string,
        { sheetId: string; sheetName: string; eventId: string | null; totalIncome: number; totalExpense: number; netBalance: number; count: number }
      >();
      sheetMap.set('general', {
        sheetId: 'general',
        sheetName: 'General Club Treasury',
        eventId: null,
        totalIncome: 0,
        totalExpense: 0,
        netBalance: 0,
        count: 0,
      });
      for (const ev of events) {
        sheetMap.set(ev.id, {
          sheetId: ev.id,
          sheetName: ev.title,
          eventId: ev.id,
          totalIncome: 0,
          totalExpense: 0,
          netBalance: 0,
          count: 0,
        });
      }
      let overallIncome = 0;
      let overallExpense = 0;
      for (const tx of transactions) {
        if (!sheetMap.has(tx.sheetId)) {
          sheetMap.set(tx.sheetId, {
            sheetId: tx.sheetId,
            sheetName: tx.sheetName || 'Historical Event Sheet',
            eventId: tx.eventId,
            totalIncome: 0,
            totalExpense: 0,
            netBalance: 0,
            count: 0,
          });
        }
        const s = sheetMap.get(tx.sheetId)!;
        if (tx.type === 'income') {
          s.totalIncome += tx.amount;
          overallIncome += tx.amount;
        } else {
          s.totalExpense += tx.amount;
          overallExpense += tx.amount;
        }
        s.netBalance = s.totalIncome - s.totalExpense;
        s.count += 1;
      }

      let hostellers = 0;
      let dayScholars = 0;
      let teamRegistrations = 0;
      let individualRegistrations = 0;
      let checkedInCount = 0;
      for (const r of registrations) {
        if (r.registrationStatus === 'cancelled' || r.registrationStatus === 'revoked') continue;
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

      return sendJson(res, 200, {
        ok: true,
        dashboard: {
          events,
          registrations,
          applications,
          finance: {
            transactions,
            sheets: Array.from(sheetMap.values()),
            summary: {
              totalIncome: overallIncome,
              totalExpense: overallExpense,
              netBalance: overallIncome - overallExpense,
            },
          },
          sponsors,
          contacts,
          announcements,
          roles,
          auditLogs,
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
              totalIncome: overallIncome,
              totalExpense: overallExpense,
              netBalance: overallIncome - overallExpense,
              transactionCount: transactions.length,
            },
            sponsors: {
              total: sponsors.length,
              confirmed: sponsors.filter((s) => s.status === 'confirmed').length,
              negotiating: sponsors.filter((s) => s.status === 'negotiating').length,
            },
            activeRoleHolders: roles.filter((r) => r.isActive).length,
          },
        },
      });
    }

    if (action === 'audit') {
      const { data, error } = await supabase
        .from('activity_logs')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(500);
      if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load audit logs.'));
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
          payment_qr_url: s.paymentQrUrl || '',
          payment_upi_id: s.paymentUpiId || '',
          payment_upi_name: s.paymentUpiName || 'AWS SBG VIT Bhopal',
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
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not delete audit log entry.'));
    return sendJson(res, 200, { ok: true, deleted: true });
  }

  return sendError(res, 405, 'Method not allowed.');
}
