-- Persist the admin editor's SEO/AEO/GEO metadata on Plant Market products.
alter table public.plant_market_products
  add column if not exists origin text,
  add column if not exists brand text,
  add column if not exists highlights jsonb not null default '[]'::jsonb,
  add column if not exists seo_keywords jsonb not null default '[]'::jsonb;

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

-- Backfill sellers whose application was approved before this trigger existed.
update public.user_module_grants g
   set status = 'active',
       granted_by = a.reviewed_by,
       granted_at = now(),
       expires_at = null,
       revoked_by = null,
       revoked_at = null,
       reason = 'Plant Market create access backfilled from approved application ' || a.id::text
  from public.module_access_applications a
 where a.user_id = g.user_id
   and a.module = 'plant_market'
   and a.status = 'approved'
   and g.module = 'plant_market'
   and g.permission = 'create'
   and g.scope_type = 'global'
   and g.scope_id is null
   and g.status in ('active', 'revoked', 'expired');

insert into public.user_module_grants(
  user_id, module, permission, scope_type, scope_id, granted_by, reason
)
select distinct on (a.user_id)
       a.user_id, 'plant_market', 'create', 'global', null, a.reviewed_by,
       'Plant Market create access backfilled from approved application ' || a.id::text
  from public.module_access_applications a
 where a.module = 'plant_market'
   and a.status = 'approved'
   and not exists (
     select 1 from public.user_module_grants g
      where g.user_id = a.user_id
        and g.module = 'plant_market'
        and g.permission = 'create'
        and g.scope_type = 'global'
        and g.scope_id is null
   )
 order by a.user_id, a.reviewed_at desc nulls last;
