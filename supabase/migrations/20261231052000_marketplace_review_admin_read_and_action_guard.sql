grant select on public.marketplace_product_review_reports,public.marketplace_product_review_moderation_audit to authenticated;

create or replace function private.admin_moderate_marketplace_product_review(p_review_id uuid,p_action text,p_reason text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=auth.uid(); v_status text; v_next text; v_reason text:=btrim(coalesce(p_reason,''));
begin
 if v_actor is null or public.is_admin() is distinct from true then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_review_id is null or p_action is null or p_action not in ('hide','restore') or char_length(v_reason)>500 or (p_action='hide' and char_length(v_reason)<5) then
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
