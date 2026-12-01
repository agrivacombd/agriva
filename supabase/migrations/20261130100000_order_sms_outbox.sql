-- Durable, idempotent queue for buyer and seller order SMS.
-- Phone numbers are deliberately not stored in this table; the worker resolves
-- only Auth-confirmed phone numbers at send time.

begin;

create table if not exists public.order_sms_outbox (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  event_type text not null check (event_type in ('buyer_confirmation','seller_notification')),
  module text not null check (module in ('marketplace','plant_market')),
  recipient_user_id uuid not null references auth.users(id) on delete cascade,
  order_ids uuid[] not null check (cardinality(order_ids) between 1 and 100),
  display_order_id text not null,
  total_amount numeric(12,2) not null check (total_amount >= 0),
  product_summary text,
  status text not null default 'pending' check (status in ('pending','processing','sent','dead')),
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  locked_until timestamptz,
  sent_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (event_type <> 'seller_notification' or product_summary is not null)
);

create index if not exists order_sms_outbox_pending_idx
  on public.order_sms_outbox(available_at, created_at)
  where status in ('pending','processing');

alter table public.order_sms_outbox enable row level security;
revoke all on public.order_sms_outbox from public, anon, authenticated;
grant select, insert, update on public.order_sms_outbox to service_role;

create or replace function public.claim_order_sms_outbox(p_limit integer default 20)
returns setof public.order_sms_outbox
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
begin
  return query
  with candidates as (
    select q.id
    from public.order_sms_outbox q
    where (
      (q.status = 'pending' and q.available_at <= now())
      or (q.status = 'processing' and q.locked_until < now())
    )
    order by q.available_at, q.created_at
    for update skip locked
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )
  update public.order_sms_outbox q
  set status = 'processing',
      attempts = q.attempts + 1,
      locked_until = now() + interval '3 minutes',
      updated_at = now()
  from candidates c
  where q.id = c.id
  returning q.*;
end;
$function$;

revoke all on function public.claim_order_sms_outbox(integer) from public, anon, authenticated;
grant execute on function public.claim_order_sms_outbox(integer) to service_role;

commit;
