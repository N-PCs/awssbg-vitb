-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 019_shop_pricing_and_items.sql
-- Seed authoritative shop_items catalog (removes tote bag, adds pen, old/new
-- keychains, notepad, paper bag, desk mat, and ₹379 combo) + structured
-- itemized order JSONB & raised total quantity cap on shop_orders.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.shop_items (
  id text PRIMARY KEY,
  name text NOT NULL,
  price_inr integer NOT NULL CHECK (price_inr > 0),
  compare_at_price_inr integer CHECK (compare_at_price_inr IS NULL OR compare_at_price_inr >= price_inr),
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  is_combo boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shop_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS shop_items_public_read ON public.shop_items;
CREATE POLICY shop_items_public_read ON public.shop_items
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.current_app_role() = 'super_admin');

DROP POLICY IF EXISTS shop_items_admin_all ON public.shop_items;
CREATE POLICY shop_items_admin_all ON public.shop_items
  FOR ALL TO authenticated
  USING (public.current_app_role() = 'super_admin')
  WITH CHECK (public.current_app_role() = 'super_admin');

-- Deactivate removed items (tote bag, mouse pad) if previously present
UPDATE public.shop_items
SET is_active = false, updated_at = now()
WHERE id IN ('aws-tote-bag', 'aws-mouse-pad');

-- Upsert official Event-Day merchandise catalog and prices
INSERT INTO public.shop_items (id, name, price_inr, compare_at_price_inr, description, image_url, is_combo, is_active, sort_order, updated_at)
VALUES
  ('aws-builder-combo', 'AWS Builder Combo', 379, 395, 'Desk Mat + Pen + Old Keychain + Notepad + Paper Bag', '/goodies/builder-combo.jpg', true, true, 1, now()),
  ('aws-desk-mat', 'AWS Desk Mat', 300, NULL, 'AWS Student Builder Group extended desk mat', '/goodies/desk-mat.jpeg', false, true, 2, now()),
  ('aws-keychain', 'AWS Keychain (New)', 50, NULL, 'AWS Student Builder Group VIT Bhopal new custom keychain', '/goodies/keychain.png', false, true, 3, now()),
  ('aws-keychain-old', 'AWS Keychain (Old)', 25, NULL, 'Round white AWS logo keychain with silver chain', '/goodies/keychain-old.jpg', false, true, 4, now()),
  ('aws-event-notepad', 'Community Day Notepad', 25, NULL, 'Spiral-bound AWS Student Community Day notepad', '/goodies/event-notepad.png', false, true, 5, now()),
  ('aws-paper-bag', 'AWS Paper Bag', 25, NULL, 'AWS Builder Community kraft paper bag', '/goodies/paper-bag.jpg', false, true, 6, now()),
  ('aws-pen', 'AWS Pen', 20, NULL, 'Black AWS click ballpoint pen', '/goodies/pen.jpg', false, true, 7, now())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price_inr = EXCLUDED.price_inr,
  compare_at_price_inr = EXCLUDED.compare_at_price_inr,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  is_combo = EXCLUDED.is_combo,
  is_active = EXCLUDED.is_active,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

-- Store structured itemized lines on shop_orders
ALTER TABLE public.shop_orders
  ADD COLUMN IF NOT EXISTS items jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Allow multi-item orders with total quantity up to 50 units
ALTER TABLE public.shop_orders
  DROP CONSTRAINT IF EXISTS shop_orders_quantity_check;

ALTER TABLE public.shop_orders
  ADD CONSTRAINT shop_orders_quantity_check CHECK (quantity >= 1 AND quantity <= 50);
