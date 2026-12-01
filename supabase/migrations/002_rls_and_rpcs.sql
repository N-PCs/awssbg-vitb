-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 002_rls_and_rpcs.sql
-- Auth triggers, Custom JWT Claims Hook, Strict RLS Policies, Atomic Concurrency RPCs
-- =============================================================================

-- Helper: resolve authoritative role record for current authenticated user
CREATE OR REPLACE FUNCTION public.current_user_email()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (
      SELECT ur.role
      FROM public.user_roles ur
      WHERE (ur.user_id = auth.uid() OR ur.email = public.current_user_email())
        AND ur.is_active = true
      ORDER BY (ur.user_id = auth.uid()) DESC
      LIMIT 1
    ),
    'member'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_lead_domain()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (
      SELECT ur.lead_domain
      FROM public.user_roles ur
      WHERE (ur.user_id = auth.uid() OR ur.email = public.current_user_email())
        AND ur.is_active = true
      ORDER BY (ur.user_id = auth.uid()) DESC
      LIMIT 1
    ),
    'None'
  );
$$;

-- =============================================================================
-- Auth Sync Trigger & Custom Access Token Hook
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_auth_user_upsert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_name text;
  v_role text;
  v_domain text;
  v_title text;
BEGIN
  v_email := lower(coalesce(NEW.email, ''));
  IF v_email = '' THEN
    RETURN NEW;
  END IF;

  v_name := coalesce(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    split_part(v_email, '@', 1)
  );

  INSERT INTO public.user_roles (user_id, email, full_name, role, lead_domain, title, is_active)
  VALUES (NEW.id, v_email, v_name, 'member', 'None', 'Member', false)
  ON CONFLICT (email) DO UPDATE
    SET user_id = EXCLUDED.user_id,
        full_name = CASE
          WHEN public.user_roles.full_name = '' THEN EXCLUDED.full_name
          ELSE public.user_roles.full_name
        END;

  SELECT role, lead_domain, title
    INTO v_role, v_domain, v_title
  FROM public.user_roles
  WHERE email = v_email;

  UPDATE auth.users
  SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object(
    'app_role', coalesce(v_role, 'member'),
    'lead_domain', coalesce(v_domain, 'None'),
    'app_title', coalesce(v_title, 'Member')
  )
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_or_updated ON auth.users;
CREATE TRIGGER on_auth_user_created_or_updated
  AFTER INSERT OR UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_upsert();

-- Supabase Custom Access Token Hook (injects cryptographic claims on every JWT)
CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  claims jsonb;
  v_uid uuid;
  v_email text;
  v_role text := 'member';
  v_domain text := 'None';
  v_title text := 'Member';
BEGIN
  claims := event -> 'claims';
  v_uid := nullif(event ->> 'user_id', '')::uuid;
  v_email := lower(coalesce(claims ->> 'email', ''));

  SELECT ur.role, ur.lead_domain, ur.title
    INTO v_role, v_domain, v_title
  FROM public.user_roles ur
  WHERE (ur.user_id = v_uid OR (v_email <> '' AND ur.email = v_email))
  ORDER BY (ur.user_id = v_uid) DESC
  LIMIT 1;

  v_role := coalesce(v_role, 'member');
  v_domain := coalesce(v_domain, 'None');
  v_title := coalesce(v_title, 'Member');

  claims := jsonb_set(
    claims,
    '{app_metadata}',
    coalesce(claims -> 'app_metadata', '{}'::jsonb) || jsonb_build_object(
      'app_role', v_role,
      'lead_domain', v_domain,
      'app_title', v_title
    )
  );
  claims := jsonb_set(claims, '{app_role}', to_jsonb(v_role));
  claims := jsonb_set(claims, '{lead_domain}', to_jsonb(v_domain));
  claims := jsonb_set(claims, '{app_title}', to_jsonb(v_title));

  RETURN jsonb_set(event, '{claims}', claims);
END;
$$;

GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.custom_access_token_hook TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION public.custom_access_token_hook FROM authenticated, anon, public;

