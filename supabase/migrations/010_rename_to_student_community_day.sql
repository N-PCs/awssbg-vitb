-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 010_rename_to_student_community_day.sql
-- Rename any remaining "AWS Cloud Community Day" references in stored data
-- to "AWS Student Community Day".
-- =============================================================================

UPDATE public.events
SET
  slug = CASE
    WHEN slug = 'aws-cloud-community-day-2026' THEN 'aws-student-community-day-2026'
    ELSE regexp_replace(slug, 'aws-cloud-community-day', 'aws-student-community-day', 'gi')
  END,
  title = regexp_replace(title, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi'),
  tagline = regexp_replace(
    regexp_replace(tagline, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi'),
    'flagship\s+campus\s+cloud',
    'Flagship Campus Student',
    'gi'
  ),
  description = regexp_replace(description, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi'),
  long_bio = regexp_replace(long_bio, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi'),
  highlights = regexp_replace(highlights::text, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi')::jsonb
WHERE
  slug ~* 'aws-cloud-community-day'
  OR title ~* 'aws\s+cloud\s+community\s+day'
  OR tagline ~* 'aws\s+cloud\s+community\s+day'
  OR description ~* 'aws\s+cloud\s+community\s+day'
  OR long_bio ~* 'aws\s+cloud\s+community\s+day'
  OR highlights::text ~* 'aws\s+cloud\s+community\s+day';

UPDATE public.announcements
SET
  title = regexp_replace(title, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi'),
  body = regexp_replace(body, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi')
WHERE
  title ~* 'aws\s+cloud\s+community\s+day'
  OR body ~* 'aws\s+cloud\s+community\s+day';

UPDATE public.recruitment_domains
SET
  tagline = regexp_replace(
    regexp_replace(tagline, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi'),
    'flagship\s+campus\s+cloud',
    'Flagship Campus Student',
    'gi'
  ),
  description = regexp_replace(description, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi'),
  questions = regexp_replace(questions::text, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi')::jsonb
WHERE
  tagline ~* 'aws\s+cloud\s+community\s+day'
  OR description ~* 'aws\s+cloud\s+community\s+day'
  OR questions::text ~* 'aws\s+cloud\s+community\s+day';

UPDATE public.registrations
SET
  event_title = regexp_replace(event_title, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi')
WHERE
  event_title ~* 'aws\s+cloud\s+community\s+day';

UPDATE public.finance_transactions
SET
  sheet_name = regexp_replace(sheet_name, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi'),
  description = regexp_replace(description, 'aws\s+cloud\s+community\s+day', 'AWS Student Community Day', 'gi')
WHERE
  sheet_name ~* 'aws\s+cloud\s+community\s+day'
  OR description ~* 'aws\s+cloud\s+community\s+day';
