import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin, isSupabaseConfigured } from './_lib/supabaseAdmin.js';
import { sendJson, setCorsHeaders } from './_lib/http.js';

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
    cloudinaryConfigured: Boolean(
      (process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME) &&
        (process.env.CLOUDINARY_UPLOAD_PRESET || process.env.VITE_CLOUDINARY_UPLOAD_PRESET)
    ),
    timestamp: new Date().toISOString(),
  });
}
