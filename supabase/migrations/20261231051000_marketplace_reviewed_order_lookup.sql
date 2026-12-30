create or replace function private.get_my_marketplace_reviewed_orders(p_order_ids uuid[])
returns uuid[]
language plpgsql stable security definer set search_path=''
as $$
declare v_buyer uuid:=auth.uid(); v_ids uuid[];
begin
 if v_buyer is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if coalesce(cardinality(p_order_ids),0)>50 then raise exception 'Too many order references' using errcode='22023'; end if;
 select coalesce(array_agg(r.order_id),'{}'::uuid[]) into v_ids
 from public.marketplace_product_reviews r
 where r.buyer_id=v_buyer and r.order_id=any(coalesce(p_order_ids,'{}'::uuid[]));
 return v_ids;
end; $$;
revoke all on function private.get_my_marketplace_reviewed_orders(uuid[]) from public,anon;
grant execute on function private.get_my_marketplace_reviewed_orders(uuid[]) to authenticated;
create or replace function public.get_my_marketplace_reviewed_orders(p_order_ids uuid[])
returns uuid[] language sql stable security invoker set search_path=''
as $$ select private.get_my_marketplace_reviewed_orders(p_order_ids); $$;
revoke all on function public.get_my_marketplace_reviewed_orders(uuid[]) from public,anon;
grant execute on function public.get_my_marketplace_reviewed_orders(uuid[]) to authenticated;
