-- Disposable PostgreSQL fixture for Meta Purchase/outbox migration validation.
-- Used only by GitHub Actions against an ephemeral local Supabase database.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key,
  role text not null default 'user'
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = pg_catalog, public, pg_temp
as $function$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'super_admin')
  );
$function$;

create table if not exists public.marketplace_checkouts (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null,
  payment_method text not null default 'cod',
  payment_status text not null default 'pending',
  total_amount numeric(12,2) not null,
  collection_status text not null default 'pending',
  updated_at timestamptz not null default now()
);

create table if not exists public.marketplace_orders (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid,
  buyer_id uuid not null,
  payment_method text not null default 'cod',
  payment_status text not null default 'pending',
  total_amount numeric(12,2) not null,
  product_id uuid not null,
  quantity integer not null default 1,
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);
