-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- seed.sql
-- Seeds Super Admin emails, System Settings, Recruitment Domains, and Event
-- =============================================================================

-- 1. Global System Settings
INSERT INTO public.system_settings (
  id,
  organization_name,
  organization_short,
  is_hiring_open,
  hiring_deadline,
  show_announcement,
  announcement_headline,
  announcement_cta_label,
  announcement_cta_target,
  contact_email,
  payment_currency,
  premium_pass_price,
  is_premium_pass_open,
  is_free_pass_open,
  updated_by_email
) VALUES (
  'global',
  'AWS Student Builder Group — VIT Bhopal',
  'AWSSBG',
  true,
  (now() + interval '45 days'),
  true,
  'AWS Student Community Day — 24 Dec 2026! Registrations Open Now.',
  'Book Ticket',
  'community-day',
  'aws@vitbhopal.ac.in',
  'INR',
  249,
  true,
  true,
  'neelpandeyofficial@gmail.com'
) ON CONFLICT (id) DO NOTHING;

-- 2. Pre-Seeded Super Admin Emails
INSERT INTO public.user_roles (email, full_name, role, lead_domain, title, is_active, assigned_by_email)
VALUES
  ('neelpandeyofficial@gmail.com', 'Neel Pandey', 'super_admin', 'None', 'Platform Super Admin', true, 'system@awssbg.vitb'),
  ('neel.24bce10303@vitbhopal.ac.in', 'Neel Pandey (VITB)', 'super_admin', 'None', 'Executive Super Admin', true, 'system@awssbg.vitb'),
  ('arsh.24bce10568@vitbhopal.ac.in', 'Arsh Bakshi', 'super_admin', 'None', 'Executive Super Admin', true, 'system@awssbg.vitb'),
  ('ayushman.24bce10404@vitbhopal.ac.in', 'Ayushman', 'super_admin', 'None', 'Executive Super Admin', true, 'system@awssbg.vitb')
ON CONFLICT (email) DO UPDATE
  SET role = 'super_admin',
      lead_domain = 'None',
      is_active = true;

-- 3. Recruitment Domains (with custom domain questions)
INSERT INTO public.recruitment_domains (id, name, tagline, description, required_skills, is_open, questions, sort_order)
VALUES
  (
    'Technical',
    'Technical',
    'Cloud Infrastructure, Serverless, DevOps & Full-Stack',
    'Architect scalable AWS solutions, run hands-on cloud labs, build automation tools, and mentor peers on EC2, Lambda, Docker, and CI/CD.',
    '["AWS Core Services", "Linux / Git", "Node.js / Python / TypeScript", "Docker / CI-CD"]'::jsonb,
    true,
    '[
      {"id": "tech_project", "label": "Link or describe your best cloud/software project", "type": "textarea", "required": true, "placeholder": "Describe architecture, AWS services or stack used..."},
      {"id": "tech_aws_exp", "label": "Which AWS services have you experimented with?", "type": "text", "required": true, "placeholder": "e.g., EC2, S3, Lambda, DynamoDB"}
    ]'::jsonb,
    1
  ),
  (
    'AI & Data Science',
    'AI & Data Science',
    'Amazon Bedrock, SageMaker, GenAI & MLOps',
    'Build Generative AI workflows, RAG pipelines, and ML models using Amazon SageMaker, Bedrock, and modern Python ML ecosystems.',
    '["Python", "PyTorch / Scikit-learn", "LLMs & Prompt Engineering", "AWS Bedrock / SageMaker"]'::jsonb,
    true,
    '[
      {"id": "ai_model", "label": "Describe an AI/ML problem or GenAI workflow you built or want to build", "type": "textarea", "required": true},
      {"id": "ai_notebook", "label": "Kaggle / HuggingFace / Colab Link (optional)", "type": "url", "required": false}
    ]'::jsonb,
    2
  ),
  (
    'Design & Media',
    'Design & Media',
    'Visual Identity, Motion Graphics, UI/UX & Video',
    'Craft the visual identity of AWS SBG VITB across event posters, reels, motion graphics, and digital product UI.',
    '["Figma", "Illustrator / Photoshop", "Premiere Pro / After Effects", "UI Systems"]'::jsonb,
    true,
    '[
      {"id": "design_portfolio", "label": "Behance / Dribbble / Figma / Drive Portfolio URL", "type": "url", "required": true},
      {"id": "design_tools", "label": "Primary design & editing tools you master", "type": "text", "required": true}
    ]'::jsonb,
    3
  ),
  (
    'Content & Editorial',
    'Content & Editorial',
    'Technical Blogs, Documentation, Copy & Storytelling',
    'Author AWS deep-dive guides, speaker spotlights, social copy, newsletters, and crisp event narratives for the builder community.',
    '["Technical Writing", "Social Copywriting", "Research", "Editorial Strategy"]'::jsonb,
    true,
    '[
      {"id": "content_sample", "label": "Link to a blog post, Medium article, or writing sample", "type": "url", "required": false},
      {"id": "content_pitch", "label": "Write a 3-line promotional hook for an AWS Serverless Hackathon", "type": "textarea", "required": true}
    ]'::jsonb,
    4
  ),
  (
    'Management & PR',
    'Management & PR',
    'Operations, Sponsorships, Speaker Relations & Community',
    'Lead event logistics, sponsor outreach, university coordination, and speaker hospitality for 500+ attendee flagship summits.',
    '["Event Operations", "Sponsorship Outreach", "Public Speaking", "Team Coordination"]'::jsonb,
    true,
    '[
      {"id": "pr_scenario", "label": "How would you pitch a tech startup to sponsor an AWS Student Community Day?", "type": "textarea", "required": true},
      {"id": "pr_experience", "label": "Prior event management or outreach experience", "type": "text", "required": false}
    ]'::jsonb,
    5
  )
