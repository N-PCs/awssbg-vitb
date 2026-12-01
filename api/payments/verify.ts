import type { VercelRequest, VercelResponse } from '@vercel/node';
import { parseJsonBody, sendError, sendJson, setCorsHeaders } from '../_lib/http.js';
import { mapRegistrationRow } from '../_lib/mappers.js';
import { fetchGatewayPayment, isRazorpayConfigured, verifyCheckoutSignature } from '../_lib/razorpay.js';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;
  if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed.');

  const body = parseJsonBody<{
    registrationId?: string;
    orderId?: string;
    paymentId?: string;
    signature?: string;
    sandboxConfirm?: boolean;
  }>(req);

  const registrationId = String(body.registrationId || '').trim();
  const orderId = String(body.orderId || '').trim();
  const paymentId = String(body.paymentId || '').trim();
  const signature = String(body.signature || '').trim();

  if (!registrationId || !orderId || !paymentId) {
    return sendError(res, 400, 'registrationId, orderId, and paymentId are required.');
  }

  const supabase = getSupabaseAdmin();
  const { data: reg, error: regErr } = await supabase
    .from('registrations')
    .select('*')
    .eq('id', registrationId)
    .single();
  if (regErr || !reg) return sendError(res, 404, 'Registration not found.');

  if (reg.gateway_order_id !== orderId) {
    return sendError(res, 400, 'Order ID does not match registration record.');
  }

  if (isRazorpayConfigured()) {
    const validSig = verifyCheckoutSignature({
      orderId,
      paymentId,
      signature,
      secret: process.env.RAZORPAY_KEY_SECRET!,
    });
    if (!validSig) {
      return sendError(res, 400, 'Invalid payment signature.');
    }

    const gwPayment = await fetchGatewayPayment(paymentId);
    const expectedPaise = Number(reg.amount_inr) * 100;
    if (
      gwPayment.order_id !== orderId ||
      gwPayment.amount !== expectedPaise ||
      gwPayment.currency !== 'INR' ||
      !['captured', 'authorized'].includes(gwPayment.status)
    ) {
      return sendError(res, 400, 'Payment details failed gateway amount/order verification.');
    }
  } else if (!orderId.startsWith('order_sim_') || !body.sandboxConfirm) {
    return sendError(res, 400, 'Live payment gateway is not configured and sandboxConfirm was not provided.');
  }

  const { data: confirmed, error: rpcErr } = await supabase.rpc('rpc_confirm_paid_registration', {
    p_registration_id: registrationId,
    p_gateway_order_id: orderId,
    p_gateway_payment_id: paymentId,
    p_gateway_signature: signature || 'sandbox_verified',
    p_source: 'checkout_verify',
  });

  if (rpcErr) return sendError(res, 400, rpcErr.message);

  return sendJson(res, 200, {
    ok: true,
    alreadyConfirmed: Boolean(confirmed.alreadyConfirmed),
    registration: mapRegistrationRow(confirmed.registration),
  });
}
