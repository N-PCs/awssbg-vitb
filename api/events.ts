import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, writeAuditLog } from './_lib/auth.js';
import { parseJsonBody, safeInternalError, sendError, sendJson, setCorsHeaders } from './_lib/http.js';
import { mapEventRow } from './_lib/mappers.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { cacheDel, REDIS_KEYS } from './_lib/redis.js';
import { ACTIVE_DOMAINS, ORGANIZATIONAL_DOMAINS, type ActiveDomain, type LeadDomain } from '../src/shared/types.js';
import { slugify, validateEventForPublish } from '../src/shared/validators.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (setCorsHeaders(req, res)) return;

  const supabase = getSupabaseAdmin();
  const actor = await authenticateRequest(req);

  if (req.method === 'GET') {
    let query = supabase.from('events').select('*').order('start_date', { ascending: true });
    const isPrivileged = Boolean(
      actor && (actor.role === 'super_admin' || actor.role === 'faculty_coordinator' || actor.role === 'team_lead')
    );

    if (!actor || actor.role === 'member') {
      query = query.eq('status', 'published');
    } else if (actor.role === 'team_lead') {
      if (actor.leadDomain === 'None' || !ACTIVE_DOMAINS.includes(actor.leadDomain as ActiveDomain)) {
        query = query.eq('status', 'published');
      } else {
        query = query.or(`status.eq.published,domain_scope.eq."${actor.leadDomain}"`);
      }
    }
    // super_admin and faculty_coordinator see all events

    const { data, error } = await query;
    if (error) return sendError(res, 500, safeInternalError(error, 'Failed to load events.'));
    if (!actor || actor.role === 'member') {
      res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    }
    return sendJson(res, 200, {
      ok: true,
      events: (data || []).map((row) => {
        const mapped = mapEventRow(row);
        return isPrivileged ? mapped : { ...mapped, createdByUid: null, createdByEmail: '' };
      }),
    });
  }

  if (!actor) return sendError(res, 401, 'Authentication required.');
  if (actor.role === 'faculty_coordinator' || actor.role === 'member') {
    return sendError(res, 403, 'Forbidden: your role has no write access to events.');
  }

  if (req.method === 'POST') {
    const body = parseJsonBody<Record<string, any>>(req);
    const domainScope = (body.domainScope || actor.leadDomain || 'None') as LeadDomain;

    if (actor.role === 'team_lead') {
      if (actor.leadDomain === 'None' || domainScope !== actor.leadDomain) {
        return sendError(res, 403, 'team_lead can only create draft events in their own leadDomain.');
      }
    }
    if (!ORGANIZATIONAL_DOMAINS.includes(domainScope)) {
      return sendError(res, 400, 'Invalid domainScope.');
    }

    const title = String(body.title || '').trim();
    if (title.length < 5 || title.length > 120) {
      return sendError(res, 400, 'Title must be 5 to 120 characters.');
    }

    const baseSlug = slugify(body.slug ? String(body.slug) : title) || 'event';
    const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

    // Force draft initialization & zero counters regardless of client payload
    const insertRow = {
      slug: uniqueSlug,
      title,
      tagline: String(body.tagline || '').trim(),
      category: String(body.category || 'Workshop').trim(),
      status: 'draft',
      domain_scope: domainScope,
      start_date: body.startDate,
      end_date: body.endDate,
      time_display: String(body.timeDisplay || '10:00 AM IST').trim(),
      venue: String(body.venue || 'VIT Bhopal Campus').trim(),
      mode: body.mode || 'In-Person',
      speaker: String(body.speaker || '').trim(),
      speakers_list: Array.isArray(body.speakersList) ? body.speakersList : [],
      highlights: Array.isArray(body.highlights) ? body.highlights : [],
      description: String(body.description || '').trim(),
      long_bio: String(body.longBio || '').trim(),
      max_capacity: Math.max(0, Number.parseInt(String(body.maxCapacity ?? 0), 10) || 0),
      current_registrations: 0,
      registration_deadline: body.registrationDeadline || body.startDate,
      is_registration_open: false,
      external_registration_url: body.externalRegistrationUrl ? String(body.externalRegistrationUrl).trim() : null,
      registration_fee: Math.max(0, Number.parseInt(String(body.registrationFee ?? 0), 10) || 0),
      poster_url: body.posterUrl ? String(body.posterUrl).trim() : null,
      created_by_uid: actor.uid,
      created_by_email: actor.email,
      created_by_name: actor.name,
      published_at: null,
      archived_at: null,
    };

    const validation = validateEventForPublish({
      title: insertRow.title,
      category: insertRow.category,
      domainScope: insertRow.domain_scope,
      description: insertRow.description,
      longBio: insertRow.long_bio,
      venue: insertRow.venue,
      timeDisplay: insertRow.time_display,
      startDate: insertRow.start_date,
      endDate: insertRow.end_date,
      registrationDeadline: insertRow.registration_deadline,
      registrationFee: insertRow.registration_fee,
      maxCapacity: insertRow.max_capacity,
    });
    if (!validation.ok) return sendError(res, 400, validation.error);

    const { data, error } = await supabase.from('events').insert(insertRow).select('*').single();
    if (error) return sendError(res, 500, safeInternalError(error, 'Could not create event.'));

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'CREATE_EVENT_DRAFT',
      targetModule: 'events',
      targetEntityId: data.id,
      details: { title: data.title, domainScope: data.domain_scope },
    });

    await cacheDel(REDIS_KEYS.PUBLIC_BOOTSTRAP);
    return sendJson(res, 201, { ok: true, event: mapEventRow(data) });
  }

  if (req.method === 'PATCH') {
    const body = parseJsonBody<Record<string, any>>(req);
    const eventId = String(body.id || '').trim();
    if (!eventId) return sendError(res, 400, 'Event id is required.');

    // Lifecycle transitions (publish / unpublish / archive)
    if (body.lifecycleAction) {
      const action = String(body.lifecycleAction);
      if (actor.role !== 'super_admin') {
        return sendError(res, 403, 'Forbidden: only super_admin can execute lifecycle transitions.');
      }
      if (!['publish', 'unpublish', 'archive'].includes(action)) {
        return sendError(res, 400, 'Invalid lifecycleAction.');
      }
      const { data: rpcResult, error: rpcErr } = await supabase.rpc('rpc_transition_event_lifecycle', {
        p_event_id: eventId,
        p_action: action,
        p_expected_version: typeof body.expectedVersion === 'number' ? body.expectedVersion : null,
        p_actor_email: actor.email,
        p_actor_name: actor.name,
        p_actor_role: actor.role,
      });
      if (rpcErr) {
        const status = rpcErr.message.includes('CONFLICT') ? 409 : 400;
        return sendError(res, status, rpcErr.message);
      }
      await cacheDel(REDIS_KEYS.PUBLIC_BOOTSTRAP);
      return sendJson(res, 200, { ok: true, event: mapEventRow(rpcResult) });
    }

    // Content update
    const { data: existing, error: readErr } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .single();
    if (readErr || !existing) return sendError(res, 404, 'Event not found.');

    if (actor.role === 'team_lead') {
      if (existing.domain_scope !== actor.leadDomain || existing.status !== 'draft') {
        return sendError(
          res,
          403,
          'team_lead can only edit content fields of draft events within their own leadDomain.'
        );
      }
    }

    if (typeof body.expectedVersion === 'number' && existing.version !== body.expectedVersion) {
      return sendError(res, 409, 'Event was modified concurrently. Refresh and retry.');
    }

    // Strip all immutable fields
    const contentUpdates: Record<string, unknown> = {
      version: Number(existing.version) + 1,
    };
    const fieldMap: Array<[string, string]> = [
      ['title', 'title'],
      ['tagline', 'tagline'],
      ['category', 'category'],
      ['startDate', 'start_date'],
      ['endDate', 'end_date'],
      ['timeDisplay', 'time_display'],
      ['venue', 'venue'],
      ['mode', 'mode'],
      ['speaker', 'speaker'],
      ['speakersList', 'speakers_list'],
      ['highlights', 'highlights'],
      ['description', 'description'],
      ['longBio', 'long_bio'],
      ['maxCapacity', 'max_capacity'],
      ['registrationDeadline', 'registration_deadline'],
      ['externalRegistrationUrl', 'external_registration_url'],
      ['registrationFee', 'registration_fee'],
      ['posterUrl', 'poster_url'],
    ];
    for (const [camel, snake] of fieldMap) {
      if (body[camel] !== undefined) contentUpdates[snake] = body[camel];
    }
    if (actor.role === 'super_admin') {
      if (body.domainScope !== undefined) contentUpdates.domain_scope = body.domainScope;
      if (typeof body.isRegistrationOpen === 'boolean') {
        contentUpdates.is_registration_open = body.isRegistrationOpen;
      }
    }

    const candidate = { ...mapEventRow(existing), ...body };
    const validation = validateEventForPublish(candidate);
    if (!validation.ok) return sendError(res, 400, validation.error);

    const { data: updated, error: updErr } = await supabase
      .from('events')
      .update(contentUpdates)
      .eq('id', eventId)
      .eq('version', existing.version)
      .select('*')
      .single();
    if (updErr) return sendError(res, 409, 'Event could not be updated. Refresh and retry.');

    await writeAuditLog({
      actorEmail: actor.email,
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'UPDATE_EVENT_CONTENT',
      targetModule: 'events',
      targetEntityId: eventId,
      details: { title: updated.title, version: updated.version },
    });

    await cacheDel(REDIS_KEYS.PUBLIC_BOOTSTRAP);
    return sendJson(res, 200, { ok: true, event: mapEventRow(updated) });
  }

  if (req.method === 'DELETE') {
    if (actor.role !== 'super_admin') {
      return sendError(res, 403, 'Forbidden: only super_admin can delete events.');
    }
    const eventId = String(req.query.id || parseJsonBody<Record<string, any>>(req).id || '').trim();
    if (!eventId) return sendError(res, 400, 'Event id is required.');

    const { data: rpcResult, error: rpcErr } = await supabase.rpc('rpc_transition_event_lifecycle', {
      p_event_id: eventId,
      p_action: 'delete',
      p_expected_version: null,
      p_actor_email: actor.email,
      p_actor_name: actor.name,
      p_actor_role: actor.role,
    });
    if (rpcErr) return sendError(res, 400, rpcErr.message);
    await cacheDel(REDIS_KEYS.PUBLIC_BOOTSTRAP);
    return sendJson(res, 200, { ok: true, result: rpcResult });
  }

  return sendError(res, 405, 'Method not allowed.');
}
