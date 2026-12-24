import crypto from 'node:crypto';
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
import { mapShopOrderRow } from './_lib/mappers.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import {
  MAX_TOTAL_ORDER_QTY,
  calculateShopAvailability,
  calculateShopOrder,
  findStockLimitViolation,
  getShopItemLimit,
  type ShopOrderSelection,
} from '../src/shared/shopCatalog.js';
import type { ShopOrderStatus } from '../src/shared/types.js';
import { isValidCloudinaryProofUrl } from '../src/shared/validators.js';

const VALID_STATUSES: readonly ShopOrderStatus[] = [
  'pending',
  'confirmed',
  'collected',
  'cancelled',
] as const;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function makeOrderCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `AWSSBG-SHOP-${suffix}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;
  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    if (!checkRateLimit(req, res, 'shop_get', 120, 60_000)) return;
    const availabilityOnly = String(req.query.availability || '') === '1';
    if (availabilityOnly) {
      res.setHeader('Cache-Control', 'no-store');
      const { data, error } = await supabase
        .from('shop_orders')
        .select('status, items, item_id, quantity')
        .neq('status', 'cancelled');
      if (error) return sendError(res, 500, safeInternalError(error));
      return sendJson(res, 200, {
        ok: true,
        availability: calculateShopAvailability(data || []),
      });
    }

    const mine = String(req.query.mine || '') === '1';

    if (mine) {
      const student = await authenticateStudentRequest(req);
      if (!student.ok) return sendError(res, student.status, student.error);

      const { data, error } = await supabase
        .from('shop_orders')
        .select('*')
        .eq('email', student.email.toLowerCase())
        .order('created_at', { ascending: false });
      if (error) return sendError(res, 500, safeInternalError(error));
      return sendJson(res, 200, { ok: true, orders: (data || []).map(mapShopOrderRow) });
    }

    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin' && actor.role !== 'faculty_coordinator') {
      return sendError(res, 403, 'Forbidden: shop orders require super_admin or faculty_coordinator.');
    }

    const { data, error } = await supabase
      .from('shop_orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return sendError(res, 500, safeInternalError(error));
    return sendJson(res, 200, { ok: true, orders: (data || []).map(mapShopOrderRow) });
  }

  if (req.method === 'POST') {
    if (!checkRateLimit(req, res, 'shop_order_ip', 120, 60_000)) return;

    const student = await authenticateStudentRequest(req);
    if (!student.ok) return sendError(res, student.status, student.error);
    if (!checkRateLimit(req, res, 'shop_order_student', 10, 60_000, student.email)) return;

    // Enforce admin shop ON/OFF toggle server-side
    const { data: settingsRow, error: settingsErr } = await supabase
      .from('system_settings')
      .select('is_shop_open')
      .eq('id', 'global')
      .maybeSingle();
    if (settingsErr) return sendError(res, 500, safeInternalError(settingsErr));
    if (!settingsRow?.is_shop_open) {
      return sendError(res, 403, 'SHOP_CLOSED: Merchandise ordering opens on Event Day.');
    }

    const body = parseJsonBody<Record<string, any>>(req);
    const fullName = String(body.fullName || '').trim();
    const regNumber = String(body.regNumber || '').trim().toUpperCase();
    const transactionRef = String(body.transactionRef || '').trim().toUpperCase().slice(0, 80);
    const paymentProofUrl = String(body.paymentProofUrl || '').trim().slice(0, 500);
    const paymentProofPublicId = String(body.paymentProofPublicId || '').trim().slice(0, 200);

    // Accept structured items [{ itemId, quantity }] or legacy itemIds / itemId
    let selections: ShopOrderSelection[] = [];
    if (Array.isArray(body.items) && body.items.length > 0) {
      selections = body.items.map((entry: any) => ({
        itemId: String(entry?.itemId || entry?.id || '').trim(),
        quantity: Number(entry?.quantity ?? 1),
      }));
    } else if (Array.isArray(body.itemIds)) {
      selections = body.itemIds.map((x: unknown) => ({
        itemId: String(x || '').trim(),
        quantity: 1,
      }));
    } else if (body.itemId) {
      selections = [{ itemId: String(body.itemId).trim(), quantity: Number(body.quantity ?? 1) }];
    }

    if (fullName.length < 2 || fullName.length > 100) {
      return sendError(res, 400, 'Please enter your full name (2-100 characters).');
    }
    if (!/^[A-Z0-9]{6,20}$/.test(regNumber)) {
      return sendError(res, 400, 'Please enter a valid registration number (e.g., 24BCE10303).');
    }

    // Recompute authoritative prices & totals strictly server-side from catalog
    const orderCalc = calculateShopOrder(selections);
    if (orderCalc.invalidItemIds.length > 0) {
      return sendError(
        res,
        400,
        `Invalid or unavailable merchandise item(s): ${orderCalc.invalidItemIds.join(', ')}.`
      );
    }
    if (orderCalc.lines.length === 0) {
      return sendError(res, 400, 'Please select at least one valid merchandise item.');
    }
    if (orderCalc.totalQuantity > MAX_TOTAL_ORDER_QTY) {
      return sendError(
        res,
        400,
        `Maximum ${MAX_TOTAL_ORDER_QTY} total items per order.`
      );
    }

    const cleanUtrNoSpaces = transactionRef.replace(/\s+/g, '');
    if (!cleanUtrNoSpaces || cleanUtrNoSpaces.length < 6) {
      return sendError(res, 400, 'Please enter a valid UPI Transaction ID / UTR.');
    }
    if (!isValidCloudinaryProofUrl(paymentProofUrl)) {
      return sendError(
        res,
        400,
        'Please upload your payment screenshot before submitting.'
      );
    }

    // Reject duplicate UTR reuse on active orders
    const { data: existingUtr, error: utrErr } = await supabase
      .from('shop_orders')
      .select('id')
      .eq('transaction_ref', transactionRef)
      .neq('status', 'cancelled')
      .limit(1)
      .maybeSingle();
    if (utrErr) return sendError(res, 500, safeInternalError(utrErr));
    if (existingUtr) {
      return sendError(
        res,
        409,
        'This UPI Transaction ID / UTR has already been submitted. Contact the organizing team if this is an error.'
      );
    }

    // Enforce per-item stock limits (combo: 5, desk mat: 10, new keychain: 10)
    const hasLimitedItems = orderCalc.lines.some((l) => getShopItemLimit(l.itemId) !== null);
    let preOrderOrders: Array<Record<string, any>> | null = null;
    if (hasLimitedItems) {
      const { data: activeOrders, error: stockErr } = await supabase
        .from('shop_orders')
        .select('status, items, item_id, quantity')
        .neq('status', 'cancelled');
      if (stockErr) return sendError(res, 500, safeInternalError(stockErr));
      preOrderOrders = activeOrders || [];
      const currentAvailability = calculateShopAvailability(preOrderOrders);
      const violation = findStockLimitViolation(orderCalc.lines, currentAvailability);
      if (violation) {
        return sendError(res, 409, violation);
      }
    }

    const orderCode = makeOrderCode();
    const singleLine = orderCalc.lines.length === 1 ? orderCalc.lines[0] : null;

    const { data, error } = await supabase
      .from('shop_orders')
      .insert({
        order_code: orderCode,
        full_name: fullName,
        email: student.email.toLowerCase(),
        reg_number: regNumber,
        item_id: orderCalc.lines.map((l) => l.itemId).join(','),
        item_name: orderCalc.formattedSummary,
        items: orderCalc.lines,
        quantity: orderCalc.totalQuantity,
        size: '',
        unit_price_inr: singleLine ? singleLine.unitPriceInr : 0,
        total_inr: orderCalc.totalInr,
        transaction_ref: transactionRef,
        payment_proof_url: paymentProofUrl,
        payment_proof_public_id: paymentProofPublicId,
        status: 'pending',
        notes: '',
      })
      .select('*')
      .single();
    if (error) {
      const msg = String(error.message || '');
      if (msg.includes('SOLD_OUT:') || msg.includes('STOCK_LIMIT:')) {
        return sendError(res, 409, msg.replace(/^.*?(SOLD_OUT:|STOCK_LIMIT:)/, '$1').trim());
      }
      return sendError(res, 500, safeInternalError(error, 'Could not submit order.'));
    }

    const updatedAvailability = preOrderOrders
      ? calculateShopAvailability([...preOrderOrders, data])
      : undefined;

    return sendJson(res, 201, {
      ok: true,
      order: mapShopOrderRow(data),
      ...(updatedAvailability ? { availability: updatedAvailability } : {}),
    });
  }

  if (req.method === 'PATCH') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can update shop orders.');
    }

    const body = parseJsonBody<Record<string, any>>(req);
    const id = String(body.id || '').trim();
    if (!UUID_RE.test(id)) return sendError(res, 400, 'Valid order id is required.');

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (typeof body.status === 'string') {
      if (!VALID_STATUSES.includes(body.status as ShopOrderStatus)) {
        return sendError(res, 400, 'Invalid shop order status.');
      }
      updates.status = body.status;
    }
    if (typeof body.notes === 'string') {
      updates.notes = body.notes.trim().slice(0, 500);
    }

    // Prevent restoring a cancelled order if it would exceed stock limits
    if (typeof updates.status === 'string' && updates.status !== 'cancelled') {
      const { data: existingOrder, error: readErr } = await supabase
        .from('shop_orders')
        .select('id, status, items, item_id, quantity')
        .eq('id', id)
        .maybeSingle();
      if (readErr) return sendError(res, 500, safeInternalError(readErr, 'Could not load shop order.'));
      if (!existingOrder) return sendError(res, 404, 'Shop order not found.');

      if (existingOrder.status === 'cancelled') {
        const orderLines = calculateShopOrder(
          Array.isArray(existingOrder.items) && existingOrder.items.length > 0
            ? existingOrder.items.map((entry: any) => ({
                itemId: String(entry?.itemId || entry?.item_id || ''),
                quantity: Number(entry?.quantity ?? 1),
              }))
            : String(existingOrder.item_id || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .map((itemId, _idx, arr) => ({
                  itemId,
                  quantity: arr.length === 1 ? Math.max(1, Number(existingOrder.quantity || 1)) : 1,
                }))
        ).lines;
        if (orderLines.some((l) => getShopItemLimit(l.itemId) !== null)) {
          const { data: activeOrders, error: stockErr } = await supabase
            .from('shop_orders')
            .select('id, status, items, item_id, quantity')
            .neq('status', 'cancelled')
            .neq('id', id);
          if (stockErr) return sendError(res, 500, safeInternalError(stockErr));
          const violation = findStockLimitViolation(
            orderLines,
            calculateShopAvailability(activeOrders || [])
          );
          if (violation) return sendError(res, 409, violation);
        }
      }
    }

    const { data, error } = await supabase
      .from('shop_orders')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error) {
      const msg = String(error.message || '');
      if (msg.includes('SOLD_OUT:') || msg.includes('STOCK_LIMIT:')) {
        return sendError(res, 409, msg.replace(/^.*?(SOLD_OUT:|STOCK_LIMIT:)/, '$1').trim());
      }
      return sendError(res, 500, safeInternalError(error, 'Could not update shop order.'));
    }

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'UPDATE_SHOP_ORDER',
      targetModule: 'shop',
      targetEntityId: id,
      details: { orderCode: data.order_code, ...updates },
    });

    return sendJson(res, 200, { ok: true, order: mapShopOrderRow(data) });
  }

  if (req.method === 'DELETE') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can delete shop orders.');
    }
    const id = String(req.query.id || parseJsonBody<Record<string, any>>(req).id || '').trim();
    if (!UUID_RE.test(id)) return sendError(res, 400, 'Valid order id is required.');

    const { error } = await supabase.from('shop_orders').delete().eq('id', id);
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not delete shop order.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'DELETE_SHOP_ORDER',
      targetModule: 'shop',
      targetEntityId: id,
      details: {},
    });

    return sendJson(res, 200, { ok: true, deleted: true, id });
  }

  return sendError(res, 405, 'Method not allowed.');
}
