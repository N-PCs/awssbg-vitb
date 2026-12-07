-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 004_manual_qr_registrations.sql
-- Manual QR + Cloudinary screenshot verification workflow & two-pass system
-- =============================================================================

-- 1. Extend system_settings with configurable Payment QR & UPI metadata
ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS payment_qr_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_upi_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_upi_name text NOT NULL DEFAULT 'AWS SBG VIT Bhopal';

-- 2. Extend registrations for Free/Paid pass tiers, Cloudinary proof & admin review
ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS pass_type text NOT NULL DEFAULT 'free'
    CHECK (pass_type IN ('free', 'paid')),
  ADD COLUMN IF NOT EXISTS pass_label text NOT NULL DEFAULT 'Free Pass',
  ADD COLUMN IF NOT EXISTS payment_proof_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_proof_public_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS transaction_ref text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS admin_notes text NOT NULL DEFAULT '';

-- Update registration_status constraint to support verification workflow
ALTER TABLE public.registrations
  DROP CONSTRAINT IF EXISTS registrations_registration_status_check;

ALTER TABLE public.registrations
  ADD CONSTRAINT registrations_registration_status_check
  CHECK (registration_status IN (
    'confirmed',
    'pending_verification',
    'on_hold',
    'revoked',
    'waitlisted',
    'cancelled',
    'pending_payment'
  ));

-- Update active duplicate email index to block duplicate pending/hold/confirmed entries
DROP INDEX IF EXISTS public.uniq_active_reg_email_event;
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_reg_email_event
  ON public.registrations (event_id, lower(email))
  WHERE registration_status IN ('confirmed', 'pending_verification', 'on_hold', 'waitlisted');

