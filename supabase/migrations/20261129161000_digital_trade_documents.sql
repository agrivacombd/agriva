-- Immutable AGRIVA trade documents for Marketplace and Bulk/Custom Orders.
-- This migration is intentionally additive: it does not alter order, payment, or commission ledgers.

begin;

create table if not exists public.trade_documents (
  id uuid primary key default gen_random_uuid(),
  document_number text not null unique,
  document_type text not null check (document_type in ('purchase_order', 'invoice')),
  source_type text not null check (source_type in ('marketplace_order', 'bulk_selection', 'bulk_item_award')),
  source_id uuid not null,
  revision integer not null default 1 check (revision >= 1),
  buyer_id uuid references public.profiles(id) on delete set null,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  currency text not null default 'BDT' check (currency = 'BDT'),
  subtotal numeric(14,2) not null check (subtotal >= 0),
  shipping_fee numeric(14,2) not null default 0 check (shipping_fee >= 0),
  extra_fee numeric(14,2) not null default 0 check (extra_fee >= 0),
  discount_amount numeric(14,2) not null default 0 check (discount_amount >= 0),
  tax_amount numeric(14,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  payment_method text not null,
  payment_status text not null,
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (document_type, source_type, source_id, revision)
);

create index if not exists trade_documents_buyer_created_idx
  on public.trade_documents (buyer_id, created_at desc);
create index if not exists trade_documents_seller_created_idx
  on public.trade_documents (seller_id, created_at desc);
create index if not exists trade_documents_source_idx
  on public.trade_documents (source_type, source_id);

alter table public.trade_documents enable row level security;
revoke all on table public.trade_documents from public, anon, authenticated;
grant select on table public.trade_documents to authenticated;
grant all on table public.trade_documents to service_role;

drop policy if exists trade_documents_parties_read on public.trade_documents;
create policy trade_documents_parties_read
  on public.trade_documents
  for select
  to authenticated
  using (
    buyer_id = (select auth.uid())
    or seller_id = (select auth.uid())
    or public.is_admin()
  );

create or replace function private.prevent_trade_document_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog, public, private, pg_temp
as $$
begin
  raise exception 'Issued trade documents are immutable; create a new revision or adjustment document'
    using errcode = '55000';
end;
$$;
revoke all on function private.prevent_trade_document_mutation() from public, anon, authenticated;

drop trigger if exists trade_documents_immutable on public.trade_documents;
create trigger trade_documents_immutable
before update or delete on public.trade_documents
for each row execute function private.prevent_trade_document_mutation();

create or replace function private.create_trade_document_pair(
  p_source_type text,
  p_source_id uuid,
  p_buyer_id uuid,
  p_seller_id uuid,
  p_subtotal numeric,
  p_shipping_fee numeric,
  p_extra_fee numeric,
  p_total numeric,
  p_payment_method text,
  p_payment_status text,
  p_snapshot jsonb
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, private, pg_temp
as $$
begin
  if p_source_type not in ('marketplace_order', 'bulk_selection', 'bulk_item_award')
     or p_source_id is null or p_seller_id is null or p_total < 0
     or p_subtotal < 0 or p_shipping_fee < 0 or p_extra_fee < 0
     or jsonb_typeof(p_snapshot) is distinct from 'object' then
    raise exception 'Invalid trade document source or totals' using errcode = '22023';
  end if;

  insert into public.trade_documents (
    document_number, document_type, source_type, source_id, buyer_id, seller_id,
    subtotal, shipping_fee, extra_fee, total_amount, payment_method, payment_status, snapshot
  ) values (
    'AGR-PO-' || to_char(clock_timestamp(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    'purchase_order', p_source_type, p_source_id, p_buyer_id, p_seller_id,
    round(p_subtotal, 2), round(p_shipping_fee, 2), round(p_extra_fee, 2),
    round(p_total, 2), coalesce(p_payment_method, 'to_be_agreed'),
    coalesce(p_payment_status, 'unpaid'),
    p_snapshot || jsonb_build_object('document_type', 'purchase_order')
  )
  on conflict (document_type, source_type, source_id, revision) do nothing;

  insert into public.trade_documents (
    document_number, document_type, source_type, source_id, buyer_id, seller_id,
    subtotal, shipping_fee, extra_fee, total_amount, payment_method, payment_status, snapshot
  ) values (
    'AGR-INV-' || to_char(clock_timestamp(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    'invoice', p_source_type, p_source_id, p_buyer_id, p_seller_id,
    round(p_subtotal, 2), round(p_shipping_fee, 2), round(p_extra_fee, 2),
    round(p_total, 2), coalesce(p_payment_method, 'to_be_agreed'),
    coalesce(p_payment_status, 'unpaid'),
    p_snapshot || jsonb_build_object('document_type', 'invoice')
  )
  on conflict (document_type, source_type, source_id, revision) do nothing;
end;
$$;
revoke all on function private.create_trade_document_pair(text, uuid, uuid, uuid, numeric, numeric, numeric, numeric, text, text, jsonb)
  from public, anon, authenticated;

create or replace function private.issue_marketplace_trade_documents()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private, pg_temp
as $$
declare
  v_product_name text;
  v_unit text;
  v_buyer jsonb;
  v_seller jsonb;
  v_subtotal numeric(14,2);
  v_snapshot jsonb;
begin
  select p.name, coalesce(nullif(p.unit, ''), nullif(p.unit_label, ''), 'piece')
    into v_product_name, v_unit
  from public.products p
  where p.id = new.product_id;

  if v_product_name is null then
    raise exception 'Marketplace product snapshot is unavailable';
  end if;

  select jsonb_build_object(
    'name', coalesce(nullif(b.full_name, ''), new.shipping_address->>'fullName', 'Buyer'),
    'business_name', b.business_name,
    'phone', new.shipping_address->>'phone',
    'address', new.shipping_address
  ) into v_buyer
  from public.profiles b
  where b.id = new.buyer_id;

  select jsonb_build_object(
    'name', coalesce(nullif(s.full_name, ''), nullif(s.business_name, ''), 'AGRIVA Seller'),
    'business_name', s.business_name,
    'address', s.business_address,
    'district', s.business_district
  ) into v_seller
  from public.profiles s
  where s.id = new.farmer_id;

  v_subtotal := round(new.unit_price * new.quantity, 2);
  v_snapshot := jsonb_build_object(
    'source', 'marketplace_order',
    'order_id', new.id,
    'checkout_id', new.checkout_id,
    'issued_at', now(),
    'buyer', coalesce(v_buyer, jsonb_build_object('name', new.shipping_address->>'fullName', 'address', new.shipping_address)),
    'seller', coalesce(v_seller, jsonb_build_object('name', 'AGRIVA Seller')),
    'items', jsonb_build_array(jsonb_build_object(
      'name', v_product_name,
      'quantity', new.quantity,
      'unit', v_unit,
      'unit_price', new.unit_price,
      'line_total', v_subtotal
    )),
    'amounts', jsonb_build_object(
      'subtotal', v_subtotal,
      'shipping_fee', new.delivery_fee,
      'extra_fee', 0,
      'discount', 0,
      'tax', 0,
      'total', new.total_amount,
      'currency', 'BDT'
    ),
    'payment', jsonb_build_object('method', new.payment_method, 'status', new.payment_status),
    'terms', jsonb_build_object('fulfilment', 'As per Marketplace order status', 'tax_note', 'No tax has been added by this document generator')
  );

  perform private.create_trade_document_pair(
    'marketplace_order', new.id, new.buyer_id, new.farmer_id,
    v_subtotal, coalesce(new.delivery_fee, 0), 0, new.total_amount,
    new.payment_method, new.payment_status, v_snapshot
  );
  return new;
end;
$$;
revoke all on function private.issue_marketplace_trade_documents() from public, anon, authenticated;

drop trigger if exists marketplace_order_issue_trade_documents on public.marketplace_orders;
create trigger marketplace_order_issue_trade_documents
after insert on public.marketplace_orders
for each row execute function private.issue_marketplace_trade_documents();

create or replace function private.issue_bulk_item_trade_documents()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private, pg_temp
as $$
declare
  v_buyer_id uuid;
  v_seller_id uuid;
  v_item record;
  v_offer record;
  v_request record;
  v_buyer jsonb;
  v_seller jsonb;
  v_subtotal numeric(14,2);
  v_total numeric(14,2);
  v_snapshot jsonb;
begin
  select r.buyer_id, q.wholesaler_id,
         i.product_name, i.quantity, i.unit, i.specification,
         o.unit_price, o.shipping_fee, o.extra_fee,
         r.district, r.upazila, q.details, q.lead_days
    into v_buyer_id, v_seller_id,
         v_item.product_name, v_item.quantity, v_item.unit, v_item.specification,
         v_offer.unit_price, v_offer.shipping_fee, v_offer.extra_fee,
         v_request.district, v_request.upazila, v_offer.details, v_offer.lead_days
  from public.bulk_item_awards a
  join public.bulk_requests r on r.id = a.request_id
  join public.bulk_request_items i on i.id = a.item_id and i.request_id = a.request_id
  join public.bulk_item_offers o on o.id = a.offer_id and o.item_id = i.id and o.request_id = r.id
  join public.bulk_quotes q on q.id = o.quote_id and q.request_id = r.id
  where a.item_id = new.item_id
    and a.offer_id = new.offer_id
    and a.request_id = new.request_id
    and a.buyer_id = r.buyer_id;

  if v_buyer_id is null or v_seller_id is null then
    raise exception 'Selected custom-order offer could not be resolved';
  end if;

  select jsonb_build_object('name', coalesce(nullif(full_name, ''), 'Buyer'), 'business_name', business_name)
    into v_buyer from public.profiles where id = v_buyer_id;
  select jsonb_build_object('name', coalesce(nullif(full_name, ''), nullif(business_name, ''), 'Verified wholesaler'),
    'business_name', business_name, 'address', business_address, 'district', business_district)
    into v_seller from public.profiles where id = v_seller_id;

  v_subtotal := round(v_item.quantity * v_offer.unit_price, 2);
  v_total := v_subtotal + v_offer.shipping_fee + v_offer.extra_fee;
  v_snapshot := jsonb_build_object(
    'source', 'bulk_item_award',
    'request_id', new.request_id,
    'item_id', new.item_id,
    'offer_id', new.offer_id,
    'buyer', coalesce(v_buyer, jsonb_build_object('name', 'Buyer')),
    'seller', coalesce(v_seller, jsonb_build_object('name', 'Verified wholesaler')),
    'delivery_area', jsonb_build_object('district', v_request.district, 'upazila', v_request.upazila),
    'items', jsonb_build_array(jsonb_build_object(
      'name', v_item.product_name,
      'specification', v_item.specification,
      'quantity', v_item.quantity,
      'unit', v_item.unit,
      'unit_price', v_offer.unit_price,
      'line_total', v_subtotal
    )),
    'amounts', jsonb_build_object(
      'subtotal', v_subtotal, 'shipping_fee', v_offer.shipping_fee,
      'extra_fee', v_offer.extra_fee, 'discount', 0, 'tax', 0,
      'total', v_total, 'currency', 'BDT'
    ),
    'quotation', jsonb_build_object('details', v_offer.details, 'lead_days', v_offer.lead_days),
    'payment', jsonb_build_object('method', 'to_be_agreed', 'status', 'unpaid'),
    'terms', jsonb_build_object('acceptance', 'Buyer selected this supplier offer')
  );

  perform private.create_trade_document_pair(
    'bulk_item_award', new.item_id, v_buyer_id, v_seller_id,
    v_subtotal, v_offer.shipping_fee, v_offer.extra_fee, v_total,
    'to_be_agreed', 'unpaid', v_snapshot
  );
  return new;
end;
$$;
revoke all on function private.issue_bulk_item_trade_documents() from public, anon, authenticated;

drop trigger if exists bulk_item_award_issue_trade_documents on public.bulk_item_awards;
create trigger bulk_item_award_issue_trade_documents
after insert on public.bulk_item_awards
for each row execute function private.issue_bulk_item_trade_documents();

create or replace function private.issue_bulk_selection_trade_documents()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private, pg_temp
as $$
declare
  v_request record;
  v_quote record;
  v_buyer jsonb;
  v_seller jsonb;
  v_subtotal numeric(14,2);
  v_total numeric(14,2);
  v_snapshot jsonb;
begin
  select r.id, r.buyer_id, r.product_name, r.quantity, r.unit, r.specification,
         r.district, r.upazila, q.wholesaler_id, q.unit_price, q.shipping_fee,
         q.extra_fee, q.details, q.lead_days
    into v_request
  from public.bulk_requests r
  join public.bulk_quotes q on q.id = new.quote_id and q.request_id = r.id
  where r.id = new.request_id and r.buyer_id = new.buyer_id;

  if v_request.id is null then
    raise exception 'Selected custom-order quotation could not be resolved';
  end if;

  select jsonb_build_object('name', coalesce(nullif(full_name, ''), 'Buyer'), 'business_name', business_name)
    into v_buyer from public.profiles where id = v_request.buyer_id;
  select jsonb_build_object('name', coalesce(nullif(full_name, ''), nullif(business_name, ''), 'Verified wholesaler'),
    'business_name', business_name, 'address', business_address, 'district', business_district)
    into v_seller from public.profiles where id = v_request.wholesaler_id;

  v_subtotal := round(v_request.quantity * v_request.unit_price, 2);
  v_total := v_subtotal + v_request.shipping_fee + v_request.extra_fee;
  v_snapshot := jsonb_build_object(
    'source', 'bulk_selection', 'request_id', new.request_id, 'quote_id', new.quote_id,
    'buyer', coalesce(v_buyer, jsonb_build_object('name', 'Buyer')),
    'seller', coalesce(v_seller, jsonb_build_object('name', 'Verified wholesaler')),
    'delivery_area', jsonb_build_object('district', v_request.district, 'upazila', v_request.upazila),
    'items', jsonb_build_array(jsonb_build_object(
      'name', v_request.product_name, 'specification', v_request.specification,
      'quantity', v_request.quantity, 'unit', v_request.unit,
      'unit_price', v_request.unit_price, 'line_total', v_subtotal
    )),
    'amounts', jsonb_build_object(
      'subtotal', v_subtotal, 'shipping_fee', v_request.shipping_fee,
      'extra_fee', v_request.extra_fee, 'discount', 0, 'tax', 0,
      'total', v_total, 'currency', 'BDT'
    ),
    'quotation', jsonb_build_object('details', v_request.details, 'lead_days', v_request.lead_days),
    'payment', jsonb_build_object('method', 'to_be_agreed', 'status', 'unpaid'),
    'terms', jsonb_build_object('acceptance', 'Buyer selected this supplier quotation')
  );

  perform private.create_trade_document_pair(
    'bulk_selection', new.request_id, v_request.buyer_id, v_request.wholesaler_id,
    v_subtotal, v_request.shipping_fee, v_request.extra_fee, v_total,
    'to_be_agreed', 'unpaid', v_snapshot
  );
  return new;
end;
$$;
revoke all on function private.issue_bulk_selection_trade_documents() from public, anon, authenticated;

drop trigger if exists bulk_selection_issue_trade_documents on public.bulk_selections;
create trigger bulk_selection_issue_trade_documents
after insert on public.bulk_selections
for each row execute function private.issue_bulk_selection_trade_documents();

commit;
