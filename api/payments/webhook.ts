import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readRawBody, sendError, sendJson } from '../_lib/http.js';
import { verifyWebhookSignature } from '../_lib/razorpay.js';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed.');

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!webhookSecret) {
    return sendError(res, 503, 'RAZORPAY_WEBHOOK_SECRET is not configured.');
  }

  const rawBody = await readRawBody(req);
  const sigHeader = String(req.headers['x-razorpay-signature'] || '');
  if (!verifyWebhookSignature(rawBody, sigHeader, webhookSecret)) {
    return sendError(res, 400, 'Invalid webhook HMAC signature.');
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return sendError(res, 400, 'Invalid JSON webhook body.');
  }

  const eventType = String(payload.event || '');
  const paymentEntity = payload?.payload?.payment?.entity;
  const orderEntity = payload?.payload?.order?.entity;
  const orderId = String(paymentEntity?.order_id || orderEntity?.id || '');
  const paymentId = String(paymentEntity?.id || '');

  if (!orderId) {
    return sendJson(res, 200, { ok: true, ignored: true, reason: 'No order_id in payload' });
  }

  const supabase = getSupabaseAdmin();
  const { data: reg, error: findErr } = await supabase
    .from('registrations')
    .select('*')
    .eq('gateway_order_id', orderId)
    .maybeSingle();

  if (findErr || !reg) {
    return sendJson(res, 200, { ok: true, ignored: true, reason: 'Registration not found for order' });
  }

  if (eventType === 'payment.captured' || eventType === 'order.paid') {
    const { data: confirmed, error: rpcErr } = await supabase.rpc('rpc_confirm_paid_registration', {
      p_registration_id: reg.id,
      p_gateway_order_id: orderId,
      p_gateway_payment_id: paymentId || `wh_${orderId}`,
      p_gateway_signature: sigHeader,
      p_source: `webhook:${eventType}`,
    });
    if (rpcErr) return sendError(res, 500, rpcErr.message);
    return sendJson(res, 200, {
      ok: true,
      eventType,
      alreadyConfirmed: Boolean(confirmed?.alreadyConfirmed),
    });
  }

  if (eventType === 'payment.failed') {
    if (reg.payment_status !== 'paid') {
      await supabase
        .from('registrations')
        .update({ payment_status: 'failed', version: Number(reg.version) + 1 })
        .eq('id', reg.id)
        .eq('payment_status', 'pending');
    }
    return sendJson(res, 200, { ok: true, eventType, markedFailed: true });
  }

  return sendJson(res, 200, { ok: true, ignored: true, eventType });
}