-- =============================================================================
-- Enable Row Level Security (RLS) on All Tables
-- =============================================================================
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsor_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- 1. user_roles: readable by super_admin, faculty_coordinator, or self; client writes denied
DROP POLICY IF EXISTS user_roles_select ON public.user_roles;
CREATE POLICY user_roles_select ON public.user_roles
  FOR SELECT TO authenticated
  USING (
    public.current_app_role() IN ('super_admin', 'faculty_coordinator')
    OR user_id = auth.uid()
    OR email = public.current_user_email()
  );

-- 2. system_settings: publicly readable; client writes denied (server-only)
DROP POLICY IF EXISTS system_settings_select ON public.system_settings;
CREATE POLICY system_settings_select ON public.system_settings
  FOR SELECT TO anon, authenticated
  USING (true);

-- 3. events: public sees published; super_admin/faculty see all; team_lead sees published + own domain
DROP POLICY IF EXISTS events_select ON public.events;
CREATE POLICY events_select ON public.events
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    OR public.current_app_role() IN ('super_admin', 'faculty_coordinator')
    OR (
      public.current_app_role() = 'team_lead'
      AND public.current_lead_domain() <> 'None'
      AND domain_scope = public.current_lead_domain()
    )
  );

-- Events INSERT: only team_lead can insert draft in own domain via direct client (or server service_role)
DROP POLICY IF EXISTS events_team_lead_insert ON public.events;
CREATE POLICY events_team_lead_insert ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_app_role() = 'team_lead'
    AND public.current_lead_domain() <> 'None'
    AND domain_scope = public.current_lead_domain()
    AND status = 'draft'
    AND current_registrations = 0
    AND created_by_uid = auth.uid()
    AND published_at IS NULL
    AND archived_at IS NULL
  );

-- Events UPDATE: only team_lead editing draft in own domain; status/counters/timestamps guarded by trigger
DROP POLICY IF EXISTS events_team_lead_update ON public.events;
CREATE POLICY events_team_lead_update ON public.events
  FOR UPDATE TO authenticated
  USING (
    public.current_app_role() = 'team_lead'
    AND public.current_lead_domain() <> 'None'
    AND domain_scope = public.current_lead_domain()
    AND status = 'draft'
  )
  WITH CHECK (
    public.current_app_role() = 'team_lead'
    AND domain_scope = public.current_lead_domain()
    AND status = 'draft'
  );

-- Prevent client-side mutation of immutable event fields for non-service_role callers
CREATE OR REPLACE FUNCTION public.guard_event_immutable_fields()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
     AND current_user NOT IN ('postgres', 'supabase_admin') THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.created_by_uid IS DISTINCT FROM OLD.created_by_uid
       OR NEW.created_by_email IS DISTINCT FROM OLD.created_by_email
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.current_registrations IS DISTINCT FROM OLD.current_registrations
       OR NEW.published_at IS DISTINCT FROM OLD.published_at
       OR NEW.archived_at IS DISTINCT FROM OLD.archived_at THEN
      RAISE EXCEPTION 'Clients cannot directly modify status, counters, or lifecycle timestamps.';
    END IF;
    NEW.version := OLD.version + 1;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_event_immutables ON public.events;
CREATE TRIGGER trg_guard_event_immutables
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.guard_event_immutable_fields();

-- 4. registrations: readable only by super_admin and faculty_coordinator; all direct writes denied
DROP POLICY IF EXISTS registrations_select ON public.registrations;
CREATE POLICY registrations_select ON public.registrations
  FOR SELECT TO authenticated
  USING (public.current_app_role() IN ('super_admin', 'faculty_coordinator'));

-- 5. recruitment_domains: publicly readable; server-only writes
DROP POLICY IF EXISTS recruitment_domains_select ON public.recruitment_domains;
CREATE POLICY recruitment_domains_select ON public.recruitment_domains
  FOR SELECT TO anon, authenticated
  USING (true);

-- 6. applications: super_admin & faculty see all; team_lead sees scoped by teams array; direct writes denied
DROP POLICY IF EXISTS applications_select ON public.applications;
CREATE POLICY applications_select ON public.applications
  FOR SELECT TO authenticated
  USING (
    public.current_app_role() IN ('super_admin', 'faculty_coordinator')
    OR (
      public.current_app_role() = 'team_lead'
      AND public.current_lead_domain() <> 'None'
      AND public.current_lead_domain() = ANY(teams)
    )
  );

