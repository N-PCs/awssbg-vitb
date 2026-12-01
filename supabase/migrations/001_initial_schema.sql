-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 001_initial_schema.sql
-- Core tables, constraints, indexes, immutability triggers, and storage buckets
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User Roles (Canonical RBAC Registry)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'member'
    CHECK (role IN ('super_admin', 'faculty_coordinator', 'team_lead', 'member')),
  lead_domain text NOT NULL DEFAULT 'None'
    CHECK (lead_domain IN ('Technical', 'AI & Data Science', 'Design & Media', 'Content & Editorial', 'Management & PR', 'None')),
  title text NOT NULL DEFAULT 'Member',
  is_active boolean NOT NULL DEFAULT false,
  assigned_by_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1,
  CONSTRAINT user_roles_domain_consistency CHECK (
    (role = 'team_lead' AND lead_domain <> 'None')
    OR (role <> 'team_lead' AND lead_domain = 'None')
  )
);

CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles (role);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles (user_id);

-- 2. Global System Settings (Singleton)
CREATE TABLE IF NOT EXISTS public.system_settings (
  id text PRIMARY KEY DEFAULT 'global' CHECK (id = 'global'),
  organization_name text NOT NULL DEFAULT 'AWS Student Builder Group — VIT Bhopal',
  organization_short text NOT NULL DEFAULT 'AWSSBG',
  is_hiring_open boolean NOT NULL DEFAULT true,
  hiring_deadline timestamptz,
  show_announcement boolean NOT NULL DEFAULT false,
  announcement_headline text NOT NULL DEFAULT '',
  announcement_cta_label text NOT NULL DEFAULT 'Explore',
  announcement_cta_target text NOT NULL DEFAULT 'events',
  contact_email text NOT NULL DEFAULT 'aws@vitbhopal.ac.in',
  payment_currency text NOT NULL DEFAULT 'INR',
  sponsor_deck_url text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by_email text,
  version integer NOT NULL DEFAULT 1
);

-- 3. Events (Lifecycle State Machine + Concurrency Version)
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 120),
  tagline text NOT NULL DEFAULT '',
  category text NOT NULL,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  domain_scope text NOT NULL DEFAULT 'None'
    CHECK (domain_scope IN ('Technical', 'AI & Data Science', 'Design & Media', 'Content & Editorial', 'Management & PR', 'None')),
  start_date timestamptz NOT NULL,
  end_date timestamptz NOT NULL,
  time_display text NOT NULL,
  venue text NOT NULL,
  mode text NOT NULL DEFAULT 'In-Person'
    CHECK (mode IN ('In-Person', 'Online', 'Hybrid')),
  speaker text NOT NULL DEFAULT '',
  speakers_list jsonb NOT NULL DEFAULT '[]'::jsonb,
  highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
  description text NOT NULL CHECK (char_length(description) >= 20),
  long_bio text NOT NULL CHECK (char_length(long_bio) >= 50),
  max_capacity integer NOT NULL DEFAULT 0 CHECK (max_capacity >= 0),
  current_registrations integer NOT NULL DEFAULT 0 CHECK (current_registrations >= 0),
  registration_deadline timestamptz NOT NULL,
  is_registration_open boolean NOT NULL DEFAULT false,
  external_registration_url text,
  registration_fee integer NOT NULL DEFAULT 0 CHECK (registration_fee >= 0),
  poster_url text,
  created_by_uid uuid,
  created_by_email text NOT NULL,
  created_by_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  archived_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  CONSTRAINT events_chronology_valid CHECK (
    end_date >= start_date AND registration_deadline <= start_date
  )
);

CREATE INDEX IF NOT EXISTS idx_events_status ON public.events (status);
CREATE INDEX IF NOT EXISTS idx_events_domain_scope ON public.events (domain_scope);
CREATE INDEX IF NOT EXISTS idx_events_start_date ON public.events (start_date);

