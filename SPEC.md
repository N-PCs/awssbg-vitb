use supabase for backend and supabse auth, add sponsor section too so they can reach out to us. add features that i might have missed. be careful and crisp to the point , no ui changes yet .first complete the backend system.


Build a unified, production-grade web platform and operational engine for [Organization Name] using whatever tech stack is best suited for the project. Do not assume or hardcode a specific vendor; implement all security invariants, state machines, and business logic cleanly across the frontend, backend API layer, database rules, and file storage.

The platform unifies a public-facing portal (events, registrations, recruitment, announcements, and informational pages) with an internal, role-gated management panel and a trusted server-side API layer.

---

### 1. Core Architectural Principles
1. **Never Trust the Client for Privileged State:**
   - Prices, payment statuses, seat counters, event lifecycle transitions, and role assignments must be computed and enforced exclusively on the server.
   - Database/storage access rules must enforce authorization independently of UI hiding.
2. **Optimistic Concurrency & Idempotency:**
   - Seat reservations, event lifecycle transitions, and payment confirmations must use atomic writes with version/timestamp preconditions and retry loops so concurrent requests cannot double-count seats or double-confirm payments.
3. **Offline / Local Fallback Mode (Optional Dev Mode):**
   - Include a local-storage/in-memory fallback data engine with seed data so the UI and workflows can be previewed or tested when backend environment variables are not configured.

---

### 2. Authentication & Session Security
1. **Identity Provider Sign-In (SSO):**
   - Users authenticate via an external identity provider (e.g., organization/Google SSO) with persistent sessions.
   - **No open self-registration for admin/panel access.** Signing in only authenticates identity; it does not grant panel privileges.
2. **Cryptographically Verified Role Claims:**
   - Every authenticated user receives a signed session/ID token containing authoritative claims: `role`, `leadDomain`, and `title`.
   - The backend API must cryptographically verify the token signature, issuer, audience, expiration, and subject on every protected request.
   - If a user is newly granted a role, provide a "Refresh Permissions" action (or re-login flow) to force-refresh their token claims without losing context.
3. **Access Denied State:**
   - Any authenticated user with the default `member` role who visits the management panel is shown an explicit "Access Denied" screen displaying their signed-in email, a button to refresh permissions, and a sign-out option.

---

### 3. Role-Based Access Control (RBAC) — 4-Tier Hierarchy
Implement 4 strict roles and configurable organizational domains (e.g., `[Technical, AI & Data Science, Design & Media, Content & Editorial, Management & PR, None]`):

1. **`super_admin` (Executive Board — e.g., President, Vice President, General Secretary):**
   - Full read/write access across Events, Registrations, Recruitment, Finance, System Settings, Audit Logs, Backup/Restore, and Role Management.
   - **Anti-Self-Escalation Rule:** A `super_admin` cannot modify, promote, or demote their own role (enforced on the server by checking both email and user ID).
2. **`faculty_coordinator` (Institutional Oversight):**
   - **Strict Read-Only** access across all modules: all events (including drafts), all registrations, all recruitment applications, all finance sheets/transactions, role roster, and audit logs.
   - Dedicated **Oversight Dashboard** showing cross-module KPIs, logistical breakdowns (e.g., hosteller vs. day scholar counts, team counts, selected/interviewed candidate counts), and a one-click **Master Oversight Dossier PDF** export.
   - All create/edit/delete controls must be hidden in the UI and rejected at the API/database layer.
3. **`team_lead` (Domain-Scoped Lead):**
   - Bound to a single `leadDomain` (if `None`, they see zero domain records).
   - **Scoped Access Only:**
     - Can create `draft` events in their own `leadDomain` and edit content fields only while the event is in `draft` status.
     - Can view and evaluate recruitment candidates whose `teams` array contains their `leadDomain` (enforced via server-side scoped queries, never client-side filtering).
   - **Strictly Denied:** Finance & Accounts, Registrations Management, Event Publishing/Archiving/Deleting, RBAC/Role Management, System Settings, Audit Logs, and Backup/Restore.
4. **`member` (General Member / Public Visitor):**
   - Access to public pages, public event listings, event registration intake, recruitment application submission, and public system settings (announcements, hiring open/closed status). Zero access to any management route or internal data.

#### Role Assignment Workflow (Trusted Server Endpoint)
- Only an existing `super_admin` can assign or revoke roles via a dedicated server endpoint.
- Flow: Validate caller is `super_admin` → validate target email and reject self-modification → validate role is one of the 4 allowed roles → enforce `leadDomain` is valid for `team_lead` and forced to `None` for all other roles → look up the target user in the identity provider (require them to have signed in at least once) → write custom claims onto their auth account → sync a canonical `user_roles` record (`isActive: role !== "member"`) → write an audit log entry (`ASSIGN_ROLE` or `REVOKE_ROLE`).

---

