-- Secure Admin seller appointment workflow.
-- Admins can approve the submitted seller application and optionally grant the
-- complementary seller module, while preserving module-specific scopes.
create or replace function public.admin_get_seller_application_contacts(p_user_ids uuid[])
returns table(user_id uuid,email text,auth_phone text,phone_verified boolean)
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
begin
 if auth.uid() is null or not public.is_admin() then
  raise exception 'Administrator access required' using errcode = '42501';
 end if;
 if coalesce(cardinality(p_user_ids),0) > 1000 then
  raise exception 'Too many seller applicant references' using errcode = '22023';
 end if;
 return query
 select u.id,u.email::text,u.phone::text,(u.phone is not null and u.phone_confirmed_at is not null)
 from auth.users u
 where u.id = any(coalesce(p_user_ids,'{}'::uuid[]));
end;
$function$;

create or replace function public.admin_appoint_seller_from_application(
 p_application_id uuid,
 p_target_modules text[],
 p_review_note text default null,
 p_marketplace_organization_name text default null,
 p_marketplace_organization_type text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
 v_application public.module_access_applications%rowtype;
 v_auth_phone text;
 v_phone_confirmed_at timestamptz;
 v_submitted_phone text;
 v_target_modules text[];
 v_org_id uuid;
 v_module text;
 v_permission text;
 v_note text;
 v_grant_scope text;
 v_grant_scope_id uuid;
begin
 if auth.uid() is null or not public.is_admin() then
  raise exception 'Administrator access required' using errcode = '42501';
 end if;

 if p_application_id is null or p_target_modules is null then
  raise exception 'Application and seller modules are required' using errcode = '22023';
 end if;

 select array_agg(distinct requested.module)
 into v_target_modules
 from unnest(p_target_modules) as requested(module)
 where requested.module in ('plant_market','marketplace');

 if coalesce(cardinality(v_target_modules),0) < 1
    or cardinality(v_target_modules) <> cardinality(p_target_modules) then
  raise exception 'Select one or both supported seller modules' using errcode = '22023';
 end if;

 select * into v_application
 from public.module_access_applications
 where id = p_application_id
   and status in ('pending','under_review')
 for update;

 if not found then
  raise exception 'Application not found or already reviewed' using errcode = 'P0002';
 end if;

 if v_application.module not in ('plant_market','marketplace')
    or not (v_application.module = any(v_target_modules)) then
  raise exception 'The submitted application module must remain selected' using errcode = '22023';
 end if;

 select u.phone,u.phone_confirmed_at
 into v_auth_phone,v_phone_confirmed_at
 from auth.users u
 where u.id = v_application.user_id;

 v_submitted_phone := regexp_replace(coalesce(v_application.applicant_data->>'contact_phone',''),'[[:space:]()-]','','g');
 v_auth_phone := regexp_replace(coalesce(v_auth_phone,''),'[[:space:]()-]','','g');
 if left(v_auth_phone,3) = '880' then
  v_auth_phone := '+' || v_auth_phone;
 elsif left(v_auth_phone,2) = '01' then
  v_auth_phone := '+88' || v_auth_phone;
 end if;
 if left(v_submitted_phone,3) = '880' then
  v_submitted_phone := '+' || v_submitted_phone;
 elsif left(v_submitted_phone,2) = '01' then
  v_submitted_phone := '+88' || v_submitted_phone;
 end if;

 if v_phone_confirmed_at is null or v_auth_phone is null
    or v_auth_phone !~ '^\+8801[3-9][0-9]{8}$'
    or v_submitted_phone is distinct from v_auth_phone then
  raise exception 'Applicant must have the exact application phone number verified by SMS OTP' using errcode = '42501';
 end if;

 -- Marketplace access is always organization-scoped. A Plant Market applicant
 -- appointed to Marketplace must be linked to a real, admin-verified organization.
 if 'marketplace' = any(v_target_modules) then
  if v_application.module = 'marketplace' then
   if v_application.organization_id is null then
    raise exception 'Marketplace application has no organization' using errcode = '23514';
   end if;
   select o.id into v_org_id
   from public.organizations o
   where o.id = v_application.organization_id
     and o.owner_id = v_application.user_id
     and o.status in ('pending','verified')
   for update;
   if v_org_id is null then
    raise exception 'Marketplace organization could not be verified for this applicant' using errcode = '42501';
   end if;
  else
   if char_length(btrim(coalesce(p_marketplace_organization_name,''))) not between 2 and 180
      or coalesce(p_marketplace_organization_type,'') not in ('company','shop','dealer','cooperative','farm_business','other') then
    raise exception 'Provide a valid Marketplace business name and organization type' using errcode = '22023';
   end if;
   select o.id into v_org_id
   from public.organizations o
   where o.owner_id = v_application.user_id
     and lower(o.name) = lower(btrim(p_marketplace_organization_name))
     and o.status = 'verified'
   order by o.created_at desc
   limit 1
   for update;
   if v_org_id is null then
    insert into public.organizations(owner_id,name,organization_type,status)
    values(v_application.user_id,btrim(p_marketplace_organization_name),p_marketplace_organization_type,'verified')
    returning id into v_org_id;
   end if;
  end if;

  update public.organizations
  set status='verified',updated_at=now()
  where id=v_org_id and owner_id=v_application.user_id;
 end if;

 -- When a Marketplace applicant is also appointed to Plant Market, create or
 -- refresh the verified gardener profile used by the Plant Market access guard.
 if 'plant_market' = any(v_target_modules) and v_application.module <> 'plant_market' then
  insert into public.gardener_profiles(
   user_id,verification_status,district,gardening_types,experience_note,evidence_paths,reviewed_by,reviewed_at
  )
  values(
   v_application.user_id,'verified',
   nullif(v_application.applicant_data->>'district',''),
   case when jsonb_typeof(v_application.applicant_data->'gardening_types')='array'
    then array(select jsonb_array_elements_text(v_application.applicant_data->'gardening_types'))
    else '{}'::text[] end,
   nullif(v_application.applicant_data->>'experience_note',''),
   case when jsonb_typeof(v_application.applicant_data->'evidence_paths')='array'
    then array(select jsonb_array_elements_text(v_application.applicant_data->'evidence_paths'))
    else '{}'::text[] end,
   auth.uid(),now()
  )
  on conflict(user_id) do update set
   verification_status='verified',
   district=excluded.district,
   gardening_types=excluded.gardening_types,
   experience_note=excluded.experience_note,
   evidence_paths=excluded.evidence_paths,
   reviewed_by=excluded.reviewed_by,
   reviewed_at=excluded.reviewed_at,
   updated_at=now();
 end if;

 v_note := 'Seller appointment: ' ||
  array_to_string(array(
   select case module_name
    when 'plant_market' then 'Plant Market Seller'
    when 'marketplace' then 'Marketplace Seller'
   end
   from unnest(v_target_modules) as selected(module_name)
   order by module_name
  ), ', ');
 if nullif(btrim(coalesce(p_review_note,'')),'') is not null then
  v_note := v_note || E'\nAdmin note: ' || btrim(p_review_note);
 end if;

 -- The lifecycle trigger records the approved event and synchronizes the
 -- submitted module's identity profile. The grant loop below explicitly ensures
 -- complete read/create/update access for every selected module.
 update public.module_access_applications
 set status='approved',
     review_note=left(v_note,1000),
     reviewed_by=auth.uid(),
     reviewed_at=now(),
     updated_at=now()
 where id=p_application_id;

 -- Ensure all three seller permissions exist for every selected module,
 -- including the application module. The legacy application lifecycle trigger
 -- may have created only a subset of grants, so do not rely on it for completeness.
 foreach v_module in array v_target_modules loop
  if v_module = 'marketplace' then
   v_grant_scope := 'organization';
   v_grant_scope_id := v_org_id;
  else
   v_grant_scope := 'global';
   v_grant_scope_id := null;
  end if;

  foreach v_permission in array array['read','create','update'] loop
   update public.user_module_grants
   set status='active',granted_by=auth.uid(),granted_at=now(),expires_at=null,
       revoked_by=null,revoked_at=null,
       reason='Admin seller appointment from application ' || v_application.id::text
   where user_id=v_application.user_id
     and module=v_module
     and permission=v_permission
     and scope_type=v_grant_scope
     and scope_id is not distinct from v_grant_scope_id
     and status in ('active','revoked','expired');

   insert into public.user_module_grants(
    user_id,module,permission,scope_type,scope_id,granted_by,reason
   )
   select v_application.user_id,v_module,v_permission,v_grant_scope,v_grant_scope_id,
          auth.uid(),'Admin seller appointment from application ' || v_application.id::text
   where not exists (
    select 1 from public.user_module_grants existing
    where existing.user_id=v_application.user_id
      and existing.module=v_module
      and existing.permission=v_permission
      and existing.scope_type=v_grant_scope
      and existing.scope_id is not distinct from v_grant_scope_id
      and existing.status='active'
   );
  end loop;
 end loop;

 return jsonb_build_object(
  'application_id',v_application.id,
  'user_id',v_application.user_id,
  'approved_modules',to_jsonb(v_target_modules),
  'marketplace_organization_id',v_org_id
 );
end;
$function$;

revoke all on function public.admin_get_seller_application_contacts(uuid[]) from public,anon;
grant execute on function public.admin_get_seller_application_contacts(uuid[]) to authenticated;
revoke all on function public.admin_appoint_seller_from_application(uuid,text[],text,text,text) from public,anon;
grant execute on function public.admin_appoint_seller_from_application(uuid,text[],text,text,text) to authenticated;

comment on function public.admin_get_seller_application_contacts(uuid[]) is
 'Admin-only contact lookup for seller application review; does not expose auth.users through the Data API.';
comment on function public.admin_appoint_seller_from_application(uuid,text[],text,text,text) is
 'Admin-only seller appointment; approves the submitted application and grants Plant Market and/or organization-scoped Marketplace permissions with audit history.';
