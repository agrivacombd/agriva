-- Ensure approved Plant Market applications receive the create grant required by
-- both the seller product form and the application-page CTA. Marketplace grants
-- remain organization-scoped and are not touched.
create or replace function public.grant_plant_market_create_on_approval()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
begin
  if new.module = 'plant_market'
     and new.status = 'approved'
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    update public.user_module_grants
       set status = 'active',
           granted_by = new.reviewed_by,
           granted_at = now(),
           expires_at = null,
           revoked_by = null,
           revoked_at = null,
           reason = 'Plant Market create access from approved application ' || new.id::text
     where user_id = new.user_id
       and module = 'plant_market'
       and permission = 'create'
       and scope_type = 'global'
       and scope_id is null
       and status in ('active', 'revoked', 'expired');

    if not found then
      insert into public.user_module_grants(
        user_id, module, permission, scope_type, scope_id, granted_by, reason
      )
      select new.user_id, 'plant_market', 'create', 'global', null,
             new.reviewed_by,
             'Plant Market create access from approved application ' || new.id::text
      where not exists (
        select 1
          from public.user_module_grants g
         where g.user_id = new.user_id
           and g.module = 'plant_market'
           and g.permission = 'create'
           and g.scope_type = 'global'
           and g.scope_id is null
      );
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists plant_market_create_grant_on_approval on public.module_access_applications;
create trigger plant_market_create_grant_on_approval
after insert or update of status on public.module_access_applications
for each row
execute function public.grant_plant_market_create_on_approval();

revoke all on function public.grant_plant_market_create_on_approval() from public, anon, authenticated;
