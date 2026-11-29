-- Disposable local Supabase fixture for the profile-change request migration.
-- This file is executed only in CI's isolated local database.
create schema if not exists private;

alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists business_name text;
alter table public.profiles add column if not exists business_address text;
alter table public.profiles add column if not exists business_district text;
alter table public.profiles add column if not exists trade_license_number text;
alter table public.profiles add column if not exists trade_license_expiry date;
alter table public.profiles add column if not exists seed_registration_number text;
alter table public.profiles add column if not exists other_registration_details text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

create table if not exists public.user_module_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  module text not null,
  status text not null default 'active',
  scope_type text not null default 'global',
  scope_id uuid
);

alter table public.user_module_grants add column if not exists expires_at timestamptz;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role::text = 'admin'
  );
$function$;

grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;
grant select, update on public.profiles to authenticated;
