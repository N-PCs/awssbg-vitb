-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 017_shop_payment_proof.sql
-- Add mandatory UTR / Transaction Ref and Cloudinary payment proof URL to shop_orders
-- =============================================================================

ALTER TABLE public.shop_orders
  ADD COLUMN IF NOT EXISTS transaction_ref text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_proof_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS payment_proof_public_id text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_shop_orders_utr
  ON public.shop_orders (upper(transaction_ref))
  WHERE transaction_ref <> '';
