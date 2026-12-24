-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 020_shop_item_stock_limits.sql
-- Enforce atomic per-item stock limits on shop_orders:
--   - aws-builder-combo: 5
--   - aws-desk-mat:      10
--   - aws-keychain:      10
-- All other items remain unlimited.
-- Cancelled orders do not count toward stock limits.
-- =============================================================================

ALTER TABLE public.shop_items
  ADD COLUMN IF NOT EXISTS stock_limit integer
    CHECK (stock_limit IS NULL OR stock_limit >= 0);

UPDATE public.shop_items
SET stock_limit = CASE id
  WHEN 'aws-builder-combo' THEN 5
  WHEN 'aws-desk-mat' THEN 10
  WHEN 'aws-keychain' THEN 10
  ELSE NULL
END,
updated_at = now();

CREATE OR REPLACE FUNCTION public.enforce_shop_item_stock_limits()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limits jsonb := '{"aws-builder-combo": 5, "aws-desk-mat": 10, "aws-keychain": 10}'::jsonb;
  v_names jsonb := '{"aws-builder-combo": "AWS Builder Combo", "aws-desk-mat": "AWS Desk Mat", "aws-keychain": "AWS Keychain (New)"}'::jsonb;
  v_req record;
  v_limit integer;
  v_sold integer;
  v_remaining integer;
  v_label text;
BEGIN
  IF NEW.status = 'cancelled' THEN
    RETURN NEW;
  END IF;

  -- Serialize concurrent stock checks across transactions
  PERFORM pg_advisory_xact_lock(hashtext('aws_shop_stock_lock'));

  FOR v_req IN
    WITH new_lines AS (
      SELECT
        coalesce(entry->>'itemId', entry->>'item_id', '') AS item_id,
        greatest(0, floor(coalesce((entry->>'quantity')::numeric, 0)))::integer AS qty
      FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(NEW.items) = 'array' THEN NEW.items ELSE '[]'::jsonb END
      ) AS entry
      WHERE coalesce(entry->>'itemId', entry->>'item_id', '') <> ''
    ),
    fallback_lines AS (
      SELECT
        trim(id_part) AS item_id,
        CASE
          WHEN array_length(string_to_array(coalesce(NEW.item_id, ''), ','), 1) = 1
          THEN greatest(1, coalesce(NEW.quantity, 1))
          ELSE 1
        END AS qty
      FROM unnest(string_to_array(coalesce(NEW.item_id, ''), ',')) AS id_part
      WHERE NOT EXISTS (SELECT 1 FROM new_lines)
        AND trim(id_part) <> ''
    )
    SELECT item_id, sum(qty)::integer AS requested_qty
    FROM (
      SELECT * FROM new_lines
      UNION ALL
      SELECT * FROM fallback_lines
    ) combined
    WHERE qty > 0
      AND v_limits ? item_id
    GROUP BY item_id
  LOOP
    v_limit := (v_limits->>v_req.item_id)::integer;
    v_label := coalesce(v_names->>v_req.item_id, v_req.item_id);

    SELECT coalesce(sum(existing.qty), 0)::integer INTO v_sold
    FROM (
      SELECT
        coalesce(entry->>'itemId', entry->>'item_id', '') AS item_id,
        greatest(0, floor(coalesce((entry->>'quantity')::numeric, 0)))::integer AS qty
      FROM public.shop_orders o
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(o.items) = 'array' THEN o.items ELSE '[]'::jsonb END
      ) AS entry
      WHERE o.status <> 'cancelled'
        AND o.id IS DISTINCT FROM NEW.id

      UNION ALL

      SELECT
        trim(id_part) AS item_id,
        CASE
          WHEN array_length(string_to_array(coalesce(o.item_id, ''), ','), 1) = 1
          THEN greatest(1, coalesce(o.quantity, 1))
          ELSE 1
        END AS qty
      FROM public.shop_orders o
      CROSS JOIN LATERAL unnest(string_to_array(coalesce(o.item_id, ''), ',')) AS id_part
      WHERE o.status <> 'cancelled'
        AND o.id IS DISTINCT FROM NEW.id
        AND (jsonb_typeof(o.items) <> 'array' OR jsonb_array_length(o.items) = 0)
        AND trim(id_part) <> ''
    ) existing
    WHERE existing.item_id = v_req.item_id;

    v_remaining := greatest(0, v_limit - v_sold);
    IF v_remaining <= 0 THEN
      RAISE EXCEPTION 'SOLD_OUT: % is sold out (limit of % reached).', v_label, v_limit;
    END IF;
    IF v_req.requested_qty > v_remaining THEN
      RAISE EXCEPTION 'STOCK_LIMIT: Only % % left (you requested %).', v_remaining, v_label, v_req.requested_qty;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_shop_item_stock_limits ON public.shop_orders;
CREATE TRIGGER trg_enforce_shop_item_stock_limits
  BEFORE INSERT OR UPDATE OF status, items, item_id, quantity
  ON public.shop_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_shop_item_stock_limits();

NOTIFY pgrst, 'reload schema';