-- 7. finance_transactions: strictly super_admin and faculty_coordinator read; all client writes denied
DROP POLICY IF EXISTS finance_select ON public.finance_transactions;
CREATE POLICY finance_select ON public.finance_transactions
  FOR SELECT TO authenticated
  USING (public.current_app_role() IN ('super_admin', 'faculty_coordinator'));

-- 8. sponsor_inquiries: super_admin and faculty_coordinator read; all direct writes denied
DROP POLICY IF EXISTS sponsors_select ON public.sponsor_inquiries;
CREATE POLICY sponsors_select ON public.sponsor_inquiries
  FOR SELECT TO authenticated
  USING (public.current_app_role() IN ('super_admin', 'faculty_coordinator'));

-- 9. contact_messages: super_admin and faculty_coordinator read; all direct writes denied
DROP POLICY IF EXISTS contact_select ON public.contact_messages;
CREATE POLICY contact_select ON public.contact_messages
  FOR SELECT TO authenticated
  USING (public.current_app_role() IN ('super_admin', 'faculty_coordinator'));

-- 10. activity_logs: super_admin and faculty_coordinator read; direct client writes denied
DROP POLICY IF EXISTS activity_logs_select ON public.activity_logs;
CREATE POLICY activity_logs_select ON public.activity_logs
  FOR SELECT TO authenticated
  USING (public.current_app_role() IN ('super_admin', 'faculty_coordinator'));

-- Storage policies (invoices strictly super_admin/faculty read; resumes super_admin/faculty/team_lead read)
DROP POLICY IF EXISTS invoices_storage_read ON storage.objects;
CREATE POLICY invoices_storage_read ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'invoices'
    AND public.current_app_role() IN ('super_admin', 'faculty_coordinator')
  );

DROP POLICY IF EXISTS resumes_storage_read ON storage.objects;
CREATE POLICY resumes_storage_read ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'resumes'
    AND public.current_app_role() IN ('super_admin', 'faculty_coordinator', 'team_lead')
  );

DROP POLICY IF EXISTS posters_storage_read ON storage.objects;
CREATE POLICY posters_storage_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'event-posters');

-- =============================================================================
-- Atomic Concurrency & Idempotency RPCs (Called via Trusted Server API)
-- =============================================================================

