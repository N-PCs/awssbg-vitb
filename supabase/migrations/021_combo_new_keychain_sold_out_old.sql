-- =============================================================================
-- AWS Student Builder Group — VIT Bhopal
-- 021_combo_new_keychain_sold_out_old.sql
-- 1. Mark aws-keychain-old as sold out (stock_limit = 0, is_active = false)
-- 2. Replace old keychain with new keychain (aws-keychain) in aws-builder-combo
-- 3. Update aws-builder-combo price to ₹399 (compare at ₹420, save ₹21)
-- 4. Update stock-limit trigger to block new orders for aws-keychain-old
-- =============================================================================

UPDATE public.shop_items
SET
  price_inr = 399,
  compare_at_price_inr = 420,
  description = 'Desk Mat + Pen + New Keychain + Notepad + Paper Bag',
  stock_limit = 5,
  is_active = true,
  updated_at = now()
WHERE id = 'aws-builder-combo';

UPDATE public.shop_items
SET
  stock_limit = 0,
  is_active = false,
  updated_at = now()
WHERE id = 'aws-keychain-old';

CREATE OR REPLACE FUNCTION public.enforce_shop_item_stock_limits()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limits jsonb := '{"aws-builder-combo": 5, "aws-desk-mat": 10, "aws-keychain": 10, "aws-keychain-old": 0}'::jsonb;
  v_names jsonb := '{"aws-builder-combo": "AWS Builder Combo", "aws-desk-mat": "AWS Desk Mat", "aws-keychain": "AWS Keychain (New)", "aws-keychain-old": "AWS Keychain (Old)"}'::jsonb;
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

    IF v_limit <= 0 THEN
      RAISE EXCEPTION 'SOLD_OUT: % is sold out (limit of % reached).', v_label, v_limit;
    END IF;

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

NOTIFY pgrst, 'reload schema';
