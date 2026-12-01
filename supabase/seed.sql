-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- seed.sql
-- Seeds Super Admin emails, System Settings, Recruitment Domains, and Events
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
  updated_by_email
) VALUES (
  'global',
  'AWS Student Builder Group — VIT Bhopal',
  'AWSSBG',
  true,
  (now() + interval '45 days'),
  true,
  'AWS SBG VIT Bhopal Core Recruitment & Upcoming Cloud Workshops are LIVE!',
  'Apply / Register',
  'recruitment',
  'aws@vitbhopal.ac.in',
  'INR',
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
    'Craft the comic-verse dark visual identity of AWS SBG VITB across event posters, reels, motion graphics, and digital product UI.',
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

-- 4. Published Club Events (matches homepage cards + paid bootcamp)
INSERT INTO public.events (
  id, slug, title, tagline, category, status, domain_scope,
  start_date, end_date, time_display, venue, mode, speaker, speakers_list, highlights,
  description, long_bio, max_capacity, current_registrations, registration_deadline,
  is_registration_open, registration_fee, created_by_email, created_by_name, published_at
) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'aws-student-community-day-vitb',
    'AWS Student Community Day',
    'Flagship Campus Cloud Summit with Global AWS Advocates',
    'Community Day',
    'published',
    'Technical',
    (now() + interval '21 days'),
    (now() + interval '21 days' + interval '4 hours'),
    '10:00 AM - 2:00 PM IST',
    'VIT Bhopal Auditorium & Cloud Labs',
    'In-Person',
    'Eric Hanchett, Eric Johnson, Nick Coult & Sheen Brisals',
    '["Eric Hanchett – Sr. Developer Advocate, AWS", "Eric Johnson – Principal Developer Advocate, AWS", "Nick Coult – Director, Serverless, AWS", "Sheen Brisals – AWS Serverless Hero"]'::jsonb,
    '["Keynotes by global AWS Developer Advocates", "Hands-on cloud architecture booths & swag", "Networking with AWS Community Builders & Heroes"]'::jsonb,
    'Join students and professionals to learn the latest in AWS Cloud, with workshops, networking, and insights from global AWS experts.',
    'AWS Student Community Day VIT Bhopal brings together student builders, AWS Heroes, and Principal Developer Advocates for a full-spectrum cloud experience covering serverless architectures, generative AI, and cloud-native engineering.',
    350,
    0,
    (now() + interval '19 days'),
    true,
    0,
    'neelpandeyofficial@gmail.com',
    'Neel Pandey',
    now()
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'serverless-architectures-with-lambda',
    'Serverless Architectures with Lambda',
    'Hands-On REST API Deployment with Lambda, API Gateway & DynamoDB',
    'Workshop',
    'published',
    'Technical',
    (now() + interval '30 days'),
    (now() + interval '30 days' + interval '3 hours'),
    '2:00 PM - 5:00 PM IST',
    'AB-1 Seminar Hall 204, VIT Bhopal',
    'In-Person',
    'AWS SBG Technical Lead Team',
    '["AWS SBG Core Technical Leads"]'::jsonb,
    '["Includes a live demo deploying a RESTful API in real-time and hands-on troubleshooting tips.", "Light refreshments will be provided. Attendees also receive exclusive access to a Lambda cheat sheet."]'::jsonb,
    'Dive into building serverless applications using AWS Lambda, API Gateway, and DynamoDB with real-time deployment.',
    'This practical workshop guides participants from zero to production-ready serverless APIs using AWS Lambda, Amazon API Gateway, and Amazon DynamoDB, including IAM least-privilege roles, cold-start optimization, and CloudWatch observability.',
    120,
    0,
    (now() + interval '28 days'),
    true,
    0,
    'neelpandeyofficial@gmail.com',
    'Neel Pandey',
    now()
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'aws-solutions-architect-study-group',
    'AWS Solutions Architect Study Group',
    'Weekly Guided Certification Track for SAA-C03',
    'Study Group',
    'published',
    'AI & Data Science',
    (now() + interval '38 days'),
    (now() + interval '38 days' + interval '2 hours'),
    'Weekly Saturdays | 5:00 PM IST',
    'Hybrid — VIT Bhopal & Virtual Discord',
    'Hybrid',
    'Certified AWS Student Builders',
    '["AWS Certified Solutions Architects (SBG Mentors)"]'::jsonb,
    '["Access a shared repository of practice exams and study guides curated by certified architects.", "Virtual participation available with dedicated Q&A support between sessions."]'::jsonb,
    'Prepare for the AWS Solutions Architect Associate certification with guided weekly study sessions and practice labs.',
    'A structured 6-week peer cohort designed to help students master VPC networking, IAM, S3, EC2 auto-scaling, high-availability databases, and AWS Well-Architected Framework principles toward earning the AWS SAA-C03 credential.',
    0,
    0,
    (now() + interval '36 days'),
    true,
    0,
    'neelpandeyofficial@gmail.com',
    'Neel Pandey',
    now()
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'cloud-builders-genai-bootcamp',
    'GenAI & Bedrock Cloud Bootcamp',
    'Full-Day Paid Intensive Lab with Official Sandbox Credits & Certificate',
    'Bootcamp',
    'published',
    'AI & Data Science',
    (now() + interval '45 days'),
    (now() + interval '45 days' + interval '6 hours'),
    '9:30 AM - 3:30 PM IST',
    'VIT Bhopal Innovation Lab',
    'In-Person',
    'AWS AI & Cloud Mentors',
    '["AWS SBG AI & Data Science Leads"]'::jsonb,
    '["Dedicated AWS sandbox account credits included", "Build & deploy a production RAG chatbot on Amazon Bedrock", "Verified completion certificate & swags"]'::jsonb,
    'Build and deploy production Generative AI applications using Amazon Bedrock, Knowledge Bases, and serverless Python APIs.',
    'An intensive hands-on bootcamp covering foundation model orchestration on Amazon Bedrock, vector retrieval pipelines, guardrails, cost optimization, and live deployment on AWS Lambda + React.',
    80,
    0,
    (now() + interval '42 days'),
    true,
    199,
    'neelpandeyofficial@gmail.com',
    'Neel Pandey',
    now()
  )
ON CONFLICT (id) DO NOTHING;
