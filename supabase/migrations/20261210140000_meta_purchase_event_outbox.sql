-- Durable, consent-gated Purchase outbox for fully collected cart COD checkouts.
-- This migration is development-branch source only; do not apply to production without approval.

begin;

create table if not exists public.meta_marketing_consents (
  checkout_id uuid primary key references public.marketplace_checkouts(id) on delete cascade,
  consented_at timestamptz not null default now(),
  consent_source text not null default 'checkout_cookie'
    check (consent_source in ('checkout_cookie'))
);

alter table public.meta_marketing_consents enable row level security;
revoke all on public.meta_marketing_consents from public, anon, authenticated;
grant select, insert, update on public.meta_marketing_consents to service_role;

create table if not exists public.meta_event_outbox (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (event_name = 'Purchase'),
  event_id text not null unique check (event_id ~ '^purchase:[0-9a-fA-F-]{36}$'),
  aggregate_type text not null check (aggregate_type = 'marketplace_checkout'),
  aggregate_id uuid not null references public.marketplace_checkouts(id) on delete restrict,
  event_time bigint not null check (event_time > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'sent', 'dead_letter')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  available_at timestamptz not null default now(),
  locked_until timestamptz,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (aggregate_type, aggregate_id, event_name)
);

create index if not exists meta_event_outbox_dispatch_idx
  on public.meta_event_outbox(status, available_at, created_at)
  where status in ('pending', 'processing');

alter table public.meta_event_outbox enable row level security;
revoke all on public.meta_event_outbox from public, anon, authenticated;
grant select, update on public.meta_event_outbox to service_role;

create or replace function public.record_meta_checkout_consent(p_checkout_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1 from public.marketplace_checkouts c
    where c.id = p_checkout_id and c.buyer_id = auth.uid()
  ) then
    raise exception 'Checkout not found';
  end if;

  insert into public.meta_marketing_consents(checkout_id, consented_at, consent_source)
  values (p_checkout_id, now(), 'checkout_cookie')
  on conflict (checkout_id) do nothing;
end;
$function$;

revoke all on function public.record_meta_checkout_consent(uuid) from public, anon;
grant execute on function public.record_meta_checkout_consent(uuid) to authenticated;

create or replace function public.enqueue_meta_purchase_on_cod_collection()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_content_ids text[];
  v_num_items bigint;
begin
  if old.payment_status is distinct from new.payment_status
     and new.payment_status = 'paid'
     and new.payment_method = 'cod'
     and new.collection_status in ('collected', 'over_collected')
     and exists (
       select 1 from public.meta_marketing_consents c
       where c.checkout_id = new.id
     ) then

    select
      array_agg(distinct o.product_id::text order by o.product_id::text),
      coalesce(sum(o.quantity), 0)
    into v_content_ids, v_num_items
    from public.marketplace_orders o
    where o.checkout_id = new.id;

    if coalesce(v_num_items, 0) > 0 then
      insert into public.meta_event_outbox (
        event_name, event_id, aggregate_type, aggregate_id,
        event_time, payload
      ) values (
        'Purchase',
        'purchase:' || new.id::text,
        'marketplace_checkout',
        new.id,
        floor(extract(epoch from coalesce(new.updated_at, now())))::bigint,
        jsonb_build_object(
          'value', new.total_amount,
          'currency', 'BDT',
          'content_type', 'product',
          'content_ids', to_jsonb(v_content_ids),
          'num_items', v_num_items
        )
      )
      on conflict (event_id) do nothing;
    end if;
  end if;

  return new;
end;
$function$;

drop trigger if exists marketplace_checkout_meta_purchase_outbox
  on public.marketplace_checkouts;

revoke all on function public.enqueue_meta_purchase_on_cod_collection() from public, anon, authenticated;

create trigger marketplace_checkout_meta_purchase_outbox
after update of payment_status on public.marketplace_checkouts
for each row
execute function public.enqueue_meta_purchase_on_cod_collection();

commit;
