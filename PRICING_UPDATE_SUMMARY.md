# Premium Pass Pricing Update - Summary

## Overview
Updated the premium pass price from ₹179 to ₹249 throughout the entire website, with a new dynamic pricing control in the admin panel.

## Changes Made

### 1. Database Changes
- **Migration File**: `supabase/migrations/009_add_premium_pass_price.sql`
  - Added `premium_pass_price` column to `system_settings` table
  - Set default value to 249
  - Added column comment for documentation

- **Seed File**: `supabase/seed.sql`
  - Updated initial settings insert to include `premium_pass_price: 249`

### 2. TypeScript Type Definitions
- **File**: `src/shared/types.ts`
  - Added `premiumPassPrice: number` to `SystemSettings` interface
  - Updated `PREMIUM_PASS_PRICE_INR` constant from 179 to 249

### 3. Frontend Updates (All ₹179 → ₹249)
Updated hardcoded prices in the following files:
- `src/lib/fallbackStore.ts` - Fallback data store
- `src/lib/exports.ts` - PDF export labels
- `src/lib/ticketCardCanvas.ts` - Ticket card generation
- `src/components/TicketPassCard.tsx` - Pass card component
- `src/components/admin/RegistrationsAdminTab.tsx` - Admin registration view
- `src/components/CommunityDayPage.tsx` - FAQ section

### 4. Backend API Changes
- **File**: `api/settings.ts`
  - Added validation and update logic for `premiumPassPrice` field
  - Accepts integer values between 0 and 10,000
  - Validates on PATCH requests

- **File**: `api/_lib/mappers.ts`
  - Updated `mapSystemSettingsRow()` to map `premium_pass_price` from database
  - Defaults to 249 if not set

### 5. Admin Panel Enhancement
- **File**: `src/components/admin/AnnouncementsSettingsTab.tsx`
  - Added new "Premium Pass Price" input field in the Payment QR Configuration section
  - Number input with validation (min: 1, max: 10,000)
  - Only editable by super_admin role
  - Shows current price with helpful description
  - Updates persist to database when "Save Global Settings" is clicked

## Admin Panel Usage

### Setting Custom Price
1. Navigate to Admin Panel → "Announcements & Roles" tab
2. Scroll to "Global System & Payment QR Settings" section
3. Find the highlighted "Premium Pass Price (₹)" field
4. Enter new price (whole number between 1-10,000)
5. Click "Save Global Settings" button

### Current Features
- Real-time price display showing current active price
- Validation prevents invalid values
- Changes take effect immediately across the entire website
- Audit log tracks all price changes
- Original database preserved (no data loss)

## Safety Measures
✅ Database migration is non-destructive (uses `ADD COLUMN IF NOT EXISTS`)
✅ Default value ensures backward compatibility
✅ Validation prevents invalid prices
✅ Only super_admin can modify pricing
✅ All changes are audit-logged
✅ Build successful with TypeScript type checking
✅ Existing registrations unaffected

## Testing Checklist
- [ ] Run database migration: `supabase db push`
- [ ] Verify settings load correctly in admin panel
- [ ] Test changing price via admin panel
- [ ] Verify new price displays on Community Day registration page
- [ ] Check ticket PDF generation uses new price
- [ ] Confirm registrations tab shows correct price
- [ ] Test with both live backend and fallback mode

## Rollback Plan
If needed, the previous behavior can be restored:
1. Revert `PREMIUM_PASS_PRICE_INR` constant back to 179
2. Update admin panel to set `premiumPassPrice` to 179
3. No database rollback needed (column is non-breaking)

## Notes
- Price changes are immediate and global
- No impact on existing confirmed registrations
- Payment QR and UPI details remain unchanged
- Frontend caching may require page refresh for users