### 4. Global System Settings & Public Announcements
- Maintain a global settings record readable by the public and writable only by `super_admin`:
  - `isHiringOpen` (boolean) & `hiringDeadline` (ISO timestamp)
  - `showAnnouncement` (boolean) & `announcementHeadline` (string)
  - `contactEmail` & default payment/organization metadata
- Public pages reactively reflect announcement banners and hiring open/closed states with live countdown timers.

---

### 5. Centralized Event Management & Lifecycle State Machine
#### Event Data Model
- `id`, unique URL-safe `slug`, `title` (5–120 chars), `tagline`, `category` (e.g., Hackathon, Bootcamp, Workshop, Tech Talk, Meetup), `status` (`draft` | `published` | `archived`), `domainScope`, `startDate`, `endDate`, `timeDisplay`, `venue`, `mode` (`In-Person` | `Online` | `Hybrid`), `speaker`, `description` (20+ chars), `longBio` (50+ chars), `maxCapacity`, `currentRegistrations` (system-managed counter), `registrationDeadline` (`<= startDate`), `isRegistrationOpen`, optional `externalRegistrationUrl`, `registrationFee` (whole currency integer; `0` or absent = free), `createdBy` (`uid`, `email`, `name`), `createdAt`, `updatedAt`, `publishedAt`, `archivedAt`.

#### Lifecycle & Security Rules
- **Creation:** All client-created events must initialize with `status = "draft"`, `currentRegistrations = 0`, `createdBy.uid = caller.uid`, and no `publishedAt` or `archivedAt`.
- **Immutable Fields:** Clients can never directly modify `status`, `createdBy`, `createdAt`, `currentRegistrations`, `publishedAt`, or `archivedAt`.
- **Server-Only Lifecycle Transitions & Deletion:**
  - Client-side status updates and deletions are denied for **all** roles (including `super_admin`).
  - `publish`, `unpublish`, `archive`, and `delete` must execute through trusted server endpoints restricted to `super_admin` using concurrency preconditions:
    - **`publish`**: Runs shared validation (all required text lengths, valid domain, valid start/end/deadline chronology, valid fee bounds). Sets `status = "published"`, `publishedAt = now`, `isRegistrationOpen = true`.
    - **`unpublish`**: Only allowed from `published`; reverts `status = "draft"`.
    - **`archive`**: Sets `status = "archived"`, `archivedAt = now`, `isRegistrationOpen = false`.
    - **Audit:** Every transition and deletion records an entry in `activity_logs`.

---

### 6. Event Registration & Payment Engine
All registrations (free and paid) must be processed through a trusted server endpoint (`POST /registrations`), never written directly by the client to the database.

#### Public Registration Intake
- **Modes:** Toggle between **Individual** and **Team** registration.
  - **Individual Fields:** Full Name, Registration/ID Number, Official Email, Phone Number, Branch/Major, Year/Semester, Department, Residence Type (e.g., Hosteller / Day Scholar).
  - **Team Fields:** Team Name, Team Size (e.g., 2–5), Team Leader details, plus `teamSize - 1` teammate sub-records with the same identity/academic fields.
- **Validation & Duplicate Prevention:**
  - Reject if event is not `published`, `isRegistrationOpen === false`, or `registrationDeadline` has passed.
  - Reject if the email already has a `confirmed` or `waitlisted` registration for that event.
- **Identifiers:**
  - Generate an unguessable 128-bit internal document ID (used for public status lookup `GET /registrations/:id`).
  - Generate a human-readable Registration Code: `[ORG]-[CATEGORY]-[IND/TEAM]-[RANDOM_HEX]`.

#### Free vs. Paid Flow
- **Free Events (`registrationFee === 0`):**
  - Check `currentRegistrations` vs. `maxCapacity`.
  - If seats are available (or `maxCapacity === 0` for unlimited): atomically create registration with `registrationStatus = "confirmed"`, `paymentStatus = "free"`, `confirmedAt = now`, and increment `currentRegistrations` by 1 using a concurrency precondition on the event document.
  - If full: create registration with `registrationStatus = "waitlisted"` without incrementing `currentRegistrations`.
- **Paid Events (`registrationFee > 0`):**
  - If full, reject immediately (paid registrations cannot be waitlisted).
  - Read the fee strictly from the server-side event record (never from the client payload).
  - Create a payment order with the payment gateway and store the registration with `registrationStatus = "pending_payment"`, `paymentStatus = "pending"`, and the gateway order ID. Return checkout details to the client.
- **Dual-Path Idempotent Payment Confirmation:**
  - **Checkout Verification Endpoint (`POST /payments/verify`):** Verifies the gateway's HMAC checkout signature (`order_id|payment_id`), fetches/captures the payment from the gateway API, verifies order ID, amount, and currency match, and calls the shared confirmation function.
  - **Webhook Endpoint (`POST /payments/webhook`):** Verifies the raw-body HMAC webhook signature, handles `payment.captured`, `order.paid`, and `payment.failed` events.
  - **Shared Confirmation Function:** Uses an atomic commit with a precondition on the registration document so that if both checkout verification and the webhook arrive concurrently, only one succeeds in transitioning `paymentStatus = "paid"`, `registrationStatus = "confirmed"`, setting `paidAt` and `confirmedAt`, and incrementing `currentRegistrations` by 1 (the loser re-reads and returns `alreadyConfirmed`). Logs a warning if the last seat was taken concurrently.
