import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin, isSupabaseConfigured } from './_lib/supabaseAdmin.js';
import { sendJson, setCorsHeaders } from './_lib/http.js';
import { isRazorpayConfigured } from './_lib/razorpay.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabaseReady = isSupabaseConfigured();
  let dbReachable = false;

  if (supabaseReady) {
    try {
      const supabase = getSupabaseAdmin();
      const { error } = await supabase.from('system_settings').select('id').limit(1);
      dbReachable = !error;
    } catch {
      dbReachable = false;
    }
  }

  sendJson(res, 200, {
    ok: true,
    service: 'awssbg-vitb-api',
    supabaseConfigured: supabaseReady,
    databaseReachable: dbReachable,
    razorpayConfigured: isRazorpayConfigured(),
    timestamp: new Date().toISOString(),
  });
}
