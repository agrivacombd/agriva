-- Direct Buy Now COD collection ledger and consent-gated Purchase outbox.
-- Source-only: do not apply to production without explicit approval.

begin;

create table if not exists public.cod_order_collection_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.marketplace_orders(id) on delete restrict,
  expected_amount numeric(12,2) not null check (expected_amount >= 0),
  collected_amount numeric(12,2) not null check (collected_amount >= 0),
  cumulative_collected numeric(12,2) not null check (cumulative_collected >= 0),
  discrepancy_amount numeric(12,2) not null,
  note text,
  collected_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists cod_order_collection_events_order_idx
  on public.cod_order_collection_events(order_id, created_at desc);

alter table public.cod_order_collection_events enable row level security;
revoke all on public.cod_order_collection_events from public, anon, authenticated;
grant select on public.cod_order_collection_events to authenticated;
grant select, insert on public.cod_order_collection_events to service_role;
create policy cod_order_collection_events_admin_read
  on public.cod_order_collection_events for select to authenticated
  using (public.is_admin());

create table if not exists public.meta_marketing_order_consents (
  order_id uuid primary key references public.marketplace_orders(id) on delete cascade,
  consented_at timestamptz not null default now(),
  consent_source text not null default 'checkout_cookie'
    check (consent_source = 'checkout_cookie')
);

alter table public.meta_marketing_order_consents enable row level security;
revoke all on public.meta_marketing_order_consents from public, anon, authenticated;
grant select, insert on public.meta_marketing_order_consents to service_role;

create or replace function public.record_meta_order_consent(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not exists (
    select 1 from public.marketplace_orders o
    where o.id = p_order_id and o.buyer_id = auth.uid()
  ) then raise exception 'Order not found'; end if;

  insert into public.meta_marketing_order_consents(order_id, consented_at, consent_source)
  values (p_order_id, now(), 'checkout_cookie')
  on conflict (order_id) do nothing;
end;
$function$;

revoke all on function public.record_meta_order_consent(uuid) from public, anon;
grant execute on function public.record_meta_order_consent(uuid) to authenticated;

create or replace function public.record_cod_order_collection(
  p_order_id uuid,
  p_collected_amount numeric,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  order_row public.marketplace_orders%rowtype;
  prior_collected numeric(12,2);
  next_collected numeric(12,2);
  next_status text;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Admin authorization required';
  end if;
  if p_collected_amount is null or p_collected_amount < 0
     or p_collected_amount > 9999999999.99
     or abs(p_collected_amount * 100 - round(p_collected_amount * 100)) > 0.000001 then
    raise exception 'Collected amount must be a valid non-negative currency amount';
  end if;

  select * into order_row from public.marketplace_orders
   where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if order_row.checkout_id is not null then raise exception 'Use checkout collection for cart orders'; end if;
  if order_row.payment_method <> 'cod' then raise exception 'Order is not COD'; end if;
  if order_row.payment_status = 'paid' then raise exception 'COD order is already fully collected'; end if;

  select coalesce(sum(collected_amount), 0) into prior_collected
    from public.cod_order_collection_events where order_id = p_order_id;
  next_collected := prior_collected + p_collected_amount;
  next_status := case
    when next_collected = order_row.total_amount then 'collected'
    when next_collected < order_row.total_amount and next_collected > 0 then 'partial'
    when next_collected > order_row.total_amount then 'over_collected'
    else 'pending'
  end;

  insert into public.cod_order_collection_events(
    order_id, expected_amount, collected_amount, cumulative_collected,
    discrepancy_amount, note, collected_by
  ) values (
    order_row.id, order_row.total_amount, p_collected_amount, next_collected,
    next_collected - order_row.total_amount,
    nullif(left(trim(coalesce(p_note, '')), 500), ''),
    auth.uid()
  );

  if next_collected >= order_row.total_amount then
    update public.marketplace_orders
       set payment_status = 'paid',
           paid_at = coalesce(paid_at, now()),
           updated_at = now()
     where id = order_row.id;
  end if;

  return jsonb_build_object(
    'orderId', order_row.id,
    'expectedAmount', order_row.total_amount,
    'collectedThisTime', p_collected_amount,
    'cumulativeCollected', next_collected,
    'discrepancy', next_collected - order_row.total_amount,
    'collectionStatus', next_status,
    'paymentStatus', case when next_collected >= order_row.total_amount then 'paid' else 'pending' end
  );
end;
$function$;

revoke all on function public.record_cod_order_collection(uuid, numeric, text) from public, anon;
grant execute on function public.record_cod_order_collection(uuid, numeric, text) to authenticated;

create or replace function public.enqueue_meta_purchase_on_direct_cod_collection()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_cumulative numeric(12,2);
begin
  if old.payment_status is distinct from new.payment_status
     and new.payment_status = 'paid'
     and new.payment_method = 'cod'
     and new.checkout_id is null
     and exists (
       select 1 from public.meta_marketing_order_consents c
       where c.order_id = new.id
     ) then
    select coalesce(sum(collected_amount), 0) into v_cumulative
      from public.cod_order_collection_events e where e.order_id = new.id;

    if v_cumulative >= new.total_amount then
      insert into public.meta_event_outbox (
        event_name, event_id, aggregate_type, aggregate_id,
        event_time, payload
      ) values (
        'Purchase',
        'purchase:' || new.id::text,
        'marketplace_order',
        new.id,
        floor(extract(epoch from coalesce(new.paid_at, now())))::bigint,
        jsonb_build_object(
          'value', new.total_amount,
          'currency', 'BDT',
          'content_type', 'product',
          'content_ids', jsonb_build_array(new.product_id::text),
          'num_items', new.quantity
        )
      )
      on conflict (event_id) do nothing;
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function public.enqueue_meta_purchase_on_direct_cod_collection() from public, anon, authenticated;
drop trigger if exists marketplace_order_meta_purchase_outbox on public.marketplace_orders;
create trigger marketplace_order_meta_purchase_outbox
after update of payment_status on public.marketplace_orders
for each row execute function public.enqueue_meta_purchase_on_direct_cod_collection();

commit;
