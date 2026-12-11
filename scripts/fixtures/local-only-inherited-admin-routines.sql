-- DISPOSABLE LOCAL REPLAY FIXTURE ONLY.
-- This is catalog-captured Production baseline SQL used only by
-- .github/workflows/migration-clean-replay.yml in a disposable local Supabase stack.
-- It is NOT a historical source migration and MUST NOT be applied remotely.
-- Original function creation provenance remains unresolved.

CREATE OR REPLACE FUNCTION public.admin_create_agri_product(p_product jsonb)
RETURNS public.products
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE
  result public.products;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin role required' USING ERRCODE = '42501';
  END IF;
  IF p_product IS NULL
    OR nullif(trim(p_product->>'name'), '') IS NULL
    OR nullif(trim(p_product->>'slug'), '') IS NULL
    OR nullif(trim(p_product->>'description'), '') IS NULL
    OR coalesce((p_product->>'price')::numeric, 0) <= 0
    OR coalesce((p_product->>'stock')::numeric, -1) < 0
    OR coalesce((p_product->>'reseller_commission_percent')::numeric, -1) < 0
    OR coalesce((p_product->>'reseller_commission_percent')::numeric, 101) > 100
  THEN
    RAISE EXCEPTION 'Invalid agricultural product fields' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.products (
    farmer_id, name, slug, description, price, stock, reseller_commission_percent, status,
    category, category_slug, subcategory_slug, brand_name, sku, unit_label, product_type,
    crop_suitability, composition, usage_instructions, safety_information, origin_district,
    packaging_details, image_urls, seo_title, meta_description, search_keywords, hashtags,
    canonical_slug, seo_review_status, moderation_status
  ) VALUES (
    auth.uid(), trim(p_product->>'name'), trim(p_product->>'slug'), trim(p_product->>'description'),
    (p_product->>'price')::numeric, (p_product->>'stock')::numeric,
    (p_product->>'reseller_commission_percent')::numeric,
    (p_product->>'status')::public.product_status,
    p_product->>'category', p_product->>'category_slug', nullif(p_product->>'subcategory_slug',''),
    nullif(p_product->>'brand_name',''), nullif(p_product->>'sku',''), nullif(p_product->>'unit_label',''),
    nullif(p_product->>'product_type',''),
    ARRAY(SELECT jsonb_array_elements_text(coalesce(p_product->'crop_suitability','[]'::jsonb))),
    nullif(p_product->>'composition',''), nullif(p_product->>'usage_instructions',''),
    nullif(p_product->>'safety_information',''), nullif(p_product->>'origin_district',''),
    nullif(p_product->>'packaging_details',''),
    ARRAY(SELECT jsonb_array_elements_text(coalesce(p_product->'image_urls','[]'::jsonb))),
    nullif(p_product->>'seo_title',''), nullif(p_product->>'meta_description',''),
    ARRAY(SELECT jsonb_array_elements_text(coalesce(p_product->'search_keywords','[]'::jsonb))),
    ARRAY(SELECT jsonb_array_elements_text(coalesce(p_product->'hashtags','[]'::jsonb))),
    nullif(p_product->>'canonical_slug',''), coalesce(p_product->>'seo_review_status','needs_review'),
    'pending'
  ) RETURNING * INTO result;

  INSERT INTO public.admin_audit_log(admin_id, action, entity_type, entity_id, metadata)
  VALUES (auth.uid(), 'product.created', 'product', result.id,
    jsonb_build_object('name', result.name, 'slug', result.slug, 'status', result.status,
      'seo_review_status', result.seo_review_status));

  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.bulk_create_multi_request(
  p_buyer_type text, p_visibility text, p_district text, p_upazila text, p_items jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
declare
  v_user uuid := auth.uid();
  v_request uuid;
  v_item jsonb;
  v_i integer := 0;
  v_name text;
  v_spec text;
  v_qty numeric;
  v_unit text;
begin
  if v_user is null then raise exception 'Login required' using errcode='42501'; end if;
  if p_buyer_type not in ('individual','business') or p_visibility not in ('public','private') or
    length(trim(coalesce(p_district,''))) > 80 or length(coalesce(p_upazila,'')) > 80 then
    raise exception 'Invalid buyer or address details';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'Provide 1 to 20 products';
  end if;
  if exists(select 1 from public.bulk_requests where buyer_id=v_user and created_at>now()-interval '30 seconds')
    or (select count(*) from public.bulk_requests where buyer_id=v_user and created_at>now()-interval '24 hours')>=20 then
    raise exception 'Please wait before creating another order';
  end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(v_item) is distinct from 'object' then raise exception 'Invalid item'; end if;
    v_name := trim(coalesce(v_item->>'name',''));
    v_spec := coalesce(v_item->>'specification','');
    v_unit := trim(coalesce(v_item->>'unit',''));
    if (v_item->>'quantity') !~ '^[0-9]{1,7}(\.[0-9]{1,3})?$' then
      raise exception 'Invalid quantity';
    end if;
    v_qty := (v_item->>'quantity')::numeric;
    if length(v_name) not between 2 and 120 or length(v_spec)>2000
      or v_qty<=0 or v_qty>1000000 or length(v_unit) not between 1 and 30
      or v_unit='__custom__' or v_unit ~ '[[:cntrl:]<>]' then
      raise exception 'Invalid product details';
    end if;
    if v_i=0 then
      insert into public.bulk_requests(buyer_id,buyer_type,visibility,product_name,specification,
        quantity,unit,district,upazila,status)
      values(v_user,p_buyer_type,p_visibility,v_name,v_spec,v_qty,v_unit,
        trim(coalesce(p_district,'')),trim(coalesce(p_upazila,'')),'pending_review')
      returning id into v_request;
    end if;
    insert into public.bulk_request_items(request_id,position,product_name,specification,quantity,unit)
    values(v_request,v_i,v_name,v_spec,v_qty,v_unit);
    v_i := v_i+1;
  end loop;
  return v_request;
end
$function$;

CREATE OR REPLACE FUNCTION public.bulk_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $function$;

REVOKE ALL ON FUNCTION public.admin_create_agri_product(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_agri_product(jsonb) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.bulk_create_multi_request(text,text,text,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bulk_create_multi_request(text,text,text,text,jsonb) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.bulk_is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bulk_is_admin() TO authenticated, service_role;
