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

insert into public.profiles (id, full_name, business_name, business_address, business_district) values
('00000000-0000-0000-0000-000000000001', 'Buyer One', 'Buyer One Ltd', 'Buyer address', 'Dhaka'),
('00000000-0000-0000-0000-000000000002', 'Seller One', 'Seller One Traders', 'Seller address', 'Dhaka'),
('00000000-0000-0000-0000-000000000003', 'Buyer Two', 'Buyer Two Ltd', 'Buyer two address', 'Rajshahi'),
('00000000-0000-0000-0000-000000000004', 'Seller Two', 'Seller Two Traders', 'Seller two address', 'Rajshahi'),
('00000000-0000-0000-0000-000000000005', 'Unrelated User', null, null, null);

insert into public.products (id, name, unit, unit_label)
values ('00000000-0000-0000-0000-000000000201', 'Potato', 'kg', 'kg');

insert into public.marketplace_orders (
  id,buyer_id,farmer_id,product_id,quantity,unit_price,delivery_fee,total_amount,
  payment_method,payment_status,shipping_address,checkout_id
) values (
  '00000000-0000-0000-0000-000000000101',
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000201',
  10,100,50,1050,'cod','pending',
  '{"fullName":"Buyer One","phone":"01700000000","district":"Dhaka","upazila":"Savar"}',
  '00000000-0000-0000-0000-000000000901'
);

insert into public.bulk_requests (id,buyer_id,product_name,quantity,unit,specification,district,upazila) values
('00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000001','Onion',2,'bag','Large size','Dhaka','Savar'),
('00000000-0000-0000-0000-000000000601','00000000-0000-0000-0000-000000000003','Rice',2,'bag','Miniket','Rajshahi','Boalia');

insert into public.bulk_request_items (id,request_id,product_name,quantity,unit,specification)
values ('00000000-0000-0000-0000-000000000302','00000000-0000-0000-0000-000000000301','Onion',2,'bag','Large size');

insert into public.bulk_quotes (
  id,request_id,wholesaler_id,unit_price,shipping_fee,extra_fee,details,lead_days,status
) values
('00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000002',50,10,5,'Onion quote',3,'approved'),
('00000000-0000-0000-0000-000000000602','00000000-0000-0000-0000-000000000601','00000000-0000-0000-0000-000000000004',80,20,0,'Rice quote',2,'approved');

insert into public.bulk_item_offers (id,request_id,quote_id,item_id,unit_price,shipping_fee,extra_fee)
values ('00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000302',50,10,5);
