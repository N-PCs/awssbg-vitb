import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, safeInternalError, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { mapFinanceRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import type { FinancePaymentMode, FinanceType } from '../src/shared/types.js';
import { replaceLegacyCommunityDayCopy, validateFinanceTransactionInput } from '../src/shared/validators.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const actor = await authenticateRequest(req);
  if (!actor) return sendError(res, 401, 'Authentication required.');

  // Strictly super_admin and faculty_coordinator only
  if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
    return sendError(res, 403, 'Forbidden: finance module is strictly restricted.');
  }

  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    const [{ data: txRows, error: txErr }, { data: eventRows }] = await Promise.all([
      supabase
        .from('finance_transactions')
        .select('*')
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false }),
      supabase.from('events').select('id, title, status').order('start_date', { ascending: false }),
    ]);

    if (txErr) return sendError(res, 500, safeInternalError(txErr, 'Failed to load finance ledger.'));

    const transactions = (txRows || []).map(mapFinanceRow);

    // Derive sheets dynamically from General Treasury + Events + historical orphaned sheets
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

    for (const ev of eventRows || []) {
      sheetMap.set(ev.id, {
        sheetId: ev.id,
        sheetName: replaceLegacyCommunityDayCopy(ev.title ?? ''),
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

    return sendJson(res, 200, {
      ok: true,
      transactions,
      sheets: Array.from(sheetMap.values()),
      summary: {
        totalIncome: overallIncome,
        totalExpense: overallExpense,
        netBalance: overallIncome - overallExpense,
      },
    });
  }

  if (actor.role !== 'super_admin') {
    return sendError(res, 403, 'Forbidden: faculty_coordinator has read-only access to finance.');
  }

  if (req.method === 'POST') {
    const body = parseJsonBody<Record<string, any>>(req);

    if (body.action === 'invoice_upload_url') {
      const filename = String(body.fileName || 'invoice.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
      const mime = String(body.mimeType || 'application/pdf');
      const size = Number(body.fileSize || 0);
      if (size <= 0 || size > 5 * 1024 * 1024) {
        return sendError(res, 400, 'Invoice attachment must be under 5 MB.');
      }
      const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
      if (!allowed.includes(mime)) {
        return sendError(res, 400, 'Invoice must be PDF, PNG, JPEG, or WEBP.');
      }
      const objectPath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${filename}`;
      const { data: signed, error: signErr } = await supabase.storage
        .from('invoices')
        .createSignedUploadUrl(objectPath);
      if (signErr) return sendError(res, 500, safeInternalError(signErr, 'Failed to create upload URL.'));
      return sendJson(res, 200, { ok: true, path: objectPath, signedUrl: signed.signedUrl, token: signed.token });
    }

    const inputErr = validateFinanceTransactionInput({
      type: body.type as FinanceType,
      amount: Number(body.amount),
      category: String(body.category || ''),
      paymentMode: body.paymentMode as FinancePaymentMode,
      transactionDate: String(body.transactionDate || ''),
      description: String(body.description || ''),
    });
    if (inputErr) return sendError(res, 400, inputErr);

    const sheetId = String(body.sheetId || 'general').trim() || 'general';
    let sheetName = 'General Club Treasury';
    let eventId: string | null = null;

    if (sheetId !== 'general') {
      const { data: ev } = await supabase
        .from('events')
        .select('id, title')
        .eq('id', sheetId)
        .maybeSingle();
      if (ev) {
        eventId = ev.id;
        sheetName = ev.title;
      } else if (body.sheetName) {
        sheetName = String(body.sheetName).trim();
      }
    }

    const { data: inserted, error } = await supabase
      .from('finance_transactions')
      .insert({
        sheet_id: sheetId,
        sheet_name: sheetName,
        event_id: eventId,
        type: body.type,
        amount: Number(body.amount),
        category: String(body.category),
        payment_mode: body.paymentMode,
        transaction_ref: String(body.transactionRef || '').trim(),
        transaction_date: String(body.transactionDate).slice(0, 10),
        description: String(body.description).trim(),
        added_by_email: actor.email,
        attachment_url: String(body.attachmentUrl || '').trim(),
        attachment_path: String(body.attachmentPath || '').trim(),
        sponsor_inquiry_id: body.sponsorInquiryId ? String(body.sponsorInquiryId) : null,
      })
      .select('*')
      .single();

    if (error) return sendError(res, 500, safeInternalError(error, 'Could not add transaction.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'ADD_FINANCE_TRANSACTION',
      targetModule: 'finance',
      targetEntityId: inserted.id,
      details: {
        sheetName,
        type: inserted.type,
        amount: inserted.amount,
        category: inserted.category,
      },
    });

    return sendJson(res, 201, { ok: true, transaction: mapFinanceRow(inserted) });
  }

  // Updates are strictly disabled (append-only model)
  if (req.method === 'PATCH' || req.method === 'PUT') {
    return sendError(
      res,
      405,
      'Finance ledger is append-only. Delete the incorrect entry and re-add instead.'
    );
  }

  if (req.method === 'DELETE') {
    const txId = String(req.query.id || parseJsonBody<Record<string, any>>(req).id || '').trim();
    if (!txId) return sendError(res, 400, 'Transaction id is required.');

    const { data: existing } = await supabase
      .from('finance_transactions')
      .select('*')
      .eq('id', txId)
      .maybeSingle();
    if (!existing) return sendError(res, 404, 'Transaction not found.');

    const { error } = await supabase.from('finance_transactions').delete().eq('id', txId);
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not delete transaction.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'DELETE_FINANCE_TRANSACTION',
      targetModule: 'finance',
      targetEntityId: txId,
      details: {
        sheetName: existing.sheet_name,
        type: existing.type,
        amount: existing.amount,
        category: existing.category,
        description: existing.description,
      },
    });

    return sendJson(res, 200, { ok: true, deleted: true });
  }

  return sendError(res, 405, 'Method not allowed.');
}
