create or replace function private.admin_resolve_marketplace_product_review_report(p_report_id uuid,p_status text,p_note text default '')
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_actor uuid:=auth.uid(); v_note text:=btrim(coalesce(p_note,''));
begin
 if v_actor is null or public.is_admin() is distinct from true then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_report_id is null or p_status is null or p_status not in ('resolved','dismissed') or char_length(v_note)>500 then
  raise exception 'Invalid report resolution input' using errcode='22023';
 end if;
 update public.marketplace_product_review_reports
 set status=p_status,resolved_by=v_actor,resolved_at=now(),resolution_note=nullif(v_note,'')
 where id=p_report_id and status='open';
 if not found then raise exception 'Open review report not found' using errcode='P0002'; end if;
 return true;
end; $$;
revoke all on function private.admin_resolve_marketplace_product_review_report(uuid,text,text) from public,anon;
grant execute on function private.admin_resolve_marketplace_product_review_report(uuid,text,text) to authenticated;
create or replace function public.admin_resolve_marketplace_product_review_report(p_report_id uuid,p_status text,p_note text default '')
returns boolean language sql security invoker set search_path=''
as $$ select private.admin_resolve_marketplace_product_review_report(p_report_id,p_status,p_note); $$;
revoke all on function public.admin_resolve_marketplace_product_review_report(uuid,text,text) from public,anon;
grant execute on function public.admin_resolve_marketplace_product_review_report(uuid,text,text) to authenticated;
