-- Verified reviews for the core Marketplace. One order row represents one product.
create table public.marketplace_product_reviews (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete restrict,
 order_id uuid not null unique references public.marketplace_orders(id) on delete restrict,
 buyer_id uuid not null references public.profiles(id) on delete restrict,
 rating smallint not null check (rating between 1 and 5),
 review text not null check (char_length(btrim(review)) between 10 and 1500),
 status text not null default 'published' check (status in ('published','hidden')),
 created_at timestamptz not null default now(),
 moderated_by uuid references auth.users(id) on delete set null,
 moderated_at timestamptz,
 moderation_note text
);
create index marketplace_product_reviews_public_idx on public.marketplace_product_reviews(product_id,created_at desc) where status='published';

create table public.marketplace_product_review_reports (
 id uuid primary key default gen_random_uuid(),
 review_id uuid not null references public.marketplace_product_reviews(id) on delete restrict,
 reporter_id uuid not null references auth.users(id) on delete restrict,
 reason text not null check (char_length(btrim(reason)) between 3 and 80),
 details text not null default '' check (char_length(details)<=500),
 status text not null default 'open' check (status in ('open','resolved','dismissed')),
 created_at timestamptz not null default now(),
 resolved_by uuid references auth.users(id) on delete set null,
 resolved_at timestamptz,
 resolution_note text,
 unique(review_id,reporter_id)
);
create index marketplace_product_review_reports_open_idx on public.marketplace_product_review_reports(created_at desc) where status='open';

create table public.marketplace_product_review_moderation_audit (
 id uuid primary key default gen_random_uuid(),
 review_id uuid not null references public.marketplace_product_reviews(id) on delete restrict,
 actor_id uuid not null references auth.users(id) on delete restrict,
 action text not null check (action in ('hidden','restored')),
 reason text not null,
 created_at timestamptz not null default now()
);

alter table public.marketplace_product_reviews enable row level security;
alter table public.marketplace_product_review_reports enable row level security;
alter table public.marketplace_product_review_moderation_audit enable row level security;
revoke all on public.marketplace_product_reviews,public.marketplace_product_review_reports,public.marketplace_product_review_moderation_audit from anon,authenticated;
grant select(id,product_id,rating,review,created_at) on public.marketplace_product_reviews to anon,authenticated;
create policy marketplace_product_reviews_public_read on public.marketplace_product_reviews for select to anon,authenticated using(status='published');
create policy marketplace_product_review_reports_admin_read on public.marketplace_product_review_reports for select to authenticated using(public.is_admin() is true);
create policy marketplace_product_review_audit_admin_read on public.marketplace_product_review_moderation_audit for select to authenticated using(public.is_admin() is true);

create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

create or replace function private.submit_marketplace_product_review(p_order_id uuid,p_rating integer,p_review text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_buyer uuid:=auth.uid(); v_product uuid; v_order_buyer uuid; v_farmer uuid; v_status text; v_id uuid;
begin
 if v_buyer is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_order_id is null or p_rating is null or p_rating not between 1 and 5 or p_review is null or char_length(btrim(p_review)) not between 10 and 1500 then
  raise exception 'Invalid review input' using errcode='22023';
 end if;
 select product_id,buyer_id,farmer_id,status into v_product,v_order_buyer,v_farmer,v_status
 from public.marketplace_orders where id=p_order_id for share;
 if not found or v_order_buyer is distinct from v_buyer or v_farmer=v_buyer or v_status not in ('delivered','completed') then
  raise exception 'A delivered or completed Marketplace purchase is required' using errcode='42501';
 end if;
 insert into public.marketplace_product_reviews(product_id,order_id,buyer_id,rating,review)
 values(v_product,p_order_id,v_buyer,p_rating,btrim(p_review)) returning id into v_id;
 return v_id;
end; $$;

create or replace function private.report_marketplace_product_review(p_review_id uuid,p_reason text,p_details text default '')
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_reporter uuid:=auth.uid(); v_id uuid;
begin
 if v_reporter is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_review_id is null or p_reason is null or char_length(btrim(p_reason)) not between 3 and 80 or char_length(coalesce(p_details,''))>500 then
  raise exception 'Invalid report input' using errcode='22023';
 end if;
 if not exists(select 1 from public.marketplace_product_reviews where id=p_review_id and status='published') then
  raise exception 'Review not found' using errcode='P0002';
 end if;
 insert into public.marketplace_product_review_reports(review_id,reporter_id,reason,details)
 values(p_review_id,v_reporter,btrim(p_reason),btrim(coalesce(p_details,''))) returning id into v_id;
 return v_id;
end; $$;

create or replace function private.admin_moderate_marketplace_product_review(p_review_id uuid,p_action text,p_reason text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=auth.uid(); v_status text; v_next text; v_reason text:=btrim(coalesce(p_reason,''));
begin
 if v_actor is null or public.is_admin() is distinct from true then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_review_id is null or p_action not in ('hide','restore') or char_length(v_reason)>500 or (p_action='hide' and char_length(v_reason)<5) then
  raise exception 'Invalid moderation input' using errcode='22023';
 end if;
 v_next:=case when p_action='hide' then 'hidden' else 'published' end;
 select status into v_status from public.marketplace_product_reviews where id=p_review_id for update;
 if not found then raise exception 'Review not found' using errcode='P0002'; end if;
 if v_status=v_next then raise exception 'Review already has requested status' using errcode='23505'; end if;
 update public.marketplace_product_reviews set status=v_next,moderated_by=v_actor,moderated_at=now(),moderation_note=nullif(v_reason,'') where id=p_review_id;
 insert into public.marketplace_product_review_moderation_audit(review_id,actor_id,action,reason)
 values(p_review_id,v_actor,case when p_action='hide' then 'hidden' else 'restored' end,v_reason);
 return true;
end; $$;

revoke all on function private.submit_marketplace_product_review(uuid,integer,text),private.report_marketplace_product_review(uuid,text,text),private.admin_moderate_marketplace_product_review(uuid,text,text) from public,anon;
grant execute on function private.submit_marketplace_product_review(uuid,integer,text),private.report_marketplace_product_review(uuid,text,text),private.admin_moderate_marketplace_product_review(uuid,text,text) to authenticated;

create or replace function public.submit_marketplace_product_review(p_order_id uuid,p_rating integer,p_review text)
returns uuid language sql security invoker set search_path='' as $$ select private.submit_marketplace_product_review(p_order_id,p_rating,p_review); $$;
create or replace function public.report_marketplace_product_review(p_review_id uuid,p_reason text,p_details text default '')
returns uuid language sql security invoker set search_path='' as $$ select private.report_marketplace_product_review(p_review_id,p_reason,p_details); $$;
create or replace function public.admin_moderate_marketplace_product_review(p_review_id uuid,p_action text,p_reason text)
returns boolean language sql security invoker set search_path='' as $$ select private.admin_moderate_marketplace_product_review(p_review_id,p_action,p_reason); $$;
revoke all on function public.submit_marketplace_product_review(uuid,integer,text),public.report_marketplace_product_review(uuid,text,text),public.admin_moderate_marketplace_product_review(uuid,text,text) from public,anon;
grant execute on function public.submit_marketplace_product_review(uuid,integer,text),public.report_marketplace_product_review(uuid,text,text),public.admin_moderate_marketplace_product_review(uuid,text,text) to authenticated;
