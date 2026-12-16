# Phase 1: Production Performance & Optimistic UI

## Goal
Eliminate artificial UI delays, over-fetching on admin mutations, and redundant database round-trips without modifying any database schema or existing records.

## Changes Implemented
1. **Scoped Tab Refreshes (`src/components/ManagementPanel.tsx`)**
   - Replaced blanket `getAdminDashboard()` (9-table query) + `getPublicBootstrap()` calls on every admin button click with targeted refreshers:
     - `refreshEvents()` -> `getEvents()` + `onEventsUpdated()`
     - `refreshRegistrations()` -> `listRegistrations()` + `getEvents()`
     - `refreshPremiumQueue()` -> `listPremiumQueue()`
     - `refreshApplications()` -> `listApplications()`
     - `refreshSponsorsAndContacts()` -> `listSponsors()` + `listContactMessages()`
     - `refreshAnnouncementsAndRoles()` -> `listAnnouncements(true)` + `listRoles()`
     - Finance deletion -> `getFinanceData()`
     - Audit log deletion -> immediate local state filter

2. **Removed Forced Page Reloads (`src/components/admin/AnnouncementsSettingsTab.tsx`)**
   - Removed `setTimeout(() => window.location.reload(), 1000/1500)` delays on Global, Premium Pass, and Free Pass settings saves.
   - Updated **Clear All Caches** to remove `awssbg_public_bootstrap_*` keys and refresh dashboard state cleanly without wiping auth session storage.

3. **Optimistic UI Updates (`src/components/admin/RegistrationsAdminTab.tsx`)**
   - Added `optimisticRegs` state so check-in toggles flip immediately on click with automatic rollback on API error.
   - Updated `verify`, `hold`, `revoke`, and `remove` actions to update local state directly from the server response.

4. **CDN Edge Caching & Fast-Fail Pre-Checks (`api/events.ts`, `api/registrations.ts`)**
   - Added `Cache-Control: public, s-maxage=30, stale-while-revalidate=60` on public `GET /api/events` responses.
   - Removed 2 redundant `registrations` `count` queries before `rpc_create_event_registration` in `api/registrations.ts` (capacity and per-tier limits are already enforced atomically inside PostgreSQL).
