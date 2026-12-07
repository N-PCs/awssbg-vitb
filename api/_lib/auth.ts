import crypto from 'node:crypto';
import type { VercelRequest } from '@vercel/node';
import { getSupabaseAdmin } from './supabaseAdmin.js';
import {
  SEEDED_SUPER_ADMIN_EMAILS,
  type AppRole,
  type AuthenticatedActor,
  type LeadDomain,
} from '../../src/shared/types.js';
import { normalizeEmail } from '../../src/shared/validators.js';

interface JwtPayload {
  sub?: string;
  email?: string;
  exp?: number;
  aud?: string | string[];
  iss?: string;
  app_role?: string;
  lead_domain?: string;
  app_title?: string;
  app_metadata?: {
    app_role?: string;
    lead_domain?: string;
    app_title?: string;
  };
}

export function verifyHs256Jwt(token: string, secret: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    if (header.alg !== 'HS256') return null;
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(`${headerB64}.${payloadB64}`)
      .digest();
    const actualSig = Buffer.from(sigB64, 'base64url');
    if (expectedSig.length !== actualSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, actualSig)) return null;

    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as JwtPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp === 'number' && payload.exp < nowSec) return null;
    return payload;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: VercelRequest): string | null {
  const auth = req.headers.authorization || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  const token = auth.slice(7).trim();
  return token || null;
}

const actorCache = new Map<string, { actor: AuthenticatedActor; expiresAt: number }>();

export async function authenticateRequest(req: VercelRequest): Promise<AuthenticatedActor | null> {
  const token = extractBearerToken(req);
  if (!token) return null;

  const isTestEnv = Boolean(process.env.VITEST);
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  if (!isTestEnv) {
    const cached = actorCache.get(tokenHash);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.actor;
    }
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user || !data.user.email) {
    return null;
  }

  const user = data.user;
  const email = normalizeEmail(user.email || '');
  const name =
    String(user.user_metadata?.full_name || user.user_metadata?.name || email.split('@')[0]);

  // Verify local JWT secret signature if SUPABASE_JWT_SECRET is present
  let claimsVerified = true;
  if (process.env.SUPABASE_JWT_SECRET) {
    const verifiedPayload = verifyHs256Jwt(token, process.env.SUPABASE_JWT_SECRET);
    if (verifiedPayload && verifiedPayload.sub !== user.id) {
      claimsVerified = false;
    }
  }
  if (!claimsVerified) return null;

  // Resolve canonical role from user_roles (never trusting client payload)
  const { data: roleRow } = await supabase
    .from('user_roles')
    .select('id, user_id, email, full_name, role, lead_domain, title, is_active')
    .or(`user_id.eq.${user.id},email.eq.${email}`)
    .limit(1)
    .maybeSingle();

  let role: AppRole = 'member';
  let leadDomain: LeadDomain = 'None';
  let title = 'Member';

  if (roleRow && roleRow.is_active) {
    role = roleRow.role as AppRole;
    leadDomain = (roleRow.lead_domain as LeadDomain) || 'None';
    title = roleRow.title || 'Member';
  } else if (SEEDED_SUPER_ADMIN_EMAILS.includes(email)) {
    role = 'super_admin';
    leadDomain = 'None';
    title = 'Executive Super Admin';
    await supabase.from('user_roles').upsert(
      {
        user_id: user.id,
        email,
        full_name: name,
        role: 'super_admin',
        lead_domain: 'None',
        title,
        is_active: true,
        assigned_by_email: 'system@awssbg.vitb',
      },
      { onConflict: 'email' }
    );
  }

  if (roleRow && !roleRow.user_id) {
    await supabase.from('user_roles').update({ user_id: user.id }).eq('id', roleRow.id);
  }

  const actor: AuthenticatedActor = {
    uid: user.id,
    email,
    name,
    role,
    leadDomain: role === 'team_lead' ? leadDomain : 'None',
    title,
    claimsVerified: true,
  };

  if (!isTestEnv) {
    if (actorCache.size > 200) actorCache.clear();
    actorCache.set(tokenHash, { actor, expiresAt: Date.now() + 30_000 });
  }

  return actor;
}

export async function writeAuditLog(params: {
  actorEmail: string;
  actorName: string;
  actorRole: string;
  actionType: string;
  targetModule: string;
  targetEntityId: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  const supabase = getSupabaseAdmin();
  await supabase.from('activity_logs').insert({
    actor_email: normalizeEmail(params.actorEmail),
    actor_name: params.actorName,
    actor_role: params.actorRole,
    action_type: params.actionType,
    target_module: params.targetModule,
    target_entity_id: params.targetEntityId,
    details: params.details || {},
  });
}
