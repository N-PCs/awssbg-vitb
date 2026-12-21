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
import { getShopItemById } from '../src/shared/shopCatalog.js';
import type { ShopOrderStatus } from '../src/shared/types.js';

const VALID_STATUSES: readonly ShopOrderStatus[] = [
  'pending',
  'confirmed',
  'collected',
  'cancelled',
] as const;

function makeOrderCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `AWSSBG-SHOP-${suffix}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;
  const supabase = getSupabaseAdmin();

  if (req.method === 'GET') {
    const mine = String(req.query.mine || '') === '1';

    if (mine) {
      const student = await authenticateStudentRequest(req);
      if (!student.ok) return sendError(res, student.status, student.error);

      const { data, error } = await supabase
        .from('shop_orders')
        .select('*')
        .ilike('email', student.email)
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
    const itemId = String(body.itemId || '').trim();
    const size = String(body.size || '').trim().toUpperCase().slice(0, 12);
    const quantityRaw = Number.parseInt(String(body.quantity ?? '1'), 10);
    const quantity = Number.isFinite(quantityRaw) ? Math.min(10, Math.max(1, quantityRaw)) : 1;

    if (fullName.length < 2 || fullName.length > 100) {
      return sendError(res, 400, 'Please enter your full name (2-100 characters).');
    }
    if (!/^[A-Z0-9]{6,20}$/.test(regNumber)) {
      return sendError(res, 400, 'Please enter a valid registration number (e.g., 24BCE10303).');
    }

    const item = getShopItemById(itemId);
    if (!item) {
      return sendError(res, 400, 'Please select a valid merchandise item.');
    }
    if (item.sizes && item.sizes.length > 0 && !item.sizes.includes(size)) {
      return sendError(res, 400, `Please choose a valid size for ${item.name} (${item.sizes.join(', ')}).`);
    }

    const totalInr = item.priceInr * quantity;
    const orderCode = makeOrderCode();

    const { data, error } = await supabase
      .from('shop_orders')
      .insert({
        order_code: orderCode,
        full_name: fullName,
        email: student.email,
        reg_number: regNumber,
        item_id: item.id,
        item_name: item.name,
        quantity,
        size: item.sizes ? size : '',
        unit_price_inr: item.priceInr,
        total_inr: totalInr,
        status: 'pending',
        notes: '',
      })
      .select('*')
      .single();
    if (error) return sendError(res, 400, error.message);

    return sendJson(res, 201, { ok: true, order: mapShopOrderRow(data) });
  }

  if (req.method === 'PATCH') {
    const actor = await authenticateRequest(req);
    if (!actor) return sendError(res, 401, 'Authentication required.');
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can update shop orders.');
    }

    const body = parseJsonBody<Record<string, any>>(req);
    const id = String(body.id || '').trim();
    if (!id) return sendError(res, 400, 'Order id is required.');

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

    const { data, error } = await supabase
      .from('shop_orders')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error) return sendError(res, 400, error.message);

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
    if (!id) return sendError(res, 400, 'Order id is required.');

    const { error } = await supabase.from('shop_orders').delete().eq('id', id);
    if (error) return sendError(res, 400, error.message);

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
