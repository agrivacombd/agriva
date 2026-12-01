-- AGRIVA Easy Seller Onboarding 2.0: private drafts, correction/resubmission lifecycle.
-- Additive only. Apply to an isolated Supabase project during CI; never auto-apply to production.

-- Server-side drafts keep personal details out of browser localStorage.
create table if not exists public.module_access_application_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module text not null check (module in ('plant_market','marketplace','sell_harvest','transport','farm_management','employer')),
  draft_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint module_access_application_drafts_size_check
    check (jsonb_typeof(draft_data) = 'object' and pg_column_size(draft_data) <= 24576),
  constraint module_access_application_drafts_user_module_unique unique(user_id,module)
);

alter table public.module_access_application_drafts enable row level security;
revoke all on public.module_access_application_drafts from public, anon;
grant select, insert, update, delete on public.module_access_application_drafts to authenticated;
drop policy if exists module_access_application_drafts_select_own on public.module_access_application_drafts;
create policy module_access_application_drafts_select_own on public.module_access_application_drafts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists module_access_application_drafts_insert_own on public.module_access_application_drafts;
create policy module_access_application_drafts_insert_own on public.module_access_application_drafts
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists module_access_application_drafts_update_own on public.module_access_application_drafts;
create policy module_access_application_drafts_update_own on public.module_access_application_drafts
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists module_access_application_drafts_delete_own on public.module_access_application_drafts;
create policy module_access_application_drafts_delete_own on public.module_access_application_drafts
  for delete to authenticated using (user_id = (select auth.uid()));

-- A correction request is not a rejection: it keeps the same application and seller history.
alter table public.module_access_applications
  drop constraint if exists module_access_applications_status_check;
alter table public.module_access_applications
  add constraint module_access_applications_status_check
  check (status in ('pending','under_review','needs_correction','approved','rejected','withdrawn'));

alter table public.module_access_application_events
  drop constraint if exists module_access_application_events_event_type_check;
alter table public.module_access_application_events
  add constraint module_access_application_events_event_type_check
  check (event_type in ('submitted','approved','rejected','withdrawn','correction_requested','resubmitted','documents_added'));

