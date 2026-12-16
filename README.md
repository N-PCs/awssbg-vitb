# ☁️ AWS Student Builder Group — VIT Bhopal

<div align="center">

![React](https://img.shields.io/badge/React-18.2-333333?style=for-the-badge&logo=react&logoColor=black&labelColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.4-333333?style=for-the-badge&logo=typescript&logoColor=white&labelColor=3178C6)
![Vite](https://img.shields.io/badge/Vite-5.4-333333?style=for-the-badge&logo=vite&logoColor=white&labelColor=646CFF)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-333333?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=06B6D4)
![Vercel](https://img.shields.io/badge/Vercel-Serverless-333333?style=for-the-badge&logo=vercel&logoColor=white&labelColor=000000)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_&_Auth-333333?style=for-the-badge&logo=supabase&logoColor=white&labelColor=3ECF8E)
![Upstash Redis](https://img.shields.io/badge/Upstash-Redis_REST-333333?style=for-the-badge&logo=redis&logoColor=white&labelColor=DC382D)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Media_&_Proofs-333333?style=for-the-badge&logo=cloudinary&logoColor=white&labelColor=3448C5)
![Vitest](https://img.shields.io/badge/Vitest-2.1-333333?style=for-the-badge&logo=vitest&logoColor=white&labelColor=6E9F18)

<br />

A production-grade, full-stack community portal and operational management engine for the **AWS Student Builder Group (SBG) — VIT Bhopal University**. Unifies a high-contrast public showcase (AWS Student Community Day, two-pass registrations, Premium Pass Queue, recruitment, sponsors, gallery, and interactive team maps) with **Upstash Redis edge caching**, **4-tier role-gated management**, **PostgreSQL RLS & atomic RPCs**, **optimistic UI**, and **in-browser Data Science & Anomaly Detection**.

**Official Contact → [aws@vitbhopal.ac.in](mailto:aws@vitbhopal.ac.in)** &nbsp;|&nbsp; **Instagram → [@awscloudclub.vitb](https://www.instagram.com/awscloudclub.vitb)** &nbsp;|&nbsp; **LinkedIn → [AWS SBG VITB](https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy/)**

</div>

---

## Key Features

- ⚡ **Multi-Tier Edge & Upstash Redis Caching** — Public settings, active announcements, published events, and recruitment domains hydrate via `/api/settings?include=bootstrap` using **Vercel Edge CDN** (`s-maxage=15, stale-while-revalidate=120`), **Upstash Redis REST** (`api/_lib/redis.ts` with automatic TTL-bounded in-memory fallback and write-through invalidation), and a client-side `localStorage` SWR cache (`awssbg_public_bootstrap_v6`).
- 🚀 **Optimistic UI & Scoped Admin Refreshes** — Admin mutations update React state in-place with automatic error rollback (`RegistrationsAdminTab`), and each admin tab performs targeted slice refreshes instead of reloading the full 9-table dashboard or forcing full-page reloads.
- 📊 **Registrant Data Science, OLS Forecasting & Anomaly Detection** — Pure TypeScript analytics engine (`src/lib/analyticsEngine.ts`) powering the **Data & Risk Analytics** admin tab (`AnalyticsAdminTab.tsx`):
  - **Sellout Time Forecasting:** Hourly registration velocity + Ordinary Least Squares (OLS) linear regression (`slope`, `R²`, predicted hours to sellout).
  - **Cohort & Funnel Analytics:** Breakdowns by Branch, Year/Semester, Residence Type (`Hosteller` vs. `Day Scholar`), Check-in Rate %, and conversion funnel.
  - **Payment & Identity Fraud Scoring:** Deterministic `0–100` risk scoring for duplicate/malformed UTRs, email vs. registration number mismatches, shared phones, and burst submissions — surfaced as inline **Risk Badges** in `RegistrationsAdminTab`.
- 🎟️ **Community Day Two-Pass Registration & Premium Queue** — Dedicated `/community-day` portal supporting **Free Pass** and **Premium Pass** (UPI QR + Cloudinary payment screenshot upload + UTR verification) with `@vitbhopal.ac.in` Google/Magic-Link enforcement, atomic PostgreSQL capacity locks (`rpc_create_event_registration`), and a live **Premium Pass Queue** (`/api/premium-queue`) when seats are closed or full.
- 🔍 **Live Ticket Lookup & Interactive 3D / PDF Passes** — Participants can inspect registration status (`confirmed`, `pending_verification`, `on_hold`, `revoked`, `waitlisted`) by Registration Code or signed-in account, view interactive passes (`TicketPassCard`), and export branded **PDF Event Passes** via `jsPDF`.
- 🛡️ **4-Tier Cryptographic RBAC, Hardened CORS & PostgreSQL RLS** — Enforces `super_admin`, `faculty_coordinator`, `team_lead`, and `member` roles across Vercel API routes (`authenticateRequest` with Redis-backed actor cache and cache-bypass refresh), Supabase Auth, and PostgreSQL RLS. Hardened with strict CORS origin validation, CSP security headers (`vercel.json`), sliding-window rate limiting (`api/_lib/rateLimit.ts`), runtime enum checks, and frontend `isSafeHttpUrl` / `isValidCloudinaryProofUrl` guards.
- 🔄 **Centralized Event Lifecycle State Machine** — Server-enforced `draft` → `published` → `archived` transitions (`rpc_transition_event_lifecycle`) with optimistic concurrency (`version`), immutable columns, and audit logging.
- 🧑‍💻 **Scoped Recruitment Pipeline** — Public `/recruitment` portal with live countdown timers, domain cards, resume uploads, and dynamic domain questions. Tracks `applied` → `shortlisted` → `interview` → `selected` → `rejected` with server-side domain scoping for `team_lead` reviewers.
- 💰 **Append-Only Finance & Treasury Ledger** — Event-wise and general club treasury sheets restricted to `super_admin` (read/write) and `faculty_coordinator` (read-only oversight), featuring derived balances, formal **PDF Financial Statements**, and multi-sheet **Excel (`.xlsx`)** exports.
- 🤝 **Sponsor Outreach & Contact Inbox** — Dedicated sponsor inquiry pipeline (`sponsor_inquiries`) with one-click Finance Treasury sync and contact message management.
- 📜 **Immutable Audit Trail & Disaster Recovery** — Append-only `activity_logs` paired with JSON backup snapshots and safe partial restore for `super_admin`.
- 🧩 **Offline / Local Fallback Engine** — Full in-memory + `localStorage` fallback store (`fallbackStore`) enables UI previews, demos, and automated testing without requiring live Supabase or Redis credentials.

---

## System Architecture

```mermaid
flowchart TB
    classDef clientStyle fill:#002b36,stroke:#00f3ff,stroke-width:2px,color:#00f3ff
    classDef clientBox fill:#003847,stroke:#00f3ff,stroke-width:1.5px,color:#ffffff

    classDef frontendStyle fill:#2a2800,stroke:#ffee00,stroke-width:2px,color:#ffee00
    classDef frontendBox fill:#383500,stroke:#ffee00,stroke-width:1.5px,color:#ffffff

    classDef apiStyle fill:#002e0c,stroke:#00ff66,stroke-width:2px,color:#00ff66
    classDef apiBox fill:#004212,stroke:#00ff66,stroke-width:1.5px,color:#ffffff

    classDef storageStyle fill:#2e0026,stroke:#ff00bb,stroke-width:2px,color:#ff00bb
    classDef dbBox fill:#003820,stroke:#00ff99,stroke-width:1.5px,color:#ffffff
    classDef mediaBox fill:#001f3f,stroke:#39cccc,stroke-width:1.5px,color:#ffffff
    classDef redisBox fill:#3a0c0c,stroke:#ff5555,stroke-width:1.5px,color:#ffffff

    subgraph Clients["Public & Internal Users"]
        Public["Public Visitors & Students\n(/, /community-day, /about, /gallery, /recruitment)"]
        Admin["Board, Faculty & Team Leads\n(/admin Management Panel)"]
    end

    subgraph Frontend["Frontend SPA (React 18 + Vite 5 + Tailwind)"]
        Router["App SPA Router & ErrorBoundary\n(Lazy-Loaded Modules + Optimistic UI)"]
        Cache["SWR Bootstrap Cache & fallbackStore\n(Instant Hydration + Offline Mode)"]
        Analytics["Analytics & Anomaly Engine\n(OLS Sellout Forecast + Risk Scoring)"]
        Exports["Client Export Engine\n(jsPDF Passes, Dossiers & XLSX)"]
    end

    subgraph Serverless["Trusted API Layer (Vercel Serverless Functions)"]
        AuthGuard["Auth, RBAC, Strict CORS & Rate Limit\n(Supabase Auth Verify + Actor Cache)"]
        PublicAPI["Public & Student Endpoints\n(/api/settings, /api/registrations, /api/premium-queue, /api/sponsors, /api/contact)"]
        AdminAPI["Privileged Endpoints\n(/api/events, /api/recruitment, /api/finance, /api/admin, /api/auth)"]
    end

    subgraph Storage["Data, Cache, Auth & Media Tier"]
        Redis[("Upstash Redis REST\n(Bootstrap Cache + Shared Actor Cache)")]
        SupabaseDB[("Supabase PostgreSQL\n(RLS Policies, Atomic RPCs, Audit Triggers)")]
        SupabaseAuth["Supabase Auth\n(Google SSO + Magic Link + Custom Claims)"]
        Cloudinary["Cloudinary CDN\n(Unsigned Payment Screenshot Uploads)"]
    end

    class Public,Admin clientBox
    class Router,Cache,Analytics,Exports frontendBox
    class AuthGuard,PublicAPI,AdminAPI apiBox
    class SupabaseDB dbBox
    class Redis redisBox
    class SupabaseAuth,Cloudinary mediaBox

    class Clients clientStyle
    class Frontend frontendStyle
    class Serverless apiStyle
    class Storage storageStyle

    Public & Admin --> Router
    Router <--> Cache
    Admin --> Analytics
    Router --> Exports
    Router == "HTTPS REST (/api/*)" ==> PublicAPI & AdminAPI
    PublicAPI & AdminAPI --> AuthGuard
    PublicAPI & AdminAPI <--> Redis
    PublicAPI & AdminAPI == "Service Role RPC & Queries" ==> SupabaseDB
    Admin & Public -. "Sign-In & Token Refresh" .-> SupabaseAuth
    AuthGuard -. "Token Verification" .-> SupabaseAuth
    Public -. "Direct Payment Proof Upload" .-> Cloudinary
```

---

## Core Interactive Workflows

### 1. Two-Pass Event Registration, Anomaly Scoring & QR Verification Flow

```mermaid
sequenceDiagram
    actor Attendee as @vitbhopal.ac.in Student
    participant UI as CommunityDayPage (/community-day)
    participant Cloud as Cloudinary CDN
    participant API as /api/registrations
    participant Redis as Upstash Redis
    participant RPC as PostgreSQL Atomic RPC
    actor Admin as Super Admin (/admin)

    Attendee->>UI: Sign in with @vitbhopal.ac.in + Select Pass Tier
    alt Free Pass
        UI->>API: POST /api/registrations (passType: 'free')
    else Paid / Premium Pass (QR + Payment Proof)
        UI-->>Attendee: Display Club UPI QR & UPI ID
        Attendee->>Cloud: Upload Payment Screenshot (Unsigned Preset)
        Cloud-->>UI: { secure_url, public_id }
        UI->>API: POST /api/registrations (passType: 'paid', paymentProofUrl, transactionRef)
    end
    API->>RPC: rpc_create_event_registration(...) + capacity trigger
    RPC-->>API: Registration Record (status: 'on_hold' / 'pending_verification')
    API->>Redis: DEL awssbg:public_bootstrap:v1
    API-->>UI: { registrationCode, status }

    Note over Admin: AnalyticsEngine scores UTR duplicates,<br/>roll mismatches & submission bursts
    Admin->>API: PATCH /api/registrations (action: 'verify' | 'hold' | 'revoke')
    API->>RPC: rpc_admin_manage_registration(...) + Audit Log
    API->>Redis: DEL awssbg:public_bootstrap:v1
    RPC-->>Admin: Optimistic UI Confirmed
```

---

### 2. Multi-Layer Bootstrap Caching & Invalidation Flow

```mermaid
sequenceDiagram
    participant Browser as Client Browser
    participant Local as localStorage SWR Cache (v6)
    participant Edge as Vercel Edge CDN
    participant API as /api/settings?include=bootstrap
    participant Redis as Upstash Redis REST
    participant DB as Supabase PostgreSQL

    Browser->>Local: readCachedPublicBootstrap()
    alt Cached Snapshot Available
        Local-->>Browser: Render Settings, Events, Announcements & Domains Instantly
    else Cold Visit
        Browser-->>Browser: Render fallbackStore seed defaults
    end

    Browser->>Edge: GET /api/settings?include=bootstrap
    alt Edge Cache Hit (s-maxage=15, SWR=120)
        Edge-->>Browser: 200 OK (Edge Hit)
    else Edge Cache Miss
        Edge->>API: Invoke Serverless Function
        API->>Redis: GET awssbg:public_bootstrap:v1
        alt Redis Hit
            Redis-->>API: Cached JSON (X-Cache: HIT)
        else Redis Miss
            API->>DB: Parallel Promise.all([settings, announcements, events, domains])
            DB-->>API: Fresh Rows
            API->>Redis: SETEX awssbg:public_bootstrap:v1 (20s TTL)
        end
        API-->>Edge: JSON Payload + Cache-Control Header
        Edge-->>Browser: 200 OK
    end
```

---

## Tech Stack Overview

| Component | Technology | Role in Platform | Notes / Optimization |
|---|---|---|---|
| **UI Framework** | [React 18](https://react.dev/) + [TypeScript 5.4](https://www.typescriptlang.org/) | Public portal & management panel SPA | Optimistic state updates + lazy-loaded route chunks |
| **Build Tool** | [Vite 5.4](https://vitejs.dev/) | Fast HMR dev server & Rollup bundler | Content-hashed assets + manual vendor chunk splitting |
| **Styling** | [Tailwind CSS 3.4](https://tailwindcss.com/) + Custom CSS | Poster-inspired light/dark UI & torn dividers | Custom `theme.tsx` provider |
| **API Layer** | [Vercel Serverless Functions](https://vercel.com/docs/functions) (`@vercel/node`) | Trusted server endpoints (`api/*.ts`) | Separate `tsconfig.api.json` typecheck + strict CORS |
| **Distributed Cache** | [Upstash Redis](https://upstash.com/) (REST API via `fetch`) | Cross-instance bootstrap & actor caching | Zero extra npm dependencies + in-memory TTL fallback |
| **Database & Auth** | [Supabase](https://supabase.com/) (PostgreSQL + Auth) | Relational storage, RLS, atomic RPCs & SSO | `custom_access_token_hook` + capacity lock triggers |
| **Data Science & ML** | Pure TypeScript (`analyticsEngine.ts`) | OLS sellout forecasting, cohorts & fraud scoring | Runs client-side with zero latency or external API cost |
| **Media Storage** | [Cloudinary](https://cloudinary.com/) | Payment screenshot proof uploads | Direct unsigned client upload + strict domain validation |
| **Document Exports** | [jsPDF](https://github.com/parallax/jsPDF) + [SheetJS (`xlsx`)](https://sheetjs.com/) | Event passes, financial statements, dossiers & workbooks | 100% client-side generation |
| **Testing** | [Vitest 2.1](https://vitest.dev/) | Unit, security, analytics, handler & UI tests | 6 test suites (45 tests) running in <5s offline |

---

## Implementation Phases Documentation

Detailed notes for recent performance, caching, and data science upgrades are documented in:
- [PHASE_1_PERFORMANCE_OPTIMISTIC_UI.md](file:///home/neelpandey/awssbg-vitb/PHASE_1_PERFORMANCE_OPTIMISTIC_UI.md) — Scoped admin refreshes, removal of forced reloads, optimistic UI, CDN headers, and removal of redundant pre-RPC queries.
- [PHASE_2_REDIS_CACHE_RATE_LIMIT.md](file:///home/neelpandey/awssbg-vitb/PHASE_2_REDIS_CACHE_RATE_LIMIT.md) — Upstash Redis REST integration, shared auth actor cache, bootstrap caching, and write-through invalidation.
- [PHASE_3_DATA_SCIENCE_ANALYTICS.md](file:///home/neelpandey/awssbg-vitb/PHASE_3_DATA_SCIENCE_ANALYTICS.md) — OLS linear regression sellout forecasting, cohort breakdowns, and registration/payment anomaly scoring.

---

## Repository Structure

```
awssbg-vitb/
├── README.md                              # Project documentation
├── SPEC.md                                # Core architectural & RBAC specifications
├── PHASE_1_PERFORMANCE_OPTIMISTIC_UI.md   # Phase 1 performance & optimistic UI notes
├── PHASE_2_REDIS_CACHE_RATE_LIMIT.md      # Phase 2 Upstash Redis caching notes
├── PHASE_3_DATA_SCIENCE_ANALYTICS.md      # Phase 3 data science & anomaly scoring notes
├── package.json                           # Scripts & dependencies
├── vercel.json                            # Vite build, CSP/security headers & SPA rewrites
├── vite.config.ts                         # Vite bundler & manualChunk splitting
├── tsconfig.json                          # Frontend TypeScript configuration
├── tsconfig.api.json                      # Serverless API TypeScript configuration
├── tailwind.config.cjs                    # Tailwind theme configuration
├── .env.example                           # Environment variable template
│
├── api/                                   # Vercel Serverless Functions
│   ├── _lib/
│   │   ├── auth.ts                        # JWT/Supabase verification, RBAC, Redis actor cache & audit logger
│   │   ├── http.ts                        # JSON/error responders, safeInternalError & strict CORS
│   │   ├── mappers.ts                     # Snake-case DB row to camelCase mappers
│   │   ├── rateLimit.ts                   # Sliding-window rate limiter
│   │   ├── redis.ts                       # Upstash Redis REST client + in-memory TTL fallback
│   │   └── supabaseAdmin.ts               # Service-role Supabase client singleton
│   ├── admin.ts                           # Dashboard aggregation, oversight KPIs, audit logs, backup & restore
│   ├── auth.ts                            # Actor profile, cache-bypass refresh, role roster & assignment
│   ├── contact.ts                         # Public contact intake & admin inbox
│   ├── events.ts                          # Event CRUD, lifecycle transitions & cache invalidation
│   ├── finance.ts                         # Append-only treasury ledger endpoints
│   ├── health.ts                          # Service, Supabase & Cloudinary healthcheck
│   ├── premium-queue.ts                   # Premium Pass Queue summary, join & RBAC-protected admin API
│   ├── recruitment.ts                     # Domain config & candidate evaluation pipeline
│   ├── registrations.ts                   # Two-pass registration intake, lookup, override & QR review
│   ├── settings.ts                        # Redis/Edge-cached bootstrap & announcements CRUD
│   └── sponsors.ts                        # Sponsor inquiry intake & pipeline management
│
├── src/                                   # React Frontend Application
│   ├── assets/
│   │   ├── images/                        # Club media, hero videos & leadership photos
│   │   └── services/                      # Official AWS service icons
│   ├── components/
│   │   ├── admin/
│   │   │   ├── AnalyticsAdminTab.tsx      # Data science, OLS velocity chart & anomaly risk queue
│   │   │   ├── AnnouncementsSettingsTab.tsx # Announcements, roles & instant settings controls
│   │   │   ├── EventsAdminTab.tsx         # Event draft/publish/archive controls
│   │   │   ├── PremiumQueueAdminTab.tsx   # Queue entries review, export & clear actions
│   │   │   ├── RecruitmentAdminTab.tsx    # Candidate review & domain settings
│   │   │   ├── RegistrationsAdminTab.tsx  # Optimistic check-in, verification & inline Risk Badges
│   │   │   └── SponsorsContactTab.tsx     # Sponsor pipeline & contact messages
│   │   ├── AboutOverviewPage.tsx          # Club overview & leadership page
│   │   ├── about.tsx                      # Team page with interactive photo hotspots
│   │   ├── AnnouncementBanner.tsx         # Live dismissible announcement bar
│   │   ├── app.tsx                        # SPA router, bootstrap hydration & ErrorBoundary
│   │   ├── BrandLogo.tsx                  # Club brand mark component
│   │   ├── CommunityDayPage.tsx           # Dedicated AWS Student Community Day portal & passes
│   │   ├── DockNavbar.tsx                 # Floating dock navigation + theme toggle
│   │   ├── ErrorBoundary.tsx              # Graceful runtime error fallback UI
│   │   ├── EventModal.tsx                 # Two-pass registration, QR upload & pass lookup
│   │   ├── GalleryPage.tsx                # Event gallery showcase page
│   │   ├── homepage.tsx                   # Hero, domains, events, sponsors & board
│   │   ├── IntroSplash.tsx                # Initial load splash animation
│   │   ├── Lanyard.tsx                    # Interactive 3D lanyard badge component
│   │   ├── ManagementPanel.tsx            # 4-tier RBAC admin cockpit with scoped tab refreshers
│   │   ├── PillNav.tsx                    # Pill navigation bar
│   │   ├── PixelCard.tsx                  # Interactive pixel card component
│   │   ├── RecruitmentPage.tsx            # Public hiring portal & application form
│   │   ├── SiteFooter.tsx                 # Footer with socials & quick navigation
│   │   ├── SponsorSection.tsx             # Sponsor outreach form & tier showcase
│   │   └── TicketPassCard.tsx             # Digital pass card & PDF download UI
│   ├── lib/
│   │   ├── analyticsEngine.ts             # OLS sellout forecast, cohort stats & fraud anomaly scorer
│   │   ├── apiClient.ts                   # Typed fetch client + SWR bootstrap cache (v6)
│   │   ├── exports.ts                     # jsPDF & SheetJS (.xlsx) export generators
│   │   ├── fallbackStore.ts               # In-memory / localStorage offline fallback engine
│   │   ├── supabaseClient.ts              # Browser Supabase Auth client
│   │   └── theme.tsx                      # Light/Dark theme context & persistence
│   ├── shared/
│   │   ├── types.ts                       # Shared domain models, roles & constants
│   │   └── validators.ts                  # Shared input, email, Cloudinary & URL safety validators
│   ├── styles/                            # Component-specific CSS & animations
│   └── utils/assets.ts                    # Vite glob asset resolver
│
├── supabase/                              # Database Schema, Security & Seed Data
│   ├── config.toml                        # Supabase CLI project configuration
│   ├── migrations/                        # Sequential SQL migrations (001 through 015)
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_rls_and_rpcs.sql
│   │   ├── ...
│   │   ├── 013_premium_queue.sql
│   │   ├── 014_premium_cap_130.sql
│   │   └── 015_premium_cap_150.sql
│   └── seed.sql                           # Initial settings, domains & sample event seed
│
└── tests/                                 # Vitest Automated Test Suite
    ├── analyticsEngine.test.ts            # Fraud scoring, cohort & OLS forecast tests
    ├── apiHandlers.test.ts                # Serverless handler RBAC & validation tests
    ├── fallbackStore.test.ts              # Offline store & state transition tests
    ├── securityAudit.test.ts              # CORS, PII-leak prevention & enum security tests
    ├── uiRender.test.tsx                  # React component rendering & theme tests
    └── validators.test.ts                 # Shared validator & code generator tests
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.x` and `npm`
- A **Supabase** project (for live database & auth) — *optional for UI preview via `fallbackStore`*
- A **Cloudinary** account with an unsigned upload preset (for payment proof screenshots)
- An **Upstash Redis** database (*optional* — gracefully falls back to in-memory TTL cache when omitted)

---

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/N-PCs/awssbg-vitb.git
cd awssbg-vitb
npm install
```

---

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and populate your credentials:

```bash
cp .env.example .env.local
```

```env
# Public Client Variables (pushed to Vercel)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset

# Trusted Server Variables (Vercel Serverless Functions ONLY - never prefix with VITE_)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SUPABASE_JWT_SECRET=your-supabase-jwt-secret        # Optional extra HS256 JWT check
ALLOWED_ORIGINS=https://awssbg-vitb.vercel.app

# Cloudinary Server Credentials
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset

# Optional Upstash Redis (Serverless Caching)
UPSTASH_REDIS_REST_URL=https://your-redis-instance.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-upstash-redis-rest-token
```

---

### 3. Provision Supabase Database & Auth Hook

Run the SQL migrations in numerical order (`001` through `015`) via the Supabase SQL Editor or Supabase CLI (`supabase/migrations/`), followed by `supabase/seed.sql`.

> [!IMPORTANT]
> In the Supabase Dashboard under **Authentication → Hooks**, enable the **Custom Access Token** hook pointing to `public.custom_access_token_hook` so signed JWTs carry `app_role`, `lead_domain`, and `app_title` claims.

---

### 4. Start Local Development

```bash
# Start Vite dev server (Port 5173)
npm run dev

# Or run full Vercel serverless + Vite dev environment
npx vercel dev
```

* **Public Portal**: `http://localhost:5173`
* **Community Day Portal**: `http://localhost:5173/community-day`
* **Team & Hotspots**: `http://localhost:5173/about`
* **Gallery**: `http://localhost:5173/gallery`
* **Recruitment Portal**: `http://localhost:5173/recruitment`
* **Management Panel**: `http://localhost:5173/admin`
* **API Healthcheck**: `/api/health`

---

### 5. Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server with hot module replacement |
| `npm run build` | Type-checks frontend (`tsc`) and builds production bundle into `dist/` |
| `npm run typecheck` | Runs strict TypeScript checks across both `src/` and `api/` (`tsconfig.api.json`) |
| `npm test` | Executes the full Vitest test suite (`vitest run`) |
| `npm run preview` | Previews the compiled production `dist/` bundle locally |

---

## Testing & Verification

The project includes automated tests covering data science analytics, cybersecurity regression checks, shared validators, offline fallback state transitions, serverless API RBAC handlers, and React UI rendering:

```bash
# Run TypeScript typecheck across frontend and serverless API
npm run typecheck

# Run full Vitest suite
npm test
```

Verified suite coverage (**6 test files, 45 tests**):
- `tests/analyticsEngine.test.ts` (2 tests)
- `tests/apiHandlers.test.ts` (8 tests)
- `tests/fallbackStore.test.ts` (8 tests)
- `tests/securityAudit.test.ts` (4 tests)
- `tests/uiRender.test.tsx` (7 tests)
- `tests/validators.test.ts` (16 tests)

---

## Production Deployment (Vercel)

1. Connect the `N-PCs/awssbg-vitb` repository to **Vercel**.
2. Framework Preset is automatically detected as **Vite** (`vercel.json` handles `/((?!api/).*)` → `/index.html` SPA rewrites and strict CSP/security headers).
3. Add all required variables (plus `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` for Redis caching) in **Vercel Project Settings → Environment Variables** (or via `vercel env add`).
4. Deploy to production:

```bash
npx vercel --prod
```

5. Verify `/api/health` returns `"ok": true`, `"supabaseConfigured": true`, `"databaseReachable": true`, and `"cloudinaryConfigured": true`.

---

## Connect With Us

- **Email**: [aws@vitbhopal.ac.in](mailto:aws@vitbhopal.ac.in)
- **Instagram**: [@awscloudclub.vitb](https://www.instagram.com/awscloudclub.vitb)
- **LinkedIn**: [AWS SBG - VIT Bhopal University](https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy/)

---

## Contributing

Contributions, bug reports, and pull requests are welcome! Please ensure `npm run typecheck` and `npm test` pass before opening a PR.

<div align="center">

<a href="https://github.com/N-PCs/awssbg-vitb/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=N-PCs/awssbg-vitb" />
</a>

</div>

---

&copy; AWS Student Builder Group — VIT Bhopal University. Built for cloud enthusiasts.
