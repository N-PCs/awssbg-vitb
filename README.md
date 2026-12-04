# ☁️ AWS Student Builder Group — VIT Bhopal

<div align="center">

![React](https://img.shields.io/badge/React-18.2-333333?style=for-the-badge&logo=react&logoColor=black&labelColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.4-333333?style=for-the-badge&logo=typescript&logoColor=white&labelColor=3178C6)
![Vite](https://img.shields.io/badge/Vite-5.4-333333?style=for-the-badge&logo=vite&logoColor=white&labelColor=646CFF)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-333333?style=for-the-badge&logo=tailwindcss&logoColor=white&labelColor=06B6D4)
![Vercel](https://img.shields.io/badge/Vercel-Serverless-333333?style=for-the-badge&logo=vercel&logoColor=white&labelColor=000000)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_&_Auth-333333?style=for-the-badge&logo=supabase&logoColor=white&labelColor=3ECF8E)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Media_&_Proofs-333333?style=for-the-badge&logo=cloudinary&logoColor=white&labelColor=3448C5)
![Vitest](https://img.shields.io/badge/Vitest-2.1-333333?style=for-the-badge&logo=vitest&logoColor=white&labelColor=6E9F18)

<br />

A production-grade, full-stack community portal and operational management engine for the **AWS Student Builder Group (SBG) — VIT Bhopal University**. Unifies a high-contrast public showcase (events, two-pass registrations, recruitment, sponsors, and interactive team maps) with a **4-tier role-gated management panel**, **PostgreSQL RLS**, **atomic RPCs**, and **edge-cached hydration**.

**Official Contact → [aws@vitbhopal.ac.in](mailto:aws@vitbhopal.ac.in)** &nbsp;|&nbsp; **Instagram → [@awscloudclub.vitb](https://www.instagram.com/awscloudclub.vitb)** &nbsp;|&nbsp; **LinkedIn → [AWS Cloud Club VITB](https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy/)**

</div>

---

## Key Features

- ⚡ **Zero-Lag Edge-Cached Bootstrap** — Public settings, active announcements, published events, and recruitment domains load in a single `/api/settings?include=bootstrap` request with `Cache-Control: public, s-maxage=15, stale-while-revalidate=120` paired with a client-side `localStorage` SWR cache and `fallbackStore` for instant first paint.
- 🌗 **Adaptive Light & Dark Theme** — Built-in `ThemeProvider` defaulting to Light mode with a persistent header toggle, deep dark contrasts (`#0a0a0a` / `#111111`), Mauve accents (`#8b5cf6`, `#a78bfa`), **Bebas Neue** display headings, **Montserrat** body copy, and custom SVG torn-paper dividers.
- 🎟️ **Two-Pass Event Registration & QR Verification** — Supports **Free Pass** (instant atomic seat reservation) and **Paid / Premium Pass** (UPI QR display + Cloudinary payment screenshot upload → `pending_verification`). Handles both **Individual** and **Team** registrations against a unified seat capacity pool (`rpc_create_event_registration`).
- 🔍 **Live Ticket Lookup & PDF Pass Export** — Participants can check their registration status (`confirmed`, `pending_verification`, `on_hold`, `revoked`, `waitlisted`) by Registration Code, ID, or Email, and download a branded **PDF Event Pass** via `jsPDF`.
- 🛡️ **4-Tier Cryptographic RBAC & PostgreSQL RLS** — Enforces `super_admin`, `faculty_coordinator`, `team_lead`, and `member` roles across Vercel API routes (`authenticateRequest`), Supabase Auth custom access token hooks (`custom_access_token_hook`), and database Row-Level Security policies.
- 🔄 **Centralized Event Lifecycle State Machine** — Server-enforced `draft` → `published` → `archived` transitions (`rpc_transition_event_lifecycle`) with optimistic concurrency preconditions (`version`), immutable audit columns (`guard_event_immutable_fields`), and anti-self-escalation rules.
- 🧑‍💻 **Scoped Recruitment Pipeline** — Public hiring portal with live countdown timers, domain cards, and dynamic domain-specific questions. Tracks candidates across `applied` → `shortlisted` → `interview` → `selected` → `rejected`, with server-side domain scoping for `team_lead` reviewers.
- 💰 **Append-Only Finance & Treasury Ledger** — Event-wise and general club treasury sheets restricted to `super_admin` (read/write) and `faculty_coordinator` (read-only oversight), featuring derived balances, formal **PDF Financial Statements**, and multi-sheet **Excel (`.xlsx`)** exports.
- 🤝 **Sponsor Outreach & Contact Inbox** — Dedicated sponsor inquiry pipeline (`sponsor_inquiries`) with automated reference codes and status tracking alongside general contact message management.
- 📜 **Immutable Audit Trail & Disaster Recovery** — All privileged mutations write append-only records to `activity_logs` (protected by `prevent_row_update` triggers), paired with full JSON backup and safe partial restore for `super_admin`.
- 🧩 **Offline / Local Fallback Engine** — Full in-memory + `localStorage` fallback store (`fallbackStore`) enables UI previews, demos, and automated testing without requiring live Supabase credentials.

---

## System Architecture

```mermaid
flowchart TB
    %% Palette Definitions
    classDef clientStyle fill:#002b36,stroke:#00f3ff,stroke-width:2px,color:#00f3ff
    classDef clientBox fill:#003847,stroke:#00f3ff,stroke-width:1.5px,color:#ffffff

    classDef frontendStyle fill:#2a2800,stroke:#ffee00,stroke-width:2px,color:#ffee00
    classDef frontendBox fill:#383500,stroke:#ffee00,stroke-width:1.5px,color:#ffffff

    classDef apiStyle fill:#002e0c,stroke:#00ff66,stroke-width:2px,color:#00ff66
    classDef apiBox fill:#004212,stroke:#00ff66,stroke-width:1.5px,color:#ffffff

    classDef storageStyle fill:#2e0026,stroke:#ff00bb,stroke-width:2px,color:#ff00bb
    classDef dbBox fill:#003820,stroke:#00ff99,stroke-width:1.5px,color:#ffffff
    classDef mediaBox fill:#001f3f,stroke:#39cccc,stroke-width:1.5px,color:#ffffff

    subgraph Clients["Public & Internal Users"]
        Public["Public Visitors & Students\n(/, /about, /recruitment)"]
        Admin["Board, Faculty & Team Leads\n(/admin Management Panel)"]
    end

    subgraph Frontend["Frontend SPA (React 18 + Vite 5 + Tailwind)"]
        Router["App SPA Router & ErrorBoundary\n(Lazy-Loaded Modules)"]
        Cache["SWR Bootstrap Cache & fallbackStore\n(Instant Hydration + Offline Mode)"]
        Exports["Client Export Engine\n(jsPDF Passes, Dossiers & XLSX)"]
    end

    subgraph Serverless["Trusted API Layer (Vercel Serverless Functions)"]
        AuthGuard["Auth & RBAC Middleware\n(HS256 JWT + Supabase Auth Verify)"]
        PublicAPI["Public Intake Endpoints\n(/api/settings, /api/registrations, /api/sponsors, /api/contact)"]
        AdminAPI["Privileged Endpoints\n(/api/events, /api/recruitment, /api/finance, /api/admin)"]
    end

    subgraph Storage["Data, Auth & Media Tier"]
        SupabaseDB[("Supabase PostgreSQL\n(RLS Policies, Atomic RPCs, Audit Triggers)")]
        SupabaseAuth["Supabase Auth\n(OAuth / SSO + Custom Claims Hook)"]
        Cloudinary["Cloudinary CDN\n(Unsigned Payment Screenshot Uploads)"]
    end

    %% Styles
    class Public,Admin clientBox
    class Router,Cache,Exports frontendBox
    class AuthGuard,PublicAPI,AdminAPI apiBox
    class SupabaseDB dbBox
    class SupabaseAuth,Cloudinary mediaBox

    class Clients clientStyle
    class Frontend frontendStyle
    class Serverless apiStyle
    class Storage storageStyle

    %% Connections
    Public & Admin --> Router
    Router <--> Cache
    Router --> Exports
    Router == "HTTPS REST (/api/*)" ==> PublicAPI & AdminAPI
    AdminAPI --> AuthGuard
    PublicAPI & AdminAPI == "Service Role RPC & Queries" ==> SupabaseDB
    Admin -. "Sign-In & Token Refresh" .-> SupabaseAuth
    AuthGuard -. "Cryptographic Token Check" .-> SupabaseAuth
    Public -. "Direct Payment Proof Upload" .-> Cloudinary
```

---

## Core Interactive Workflows

### 1. Two-Pass Event Registration & Manual QR Verification Flow

```mermaid
sequenceDiagram
    actor Attendee as Student / Participant
    participant UI as EventModal (/events)
    participant Cloud as Cloudinary CDN
    participant API as /api/registrations
    participant RPC as PostgreSQL Atomic RPC
    actor Admin as Super Admin (/admin)

    Attendee->>UI: Select Individual or Team Mode + Pass Tier
    alt Free Pass (registrationFee = 0)
        UI->>API: POST /api/registrations (passType: 'free')
        API->>RPC: rpc_create_event_registration(...)
        RPC-->>API: Status: 'confirmed' (or 'waitlisted' if full)
        API-->>UI: { registrationCode, status: 'confirmed' }
        UI-->>Attendee: Instant PDF Pass Download Available
    else Paid Pass (QR + Payment Proof)
        UI-->>Attendee: Display Club UPI QR & UPI ID
        Attendee->>Cloud: Upload Payment Screenshot (Unsigned Preset)
        Cloud-->>UI: { secure_url, public_id }
        UI->>API: POST /api/registrations (passType: 'paid', paymentProofUrl, transactionRef)
        API->>RPC: rpc_create_event_registration(...)
        RPC-->>API: Status: 'pending_verification', Seat Reserved
        API-->>UI: { registrationCode, status: 'pending_verification' }
    end

    Admin->>API: PATCH /api/registrations (action: 'verify' | 'hold' | 'revoke')
    API->>RPC: rpc_admin_manage_registration(...) + Audit Log
    RPC-->>API: Updated Registration Record
    Attendee->>API: GET /api/registrations?code=AWSSBG-...
    API-->>Attendee: Verified Status + Unlocked PDF Event Pass
```

---

### 2. Edge-Cached Public Bootstrap & Zero-Lag Hydration Flow

```mermaid
sequenceDiagram
    participant Browser as Client Browser
    participant Local as localStorage SWR Cache
    participant Edge as Vercel Edge CDN
    participant API as /api/settings?include=bootstrap
    participant DB as Supabase PostgreSQL

    Browser->>Local: readCachedPublicBootstrap()
    alt Cached Snapshot Available
        Local-->>Browser: Render Settings, Events, Announcements & Domains Instantly (0ms)
    else Cold Visit
        Browser-->>Browser: Render fallbackStore seed defaults
    end

    Browser->>Edge: GET /api/settings?include=bootstrap
    alt Edge Cache Hit (<15s or SWR <120s)
        Edge-->>Browser: 200 OK (s-maxage=15, stale-while-revalidate=120)
    else Edge Cache Miss
        Edge->>API: Invoke Serverless Function
        API->>DB: Parallel Promise.all([settings, announcements, events, domains])
        DB-->>API: Fresh Rows
        API-->>Edge: JSON Payload + Cache-Control Header
        Edge-->>Browser: 200 OK
    end
    Browser->>Local: Persist Fresh Snapshot
```

---

### 3. 4-Tier RBAC & Event Lifecycle State Machine

```mermaid
sequenceDiagram
    actor Lead as Team Lead (Scoped)
    actor Super as Super Admin
    actor Faculty as Faculty Coordinator
    participant API as /api/events & /api/admin
    participant DB as PostgreSQL + RLS + Audit

    Lead->>API: POST /api/events (domainScope = leadDomain)
    API->>DB: Insert with status = 'draft' (immutable)
    DB-->>Lead: Draft Event Created

    Super->>API: PATCH /api/events (action: 'publish', expectedVersion)
    API->>DB: rpc_transition_event_lifecycle('publish')
    DB->>DB: Validate fields + Increment version + Write activity_logs
    DB-->>Super: Event Published

    Faculty->>API: GET /api/admin?action=oversight
    API->>DB: Read-Only Cross-Module Aggregation
    DB-->>Faculty: KPIs, Hosteller/Day-Scholar Counts & Master Dossier PDF
```

---

## Tech Stack Overview

| Component | Technology | Role in Platform | Notes / Optimization |
|---|---|---|---|
| **UI Framework** | [React 18](https://react.dev/) + [TypeScript 5.4](https://www.typescriptlang.org/) | Public portal & management panel SPA | Strict mode + lazy-loaded route chunks |
| **Build Tool** | [Vite 5.4](https://vitejs.dev/) | Fast HMR dev server & Rollup bundler | Manual vendor chunks (`supabase`, `pdf`, `xlsx`, `icons`) |
| **Styling** | [Tailwind CSS 3.4](https://tailwindcss.com/) + Custom CSS | Poster-inspired light/dark UI & torn dividers | Custom `theme.tsx` provider |
| **API Layer** | [Vercel Serverless Functions](https://vercel.com/docs/functions) (`@vercel/node`) | Trusted server endpoints (`api/*.ts`) | Separate `tsconfig.api.json` typecheck |
| **Database & Auth** | [Supabase](https://supabase.com/) (PostgreSQL + Auth) | Relational storage, RLS, RPCs & SSO | `custom_access_token_hook` + atomic locks |
| **Media Storage** | [Cloudinary](https://cloudinary.com/) | Payment screenshot proof uploads | Direct unsigned client upload + URL validation |
| **Document Exports** | [jsPDF](https://github.com/parallax/jsPDF) + [SheetJS (`xlsx`)](https://sheetjs.com/) | Event passes, financial statements, dossiers & workbooks | 100% client-side generation |
| **Testing** | [Vitest 2.1](https://vitest.dev/) | Unit, validator, handler & UI render tests | Runs in <5s with zero external network calls |

---

## Repository Structure

```
awssbg-vitb/
├── README.md                              # Project documentation
├── SPEC.md                                # Core architectural & RBAC specifications
├── package.json                           # Scripts & dependencies
├── vercel.json                            # Vite build & SPA/API rewrite rules
├── vite.config.ts                         # Vite bundler & manualChunk splitting
├── tsconfig.json                          # Frontend TypeScript configuration
├── tsconfig.api.json                      # Serverless API TypeScript configuration
├── tailwind.config.cjs                    # Tailwind theme configuration
├── .env.example                           # Environment variable template
│
├── api/                                   # Vercel Serverless Functions
│   ├── _lib/
│   │   ├── auth.ts                        # HS256 JWT verification, RBAC & audit logger
│   │   ├── http.ts                        # JSON/error responders & CORS headers
│   │   ├── mappers.ts                     # Snake-case DB row to camelCase mappers
│   │   └── supabaseAdmin.ts               # Service-role Supabase client singleton
│   ├── admin.ts                           # Oversight KPIs, audit logs, JSON backup & restore
│   ├── auth.ts                            # Actor profile, role roster & role assignment
│   ├── contact.ts                         # Public contact intake & admin inbox
│   ├── events.ts                          # Event CRUD & lifecycle transitions
│   ├── finance.ts                         # Append-only treasury ledger endpoints
│   ├── health.ts                          # Service, Supabase & Cloudinary healthcheck
│   ├── recruitment.ts                     # Domain config & candidate evaluation pipeline
│   ├── registrations.ts                   # Two-pass registration intake, lookup & QR review
│   ├── settings.ts                        # Edge-cached bootstrap & announcements CRUD
│   └── sponsors.ts                        # Sponsor inquiry intake & pipeline management
│
├── src/                                   # React Frontend Application
│   ├── assets/
│   │   ├── images/                        # Club media, hero videos & leadership photos
│   │   └── services/                      # 21 official AWS service icons
│   ├── components/
│   │   ├── admin/                         # Modular admin tabs (Events, Registrations, etc.)
│   │   ├── about.tsx                      # Team page with interactive photo hotspots
│   │   ├── AnnouncementBanner.tsx         # Live dismissible announcement bar
│   │   ├── app.tsx                        # SPA router, bootstrap hydration & ErrorBoundary
│   │   ├── BrandLogo.tsx                  # Club brand mark component
│   │   ├── DockNavbar.tsx                 # Floating dock navigation + theme toggle
│   │   ├── ErrorBoundary.tsx              # Graceful runtime error fallback UI
│   │   ├── EventModal.tsx                 # Two-pass registration, QR upload & pass lookup
│   │   ├── GalleryModal.tsx               # Event photo gallery modal
│   │   ├── homepage.tsx                   # Hero, domains, events, sponsors & board
│   │   ├── IntroSplash.tsx                # Initial load splash animation
│   │   ├── LakeWaterRipple.tsx            # Interactive visual effect component
│   │   ├── ManagementPanel.tsx            # 4-tier RBAC admin & faculty cockpit
│   │   ├── RecruitmentPage.tsx            # Public hiring portal & application form
│   │   ├── SiteFooter.tsx                 # Footer with socials & quick navigation
│   │   └── SponsorSection.tsx             # Sponsor outreach form & tier showcase
│   ├── lib/
│   │   ├── apiClient.ts                   # Typed fetch client + SWR bootstrap cache
│   │   ├── exports.ts                     # jsPDF & SheetJS (.xlsx) export generators
│   │   ├── fallbackStore.ts               # In-memory / localStorage offline fallback engine
│   │   ├── supabaseClient.ts              # Browser Supabase Auth client
│   │   └── theme.tsx                      # Light/Dark theme context & persistence
│   ├── shared/
│   │   ├── types.ts                       # Shared domain models, roles & constants
│   │   └── validators.ts                  # Shared input, email, Cloudinary & lifecycle validators
│   ├── styles/                            # Component-specific CSS & torn-edge animations
│   └── utils/assets.ts                    # Vite glob asset resolver
│
├── supabase/                              # Database Schema, Security & Seed Data
│   ├── config.toml                        # Supabase CLI project configuration
│   ├── migrations/
│   │   ├── 001_initial_schema.sql         # Core tables, indexes & constraints
│   │   ├── 002_rls_and_rpcs.sql           # RLS policies, Auth hook & concurrency RPCs
│   │   ├── 003_announcements.sql          # Multi-announcement banner support
│   │   └── 004_manual_qr_registrations.sql# Two-pass QR + Cloudinary verification RPCs
│   └── seed.sql                           # Initial settings, domains & sample event seed
│
└── tests/                                 # Vitest Automated Test Suite
    ├── apiHandlers.test.ts                # Serverless handler RBAC & validation tests
    ├── fallbackStore.test.ts              # Offline store & state transition tests
    ├── uiRender.test.tsx                  # React component rendering & theme tests
    └── validators.test.ts                 # Shared validator & code generator tests
```

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.x` and `npm`
- A **Supabase** project (for live database & auth) — *optional for UI preview via `fallbackStore`*
- A **Cloudinary** account with an unsigned upload preset (for payment proof screenshots)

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
# Public Client Variables (exposed to Vite & Vercel client bundle)
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset

# Trusted Server Variables (Vercel Serverless Functions ONLY - never prefix with VITE_)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SUPABASE_JWT_SECRET=your-supabase-jwt-secret

# Cloudinary Server Credentials
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset
```

---

### 3. Provision Supabase Database & Auth Hook

Run the SQL migrations in order via the Supabase SQL Editor or Supabase CLI:

1. `supabase/migrations/001_initial_schema.sql` — Creates `user_roles`, `system_settings`, `events`, `registrations`, `recruitment_domains`, `applications`, `finance_transactions`, `sponsor_inquiries`, `contact_messages`, and `activity_logs`.
2. `supabase/migrations/002_rls_and_rpcs.sql` — Enables Row-Level Security, immutable audit triggers, `custom_access_token_hook`, and atomic concurrency RPCs.
3. `supabase/migrations/003_announcements.sql` — Adds `announcements` table and priority ordering.
4. `supabase/migrations/004_manual_qr_registrations.sql` — Adds `pass_type`, Cloudinary proof fields, and `rpc_create_event_registration` / `rpc_admin_manage_registration`.
5. `supabase/seed.sql` — Seeds default global settings, recruitment domains, and initial event records.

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
* **Team & Hotspots**: `http://localhost:5173/about`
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

The project includes automated tests covering shared validators, offline fallback state transitions, serverless API RBAC handlers, and React UI rendering:

```bash
# Run TypeScript typecheck across frontend and serverless API
npm run typecheck

# Run full Vitest suite
npm test
```

Verified suite output:
- `tests/fallbackStore.test.ts` (6 tests)
- `tests/validators.test.ts` (10 tests)
- `tests/apiHandlers.test.ts` (7 tests)
- `tests/uiRender.test.tsx` (4 tests)

---

## Production Deployment (Vercel)

1. Connect the `N-PCs/awssbg-vitb` repository to **Vercel**.
2. Framework Preset is automatically detected as **Vite** (`vercel.json` handles `/((?!api/).*)` → `/index.html` SPA rewrites).
3. Add all variables from `.env.example` in **Vercel Project Settings → Environment Variables**.
4. Deploy to production:

```bash
npx vercel --prod
```

5. Verify `/api/health` returns `"ok": true`, `"supabaseConfigured": true`, `"databaseReachable": true`, and `"cloudinaryConfigured": true`.

---

## Connect With Us

- **Email**: [aws@vitbhopal.ac.in](mailto:aws@vitbhopal.ac.in)
- **Instagram**: [@awscloudclub.vitb](https://www.instagram.com/awscloudclub.vitb)
- **LinkedIn**: [AWS Cloud Club - VIT Bhopal University](https://www.linkedin.com/company/aws-cloud-club-vitbhopaluniveristy/)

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