-- 4. Event Registrations (Server-Authoritative Seat & Payment Ledger)
CREATE TABLE IF NOT EXISTS public.registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_code text NOT NULL UNIQUE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  event_title text NOT NULL,
  registration_mode text NOT NULL CHECK (registration_mode IN ('individual', 'team')),
  team_name text,
  team_size integer NOT NULL DEFAULT 1 CHECK (team_size BETWEEN 1 AND 10),
  full_name text NOT NULL,
  reg_number text NOT NULL,
  email text NOT NULL CHECK (email = lower(email)),
  phone text NOT NULL,
  branch text NOT NULL,
  year_semester text NOT NULL,
  department text NOT NULL,
  residence_type text NOT NULL CHECK (residence_type IN ('Hosteller', 'Day Scholar')),
  teammates jsonb NOT NULL DEFAULT '[]'::jsonb,
  registration_status text NOT NULL
    CHECK (registration_status IN ('confirmed', 'waitlisted', 'pending_payment', 'cancelled')),
  payment_status text NOT NULL
    CHECK (payment_status IN ('free', 'pending', 'paid', 'failed', 'refunded')),
  amount_inr integer NOT NULL DEFAULT 0 CHECK (amount_inr >= 0),
  gateway_order_id text,
  gateway_payment_id text,
  gateway_signature text,
  checked_in boolean NOT NULL DEFAULT false,
  checked_in_at timestamptz,
  checked_in_by text,
  confirmed_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_registrations_event_id ON public.registrations (event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_status ON public.registrations (registration_status, payment_status);
CREATE INDEX IF NOT EXISTS idx_registrations_order_id ON public.registrations (gateway_order_id);
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_reg_email_event
  ON public.registrations (event_id, lower(email))
  WHERE registration_status IN ('confirmed', 'waitlisted');

-- 5. Recruitment Domains & Dynamic Questions
CREATE TABLE IF NOT EXISTS public.recruitment_domains (
  id text PRIMARY KEY
    CHECK (id IN ('Technical', 'AI & Data Science', 'Design & Media', 'Content & Editorial', 'Management & PR')),
  name text NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  required_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_open boolean NOT NULL DEFAULT true,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Recruitment Applications (Scoped Pipeline)
CREATE TABLE IF NOT EXISTS public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_code text NOT NULL UNIQUE,
  full_name text NOT NULL,
  reg_number text NOT NULL,
  email text NOT NULL CHECK (email = lower(email)),
  phone text NOT NULL,
  branch text NOT NULL,
  year_semester text NOT NULL,
  primary_team text NOT NULL
    CHECK (primary_team IN ('Technical', 'AI & Data Science', 'Design & Media', 'Content & Editorial', 'Management & PR')),
  secondary_team text
    CHECK (secondary_team IS NULL OR secondary_team IN ('Technical', 'AI & Data Science', 'Design & Media', 'Content & Editorial', 'Management & PR')),
  teams text[] NOT NULL,
  portfolio_url text NOT NULL DEFAULT '',
  github_url text NOT NULL DEFAULT '',
  linkedin_url text NOT NULL DEFAULT '',
  statement_of_purpose text NOT NULL,
  resume_url text NOT NULL DEFAULT '',
  resume_path text NOT NULL DEFAULT '',
  domain_answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'applied'
    CHECK (status IN ('applied', 'shortlisted', 'interview', 'selected', 'rejected')),
  reviewer_notes text NOT NULL DEFAULT '',
  interview_notes text NOT NULL DEFAULT '',
  evaluation_score integer CHECK (evaluation_score IS NULL OR (evaluation_score BETWEEN 0 AND 100)),
  evaluated_by_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_applications_teams ON public.applications USING GIN (teams);
CREATE INDEX IF NOT EXISTS idx_applications_status ON public.applications (status);
CREATE UNIQUE INDEX IF NOT EXISTS uniq_application_email ON public.applications (lower(email));

-- 7. Finance & Treasury Ledger (Append-Only Truth Model)
CREATE TABLE IF NOT EXISTS public.finance_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sheet_id text NOT NULL DEFAULT 'general',
  sheet_name text NOT NULL DEFAULT 'General Club Treasury',
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  category text NOT NULL,
  payment_mode text NOT NULL CHECK (payment_mode IN ('UPI', 'Bank Transfer', 'Cash', 'Card', 'Requisition')),
  transaction_ref text NOT NULL DEFAULT '',
  transaction_date date NOT NULL,
  description text NOT NULL,
  added_by_email text NOT NULL,
  attachment_url text NOT NULL DEFAULT '',
  attachment_path text NOT NULL DEFAULT '',
  sponsor_inquiry_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_finance_sheet_id ON public.finance_transactions (sheet_id);
CREATE INDEX IF NOT EXISTS idx_finance_type ON public.finance_transactions (type);

-- 8. Sponsor Inquiries & Partnership Pipeline
CREATE TABLE IF NOT EXISTS public.sponsor_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_code text NOT NULL UNIQUE,
  organization_name text NOT NULL,
  contact_name text NOT NULL,
  email text NOT NULL CHECK (email = lower(email)),
  phone text NOT NULL DEFAULT '',
  website_or_linkedin text NOT NULL DEFAULT '',
  tier text NOT NULL CHECK (tier IN (
    'Title Sponsor',
    'Track Partner',
    'Community Patron',
    'In-Kind / Swag Partner',
    'Custom Collaboration'
  )),
  budget_range text NOT NULL DEFAULT '',
  event_interest text NOT NULL DEFAULT 'General Club Partnership',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'negotiating', 'confirmed', 'declined')),
  internal_notes text NOT NULL DEFAULT '',
  pledged_amount numeric(12,2) CHECK (pledged_amount IS NULL OR pledged_amount >= 0),
  synced_finance_tx_id uuid,
  handled_by_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_sponsors_status ON public.sponsor_inquiries (status);

