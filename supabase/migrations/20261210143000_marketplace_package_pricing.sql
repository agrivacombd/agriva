-- Conditional package-total pricing for Black Rice Seeds and Pakistani Basmati Seed.
-- All other Marketplace products retain their regular unit-price calculation.
BEGIN;
CREATE OR REPLACE FUNCTION public.marketplace_package_total_price(
  p_product_slug text, p_quantity integer, p_regular_unit_price numeric
) RETURNS numeric
LANGUAGE plpgsql IMMUTABLE
SET search_path = pg_catalog, public, pg_temp
AS $function$
BEGIN
  IF p_product_slug IN ('black-rice-seeds', 'pakistani-basmati-seed') THEN
    CASE p_quantity
      WHEN 1 THEN RETURN 500;
      WHEN 2 THEN RETURN 800;
      WHEN 3 THEN RETURN 1200;
      WHEN 4 THEN RETURN 1500;
      WHEN 5 THEN RETURN 1800;
      WHEN 10 THEN RETURN 3200;
      ELSE RAISE EXCEPTION 'Unsupported package quantity for this product';
    END CASE;
  END IF;
  IF p_quantity IS NULL OR p_quantity < 1 OR p_regular_unit_price IS NULL OR p_regular_unit_price < 0 THEN
    RAISE EXCEPTION 'Invalid product quantity or price';
  END IF;
  RETURN round(p_regular_unit_price * p_quantity, 2);
END;
$function$;
REVOKE ALL ON FUNCTION public.marketplace_package_total_price(text, integer, numeric) FROM PUBLIC, anon, authenticated;