-- Admin retains the existing capability check and atomic approval/grant behavior.
create or replace function public.admin_review_module_application(
  p_application_id uuid,
  p_decision text,
  p_review_note text default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_application public.module_access_applications%rowtype;
  v_note text := nullif(left(btrim(coalesce(p_review_note,'')),1000),'');
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_decision not in ('approved','rejected','request_correction') then
    raise exception 'Invalid review decision' using errcode = '22023';
  end if;
  if p_decision in ('rejected','request_correction') and length(coalesce(v_note,'')) < 5 then
    raise exception 'A review note of at least five characters is required' using errcode = '22023';
  end if;

  select * into v_application
  from public.module_access_applications
  where id = p_application_id and status in ('pending','under_review')
  for update;
  if not found then
    raise exception 'Application not found or already reviewed' using errcode = 'P0002';
  end if;

  if p_decision = 'request_correction' then
    update public.module_access_applications
      set status = 'needs_correction', review_note = v_note,
          reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
      where id = p_application_id;
    if v_application.module = 'transport' then
      update public.transport_partners set verification_note = v_note, reviewed_by = auth.uid(), reviewed_at = now()
      where user_id = v_application.user_id and verification_status = 'pending';
    end if;
    return;
  end if;

  update public.module_access_applications
    set status = p_decision, review_note = v_note,
        reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
    where id = p_application_id;

  if v_application.module = 'transport' then
    update public.transport_partners
      set verification_status = case when p_decision = 'approved' then 'verified' else 'rejected' end,
          verification_note = coalesce(v_note,''),
          reviewed_by = auth.uid(), reviewed_at = now()
      where user_id = v_application.user_id;
    if not found then
      raise exception 'Transport partner profile is missing' using errcode = 'P0002';
    end if;
  end if;

  if p_decision = 'approved' then
    if v_application.module = 'marketplace' then
      update public.organizations
        set status = 'verified', updated_at = now()
        where id = v_application.organization_id
          and owner_id = v_application.user_id
          and status in ('pending','verified');
      if not found then
        raise exception 'Business organization must exist and belong to the applicant' using errcode = '42501';
      end if;
    end if;

    insert into public.user_module_grants(user_id,module,permission,scope_type,scope_id,granted_by,reason)
    select v_application.user_id,v_application.module,permission_name,
      case when v_application.organization_id is not null then 'organization' else 'global' end,
      v_application.organization_id,auth.uid(),'Approved application ' || v_application.id::text
    from (values ('read'),('create')) as requested(permission_name)
    where not exists (
      select 1 from public.user_module_grants existing
      where existing.user_id = v_application.user_id
        and existing.module = v_application.module
        and existing.permission = requested.permission_name
        and existing.status = 'active'
        and existing.scope_type = case when v_application.organization_id is not null then 'organization' else 'global' end
        and existing.scope_id is not distinct from v_application.organization_id
    );
  end if;
end;
$function$;

revoke all on function public.admin_review_module_application(uuid,text,text) from public, anon;
grant execute on function public.admin_review_module_application(uuid,text,text) to authenticated;

-- Applicants may only resubmit their own application after an explicit correction request.
create or replace function public.resubmit_module_access_application(
  p_application_id uuid,
  p_applicant_data jsonb
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, storage, auth, pg_temp
as $function$
declare
  v_application public.module_access_applications%rowtype;
  v_paths jsonb;
begin
  if auth.uid() is null then
    raise exception 'Login required' using errcode = '42501';
  end if;
  if jsonb_typeof(p_applicant_data) is distinct from 'object'
    or pg_column_size(p_applicant_data) > 32768 then
    raise exception 'Invalid or oversized application details' using errcode = '22023';
  end if;
  v_paths := p_applicant_data->'evidence_paths';
  if not public.has_identity_evidence(v_paths) then
    raise exception 'Private evidence files are missing or invalid' using errcode = '22023';
  end if;

  select * into v_application
  from public.module_access_applications
  where id = p_application_id and user_id = auth.uid()
    and status = 'needs_correction'
  for update;
  if not found then
    raise exception 'Application is not awaiting correction' using errcode = 'P0002';
  end if;

  if v_application.module = 'transport' then
    if coalesce(p_applicant_data->>'vehicle_type','') not in ('van','pickup','truck','covered','refrigerated')
      or nullif(p_applicant_data->>'capacity_kg','') is null
      or (p_applicant_data->>'capacity_kg')::numeric <= 0
      or coalesce(p_applicant_data->>'vehicle_registration','') = '' then
      raise exception 'Corrected transport details are invalid' using errcode = '22023';
    end if;
    update public.transport_partners
      set full_name = p_applicant_data->>'contact_name',
          phone = p_applicant_data->>'contact_phone',
          district = p_applicant_data->>'district',
          vehicle_type = p_applicant_data->>'vehicle_type',
          capacity_kg = (p_applicant_data->>'capacity_kg')::numeric,
          vehicle_registration = p_applicant_data->>'vehicle_registration',
          notes = coalesce(p_applicant_data->>'service_area',''),
          verification_status = 'pending', verification_note = '', reviewed_by = null, reviewed_at = null
      where user_id = auth.uid() and verification_status in ('pending','rejected');
    if not found then
      raise exception 'Transport partner profile cannot be updated' using errcode = 'P0002';
    end if;
  end if;

  update public.module_access_applications
    set applicant_data = p_applicant_data,
        status = 'pending',
        review_note = null,
        reviewed_by = null,
        reviewed_at = null,
        updated_at = now()
    where id = p_application_id;
end;
$function$;

revoke all on function public.resubmit_module_access_application(uuid,jsonb) from public, anon;
grant execute on function public.resubmit_module_access_application(uuid,jsonb) to authenticated;

-- Append-only lifecycle notifications for applicants and the Admin audit timeline.
create or replace function private.log_seller_application_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private, pg_temp
as $function$
begin
  if old.status is distinct from new.status then
    if new.status = 'needs_correction' then
      insert into public.module_access_application_events(application_id,actor_id,event_type,note)
      values(new.id,new.reviewed_by,'correction_requested',new.review_note);
    elsif old.status = 'needs_correction' and new.status = 'pending' then
      insert into public.module_access_application_events(application_id,actor_id,event_type,note)
      values(new.id,new.user_id,'resubmitted','Applicant submitted requested corrections');
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function private.log_seller_application_lifecycle() from public, anon, authenticated;
drop trigger if exists module_access_application_lifecycle_event on public.module_access_applications;
create trigger module_access_application_lifecycle_event
after update of status on public.module_access_applications
for each row execute function private.log_seller_application_lifecycle();

-- Create/update the legacy transport-partner profile through an owner-checked RPC.
-- The same four-step application and Admin review queue now drive transport verification.
create or replace function public.upsert_transport_partner_identity(
  p_full_name text,
  p_phone text,
  p_district text,
  p_vehicle_type text,
  p_capacity_kg numeric,
  p_vehicle_registration text,
  p_notes text default ''
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Login required' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_full_name,''))) not between 2 and 120
    or char_length(btrim(coalesce(p_phone,''))) not between 6 and 30
    or char_length(btrim(coalesce(p_district,''))) not between 1 and 100
    or p_vehicle_type is null or p_vehicle_type not in ('van','pickup','truck','covered','refrigerated')
    or p_capacity_kg is null or p_capacity_kg <= 0
    or char_length(btrim(coalesce(p_vehicle_registration,''))) not between 2 and 40
    or char_length(coalesce(p_notes,'')) > 1000 then
    raise exception 'Invalid transport partner details' using errcode = '22023';
  end if;

  insert into public.transport_partners(
    user_id,full_name,phone,district,vehicle_type,capacity_kg,vehicle_registration,notes,verification_status
  ) values (
    v_user_id,btrim(p_full_name),btrim(p_phone),btrim(p_district),p_vehicle_type,p_capacity_kg,
    btrim(p_vehicle_registration),btrim(coalesce(p_notes,'')),'pending'
  )
  on conflict(user_id) do update set
    full_name=excluded.full_name,phone=excluded.phone,district=excluded.district,
    vehicle_type=excluded.vehicle_type,capacity_kg=excluded.capacity_kg,
    vehicle_registration=excluded.vehicle_registration,notes=excluded.notes,
    verification_status='pending',verification_note='',reviewed_by=null,reviewed_at=null
  where public.transport_partners.verification_status in ('pending','rejected');

  if not found then
    raise exception 'An already verified or suspended transport profile cannot be overwritten' using errcode = '42501';
  end if;
end;
$function$;

revoke all on function public.upsert_transport_partner_identity(text,text,text,text,numeric,text,text) from public, anon;
grant execute on function public.upsert_transport_partner_identity(text,text,text,text,numeric,text,text) to authenticated;

-- Applicants may attach additional evidence to an existing application without exposing Storage.
create or replace function public.append_module_application_evidence(
  p_application_id uuid,
  p_paths jsonb,
  p_types text[]
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, storage, auth, pg_temp
as $function$
declare
  v_application public.module_access_applications%rowtype;
  v_existing_paths jsonb;
  v_existing_types jsonb;
begin
  if auth.uid() is null then
    raise exception 'Login required' using errcode = '42501';
  end if;
  if jsonb_typeof(p_paths) is distinct from 'array'
    or jsonb_array_length(p_paths) < 1
    or jsonb_array_length(p_paths) > 20
    or p_types is null
    or cardinality(p_types) <> jsonb_array_length(p_paths)
    or not public.has_identity_evidence(p_paths) then
    raise exception 'New evidence files are invalid or not owned by the applicant' using errcode = '22023';
  end if;

  select * into v_application
  from public.module_access_applications
  where id = p_application_id and user_id = auth.uid()
    and status <> 'withdrawn'
  for update;
  if not found then
    raise exception 'Application not found' using errcode = 'P0002';
  end if;

  v_existing_paths := coalesce(v_application.applicant_data->'evidence_paths','[]'::jsonb);
  v_existing_types := coalesce(v_application.applicant_data->'evidence_types','[]'::jsonb);
  if jsonb_typeof(v_existing_paths) <> 'array'
    or jsonb_array_length(v_existing_paths) + jsonb_array_length(p_paths) > 20 then
    raise exception 'Application evidence count exceeds the 20-file limit' using errcode = '22023';
  end if;

  update public.module_access_applications
    set applicant_data = jsonb_set(
      jsonb_set(applicant_data,'{evidence_paths}',v_existing_paths || p_paths,true),
      '{evidence_types}',v_existing_types || to_jsonb(p_types),true
    ),
    updated_at = now()
    where id = p_application_id;

  insert into public.module_access_application_events(application_id,actor_id,event_type,note)
  values(p_application_id,auth.uid(),'documents_added','Applicant added supporting documents');
end;
$function$;

revoke all on function public.append_module_application_evidence(uuid,jsonb,text[]) from public, anon;
grant execute on function public.append_module_application_evidence(uuid,jsonb,text[]) to authenticated;

comment on table public.module_access_application_drafts is
  'Private per-user onboarding drafts. Draft JSON is never publicly readable and evidence bytes remain in private Storage.';
comment on function public.resubmit_module_access_application(uuid,jsonb) is
  'Allows an authenticated applicant to resubmit only their own application after an Admin correction request.';

      or coalesce(p_applicant_data->>'vehicle_registration','') = '' then
      raise exception 'Corrected transport details are invalid' using errcode = '22023';
    end if;
    update public.transport_partners
      set full_name = p_applicant_data->>'contact_name',
          phone = p_applicant_data->>'contact_phone',
          district = p_applicant_data->>'district',
          vehicle_type = p_applicant_data->>'vehicle_type',
          capacity_kg = (p_applicant_data->>'capacity_kg')::numeric,
          vehicle_registration = p_applicant_data->>'vehicle_registration',
          notes = coalesce(p_applicant_data->>'service_area',''),
          verification_status = 'pending', verification_note = '', reviewed_by = null, reviewed_at = null
      where user_id = auth.uid() and verification_status in ('pending','rejected');
    if not found then
      raise exception 'Transport partner profile cannot be updated' using errcode = 'P0002';
    end if;
  end if;

  update public.module_access_applications
    set applicant_data = p_applicant_data,
        status = 'pending',
        review_note = null,
        reviewed_by = null,
        reviewed_at = null,
        updated_at = now()
    where id = p_application_id;
end;
$function$;

revoke all on function public.resubmit_module_access_application(uuid,jsonb) from public, anon;
grant execute on function public.resubmit_module_access_application(uuid,jsonb) to authenticated;

-- Append-only lifecycle notifications for applicants and the Admin audit timeline.
create or replace function private.log_seller_application_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, private, pg_temp
as $function$
begin
  if old.status is distinct from new.status then
    if new.status = 'needs_correction' then
      insert into public.module_access_application_events(application_id,actor_id,event_type,note)
      values(new.id,new.reviewed_by,'correction_requested',new.review_note);
    elsif old.status = 'needs_correction' and new.status = 'pending' then
      insert into public.module_access_application_events(application_id,actor_id,event_type,note)
      values(new.id,new.user_id,'resubmitted','Applicant submitted requested corrections');
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function private.log_seller_application_lifecycle() from public, anon, authenticated;
drop trigger if exists module_access_application_lifecycle_event on public.module_access_applications;
create trigger module_access_application_lifecycle_event
after update of status on public.module_access_applications
for each row execute function private.log_seller_application_lifecycle();

-- Create/update the legacy transport-partner profile through an owner-checked RPC.
-- The same four-step application and Admin review queue now drive transport verification.
create or replace function public.upsert_transport_partner_identity(
  p_full_name text,
  p_phone text,
  p_district text,
  p_vehicle_type text,
  p_capacity_kg numeric,
  p_vehicle_registration text,
  p_notes text default ''
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Login required' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_full_name,''))) not between 2 and 120
    or char_length(btrim(coalesce(p_phone,''))) not between 6 and 30
    or char_length(btrim(coalesce(p_district,''))) not between 1 and 100
    or p_vehicle_type is null or p_vehicle_type not in ('van','pickup','truck','covered','refrigerated')
    or p_capacity_kg is null or p_capacity_kg <= 0
    or char_length(btrim(coalesce(p_vehicle_registration,''))) not between 2 and 40
    or char_length(coalesce(p_notes,'')) > 1000 then
    raise exception 'Invalid transport partner details' using errcode = '22023';
  end if;

  insert into public.transport_partners(
    user_id,full_name,phone,district,vehicle_type,capacity_kg,vehicle_registration,notes,verification_status
  ) values (
    v_user_id,btrim(p_full_name),btrim(p_phone),btrim(p_district),p_vehicle_type,p_capacity_kg,
    btrim(p_vehicle_registration),btrim(coalesce(p_notes,'')),'pending'
  )
  on conflict(user_id) do update set
    full_name=excluded.full_name,phone=excluded.phone,district=excluded.district,
    vehicle_type=excluded.vehicle_type,capacity_kg=excluded.capacity_kg,
    vehicle_registration=excluded.vehicle_registration,notes=excluded.notes,
    verification_status='pending',verification_note='',reviewed_by=null,reviewed_at=null
  where public.transport_partners.verification_status in ('pending','rejected');

  if not found then
    raise exception 'An already verified or suspended transport profile cannot be overwritten' using errcode = '42501';
  end if;
end;
$function$;

revoke all on function public.upsert_transport_partner_identity(text,text,text,text,numeric,text,text) from public, anon;
grant execute on function public.upsert_transport_partner_identity(text,text,text,text,numeric,text,text) to authenticated;

-- Applicants may attach additional evidence to an existing application without exposing Storage.
create or replace function public.append_module_application_evidence(
  p_application_id uuid,
  p_paths jsonb,
  p_types text[]
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, storage, auth, pg_temp
as $function$
declare
  v_application public.module_access_applications%rowtype;
  v_existing_paths jsonb;
  v_existing_types jsonb;
begin
  if auth.uid() is null then
    raise exception 'Login required' using errcode = '42501';
  end if;
  if jsonb_typeof(p_paths) is distinct from 'array'
    or jsonb_array_length(p_paths) < 1
    or jsonb_array_length(p_paths) > 20
    or p_types is null
    or cardinality(p_types) <> jsonb_array_length(p_paths)
    or not public.has_identity_evidence(p_paths) then
    raise exception 'New evidence files are invalid or not owned by the applicant' using errcode = '22023';
  end if;

  select * into v_application
  from public.module_access_applications
  where id = p_application_id and user_id = auth.uid()
    and status <> 'withdrawn'
  for update;
  if not found then
    raise exception 'Application not found' using errcode = 'P0002';
  end if;

  v_existing_paths := coalesce(v_application.applicant_data->'evidence_paths','[]'::jsonb);
  v_existing_types := coalesce(v_application.applicant_data->'evidence_types','[]'::jsonb);
  if jsonb_typeof(v_existing_paths) <> 'array'
    or jsonb_array_length(v_existing_paths) + jsonb_array_length(p_paths) > 20 then
    raise exception 'Application evidence count exceeds the 20-file limit' using errcode = '22023';
  end if;

  update public.module_access_applications
    set applicant_data = jsonb_set(
      jsonb_set(applicant_data,'{evidence_paths}',v_existing_paths || p_paths,true),
      '{evidence_types}',v_existing_types || to_jsonb(p_types),true
    ),
    updated_at = now()
    where id = p_application_id;

  insert into public.module_access_application_events(application_id,actor_id,event_type,note)
  values(p_application_id,auth.uid(),'documents_added','Applicant added supporting documents');
end;
$function$;

revoke all on function public.append_module_application_evidence(uuid,jsonb,text[]) from public, anon;
grant execute on function public.append_module_application_evidence(uuid,jsonb,text[]) to authenticated;

comment on table public.module_access_application_drafts is
  'Private per-user onboarding drafts. Draft JSON is never publicly readable and evidence bytes remain in private Storage.';
comment on function public.resubmit_module_access_application(uuid,jsonb) is
  'Allows an authenticated applicant to resubmit only their own application after an Admin correction request.';
