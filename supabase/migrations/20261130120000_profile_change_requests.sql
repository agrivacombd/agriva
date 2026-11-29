begin;

create table if not exists public.profile_change_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  requested_changes jsonb not null,
  status text not null default 'pending'
    check (status in ('pending','under_review','approved','rejected','needs_info')),
  admin_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profile_change_requests_payload_object
    check (jsonb_typeof(requested_changes) = 'object' and requested_changes <> '{}'::jsonb),
  constraint profile_change_requests_admin_note_length
    check (admin_note is null or char_length(admin_note) <= 2000)
);

create unique index if not exists profile_change_requests_one_open_per_user
  on public.profile_change_requests(user_id)
  where status in ('pending','under_review');

create index if not exists profile_change_requests_status_created_idx
  on public.profile_change_requests(status, created_at desc);

create table if not exists public.profile_change_request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.profile_change_requests(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null
    check (event_type in ('submitted','under_review','approved','rejected','needs_info')),
  note text,
  created_at timestamptz not null default now(),
  constraint profile_change_request_events_note_length
    check (note is null or char_length(note) <= 2000)
);

create index if not exists profile_change_request_events_request_created_idx
  on public.profile_change_request_events(request_id, created_at);

-- All profile edits now go through the validated request/review workflow.
-- Role membership changes continue through the existing allow-listed RPC.
revoke update on public.profiles from authenticated;
revoke update (
  business_address, business_district, business_name, full_name,
  other_registration_details, phone, seed_registration_number,
  trade_license_expiry, trade_license_number, updated_at
) on public.profiles from authenticated;

alter table public.profile_change_requests enable row level security;
alter table public.profile_change_request_events enable row level security;

revoke all on public.profile_change_requests from public, anon, authenticated;
revoke all on public.profile_change_request_events from public, anon, authenticated;
grant select on public.profile_change_requests to authenticated;
grant select on public.profile_change_request_events to authenticated;
grant all on public.profile_change_requests to service_role;
grant all on public.profile_change_request_events to service_role;

create policy profile_change_requests_read_own_or_admin
  on public.profile_change_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy profile_change_request_events_read_own_or_admin
  on public.profile_change_request_events
  for select to authenticated
  using (
    exists (
      select 1 from public.profile_change_requests r
      where r.id = profile_change_request_events.request_id
        and (r.user_id = (select auth.uid()) or (select private.is_admin()))
    )
  );

