-- Admin seller lifecycle controls: scoped permissions, suspension/reactivation,
-- business profile maintenance, and immutable audit events.
create table if not exists public.admin_seller_access_controls (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 module text not null check (module in ('plant_market','marketplace')),
 scope_type text not null check (scope_type in ('global','organization')),
 scope_id uuid,
 suspended boolean not null default false,
 reason text,
 changed_by uuid not null references auth.users(id),
 changed_at timestamptz not null default now(),
 constraint admin_seller_access_scope_check check (
  (module='plant_market' and scope_type='global' and scope_id is null)
  or (module='marketplace' and scope_type='organization' and scope_id is not null)
 )
);
create unique index if not exists admin_seller_access_controls_scope_uidx
 on public.admin_seller_access_controls(user_id,module,scope_type,coalesce(scope_id,'00000000-0000-0000-0000-000000000000'::uuid));
alter table public.admin_seller_access_controls enable row level security;
drop policy if exists admin_seller_access_controls_admin_read on public.admin_seller_access_controls;
create policy admin_seller_access_controls_admin_read on public.admin_seller_access_controls
 for select to authenticated using (public.is_admin());
revoke all on public.admin_seller_access_controls from public,anon,authenticated;
grant select on public.admin_seller_access_controls to authenticated;

create or replace function private.has_module_access(p_module text,p_permission text,p_scope_type text default 'global',p_scope_id uuid default null)
returns boolean language sql stable security definer
set search_path = pg_catalog, public, pg_temp
as $function$
 select auth.uid() is not null and exists (
  select 1 from public.user_module_grants g
  where g.user_id=auth.uid() and g.module=p_module and g.permission=p_permission
   and g.status='active' and (g.expires_at is null or g.expires_at>now())
   and ((g.scope_type='global' and g.scope_id is null)
    or (p_scope_type in ('organization','farm') and g.scope_type=p_scope_type and g.scope_id=p_scope_id))
 ) and not exists (
  select 1 from public.admin_seller_access_controls c
  where c.user_id=auth.uid() and c.module=p_module and c.suspended=true
   and ((c.scope_type='global' and c.scope_id is null)
    or (p_scope_type='organization' and c.scope_type='organization' and c.scope_id=p_scope_id))
 );
$function$;

create or replace function public.admin_manage_seller_access(
 p_user_id uuid,
 p_module text,
 p_scope_id uuid,
 p_permissions text[],
 p_suspended boolean,
 p_reason text
) returns jsonb
language plpgsql security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
 v_actor uuid:=auth.uid();
 v_scope_type text;
 v_permission text;
 v_count integer:=0;
 v_org public.organizations%rowtype;
