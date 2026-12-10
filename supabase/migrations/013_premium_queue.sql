-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 013_premium_queue.sql
-- Dedicated Premium Pass Queue (separate from registrations & seat capacity)
-- =============================================================================

-- 1. Add admin toggle for launching/closing the Premium Queue
ALTER TABLE public.system_settings
ADD COLUMN IF NOT EXISTS is_premium_queue_open BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.system_settings.is_premium_queue_open IS 'Admin toggle to launch/close the Premium Pass queue independently of registrations';

UPDATE public.system_settings
SET is_premium_queue_open = COALESCE(is_premium_queue_open, FALSE)
WHERE id = 'global';

-- 2. Dedicated premium_queue table (completely separate from public.registrations)
CREATE TABLE IF NOT EXISTS public.premium_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  reg_number text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  branch text NOT NULL DEFAULT '',
  year_semester text NOT NULL DEFAULT '',
  department text NOT NULL DEFAULT '',
  residence_type text NOT NULL DEFAULT 'Hosteller',
  already_paid boolean NOT NULL DEFAULT false,
  transaction_ref text NOT NULL DEFAULT '',
  payment_proof_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'waiting'
    CHECK (status IN ('waiting', 'invited', 'converted', 'removed')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_premium_queue_event_email_active
  ON public.premium_queue (event_id, lower(email))
  WHERE status <> 'removed';

CREATE INDEX IF NOT EXISTS idx_premium_queue_event_status_created
  ON public.premium_queue (event_id, status, created_at ASC);

DROP TRIGGER IF EXISTS trg_premium_queue_updated ON public.premium_queue;
CREATE TRIGGER trg_premium_queue_updated
  BEFORE UPDATE ON public.premium_queue
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.premium_queue ENABLE ROW LEVEL SECURITY;

-- Deny direct client reads/writes; API server accesses via service_role
DROP POLICY IF EXISTS premium_queue_no_direct_select ON public.premium_queue;
CREATE POLICY premium_queue_no_direct_select ON public.premium_queue
  FOR SELECT USING (false);

DROP POLICY IF EXISTS premium_queue_no_direct_insert ON public.premium_queue;
CREATE POLICY premium_queue_no_direct_insert ON public.premium_queue
  FOR INSERT WITH CHECK (false);

DROP POLICY IF EXISTS premium_queue_no_direct_update ON public.premium_queue;
CREATE POLICY premium_queue_no_direct_update ON public.premium_queue
  FOR UPDATE USING (false);

DROP POLICY IF EXISTS premium_queue_no_direct_delete ON public.premium_queue;
CREATE POLICY premium_queue_no_direct_delete ON public.premium_queue
  FOR DELETE USING (false);

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
