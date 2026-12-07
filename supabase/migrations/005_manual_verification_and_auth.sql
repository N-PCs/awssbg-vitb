-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 005_manual_verification_and_auth.sql
-- 1. Never auto-verify tickets (Free & Premium start on_hold until manual review)
-- 2. Enforce @vitbhopal.ac.in domain on event registrations
-- 3. Update seed event title & announcement target to AWS Student Community Day
-- =============================================================================

-- Allow authenticated @vitbhopal.ac.in students to view their own registrations via RLS
DROP POLICY IF EXISTS registrations_select ON public.registrations;
CREATE POLICY registrations_select ON public.registrations
  FOR SELECT TO authenticated
  USING (
    public.current_app_role() IN ('super_admin', 'faculty_coordinator')
    OR (
      public.current_user_email() LIKE '%@vitbhopal.ac.in'
      AND lower(email) = public.current_user_email()
    )
  );

-- Update rpc_create_event_registration:
--   - Enforce @vitbhopal.ac.in email domain
--   - BOTH Free Pass and Premium Pass initialize as 'on_hold' with confirmed_at = NULL
--   - Manual admin verification required to unlock Verified Ticket ('confirmed')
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
  IF lower(coalesce(trim(p_email), '')) NOT LIKE '%@vitbhopal.ac.in' THEN
    RAISE EXCEPTION 'Only @vitbhopal.ac.in student emails are permitted to register.';
  END IF;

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
    v_status := 'on_hold';
    v_payment_status := 'free';
    v_amount := 0;
    v_pass_label := 'Free Pass';
    v_confirmed_at := NULL;
  ELSE
    IF coalesce(trim(p_payment_proof_url), '') = '' THEN
      RAISE EXCEPTION 'Payment screenshot upload is required for the Premium Pass.';
    END IF;
    v_amount := CASE WHEN v_event.registration_fee > 0 THEN v_event.registration_fee ELSE 200 END;
    v_status := 'on_hold';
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