- **Post-Registration & Admin Tools:**
  - Client-side downloadable **PDF Registration Pass & Payment Receipt** embedded with the Registration Code.
  - Admin Registrations View (Super Admin & Faculty): Search, filter by event, registration status, and payment status; inspect team member rosters; export to spreadsheet/CSV; Super Admin can manually override registration/payment status (audited).

---

### 7. Recruitment / Hiring Portal & Candidate Pipeline
#### Public Portal
- Displays global hiring status banner (`isHiringOpen` + countdown to `hiringDeadline` or closed notice).
- Interactive Domain Cards detailing each team's description, required skills, open/closed status, and custom domain-specific questions (`text`, `textarea`, `url`, required/optional).
- **Application Form:**
  - Candidate selects **1st Choice Team** (`primaryTeam`) and optional **2nd Choice Team** (`secondaryTeam`). Store a `teams` array containing the selected domains for indexed server-side querying.
  - Standard fields: Full Name, Registration/ID Number, Email, Phone, Branch, Year, Portfolio/GitHub/LinkedIn URLs, Statement of Purpose ("Why do you want to join?"), optional Resume upload (validated for type/size), and dynamic answers to the chosen domain(s)' questions.
- **Submission Security Rules:**
  - Public creation must enforce `status === "applied"`, valid email and domain(s), and **explicitly reject** any payload containing evaluation fields (`reviewerNotes`, `interviewNotes`, `evaluationScore`).

#### Admin Review Pipeline
- Stages: `applied` → `shortlisted` → `interview` → `selected` → `rejected`.
- **Scoped Evaluation Rules:**
  - `team_lead` can only query and update candidates whose `teams` array includes their `leadDomain`.
  - During updates by a `team_lead`, candidate identity, contact info, resume URL, submission timestamp, and assigned domains must remain strictly immutable; only `reviewerNotes`, `interviewNotes`, `evaluationScore`, `status`, and `updatedAt` may change.
  - `team_lead` can only transition candidates between `applied`, `shortlisted`, and `interview`. Only `super_admin` can set `selected` or `rejected`, or delete applications.
- **Productivity Features:** Bulk CSV/spreadsheet export of candidates and ready-to-send email notification templates for shortlisted/selected batches.

---

### 8. Dedicated Finance & Treasury Module (Append-Only Ledger)
- **Strict Access Boundary:** Accessible only to `super_admin` (Read/Write) and `faculty_coordinator` (Read-Only + Export). Completely blocked for `team_lead` and `member`.
- **Event-Wise & General Workbooks:**
  - Maintain a `"General Club Treasury"` sheet plus one auto-provisioned sheet per event. Retain historical sheets for any transactions whose event was later deleted.
- **Append-Only Truth Model:**
  - Individual transactions (`income` or `expense`) are the single source of truth. Sheet totals (`totalIncome`, `totalExpense`, `netBalance`) and overall treasury reserves are derived dynamically from transactions so balances can never drift.
  - Updates to existing transactions are disabled; corrections are made by deleting and re-adding (both audited).
- **Transaction Fields:**
  - `type` (`income` | `expense`), positive `amount`, `category` (Income: Registration Fee, Sponsorship, Grant, Merchandise, Other; Expense: Venue, Food, Prizes, Marketing, Logistics, Misc), `paymentMode` (UPI, Bank Transfer, Cash, Card, Requisition), `transactionRef`, `transactionDate`, `description`, `addedByEmail`, and optional bill/invoice attachment (with size cap).
- **Institutional Exports:**
  - One-click **Formal PDF Financial Statement** (branded header, categorized income/expense tables, net surplus/deficit, and signature blocks for President, Faculty Coordinator, and Dean/Admin).
  - One-click **Multi-Sheet Spreadsheet Export** (Master Summary, Income Ledger, Expense Ledger with totals).

---

### 9. Immutable Audit Trail (`activity_logs`)
- Every significant mutation across Registration, Hiring, Finance, UserRole, and Settings writes an audit record:
  `{ id, timestamp, actorEmail, actorName, actorRole, actionType, targetModule, targetEntityId, details }`.
- Readable only by `super_admin` and `faculty_coordinator`.
- Append-only: updates are denied for all roles; deletion is restricted to `super_admin`.

---

### 10. Disaster Recovery (JSON Backup & Safe Partial Restore)
- **Full Export (`super_admin` only):** Exports a versioned JSON snapshot of all collections (system settings, user roles, events, registrations, applications, finance transactions, activity logs).
- **Safe Restore (`super_admin` only):** Restores system settings and missing finance transactions (skipping existing IDs), while explicitly skipping server-protected collections (events, registrations, applications, user roles) so protected state cannot be silently overwritten from the client. Logs the restore operation to `activity_logs`.