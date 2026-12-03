-- Disposable local Supabase fixture for Plant Market guest buyer guard migration.
-- This runs only inside the CI-owned local Supabase stack, never production.
do $$
begin
  if not exists (
    select 1 from pg_type t join pg_namespace n on n.oid=t.typnamespace
    where n.nspname='public' and t.typname='user_role'
  ) then
    create type public.user_role as enum ('user','buyer','seller','admin');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user',
  full_name text
);
drop policy if exists ci_admin_content_drafts_read on public.content_drafts;
alter table public.profiles add column if not exists selected_roles text[];
alter table public.profiles alter column role drop default;
alter table public.profiles alter column role type public.user_role
  using (case when role::text in ('user','buyer','seller','admin') then role::text else 'user' end)::public.user_role;
alter table public.profiles alter column role set default 'user'::public.user_role;
update public.profiles set selected_roles=array['buyer']::text[] where selected_roles is null;
alter table public.profiles alter column selected_roles set default array['buyer']::text[];
alter table public.profiles alter column selected_roles set not null;

create policy ci_admin_content_drafts_read on public.content_drafts
  for select to authenticated using (exists (
    select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'
  ));

create table if not exists public.plant_market_checkouts (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null,
  idempotency_key text not null default gen_random_uuid()::text
);

create table if not exists public.plant_market_orders (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid not null,
  buyer_id uuid not null,
  seller_id uuid not null
);

create or replace function public.require_guest_checkout_buyer_identity()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog', 'public', 'pg_temp'
as $function$
declare
  v_is_anonymous boolean;
begin
  select coalesce(is_anonymous, false)
    into v_is_anonymous
  from auth.users
  where id = new.buyer_id;

  if coalesce(v_is_anonymous, false) then
    if not exists (
      select 1 from public.profiles p
      where p.id = new.buyer_id
        and p.role = 'buyer'::public.user_role
        and p.selected_roles = array['buyer']::text[]
    ) then
      raise exception 'Guest account is not restricted to buyer permissions';
    end if;
  end if;

  return new;
end;
$function$;
