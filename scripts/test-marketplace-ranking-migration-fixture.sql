-- Minimal production-shaped schema for the marketplace ranking migration test.
-- Runs only in the disposable local Supabase CI database.
create table public.products (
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

create table public.plant_market_products (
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

create table public.marketplace_orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null,
  quantity numeric not null default 1,
  delivered_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  status text not null,
  payment_status text
);

create table public.plant_market_orders (
  id uuid primary key,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  status text not null,
  payment_status text
);

create table public.plant_market_order_items (
  order_id uuid not null,
  product_id uuid not null,
  quantity numeric not null default 1
);

grant select on public.products, public.plant_market_products to service_role;