create or replace function public.submit_profile_change_request(p_changes jsonb)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private, pg_temp
as $function$
declare
  v_user_id uuid := auth.uid();
  v_request_id uuid;
  v_key text;
  v_value jsonb;
  v_profile_role text;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_changes is null or jsonb_typeof(p_changes) <> 'object' or p_changes = '{}'::jsonb then
    raise exception 'A non-empty profile change object is required' using errcode = '22023';
  end if;

  if (p_changes - array[
    'full_name','business_name','business_address','business_district',
    'trade_license_number','seed_registration_number','other_registration_details'
  ]::text[]) <> '{}'::jsonb then
    raise exception 'Unsupported profile field' using errcode = '22023';
  end if;

  for v_key, v_value in select key, value from jsonb_each(p_changes) loop
    if jsonb_typeof(v_value) <> 'string' then
      raise exception 'Profile values must be strings' using errcode = '22023';
    end if;
    if char_length(btrim(v_value #>> '{}')) > (case v_key
      when 'full_name' then 120
      when 'business_name' then 180
      when 'business_address' then 500
      when 'business_district' then 80
      when 'trade_license_number' then 100
      when 'seed_registration_number' then 100
      when 'other_registration_details' then 1000
      else 0 end) then
      raise exception 'Profile field exceeds its maximum length' using errcode = '22023';
    end if;
    if v_key = 'full_name' and char_length(btrim(v_value #>> '{}')) < 2 then
      raise exception 'Full name must contain at least 2 characters' using errcode = '22023';
    end if;
  end loop;

  if p_changes ?| array[
    'business_name','business_address','business_district',
    'trade_license_number','seed_registration_number','other_registration_details'
  ] then
    select role::text into v_profile_role
    from public.profiles where id = v_user_id;

    if coalesce(v_profile_role,'') not in ('seller','reseller','organization','admin')
      and not exists (
        select 1 from public.user_module_grants g
        where g.user_id = v_user_id
          and g.module in ('marketplace','plant_market')
          and g.status = 'active'
          and (g.expires_at is null or g.expires_at > now())
      ) then
      raise exception 'Business profile changes are available to approved sellers' using errcode = '42501';
    end if;
  end if;

  insert into public.profile_change_requests(user_id, requested_changes)
  values (v_user_id, p_changes)
  returning id into v_request_id;

  insert into public.profile_change_request_events(request_id, actor_id, event_type)
  values (v_request_id, v_user_id, 'submitted');

  return jsonb_build_object('id', v_request_id, 'status', 'pending');
end;
$function$;

create or replace function public.admin_review_profile_change_request(
  p_request_id uuid,
  p_decision text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private, pg_temp
as $function$
declare
  v_request public.profile_change_requests%rowtype;
  v_note text := nullif(left(btrim(coalesce(p_note,'')), 2000), '');
begin
  if auth.uid() is null or not private.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if p_decision is null or p_decision not in ('approved','rejected','needs_info') then
    raise exception 'Invalid review decision' using errcode = '22023';
  end if;

  select * into v_request
  from public.profile_change_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Profile change request not found' using errcode = 'P0002';
  end if;
  if v_request.status not in ('pending','under_review') then
    raise exception 'This request has already been reviewed' using errcode = '55000';
  end if;

  if p_decision = 'approved' then
    update public.profiles
    set
      full_name = case when v_request.requested_changes ? 'full_name'
        then nullif(btrim(v_request.requested_changes->>'full_name'),'') else full_name end,
      business_name = case when v_request.requested_changes ? 'business_name'
        then nullif(btrim(v_request.requested_changes->>'business_name'),'') else business_name end,
      business_address = case when v_request.requested_changes ? 'business_address'
        then nullif(btrim(v_request.requested_changes->>'business_address'),'') else business_address end,
      business_district = case when v_request.requested_changes ? 'business_district'
        then nullif(btrim(v_request.requested_changes->>'business_district'),'') else business_district end,
      trade_license_number = case when v_request.requested_changes ? 'trade_license_number'
        then nullif(btrim(v_request.requested_changes->>'trade_license_number'),'') else trade_license_number end,
      seed_registration_number = case when v_request.requested_changes ? 'seed_registration_number'
        then nullif(btrim(v_request.requested_changes->>'seed_registration_number'),'') else seed_registration_number end,
      other_registration_details = case when v_request.requested_changes ? 'other_registration_details'
        then nullif(btrim(v_request.requested_changes->>'other_registration_details'),'') else other_registration_details end,
      updated_at = now()
    where id = v_request.user_id;

    if not found then
      raise exception 'User profile not found' using errcode = 'P0002';
    end if;
  end if;

  update public.profile_change_requests
  set status = p_decision,
      admin_note = v_note,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  where id = p_request_id;

  insert into public.profile_change_request_events(request_id, actor_id, event_type, note)
  values (p_request_id, auth.uid(), p_decision, v_note);

  return jsonb_build_object('id', p_request_id, 'status', p_decision);
end;
$function$;

revoke all on function public.submit_profile_change_request(jsonb) from public, anon;
grant execute on function public.submit_profile_change_request(jsonb) to authenticated;
revoke all on function public.admin_review_profile_change_request(uuid,text,text) from public, anon;
grant execute on function public.admin_review_profile_change_request(uuid,text,text) to authenticated;

comment on table public.profile_change_requests is
  'User- and seller-submitted profile edits requiring Admin review; Auth phone changes use the verified Supabase Auth phone-change flow.';
comment on function public.submit_profile_change_request(jsonb) is
  'Creates a validated, owner-scoped profile change request without allowing direct profile or role mutation.';
comment on function public.admin_review_profile_change_request(uuid,text,text) is
  'Admin-only atomic approval/rejection of profile change requests with append-only event history.';

commit;
