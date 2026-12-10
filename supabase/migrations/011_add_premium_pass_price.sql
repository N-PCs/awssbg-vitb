-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- Migration: Add premium_pass_price to system_settings
-- =============================================================================

-- Add premium_pass_price column to system_settings table
ALTER TABLE public.system_settings
ADD COLUMN IF NOT EXISTS premium_pass_price INTEGER NOT NULL DEFAULT 249;

COMMENT ON COLUMN public.system_settings.premium_pass_price IS 'Dynamic premium pass price in INR for Community Day and events';

-- Update existing row to have the new default price
UPDATE public.system_settings
SET premium_pass_price = 249
WHERE id = 'global' AND premium_pass_price IS NULL;