-- A. Atomic Event Lifecycle Transition
CREATE OR REPLACE FUNCTION public.rpc_transition_event_lifecycle(
  p_event_id uuid,
  p_action text,
  p_expected_version integer,
  p_actor_email text,
  p_actor_name text,
  p_actor_role text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
BEGIN
  IF p_actor_role <> 'super_admin' THEN
    RAISE EXCEPTION 'Forbidden: only super_admin can execute event lifecycle transitions.';
  END IF;

  SELECT * INTO v_event FROM public.events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found.';
  END IF;

  IF p_expected_version IS NOT NULL AND v_event.version <> p_expected_version THEN
    RAISE EXCEPTION 'CONFLICT: Event was modified concurrently (expected v%, actual v%).', p_expected_version, v_event.version;
  END IF;

  IF p_action = 'publish' THEN
    IF char_length(v_event.title) < 5 OR char_length(v_event.title) > 120 THEN
      RAISE EXCEPTION 'Validation failed: title must be 5-120 characters.';
    END IF;
    IF char_length(v_event.description) < 20 OR char_length(v_event.long_bio) < 50 THEN
      RAISE EXCEPTION 'Validation failed: description (>=20 chars) and longBio (>=50 chars) required.';
    END IF;
    IF v_event.end_date < v_event.start_date OR v_event.registration_deadline > v_event.start_date THEN
      RAISE EXCEPTION 'Validation failed: invalid event chronology.';
    END IF;
    IF v_event.registration_fee < 0 OR v_event.registration_fee > 100000 THEN
      RAISE EXCEPTION 'Validation failed: registration fee out of bounds.';
    END IF;

    UPDATE public.events
    SET status = 'published',
        published_at = coalesce(published_at, now()),
        is_registration_open = true,
        version = version + 1
    WHERE id = p_event_id
    RETURNING * INTO v_event;

  ELSIF p_action = 'unpublish' THEN
    IF v_event.status <> 'published' THEN
      RAISE EXCEPTION 'Invalid transition: unpublish is only allowed from published status.';
    END IF;
    UPDATE public.events
    SET status = 'draft',
        is_registration_open = false,
        version = version + 1
    WHERE id = p_event_id
    RETURNING * INTO v_event;

  ELSIF p_action = 'archive' THEN
    UPDATE public.events
    SET status = 'archived',
        archived_at = now(),
        is_registration_open = false,
        version = version + 1
    WHERE id = p_event_id
    RETURNING * INTO v_event;

  ELSIF p_action = 'delete' THEN
    INSERT INTO public.activity_logs (
      actor_email, actor_name, actor_role, action_type, target_module, target_entity_id, details
    ) VALUES (
      lower(p_actor_email), p_actor_name, p_actor_role, 'DELETE_EVENT', 'events', p_event_id::text,
      jsonb_build_object('title', v_event.title, 'slug', v_event.slug, 'previousStatus', v_event.status)
    );
    DELETE FROM public.events WHERE id = p_event_id;
    RETURN jsonb_build_object('deleted', true, 'id', p_event_id);

  ELSE
    RAISE EXCEPTION 'Unsupported lifecycle action: %', p_action;
  END IF;

  INSERT INTO public.activity_logs (
    actor_email, actor_name, actor_role, action_type, target_module, target_entity_id, details
  ) VALUES (
    lower(p_actor_email), p_actor_name, p_actor_role, upper(p_action) || '_EVENT', 'events', p_event_id::text,
    jsonb_build_object('title', v_event.title, 'status', v_event.status, 'version', v_event.version)
  );

  RETURN to_jsonb(v_event);
END;
$$;

-- B. Atomic Free Event Registration (Confirmed or Waitlisted)
CREATE OR REPLACE FUNCTION public.rpc_create_free_registration(
  p_event_id uuid,
  p_registration_code text,
  p_registration_mode text,
  p_team_name text,
  p_team_size integer,
  p_full_name text,
  p_reg_number text,
  p_email text,
  p_phone text,
  p_branch text,
  p_year_semester text,
  p_department text,
  p_residence_type text,
  p_teammates jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_reg public.registrations%ROWTYPE;
  v_existing uuid;
  v_status text;
  v_confirmed_at timestamptz;
BEGIN
  SELECT * INTO v_event FROM public.events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found.';
  END IF;

  IF v_event.status <> 'published' OR NOT v_event.is_registration_open THEN
    RAISE EXCEPTION 'Registrations are currently closed for this event.';
  END IF;

  IF v_event.registration_deadline < now() THEN
    RAISE EXCEPTION 'Registration deadline has passed.';
  END IF;

  IF v_event.registration_fee > 0 THEN
    RAISE EXCEPTION 'Paid event requires payment checkout.';
  END IF;

  SELECT id INTO v_existing
  FROM public.registrations
  WHERE event_id = p_event_id
    AND lower(email) = lower(p_email)
    AND registration_status IN ('confirmed', 'waitlisted')
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'DUPLICATE: This email is already registered for the event.';
  END IF;

  IF v_event.max_capacity = 0 OR v_event.current_registrations < v_event.max_capacity THEN
    v_status := 'confirmed';
    v_confirmed_at := now();
    UPDATE public.events
    SET current_registrations = current_registrations + 1,
        version = version + 1
    WHERE id = p_event_id;
  ELSE
    v_status := 'waitlisted';
    v_confirmed_at := NULL;
  END IF;

  INSERT INTO public.registrations (
    registration_code, event_id, event_title, registration_mode, team_name, team_size,
    full_name, reg_number, email, phone, branch, year_semester, department, residence_type,
    teammates, registration_status, payment_status, amount_inr, confirmed_at
  ) VALUES (
    p_registration_code, p_event_id, v_event.title, p_registration_mode, p_team_name, p_team_size,
    p_full_name, p_reg_number, lower(p_email), p_phone, p_branch, p_year_semester, p_department, p_residence_type,
    coalesce(p_teammates, '[]'::jsonb), v_status, 'free', 0, v_confirmed_at
  ) RETURNING * INTO v_reg;

  RETURN to_jsonb(v_reg);
END;
$$;

-- C. Atomic Paid Event Pending Order Reservation
CREATE OR REPLACE FUNCTION public.rpc_create_paid_registration_pending(
  p_event_id uuid,
  p_registration_code text,
  p_registration_mode text,
  p_team_name text,
  p_team_size integer,
  p_full_name text,
  p_reg_number text,
  p_email text,
  p_phone text,
  p_branch text,
  p_year_semester text,
  p_department text,
  p_residence_type text,
  p_teammates jsonb,
  p_gateway_order_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_reg public.registrations%ROWTYPE;
  v_existing uuid;
BEGIN
  SELECT * INTO v_event FROM public.events WHERE id = p_event_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found.';
  END IF;

  IF v_event.status <> 'published' OR NOT v_event.is_registration_open THEN
    RAISE EXCEPTION 'Registrations are currently closed for this event.';
  END IF;

  IF v_event.registration_deadline < now() THEN
    RAISE EXCEPTION 'Registration deadline has passed.';
  END IF;

  IF v_event.registration_fee <= 0 THEN
    RAISE EXCEPTION 'Event is free; use free registration flow.';
  END IF;

  IF v_event.max_capacity > 0 AND v_event.current_registrations >= v_event.max_capacity THEN
    RAISE EXCEPTION 'CAPACITY_FULL: Paid registrations cannot be waitlisted because this event is full.';
  END IF;

  SELECT id INTO v_existing
  FROM public.registrations
  WHERE event_id = p_event_id
    AND lower(email) = lower(p_email)
    AND registration_status IN ('confirmed', 'waitlisted')
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'DUPLICATE: This email is already registered for the event.';
  END IF;

  INSERT INTO public.registrations (
    registration_code, event_id, event_title, registration_mode, team_name, team_size,
    full_name, reg_number, email, phone, branch, year_semester, department, residence_type,
    teammates, registration_status, payment_status, amount_inr, gateway_order_id
  ) VALUES (
    p_registration_code, p_event_id, v_event.title, p_registration_mode, p_team_name, p_team_size,
    p_full_name, p_reg_number, lower(p_email), p_phone, p_branch, p_year_semester, p_department, p_residence_type,
    coalesce(p_teammates, '[]'::jsonb), 'pending_payment', 'pending', v_event.registration_fee, p_gateway_order_id
  ) RETURNING * INTO v_reg;

  RETURN to_jsonb(v_reg);
END;
$$;

-- D. Dual-Path Idempotent Paid Registration Confirmation
CREATE OR REPLACE FUNCTION public.rpc_confirm_paid_registration(
  p_registration_id uuid,
  p_gateway_order_id text,
  p_gateway_payment_id text,
  p_gateway_signature text,
  p_source text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reg public.registrations%ROWTYPE;
  v_event public.events%ROWTYPE;
  v_now timestamptz := now();
BEGIN
  SELECT * INTO v_reg FROM public.registrations WHERE id = p_registration_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Registration not found.';
  END IF;

  IF v_reg.gateway_order_id IS DISTINCT FROM p_gateway_order_id THEN
    RAISE EXCEPTION 'Order ID mismatch.';
  END IF;

  IF v_reg.payment_status = 'paid' AND v_reg.registration_status = 'confirmed' THEN
    RETURN jsonb_build_object(
      'alreadyConfirmed', true,
      'registration', to_jsonb(v_reg)
    );
  END IF;

  SELECT * INTO v_event FROM public.events WHERE id = v_reg.event_id FOR UPDATE;

  UPDATE public.registrations
  SET payment_status = 'paid',
      registration_status = 'confirmed',
      gateway_payment_id = p_gateway_payment_id,
      gateway_signature = coalesce(p_gateway_signature, gateway_signature),
      paid_at = v_now,
      confirmed_at = v_now,
      version = version + 1
  WHERE id = p_registration_id
  RETURNING * INTO v_reg;

  UPDATE public.events
  SET current_registrations = current_registrations + 1,
      version = version + 1
  WHERE id = v_reg.event_id
  RETURNING * INTO v_event;

  IF v_event.max_capacity > 0 AND v_event.current_registrations > v_event.max_capacity THEN
    INSERT INTO public.activity_logs (
      actor_email, actor_name, actor_role, action_type, target_module, target_entity_id, details
    ) VALUES (
      'system@payment-gateway', 'Payment Gateway', 'system', 'CONCURRENT_LAST_SEAT_WARNING', 'registrations', v_reg.id::text,
      jsonb_build_object(
        'eventId', v_event.id,
        'eventTitle', v_event.title,
        'currentRegistrations', v_event.current_registrations,
        'maxCapacity', v_event.max_capacity,
        'source', p_source
      )
    );
  END IF;

  INSERT INTO public.activity_logs (
    actor_email, actor_name, actor_role, action_type, target_module, target_entity_id, details
  ) VALUES (
    v_reg.email, v_reg.full_name, 'member', 'CONFIRM_PAYMENT', 'registrations', v_reg.id::text,
    jsonb_build_object('registrationCode', v_reg.registration_code, 'amountInr', v_reg.amount_inr, 'source', p_source, 'paymentId', p_gateway_payment_id)
  );

  RETURN jsonb_build_object(
    'alreadyConfirmed', false,
    'registration', to_jsonb(v_reg)
  );
END;
$$;

-- E. Cancel Registration + Automatic Waitlist Promotion
CREATE OR REPLACE FUNCTION public.rpc_cancel_and_promote_waitlist(
  p_registration_id uuid,
  p_actor_email text,
  p_actor_name text,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reg public.registrations%ROWTYPE;
  v_event public.events%ROWTYPE;
  v_promoted public.registrations%ROWTYPE;
  v_was_confirmed boolean := false;
BEGIN
  SELECT * INTO v_reg FROM public.registrations WHERE id = p_registration_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Registration not found.';
  END IF;

  v_was_confirmed := (v_reg.registration_status = 'confirmed');

  SELECT * INTO v_event FROM public.events WHERE id = v_reg.event_id FOR UPDATE;

  UPDATE public.registrations
  SET registration_status = 'cancelled',
      version = version + 1
  WHERE id = p_registration_id
  RETURNING * INTO v_reg;

  IF v_was_confirmed THEN
    UPDATE public.events
    SET current_registrations = GREATEST(0, current_registrations - 1),
        version = version + 1
    WHERE id = v_reg.event_id;

    -- Promote earliest waitlisted registrant if event is free
    IF v_event.registration_fee = 0 THEN
      SELECT * INTO v_promoted
      FROM public.registrations
      WHERE event_id = v_reg.event_id
        AND registration_status = 'waitlisted'
      ORDER BY created_at ASC
      LIMIT 1
      FOR UPDATE;

      IF FOUND THEN
        UPDATE public.registrations
        SET registration_status = 'confirmed',
            confirmed_at = now(),
            version = version + 1
        WHERE id = v_promoted.id
        RETURNING * INTO v_promoted;

        UPDATE public.events
        SET current_registrations = current_registrations + 1,
            version = version + 1
        WHERE id = v_reg.event_id;

        INSERT INTO public.activity_logs (
          actor_email, actor_name, actor_role, action_type, target_module, target_entity_id, details
        ) VALUES (
          lower(p_actor_email), p_actor_name, 'super_admin', 'PROMOTE_WAITLIST', 'registrations', v_promoted.id::text,
          jsonb_build_object('registrationCode', v_promoted.registration_code, 'eventId', v_event.id, 'promotedEmail', v_promoted.email)
        );
      END IF;
    END IF;
  END IF;

  INSERT INTO public.activity_logs (
    actor_email, actor_name, actor_role, action_type, target_module, target_entity_id, details
  ) VALUES (
    lower(p_actor_email), p_actor_name, 'super_admin', 'CANCEL_REGISTRATION', 'registrations', v_reg.id::text,
    jsonb_build_object('registrationCode', v_reg.registration_code, 'reason', coalesce(p_reason, ''))
  );

  RETURN jsonb_build_object(
    'cancelled', to_jsonb(v_reg),
    'promoted', CASE WHEN v_promoted.id IS NOT NULL THEN to_jsonb(v_promoted) ELSE NULL END
  );
END;
$$;
