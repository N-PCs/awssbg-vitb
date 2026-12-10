-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- Migration: Add pass registration on/off controls
-- =============================================================================

-- Add columns to control premium and free pass registrations independently
ALTER TABLE public.system_settings
ADD COLUMN IF NOT EXISTS is_premium_pass_open BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS is_free_pass_open BOOLEAN NOT NULL DEFAULT TRUE;

COMMENT ON COLUMN public.system_settings.is_premium_pass_open IS 'Admin toggle to enable/disable premium pass registrations';
COMMENT ON COLUMN public.system_settings.is_free_pass_open IS 'Admin toggle to enable/disable free pass registrations';

-- Set defaults for existing row
UPDATE public.system_settings
SET is_premium_pass_open = TRUE,
    is_free_pass_open = TRUE
WHERE id = 'global';

-- Refresh PostgREST schema cache so new columns are immediately visible
NOTIFY pgrst, 'reload schema';
