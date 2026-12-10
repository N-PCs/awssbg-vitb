# Next Steps - Premium Pass Pricing Update

## ✅ Completed
- Updated premium pass price from ₹179 to ₹249 throughout the website
- Added dynamic pricing control in admin panel
- Created database migration
- All changes committed and pushed to GitHub

## 🚀 Deployment Steps

### 1. Apply Database Migration
Run the new migration on your Supabase database:

```bash
# If using Supabase CLI
supabase db push

# Or manually run this SQL in Supabase Dashboard → SQL Editor:
ALTER TABLE public.system_settings
ADD COLUMN IF NOT EXISTS premium_pass_price INTEGER NOT NULL DEFAULT 249;

UPDATE public.system_settings
SET premium_pass_price = 249
WHERE id = 'global';
```

### 2. Deploy to Production
Your changes are already pushed to GitHub. Deploy using your usual method:
- Vercel will auto-deploy from the main branch
- Or manually trigger deployment in your hosting platform

### 3. Update Price in Admin Panel
After deployment:
1. Login to Admin Panel
2. Go to "Announcements & Roles" tab
3. Scroll to "Global System & Payment QR Settings"
4. Set "Premium Pass Price" to your desired amount (currently defaults to 249)
5. Click "Save Global Settings"

## 📍 Where Price Appears
The price now displays dynamically at:
- Community Day registration page
- Ticket cards
- Registration admin panel
- Exported PDFs
- FAQ sections
- All promotional materials

## 🎛️ Admin Panel Location
**Path**: Admin Panel → Announcements & Roles → Global System & Payment QR Settings → Premium Pass Price

**Features**:
- Real-time validation
- Integer only (₹1 - ₹10,000)
- Super admin only
- Audit logged
- Instant site-wide update

## ⚠️ Important Notes
- Current registrations are NOT affected by price changes
- People actively registering will see the NEW price immediately
- Database is preserved - no data loss
- All changes are reversible via admin panel

## 🔧 Troubleshooting
If price doesn't update:
1. Clear browser cache (Ctrl+F5)
2. Check database migration ran successfully
3. Verify settings saved in admin panel
4. Check browser console for errors

## 📊 Monitoring
Watch for:
- Registration conversion rates
- Payment completion rates
- User feedback on new pricing
- Revenue impact

---
**Deployed**: Ready to push live
**Migration**: `009_add_premium_pass_price.sql`
**Commit**: b68350e