CREATE OR REPLACE FUNCTION public.add_marketplace_cart_item(p_product_id uuid, p_quantity integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
declare uid uuid; product_row public.products; cart_row public.carts; item_row public.cart_items; next_quantity integer; next_unit_price numeric(12,2);
begin
  uid := auth.uid();
  if uid is null then raise exception 'Authentication required'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 100 then raise exception 'Quantity must be between 1 and 100'; end if;
  -- Serialize same-buyer cart creation and take the cart lock before product locks,
  -- matching checkout's cart -> item -> product lock order.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 1));
  select * into cart_row from public.carts where user_id = uid and status = 'active' for update;
  if not found then insert into public.carts(user_id, status) values(uid, 'active') returning * into cart_row; end if;
  select * into product_row from public.products where id = p_product_id and status = 'active' for update;
  if not found then raise exception 'Product unavailable'; end if;
  if product_row.stock < 1 then raise exception 'Insufficient stock'; end if;
  select * into item_row from public.cart_items where cart_id = cart_row.id and product_id = product_row.id for update;
  next_quantity := coalesce(item_row.quantity, 0) + p_quantity;
  if next_quantity > least(product_row.stock, 100) then raise exception 'Insufficient stock or maximum quantity exceeded'; end if;
  next_unit_price := round(public.marketplace_package_total_price(product_row.slug, next_quantity, product_row.price) / next_quantity, 2);
  insert into public.cart_items(cart_id, product_id, quantity, unit_price)
    values(cart_row.id, product_row.id, next_quantity, next_unit_price)
    on conflict (cart_id, product_id) do update
      set quantity = excluded.quantity, unit_price = excluded.unit_price, updated_at = now()
    returning * into item_row;
  update public.carts set updated_at = now() where id = cart_row.id;
  return jsonb_build_object('cartId', cart_row.id, 'itemId', item_row.id, 'quantity', item_row.quantity, 'unitPrice', item_row.unit_price);
end;
$function$;

CREATE OR REPLACE FUNCTION public.finalize_marketplace_cod_order(p_product_id uuid, p_quantity integer, p_shipping_address jsonb, p_reseller_id uuid, p_attribution_code text, p_attribution_expires_at timestamp with time zone, p_visitor_token text)
 RETURNS marketplace_orders
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
declare
  uid uuid;
  p public.products;
  o public.marketplace_orders;
  total numeric;
  commission numeric;
  rate numeric;
begin
  uid := auth.uid();
  if uid is null then raise exception 'Authentication required'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 100 then raise exception 'Invalid quantity'; end if;

  if p_shipping_address is null
     or jsonb_typeof(p_shipping_address) <> 'object'
     or coalesce(trim(p_shipping_address->>'fullName'), '') = ''
     or coalesce(trim(p_shipping_address->>'phone'), '') = ''
     or coalesce(trim(p_shipping_address->>'district'), '') = ''
     or coalesce(trim(p_shipping_address->>'address'), '') = '' then
    raise exception 'Complete shipping details are required';
  end if;

  -- Never trust a reseller ID supplied by the client. Only attribute the order
  -- when the code, visitor token, product, reseller and live session all match.
  if p_reseller_id is null
     or p_attribution_code is null
     or p_visitor_token is null
     or not exists (
       select 1
       from public.attribution_sessions a
       where a.reseller_id = p_reseller_id
         and a.code = p_attribution_code
         and a.visitor_token = p_visitor_token
         and a.product_id = p_product_id
         and a.expires_at > now()
     ) then
    p_reseller_id := null;
    p_attribution_code := null;
    p_attribution_expires_at := null;
  end if;

  select * into p
  from public.products
  where id = p_product_id and status = 'active' and marketplace_channel = 'marketplace'
  for update;
  if not found then raise exception 'Product unavailable'; end if;
  if p.stock < p_quantity then raise exception 'Insufficient stock'; end if;

  rate := case when p_reseller_id is null then 0 else coalesce(p.reseller_commission_percent, 0) end;
  total := public.marketplace_package_total_price(p.slug, p_quantity, p.price);
  commission := round(total * rate / 100, 2);

  insert into public.marketplace_orders(
    buyer_id, farmer_id, reseller_id, product_id, quantity, unit_price,
    total_amount, commission_percent, commission_amount, attribution_code,
    attribution_expires_at, payment_method, payment_status, status, shipping_address
  ) values (
    uid, p.farmer_id, p_reseller_id, p.id, p_quantity, round(total / p_quantity, 2),
    total, rate, commission, p_attribution_code, p_attribution_expires_at,
    'cod', 'pending', 'processing', p_shipping_address
  ) returning * into o;

  update public.products
  set stock = stock - p_quantity, updated_at = now()
  where id = p.id;

  if p_reseller_id is not null then
    insert into public.reseller_commissions(reseller_id, order_id, amount, status)
    values(p_reseller_id, o.id, commission, 'pending');
  end if;

  return o;
end;
$function$;

-- Route cart checkout through the package-aware 7-argument order writer.
-- The older private wrapper delegated to the legacy 6-argument writer and
-- would therefore create an order using product.price * quantity.
CREATE OR REPLACE FUNCTION private.finalize_marketplace_cod_order(
  p_product_id uuid,
  p_quantity integer,
  p_shipping_address jsonb,
  p_reseller_id uuid DEFAULT NULL,
  p_attribution_code text DEFAULT NULL,
  p_attribution_expires_at timestamptz DEFAULT NULL,
  p_visitor_token text DEFAULT NULL
) RETURNS public.marketplace_orders
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, private, pg_temp
AS $function$
DECLARE
  v_session public.attribution_sessions%rowtype;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_reseller_id IS NULL THEN
    IF p_attribution_code IS NOT NULL OR p_attribution_expires_at IS NOT NULL OR p_visitor_token IS NOT NULL THEN
      RAISE EXCEPTION 'Invalid referral attribution';
    END IF;
    RETURN public.finalize_marketplace_cod_order(
      p_product_id, p_quantity, p_shipping_address, NULL, NULL, NULL, NULL
    );
  END IF;
  IF p_attribution_code IS NULL OR p_attribution_expires_at IS NULL OR p_visitor_token IS NULL THEN
    RAISE EXCEPTION 'Incomplete referral attribution';
  END IF;
  SELECT * INTO v_session FROM public.attribution_sessions a
  WHERE a.product_id = p_product_id
    AND a.reseller_id = p_reseller_id
    AND a.code = p_attribution_code
    AND a.visitor_token = p_visitor_token
    AND a.expires_at = p_attribution_expires_at
    AND a.expires_at > now()
  ORDER BY a.created_at DESC LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'Referral attribution is invalid or expired'; END IF;
  RETURN public.finalize_marketplace_cod_order(
    p_product_id, p_quantity, p_shipping_address,
    v_session.reseller_id, v_session.code, v_session.expires_at, p_visitor_token
  );
END;
$function$;
REVOKE ALL ON FUNCTION private.finalize_marketplace_cod_order(uuid, integer, jsonb, uuid, text, timestamptz, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.finalize_marketplace_cart_checkout(p_shipping_address jsonb, p_idempotency_key text, p_attribution_code text DEFAULT NULL::text, p_visitor_token text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
declare
  uid uuid;
  cart_row public.carts;
  cart_item public.cart_items;
  product_row public.products;
  checkout_row public.marketplace_checkouts;
  order_row public.marketplace_orders;
  attribution_reseller_id uuid;
  attribution_expires_at timestamptz;
  total numeric(12,2) := 0;
  shipping_fee numeric(12,2) := 0;
  paddy_grams bigint := 0;
  packet_present boolean := false;
  created_order_ids uuid[] := '{}';
begin
  uid := auth.uid();
  if uid is null then raise exception 'Authentication required'; end if;
  if p_idempotency_key is null or p_idempotency_key !~ '^[A-Za-z0-9_-]{16,100}$' then
    raise exception 'Invalid checkout request key';
  end if;
  if p_shipping_address is null or jsonb_typeof(p_shipping_address) <> 'object'
     or coalesce(trim(p_shipping_address->>'fullName'), '') = ''
     or coalesce(trim(p_shipping_address->>'phone'), '') = ''
     or coalesce(trim(p_shipping_address->>'division'), '') = ''
     or coalesce(trim(p_shipping_address->>'district'), '') = ''
     or coalesce(trim(p_shipping_address->>'upazila'), '') = ''
     or coalesce(trim(p_shipping_address->>'unionOrArea'), '') = ''
     or coalesce(trim(p_shipping_address->>'address'), '') = '' then
    raise exception 'Complete Bangladesh shipping details are required';
  end if;

  -- Enforce the same bounds at the database boundary because authenticated
  -- clients can invoke this RPC directly and bypass the HTTP route validator.
  if p_shipping_address->>'phone' !~ '^\\+8801[3-9][0-9]{8}'
     or length(p_shipping_address->>'phone') <> 14
     or length(p_shipping_address->>'fullName') > 100
     or length(p_shipping_address->>'division') > 80
     or length(p_shipping_address->>'district') > 80
     or length(p_shipping_address->>'upazila') > 100
     or length(p_shipping_address->>'unionOrArea') > 120
     or length(p_shipping_address->>'villageRoadHouse') > 250
     or length(p_shipping_address->>'landmark') > 200
     or length(p_shipping_address->>'postalCode') > 20
     or length(p_shipping_address->>'deliveryInstructions') > 500
     or length(p_shipping_address->>'address') > 470 then
    raise exception 'Invalid Bangladesh shipping details';
  end if;

  -- Serialize retries for the same buyer/key before looking up or creating the checkout.
  perform pg_advisory_xact_lock(hashtextextended(uid::text || ':' || p_idempotency_key, 0));
  select * into checkout_row from public.marketplace_checkouts
   where buyer_id = uid and idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object(
      'checkoutId', checkout_row.id,
      'total', checkout_row.total_amount,
      'subtotal', checkout_row.total_amount - checkout_row.shipping_fee,
      'shippingFee', checkout_row.shipping_fee,
      'paymentMethod', checkout_row.payment_method,
      'paymentStatus', checkout_row.payment_status,
      'collectionStatus', checkout_row.collection_status,
      'idempotentReplay', true
    );
  end if;

  if not exists (select 1 from public.site_settings where key = 'cod_enabled' and value = 'true') then
    raise exception 'Cash on Delivery is disabled';
  end if;

  select * into cart_row from public.carts
   where user_id = uid and status = 'active' for update;
  if not found then raise exception 'Active cart not found'; end if;
  if not exists (select 1 from public.cart_items where cart_id = cart_row.id) then
    raise exception 'Cart is empty';
  end if;

  -- Validate and lock all products before creating any order rows.
  for cart_item in
    select * from public.cart_items where cart_id = cart_row.id order by product_id for update
  loop
    if cart_item.quantity > 100 then raise exception 'Maximum quantity per product is 100'; end if;
    select * into product_row from public.products
     where id = cart_item.product_id and status = 'active' for update;
    if not found then raise exception 'Product unavailable: %', cart_item.product_id; end if;
    if product_row.stock < cart_item.quantity then
      raise exception 'Insufficient stock for product: %', cart_item.product_id;
    end if;
    total := total + public.marketplace_package_total_price(product_row.slug, cart_item.quantity, product_row.price);
    if product_row.shipping_class = 'paddy' then
      if product_row.shipping_weight_grams is null or product_row.shipping_weight_grams < 1 then
        raise exception 'Paddy shipping weight is missing for product: %', cart_item.product_id;
      end if;
      paddy_grams := paddy_grams + product_row.shipping_weight_grams::bigint * cart_item.quantity;
    elsif product_row.shipping_class = 'packet' then
      packet_present := true;
    else
      raise exception 'Unsupported shipping class for product: %', cart_item.product_id;
    end if;
  end loop;

  shipping_fee := case
    when paddy_grams > 0 then 135 + greatest(0, ceil(paddy_grams::numeric / 1000)::integer - 1) * 20
    when packet_present then 70
    else 0
  end;
  insert into public.marketplace_checkouts(
    buyer_id, idempotency_key, total_amount, shipping_fee, payment_method, payment_status, status,
    collection_status, shipping_address
  ) values (
    uid, p_idempotency_key, total + shipping_fee, shipping_fee, 'cod', 'pending', 'processing', 'pending', p_shipping_address
  ) returning * into checkout_row;

  for cart_item in
    select * from public.cart_items where cart_id = cart_row.id order by product_id
  loop
    attribution_reseller_id := null;
    attribution_expires_at := null;
    if p_attribution_code is not null and p_visitor_token is not null then
      select a.reseller_id, a.expires_at into attribution_reseller_id, attribution_expires_at
      from public.attribution_sessions a
      where a.code = p_attribution_code and a.visitor_token = p_visitor_token
        and a.product_id = cart_item.product_id and a.expires_at > now()
      order by a.created_at desc limit 1;
    end if;

    -- Use the validated 7-argument private RPC. The legacy 6-argument
    -- wrapper intentionally rejects caller-supplied attribution fields.
    select * into order_row from private.finalize_marketplace_cod_order(
      cart_item.product_id, cart_item.quantity, p_shipping_address,
      attribution_reseller_id,
      case when attribution_reseller_id is not null then p_attribution_code else null end,
      case when attribution_reseller_id is not null then attribution_expires_at else null end,
      case when attribution_reseller_id is not null then p_visitor_token else null end
    );
    update public.marketplace_orders set checkout_id = checkout_row.id where id = order_row.id;
    created_order_ids := array_append(created_order_ids, order_row.id);
  end loop;

  update public.carts set status = 'converted', updated_at = now() where id = cart_row.id;
  return jsonb_build_object(
    'checkoutId', checkout_row.id,
    'total', checkout_row.total_amount,
    'subtotal', total,
    'shippingFee', shipping_fee,
    'orderIds', to_jsonb(created_order_ids),
    'itemOrderCount', cardinality(created_order_ids),
    'paymentMethod', 'cod',
    'paymentStatus', 'pending',
    'collectionStatus', 'pending',
    'idempotentReplay', false
  );
end;
$function$;

UPDATE public.cart_items ci
SET unit_price = round(public.marketplace_package_total_price(p.slug, ci.quantity, p.price) / ci.quantity, 2)
FROM public.products p
WHERE p.id = ci.product_id
  AND p.slug IN ('black-rice-seeds', 'pakistani-basmati-seed')
  AND ci.quantity IN (1, 2, 3, 4, 5, 10)
  AND EXISTS (
    SELECT 1 FROM public.carts c
    WHERE c.id = ci.cart_id AND c.status = 'active'
  );
COMMIT;
