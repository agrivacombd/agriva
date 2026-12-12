-- Minimal production-shaped schema for the marketplace ranking migration test.
-- Runs only in the disposable local Supabase CI database, after the other
-- migration fixtures have completed. Remove their inert ranking stubs first.
drop function if exists public.get_ranked_marketplace_products(integer, text, text);
drop function if exists public.get_ranked_plant_market_products(integer);
drop function if exists public.record_product_rank_events(text, jsonb, text);
drop function if exists public.maintain_product_rank_history();
drop table if exists public.product_rank_events cascade;
drop table if exists public.product_rank_daily_metrics cascade;
create table if not exists public.products (
  id uuid primary key,
  name text not null,
  slug text,
  category text,
  category_slug text,
  subcategory_slug text,
  description text,
  price numeric,
  stock numeric,
  unit text,
  status text not null,
  marketplace_channel text,
  created_at timestamptz not null default now()
);
alter table public.products
  add column if not exists image_url text,
  add column if not exists deleted_at timestamptz;

create table if not exists public.plant_market_products (
  id uuid primary key,
  name text not null,
  slug text,
  category text,
  category_slug text,
  description text,
  price numeric,
  stock numeric,
  unit text,
  image_url text,
  status text not null,
  created_at timestamptz not null default now()
);

-- The preceding Meta migration fixture already creates marketplace_orders.
alter table public.marketplace_orders
  add column if not exists product_id uuid,
  add column if not exists quantity numeric not null default 1,
  add column if not exists delivered_at timestamptz,
  add column if not exists updated_at timestamptz,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists status text not null default 'pending',
  add column if not exists payment_status text;

create table if not exists public.plant_market_orders (
  id uuid primary key,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  status text not null,
  payment_status text
);
alter table public.plant_market_orders
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists status text not null default 'pending',
  add column if not exists payment_status text;

create table if not exists public.plant_market_order_items (
  order_id uuid not null,
  product_id uuid not null,
  quantity numeric not null default 1
);
alter table public.plant_market_order_items
  add column if not exists order_id uuid,
  add column if not exists product_id uuid,
  add column if not exists quantity numeric not null default 1;

grant select on public.products, public.plant_market_products to service_role;