-- 3. Unified Atomic Registration RPC (Free direct confirm + Paid QR pending verification)
CREATE OR REPLACE FUNCTION public.rpc_create_event_registration(
  p_event_id uuid,
  p_registration_code text,
  p_registration_mode text,
  p_pass_type text,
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
  p_payment_proof_url text DEFAULT '',
  p_payment_proof_public_id text DEFAULT '',
  p_transaction_ref text DEFAULT ''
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
  v_active_seats integer;
  v_status text;
  v_payment_status text;
  v_amount integer;
  v_pass_label text;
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

  IF p_pass_type NOT IN ('free', 'paid') THEN
    RAISE EXCEPTION 'Invalid pass type.';
  END IF;

  SELECT id INTO v_existing
  FROM public.registrations
  WHERE event_id = p_event_id
    AND lower(email) = lower(p_email)
    AND registration_status IN ('confirmed', 'pending_verification', 'on_hold', 'waitlisted')
  LIMIT 1;

  IF FOUND THEN
    RAISE EXCEPTION 'DUPLICATE: This email is already registered for the event.';
  END IF;

  SELECT count(*)::integer INTO v_active_seats
  FROM public.registrations
  WHERE event_id = p_event_id
    AND registration_status IN ('confirmed', 'pending_verification', 'on_hold');

  IF v_event.max_capacity > 0 AND v_active_seats >= v_event.max_capacity THEN
    RAISE EXCEPTION 'CAPACITY_FULL: All available seats for this event are currently filled.';
  END IF;

  IF p_pass_type = 'free' THEN
    v_status := 'confirmed';
    v_payment_status := 'free';
    v_amount := 0;
    v_pass_label := 'Free Pass';
    v_confirmed_at := now();
  ELSE
    IF coalesce(trim(p_payment_proof_url), '') = '' THEN
      RAISE EXCEPTION 'Payment screenshot upload is required for the Premium Pass.';
    END IF;
    v_amount := CASE WHEN v_event.registration_fee > 0 THEN v_event.registration_fee ELSE 200 END;
    v_status := 'pending_verification';
    v_payment_status := 'pending';
    v_pass_label := 'Premium Pass';
    v_confirmed_at := NULL;
  END IF;

  INSERT INTO public.registrations (
    registration_code, event_id, event_title, registration_mode, pass_type, pass_label,
    team_name, team_size, full_name, reg_number, email, phone, branch, year_semester,
    department, residence_type, teammates, registration_status, payment_status, amount_inr,
    payment_proof_url, payment_proof_public_id, transaction_ref, confirmed_at
  ) VALUES (
    p_registration_code, p_event_id, v_event.title, p_registration_mode, p_pass_type, v_pass_label,
    p_team_name, p_team_size, p_full_name, p_reg_number, lower(p_email), p_phone, p_branch,
    p_year_semester, p_department, p_residence_type, coalesce(p_teammates, '[]'::jsonb),
    v_status, v_payment_status, v_amount,
    coalesce(p_payment_proof_url, ''), coalesce(p_payment_proof_public_id, ''),
    coalesce(p_transaction_ref, ''), v_confirmed_at
  ) RETURNING * INTO v_reg;

  UPDATE public.events
  SET current_registrations = v_active_seats + 1,
      version = version + 1
  WHERE id = p_event_id;

  RETURN to_jsonb(v_reg);
END;
$$;

-- 4. Atomic Admin Verification / Hold / Revoke / Remove RPC
CREATE OR REPLACE FUNCTION public.rpc_admin_manage_registration(
  p_registration_id uuid,
  p_action text,
  p_actor_email text,
  p_actor_name text,
  p_admin_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reg public.registrations%ROWTYPE;
  v_active_seats integer;
  v_now timestamptz := now();
BEGIN
  SELECT * INTO v_reg FROM public.registrations WHERE id = p_registration_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Registration not found.';
  END IF;

  IF p_action = 'verify' THEN
    UPDATE public.registrations
    SET registration_status = 'confirmed',
        payment_status = CASE WHEN pass_type = 'paid' THEN 'paid' ELSE 'free' END,
        confirmed_at = coalesce(confirmed_at, v_now),
        paid_at = CASE WHEN pass_type = 'paid' THEN coalesce(paid_at, v_now) ELSE paid_at END,
        admin_notes = CASE WHEN trim(coalesce(p_admin_notes, '')) <> '' THEN trim(p_admin_notes) ELSE admin_notes END,
        version = version + 1
    WHERE id = p_registration_id
    RETURNING * INTO v_reg;

  ELSIF p_action = 'hold' THEN
    UPDATE public.registrations
    SET registration_status = 'on_hold',
        admin_notes = CASE WHEN trim(coalesce(p_admin_notes, '')) <> '' THEN trim(p_admin_notes) ELSE admin_notes END,
        version = version + 1
    WHERE id = p_registration_id
    RETURNING * INTO v_reg;

  ELSIF p_action = 'revoke' THEN
    UPDATE public.registrations
    SET registration_status = 'revoked',
        payment_status = CASE WHEN pass_type = 'paid' AND payment_status = 'paid' THEN 'refunded' ELSE payment_status END,
        admin_notes = CASE WHEN trim(coalesce(p_admin_notes, '')) <> '' THEN trim(p_admin_notes) ELSE admin_notes END,
        version = version + 1
    WHERE id = p_registration_id
    RETURNING * INTO v_reg;

  ELSIF p_action = 'remove' THEN
    DELETE FROM public.registrations WHERE id = p_registration_id;
  ELSE
    RAISE EXCEPTION 'Unsupported registration action: %', p_action;
  END IF;

  SELECT count(*)::integer INTO v_active_seats
  FROM public.registrations
  WHERE event_id = v_reg.event_id
    AND registration_status IN ('confirmed', 'pending_verification', 'on_hold');

  UPDATE public.events
  SET current_registrations = v_active_seats,
      version = version + 1
  WHERE id = v_reg.event_id;

  INSERT INTO public.activity_logs (
    actor_email, actor_name, actor_role, action_type, target_module, target_entity_id, details
  ) VALUES (
    lower(p_actor_email), p_actor_name, 'super_admin', upper(p_action) || '_REGISTRATION',
    'registrations', p_registration_id::text,
    jsonb_build_object(
      'registrationCode', v_reg.registration_code,
      'email', v_reg.email,
      'passType', v_reg.pass_type,
      'notes', coalesce(p_admin_notes, '')
    )
  );

  IF p_action = 'remove' THEN
    RETURN jsonb_build_object('removed', true, 'id', p_registration_id);
  END IF;
  RETURN jsonb_build_object('removed', false, 'registration', to_jsonb(v_reg));
END;
$$;