-- 9. Contact / Connect Messages
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL CHECK (email = lower(email)),
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'unread'
    CHECK (status IN ('unread', 'replied', 'archived')),
  replied_by_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Immutable Audit Trail
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp timestamptz NOT NULL DEFAULT now(),
  actor_email text NOT NULL,
  actor_name text NOT NULL DEFAULT '',
  actor_role text NOT NULL,
  action_type text NOT NULL,
  target_module text NOT NULL,
  target_entity_id text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_timestamp ON public.activity_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_module ON public.activity_logs (target_module);

-- =============================================================================
-- Triggers: updated_at + Append-Only Immutability
-- =============================================================================

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_roles_updated ON public.user_roles;
CREATE TRIGGER trg_user_roles_updated
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_system_settings_updated ON public.system_settings;
CREATE TRIGGER trg_system_settings_updated
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_events_updated ON public.events;
CREATE TRIGGER trg_events_updated
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_registrations_updated ON public.registrations;
CREATE TRIGGER trg_registrations_updated
  BEFORE UPDATE ON public.registrations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_applications_updated ON public.applications;
CREATE TRIGGER trg_applications_updated
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_sponsors_updated ON public.sponsor_inquiries;
CREATE TRIGGER trg_sponsors_updated
  BEFORE UPDATE ON public.sponsor_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_contact_updated ON public.contact_messages;
CREATE TRIGGER trg_contact_updated
  BEFORE UPDATE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Append-only guards for finance_transactions and activity_logs
CREATE OR REPLACE FUNCTION public.prevent_row_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only; updates are strictly prohibited.', TG_TABLE_NAME;
END;
$$;

DROP TRIGGER IF EXISTS trg_finance_prevent_update ON public.finance_transactions;
CREATE TRIGGER trg_finance_prevent_update
  BEFORE UPDATE ON public.finance_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_row_update();

DROP TRIGGER IF EXISTS trg_activity_logs_prevent_update ON public.activity_logs;
CREATE TRIGGER trg_activity_logs_prevent_update
  BEFORE UPDATE ON public.activity_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_row_update();

-- =============================================================================
-- Storage Buckets (Resumes, Finance Invoices, Event Posters)
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('resumes', 'resumes', false, 5242880, ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('invoices', 'invoices', false, 5242880, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']),
  ('event-posters', 'event-posters', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;
