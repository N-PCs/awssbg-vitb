# 🚨 URGENT: Apply Database Migrations

## Error You're Seeing:
```
Could not find the 'is_premium_pass_open' column of 'system_settings' in the schema cache
```

## Solution: Run SQL Migration

### Option 1: Supabase Dashboard (FASTEST)

1. **Go to Supabase Dashboard**
   - Open your project: https://supabase.com/dashboard/project/YOUR_PROJECT_ID

2. **SQL Editor**
   - Click "SQL Editor" in left sidebar
   - Click "+ New query"

3. **Copy and Paste This SQL:**

```sql
-- Add pass registration control columns
ALTER TABLE public.system_settings
ADD COLUMN IF NOT EXISTS is_premium_pass_open BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS is_free_pass_open BOOLEAN NOT NULL DEFAULT TRUE;

-- Add helpful comments
COMMENT ON COLUMN public.system_settings.is_premium_pass_open IS 'Admin toggle to enable/disable premium pass registrations';
COMMENT ON COLUMN public.system_settings.is_free_pass_open IS 'Admin toggle to enable/disable free pass registrations';

-- Set defaults for existing row
UPDATE public.system_settings
SET is_premium_pass_open = TRUE,
    is_free_pass_open = TRUE
WHERE id = 'global';

-- Also add premium_pass_price column if missing
ALTER TABLE public.system_settings
ADD COLUMN IF NOT EXISTS premium_pass_price INTEGER NOT NULL DEFAULT 249;

COMMENT ON COLUMN public.system_settings.premium_pass_price IS 'Dynamic premium pass price in INR for Community Day and events';

-- Update existing row
UPDATE public.system_settings
SET premium_pass_price = 249
WHERE id = 'global' AND (premium_pass_price IS NULL OR premium_pass_price = 0);

-- Verify the changes
SELECT id, premium_pass_price, is_premium_pass_open, is_free_pass_open
FROM public.system_settings
WHERE id = 'global';
```

4. **Click "Run" button**

5. **Verify Output**
   - Should show: `id: global, premium_pass_price: 249, is_premium_pass_open: true, is_free_pass_open: true`

6. **✅ Done!** Try the admin panel again.

---

### Option 2: Supabase CLI

If you have Supabase CLI installed:

```bash
cd /home/neelpandey/awssbg-vitb
supabase db push
```

This will apply all pending migrations.

---

### Option 3: Direct SQL Connection

If you have database connection string:

```bash
psql "postgresql://[YOUR_CONNECTION_STRING]" -f supabase/migrations/010_add_pass_registration_controls.sql
```

---

## Verification Steps

After running the SQL, verify:

### 1. Check Columns Exist
```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'system_settings'
AND column_name IN ('is_premium_pass_open', 'is_free_pass_open', 'premium_pass_price');
```

Should return 3 rows showing the columns.

### 2. Check Data
```sql
SELECT id, premium_pass_price, is_premium_pass_open, is_free_pass_open, updated_at
FROM public.system_settings
WHERE id = 'global';
```

Should show:
- `premium_pass_price`: 249
- `is_premium_pass_open`: true
- `is_free_pass_open`: true

### 3. Test Admin Panel
1. Refresh admin panel (Ctrl+Shift+R)
2. Go to Announcements & Roles tab
3. Find "Premium Pass Dynamic Pricing & Controls"
4. You should see checkboxes for:
   - ✅ Premium Pass Registrations Open
   - ✅ Free Pass Registrations Open
5. Try unchecking one
6. Click "Update Premium Settings"
7. Should work without errors!

---

## If Still Getting Errors

### Clear Supabase Schema Cache

Run this SQL:

```sql
-- Force Supabase to refresh schema cache
NOTIFY pgrst, 'reload schema';
```

Or restart your Supabase project:
1. Supabase Dashboard → Settings → General
2. Click "Pause project"
3. Wait 10 seconds
4. Click "Resume project"

---

## Migration Files Location

All migrations are in: `/home/neelpandey/awssbg-vitb/supabase/migrations/`

- `009_add_premium_pass_price.sql` - Adds premium_pass_price column
- `010_add_pass_registration_controls.sql` - Adds is_premium_pass_open, is_free_pass_open

Both need to be applied.

---

## Quick Copy-Paste SQL (All-in-One)

If you want everything in one query:

```sql
-- ========================================
-- COMPLETE MIGRATION - RUN THIS
-- ========================================

-- Add all missing columns
ALTER TABLE public.system_settings
ADD COLUMN IF NOT EXISTS premium_pass_price INTEGER NOT NULL DEFAULT 249,
ADD COLUMN IF NOT EXISTS is_premium_pass_open BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS is_free_pass_open BOOLEAN NOT NULL DEFAULT TRUE;

-- Add comments
COMMENT ON COLUMN public.system_settings.premium_pass_price IS 'Dynamic premium pass price in INR';
COMMENT ON COLUMN public.system_settings.is_premium_pass_open IS 'Admin toggle to enable/disable premium pass registrations';
COMMENT ON COLUMN public.system_settings.is_free_pass_open IS 'Admin toggle to enable/disable free pass registrations';

-- Update existing row with defaults
UPDATE public.system_settings
SET 
  premium_pass_price = COALESCE(premium_pass_price, 249),
  is_premium_pass_open = COALESCE(is_premium_pass_open, TRUE),
  is_free_pass_open = COALESCE(is_free_pass_open, TRUE)
WHERE id = 'global';

-- Force schema cache refresh
NOTIFY pgrst, 'reload schema';

-- Verify everything
SELECT 
  id, 
  premium_pass_price, 
  is_premium_pass_open, 
  is_free_pass_open,
  updated_at
FROM public.system_settings
WHERE id = 'global';
```

---

## Expected Output

After running migration, you should see:

```
 id     | premium_pass_price | is_premium_pass_open | is_free_pass_open | updated_at
--------+--------------------+----------------------+-------------------+-------------------------
 global | 249                | t                    | t                 | 2024-12-10 17:30:00.000
```

---

## Troubleshooting

### "Column already exists" error
- Safe to ignore - means column is already there
- Run the verification query to check data

### "Permission denied" error
- Make sure you're logged in as project owner
- Try running in Supabase SQL Editor (has full permissions)

### Still can't see columns
1. Clear browser cache: Ctrl+Shift+R
2. Logout and login to admin panel
3. Check SQL Editor directly:
   ```sql
   \d system_settings
   ```

---

## After Migration

1. ✅ Refresh admin panel
2. ✅ Clear all caches (use button in admin panel)
3. ✅ Test closing premium pass registration
4. ✅ Test on actual registration page
5. ✅ Verify users see "CLOSED" message

---

**THIS MUST BE DONE BEFORE THE FEATURES WILL WORK!**

The code is deployed but database schema is not updated.
Run the SQL above in Supabase Dashboard NOW.