begin
 if v_actor is null or not public.is_admin() then
  raise exception 'Administrator access required' using errcode='42501';
 end if;
 if p_user_id is null or p_module not in ('plant_market','marketplace')
  or p_suspended is null or p_reason is null
  or char_length(btrim(p_reason))<5 or char_length(btrim(p_reason))>500 then
  raise exception 'Invalid seller control request or reason' using errcode='22023';
 end if;
 if p_module='plant_market' then
  if p_scope_id is not null then raise exception 'Plant Market uses global scope' using errcode='22023'; end if;
  v_scope_type:='global';
 else
  if p_scope_id is null then raise exception 'Marketplace requires an organization' using errcode='22023'; end if;
  v_scope_type:='organization';
  select * into v_org from public.organizations where id=p_scope_id and owner_id=p_user_id for update;
  if not found then raise exception 'Seller organization not found' using errcode='P0002'; end if;
 end if;
 if p_permissions is null or exists(select 1 from unnest(p_permissions) x where x not in ('read','create','update')) then
  raise exception 'Only read, create and update permissions can be managed here' using errcode='22023';
 end if;

 insert into public.admin_seller_access_controls(user_id,module,scope_type,scope_id,suspended,reason,changed_by,changed_at)
 values(p_user_id,p_module,v_scope_type,p_scope_id,p_suspended,btrim(p_reason),v_actor,now())
 on conflict(user_id,module,scope_type,(coalesce(scope_id,'00000000-0000-0000-0000-000000000000'::uuid)))
 do update set suspended=excluded.suspended,reason=excluded.reason,changed_by=excluded.changed_by,changed_at=now();

 foreach v_permission in array array['read','create','update'] loop
  if v_permission=any(p_permissions) then
   insert into public.user_module_grants(user_id,module,permission,scope_type,scope_id,status,granted_by,granted_at,revoked_by,revoked_at,expires_at,reason)
   values(p_user_id,p_module,v_permission,v_scope_type,p_scope_id,'active',v_actor,now(),null,null,null,btrim(p_reason))
   on conflict(user_id,module,permission,scope_type,(coalesce(scope_id,'00000000-0000-0000-0000-000000000000'::uuid)))
   do update set status='active',granted_by=v_actor,granted_at=now(),revoked_by=null,revoked_at=null,expires_at=null,reason=btrim(p_reason);
   v_count:=v_count+1;
  else
   update public.user_module_grants set status='revoked',revoked_by=v_actor,revoked_at=now(),reason=btrim(p_reason)
   where user_id=p_user_id and module=p_module and permission=v_permission and scope_type=v_scope_type
    and scope_id is not distinct from p_scope_id and status='active';
  end if;
 end loop;

 insert into public.admin_audit_log(admin_id,action,entity_type,entity_id,metadata)
 values(v_actor,'seller_access.updated','user_module_grants',p_user_id,
  jsonb_build_object('module',p_module,'scope_type',v_scope_type,'scope_id',p_scope_id,
   'permissions',to_jsonb(p_permissions),'suspended',p_suspended,'reason',btrim(p_reason)));
 return jsonb_build_object('user_id',p_user_id,'module',p_module,'scope_id',p_scope_id,
  'permissions',to_jsonb(p_permissions),'suspended',p_suspended);
end;
$function$;

create or replace function public.admin_update_seller_organization(
 p_organization_id uuid,p_name text,p_organization_type text,p_reason text
) returns void language plpgsql security definer
set search_path=pg_catalog,public,auth,pg_temp
as $function$
declare v_actor uuid:=auth.uid(); v_owner uuid;
begin
 if v_actor is null or not public.is_admin() then
  raise exception 'Administrator access required' using errcode='42501';
 end if;
 if p_organization_id is null or char_length(btrim(coalesce(p_name,''))) not between 2 and 180
  or p_organization_type not in ('company','shop','dealer','cooperative','farm_business','other')
  or char_length(btrim(coalesce(p_reason,''))) not between 5 and 500 then
  raise exception 'Invalid seller business profile or reason' using errcode='22023';
 end if;
 update public.organizations set name=btrim(p_name),organization_type=p_organization_type,updated_at=now()
 where id=p_organization_id returning owner_id into v_owner;
 if not found then raise exception 'Seller organization not found' using errcode='P0002'; end if;
 insert into public.admin_audit_log(admin_id,action,entity_type,entity_id,metadata)
 values(v_actor,'seller_profile.updated','organization',p_organization_id,
  jsonb_build_object('seller_user_id',v_owner,'name',btrim(p_name),'organization_type',p_organization_type,'reason',btrim(p_reason)));
end;
$function$;

revoke all on function public.admin_manage_seller_access(uuid,text,uuid,text[],boolean,text) from public,anon;
grant execute on function public.admin_manage_seller_access(uuid,text,uuid,text[],boolean,text) to authenticated;
revoke all on function public.admin_update_seller_organization(uuid,text,text,text) from public,anon;
grant execute on function public.admin_update_seller_organization(uuid,text,text,text) to authenticated;
revoke all on function public.has_module_access(text,text,text,uuid) from public,anon;
grant execute on function public.has_module_access(text,text,text,uuid) to authenticated;