ON CONFLICT (id) DO NOTHING;

-- 4. Single Published Flagship Event: AWS Student Community Day (24th December 2026)
INSERT INTO public.events (
  id, slug, title, tagline, category, status, domain_scope,
  start_date, end_date, time_display, venue, mode, speaker, speakers_list, highlights,
  description, long_bio, max_capacity, current_registrations, registration_deadline,
  is_registration_open, registration_fee, created_by_email, created_by_name, published_at
) VALUES (
  '11111111-1111-4111-8111-111111111101',
  'aws-student-community-day-2026',
  'AWS Student Community Day',
  'Flagship Campus Student Summit — Free Pass & Premium Pass (INR 179)',
  'Community Day',
  'published',
  'Technical',
  '2026-12-24T10:00:00+05:30',
  '2026-12-24T17:00:00+05:30',
  '10:00 AM - 5:00 PM IST',
  'VIT Bhopal Auditorium & Cloud Labs',
  'In-Person',
  'Global AWS Advocates, Heroes & Community Builders',
  '["AWS Developer Advocates & Community Builders", "Industry Cloud Architects & GenAI Practitioners", "VIT Bhopal AWS SBG Core Mentors"]'::jsonb,
  '["Free Pass (Standard Ticket) & Premium Pass (INR 179 — Swag Kit, Priority Seating & Workshop Access)", "Keynotes, live serverless & GenAI demos, and hands-on cloud booths", "Manual verification — tickets stay On Hold until approved"]'::jsonb,
  'Join student builders and cloud professionals on 24 Dec 2026 for AWS Student Community Day at VIT Bhopal.',
  'AWS Student Community Day at VIT Bhopal on 24 Dec 2026 brings together student developers, AWS Community Builders, and cloud architects for keynotes, serverless engineering, Amazon Bedrock GenAI, DevOps, and cloud security.',
  250,
  0,
  '2026-12-23T23:59:59+05:30',
  true,
  179,
  'neelpandeyofficial@gmail.com',
  'Neel Pandey',
  now()
)
ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  title = EXCLUDED.title,
  tagline = EXCLUDED.tagline,
  status = 'published',
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date,
  time_display = EXCLUDED.time_display,
  registration_deadline = EXCLUDED.registration_deadline,
  is_registration_open = true,
  registration_fee = 179,
  description = EXCLUDED.description,
  long_bio = EXCLUDED.long_bio;
