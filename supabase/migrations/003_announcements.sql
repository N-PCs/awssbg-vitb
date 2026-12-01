-- =============================================================================
-- 003_announcements.sql
-- Multi-announcement management table + RLS + initial seed
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 160),
  body text NOT NULL DEFAULT '',
  badge text NOT NULL DEFAULT 'Announcement',
  cta_label text NOT NULL DEFAULT 'Explore',
  cta_target text NOT NULL DEFAULT 'events'
    CHECK (cta_target IN ('events', 'recruitment', 'sponsors', 'contact', 'about', 'home')),
  is_active boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 1,
  expires_at timestamptz,
  created_by_email text NOT NULL DEFAULT 'neelpandeyofficial@gmail.com',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_announcements_active ON public.announcements (is_active, priority DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_announcements_updated ON public.announcements;
CREATE TRIGGER trg_announcements_updated
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS announcements_select ON public.announcements;
CREATE POLICY announcements_select ON public.announcements
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR public.current_app_role() IN ('super_admin', 'faculty_coordinator')
  );

INSERT INTO public.announcements (id, title, body, badge, cta_label, cta_target, is_active, priority, created_by_email)
VALUES (
  '22222222-2222-4222-8222-222222222201',
  'AWS SBG VIT Bhopal Core Recruitment & Upcoming Cloud Workshops are LIVE!',
  'Apply for Technical, AI & Data Science, Design, Content, or Management & PR teams before the deadline.',
  'LIVE',
  'Apply / Register',
  'recruitment',
  true,
  10,
  'neelpandeyofficial@gmail.com'
) ON CONFLICT (id) DO NOTHING;
