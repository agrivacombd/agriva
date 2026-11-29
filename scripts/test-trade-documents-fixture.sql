-- Minimal production-shaped schema for isolated trade-document migration tests.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create schema private;

create or replace function auth.uid()
returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql stable
as $$
  select coalesce(current_setting('request.jwt.claim.is_admin', true), 'false') = 'true'
$$;

create table public.profiles (
  id uuid primary key,
  full_name text,
  business_name text,
  business_address text,
  business_district text
);

create table public.products (
  id uuid primary key,
  name text not null,
  unit text,
  unit_label text
);

create table public.marketplace_orders (
  id uuid primary key,
  buyer_id uuid,
  farmer_id uuid not null,
  product_id uuid not null,
  quantity integer not null,
  unit_price numeric(12,2) not null,
  delivery_fee numeric(12,2) not null,
  total_amount numeric(12,2) not null,
  payment_method text not null,
  payment_status text not null,
  shipping_address jsonb not null,
  checkout_id uuid
);

create table public.bulk_requests (
  id uuid primary key,
  buyer_id uuid not null,
  product_name text not null,
  quantity numeric(15,3) not null,
  unit text not null,
  specification text not null default '',
  district text not null,
  upazila text not null default ''
);

create table public.bulk_request_items (
  id uuid primary key,
  request_id uuid not null,
  product_name text not null,
  quantity numeric(15,3) not null,
  unit text not null,
  specification text not null default ''
);

create table public.bulk_quotes (
  id uuid primary key,
  request_id uuid not null,
  wholesaler_id uuid not null,
  unit_price numeric(14,2) not null,
  shipping_fee numeric(14,2) not null,
  extra_fee numeric(14,2) not null,
  details text not null default '',
  lead_days integer not null default 1,
  status text not null default 'approved',
  expires_at timestamptz not null default now() + interval '7 days'
);

create table public.bulk_item_offers (
  id uuid primary key,
  request_id uuid not null,
  quote_id uuid not null,
  item_id uuid not null,
  unit_price numeric(14,2) not null,
  shipping_fee numeric(14,2) not null,
  extra_fee numeric(14,2) not null
);

create table public.bulk_item_awards (
  item_id uuid primary key,
  offer_id uuid not null,
  request_id uuid not null,
  buyer_id uuid not null,
  fulfillment_status text not null default 'pending_confirmation'
);

create table public.bulk_selections (
  request_id uuid primary key,
  quote_id uuid not null,
  buyer_id uuid not null,
  fulfillment_status text not null default 'pending_confirmation'
);
