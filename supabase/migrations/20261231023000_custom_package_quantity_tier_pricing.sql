-- Keep custom package pricing identical across direct orders, cart writes and cart checkout.
CREATE OR REPLACE FUNCTION public.marketplace_package_total_price(
  p_product_slug text,
  p_quantity integer,
  p_regular_unit_price numeric
)
RETURNS numeric
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
BEGIN
  IF p_product_slug IN (
    'agriva-black-rice-kalo-chala-1-keji',
    'black-rice-seeds',
    'pakistani-basmati-seed'
  ) THEN
    IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100 THEN
      RAISE EXCEPTION 'Invalid package quantity';
    END IF;
    IF p_quantity = 1 THEN RETURN 350; END IF;
    IF p_quantity <= 4 THEN RETURN p_quantity * 325; END IF;
    IF p_quantity <= 9 THEN RETURN p_quantity * 310; END IF;
    RETURN p_quantity * 280;
  END IF;

  IF p_quantity IS NULL OR p_quantity < 1 OR p_regular_unit_price IS NULL OR p_regular_unit_price < 0 THEN
    RAISE EXCEPTION 'Invalid product quantity or price';
  END IF;
  RETURN round(p_regular_unit_price * p_quantity, 2);
END;
$function$;

CREATE OR REPLACE FUNCTION public.add_marketplace_cart_item(p_product_id uuid, p_quantity integer DEFAULT 1)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
declare
  uid uuid;
  product_row public.products;
  cart_row public.carts;
  item_row public.cart_items;
  next_quantity integer;
  next_unit_price numeric(12,2);
begin
  uid := auth.uid();
  if uid is null then raise exception 'Authentication required'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 100 then
    raise exception 'Quantity must be between 1 and 100';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(uid::text, 1));
  select * into cart_row from public.carts
    where user_id = uid and status = 'active' for update;
  if not found then
    insert into public.carts(user_id, status) values(uid, 'active') returning * into cart_row;
  end if;

  select * into product_row from public.products
    where id = p_product_id and status = 'active' for update;
  if not found then raise exception 'Product unavailable'; end if;
  if product_row.stock < 1 then raise exception 'Insufficient stock'; end if;

  select * into item_row from public.cart_items
    where cart_id = cart_row.id and product_id = product_row.id for update;
  next_quantity := coalesce(item_row.quantity, 0) + p_quantity;
  if next_quantity > least(product_row.stock, 100) then
    raise exception 'Insufficient stock or maximum quantity exceeded';
  end if;

  next_unit_price := round(
    public.marketplace_package_total_price(product_row.slug, next_quantity, product_row.price) / next_quantity,
    2
  );
  insert into public.cart_items(cart_id, product_id, quantity, unit_price)
    values(cart_row.id, product_row.id, next_quantity, next_unit_price)
    on conflict (cart_id, product_id) do update
      set quantity = excluded.quantity, unit_price = excluded.unit_price, updated_at = now()
    returning * into item_row;

  update public.carts set updated_at = now() where id = cart_row.id;
  return jsonb_build_object(
    'cartId', cart_row.id,
    'itemId', item_row.id,
    'quantity', item_row.quantity,
    'unitPrice', item_row.unit_price
  );
end;
$function$;
