-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 016_shop_orders.sql
-- Event-Day Merchandise Shop: admin ON/OFF toggle + authenticated orders table
-- =============================================================================

ALTER TABLE public.system_settings
  ADD COLUMN IF NOT EXISTS is_shop_open boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.shop_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  full_name text NOT NULL,
  email text NOT NULL,
  reg_number text NOT NULL,
  item_id text NOT NULL,
  item_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 1 AND quantity <= 10),
  size text NOT NULL DEFAULT '',
  unit_price_inr integer NOT NULL DEFAULT 0 CHECK (unit_price_inr >= 0),
  total_inr integer NOT NULL DEFAULT 0 CHECK (total_inr >= 0),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'collected', 'cancelled')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shop_orders_email ON public.shop_orders (lower(email));
CREATE INDEX IF NOT EXISTS idx_shop_orders_status ON public.shop_orders (status);
CREATE INDEX IF NOT EXISTS idx_shop_orders_created ON public.shop_orders (created_at DESC);

ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS shop_orders_select ON public.shop_orders;
CREATE POLICY shop_orders_select ON public.shop_orders
  FOR SELECT TO authenticated
  USING (
    public.current_app_role() IN ('super_admin', 'faculty_coordinator')
    OR lower(email) = public.current_user_email()
  );

DROP POLICY IF EXISTS shop_orders_admin_all ON public.shop_orders;
CREATE POLICY shop_orders_admin_all ON public.shop_orders
  FOR ALL TO authenticated
  USING (public.current_app_role() = 'super_admin')
  WITH CHECK (public.current_app_role() = 'super_admin');
