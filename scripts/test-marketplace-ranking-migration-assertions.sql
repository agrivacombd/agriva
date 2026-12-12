-- Assertions and behavioral checks for the ranking reconciliation migration.
do $$
declare
  v_proc record;
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'image_url'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'deleted_at'
  ) then
    raise exception 'products ranking columns were not added';
  end if;

  if not (
    select c.relrowsecurity from pg_class c
    where c.oid = 'public.product_rank_events'::regclass
  ) or not (
    select c.relrowsecurity from pg_class c
    where c.oid = 'public.product_rank_daily_metrics'::regclass
  ) then
    raise exception 'ranking tables must have RLS enabled';
  end if;

  if has_table_privilege('anon', 'public.product_rank_events', 'SELECT')
    or has_table_privilege('authenticated', 'public.product_rank_events', 'SELECT')
    or has_table_privilege('anon', 'public.product_rank_daily_metrics', 'SELECT')
    or has_table_privilege('authenticated', 'public.product_rank_daily_metrics', 'SELECT') then
    raise exception 'ranking tables must not be readable by anon/authenticated';
  end if;

  if not has_table_privilege('service_role', 'public.product_rank_events', 'INSERT')
    or not has_table_privilege('service_role', 'public.product_rank_events', 'DELETE')
    or not has_table_privilege('service_role', 'public.product_rank_daily_metrics', 'INSERT')
    or not has_table_privilege('service_role', 'public.product_rank_daily_metrics', 'UPDATE')
    or not has_table_privilege('service_role', 'public.product_rank_daily_metrics', 'DELETE') then
    raise exception 'service_role lacks required ranking maintenance privileges';
  end if;

  if has_function_privilege('anon', 'public.record_product_rank_events(text,jsonb,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.record_product_rank_events(text,jsonb,text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.maintain_product_rank_history()', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.maintain_product_rank_history()', 'EXECUTE') then
    raise exception 'private ranking functions are executable by public roles';
  end if;

  if not has_function_privilege('anon', 'public.get_ranked_marketplace_products(integer,text,text)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.get_ranked_marketplace_products(integer,text,text)', 'EXECUTE')
    or not has_function_privilege('anon', 'public.get_ranked_plant_market_products(integer)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.get_ranked_plant_market_products(integer)', 'EXECUTE') then
    raise exception 'public ranked catalogue RPC grants are missing';
  end if;

  for v_proc in
    select p.proname, p.prosecdef, p.proconfig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'record_product_rank_events',
        'maintain_product_rank_history',
        'get_ranked_marketplace_products',
        'get_ranked_plant_market_products'
      )
  loop
    if v_proc.proconfig is null
      or not ('search_path=pg_catalog, public, pg_temp' = any(v_proc.proconfig)) then
      raise exception 'unsafe or missing search_path on %', v_proc.proname;
    end if;
    if v_proc.proname like 'get_ranked_%' and not v_proc.prosecdef then
      raise exception 'ranked RPC % must be SECURITY DEFINER', v_proc.proname;
    end if;
    if v_proc.proname in ('record_product_rank_events','maintain_product_rank_history')
      and v_proc.prosecdef then
      raise exception 'private maintenance RPC % must remain SECURITY INVOKER', v_proc.proname;
    end if;
  end loop;
end;
$$;

insert into public.products (
  id, name, slug, category, category_slug, subcategory_slug, description,
  price, stock, unit, status, marketplace_channel
) values (
  '00000000-0000-0000-0000-000000000101', 'CI Marketplace Product',
  'ci-marketplace-product', 'Seeds', 'seeds', 'rice-seeds', 'Synthetic CI fixture',
  10, 5, 'kg', 'active', 'marketplace'
);

insert into public.plant_market_products (
  id, name, slug, category, category_slug, description, price, stock, unit, image_url, status
) values (
  '00000000-0000-0000-0000-000000000102', 'CI Plant Product',
  'ci-plant-product', 'Plants', 'plants', 'Synthetic CI fixture',
  20, 3, 'piece', null, 'active'
);

set role service_role;
select public.record_product_rank_events(
  'marketplace',
  '[{"product_id":"00000000-0000-0000-0000-000000000101","event_type":"impression"},{"product_id":"00000000-0000-0000-0000-000000000101","event_type":"listing_click"},{"product_id":"00000000-0000-0000-0000-000000000101","event_type":"click"}]'::jsonb,
  repeat('a', 64)
);
select public.record_product_rank_events(
  'plant-market',
  '[{"product_id":"00000000-0000-0000-0000-000000000102","event_type":"impression"},{"product_id":"00000000-0000-0000-0000-000000000102","event_type":"listing_click"}]'::jsonb,
  repeat('b', 64)
);
reset role;

insert into public.product_rank_events (market, product_id, event_type, viewer_hash, occurred_on)
values
  ('marketplace', '00000000-0000-0000-0000-000000000101', 'impression', repeat('d', 64), current_date - 1),
  ('marketplace', '00000000-0000-0000-0000-000000000101', 'listing_click', repeat('e', 64), current_date - 1),
  ('marketplace', '00000000-0000-0000-0000-000000000101', 'click', repeat('f', 64), current_date - 1);

insert into public.product_rank_events (market, product_id, event_type, viewer_hash, occurred_on)
values (
  'marketplace', '00000000-0000-0000-0000-000000000101',
  'impression', repeat('c', 64), current_date - 40
);

set role service_role;
select public.maintain_product_rank_history();
reset role;

do $$
begin
  if (select count(*) from public.product_rank_events
      where market = 'marketplace' and occurred_on = current_date) <> 3 then
    raise exception 'current-day marketplace events were not recorded';
  end if;
  if exists (select 1 from public.product_rank_events where occurred_on < current_date - 34) then
    raise exception 'raw ranking events older than 35 days were not pruned';
  end if;
  if not exists (
    select 1 from public.product_rank_daily_metrics
    where market = 'marketplace' and product_id = '00000000-0000-0000-0000-000000000101'
      and metric_date = current_date - 1 and impressions = 1
      and listing_clicks = 1 and detail_views = 1
  ) then
    raise exception 'completed-day ranking metrics were not aggregated';
  end if;
  if not exists (
    select 1 from public.product_rank_daily_metrics
    where market = 'marketplace' and product_id = '00000000-0000-0000-0000-000000000101'
      and metric_date = current_date - 40 and impressions = 1
  ) then
    raise exception 'old raw events were pruned before successful aggregation';
  end if;
  if (select count(*) from public.get_ranked_marketplace_products(10, null, null)) <> 1 then
    raise exception 'marketplace ranked RPC did not return its active fixture product';
  end if;
  if (select count(*) from public.get_ranked_plant_market_products(10)) <> 1 then
    raise exception 'plant market ranked RPC did not return its active fixture product';
  end if;
end;
$$;
