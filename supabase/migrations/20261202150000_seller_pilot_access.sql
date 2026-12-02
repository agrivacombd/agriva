-- AGRIVA controlled Seller Pilot: server-enforced invite-only access.
-- Default is disabled so existing seller onboarding remains unchanged until an admin enables Pilot mode.
create table if not exists public.seller_pilot_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  capacity integer not null default 30 check (capacity between 1 and 500),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.seller_pilot_settings(singleton, enabled, capacity)
values (true, false, 30)
on conflict (singleton) do nothing;

create table if not exists public.seller_pilot_invites (
  user_id uuid primary key references auth.users(id) on delete cascade,
  modules text[] not null,
  note text not null default '',
  invited_by uuid not null references auth.users(id),
  invited_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint seller_pilot_invites_modules_check check (
    cardinality(modules) between 1 and 6
    and modules <@ array['plant_market','marketplace','sell_harvest','transport','farm_management','employer']::text[]
  ),
  constraint seller_pilot_invites_note_check check (char_length(note) <= 500)
);

create index if not exists seller_pilot_invites_active_idx
  on public.seller_pilot_invites(invited_at desc) where revoked_at is null;

alter table public.seller_pilot_settings enable row level security;
alter table public.seller_pilot_invites enable row level security;
revoke all on public.seller_pilot_settings from public, anon, authenticated;
revoke all on public.seller_pilot_invites from public, anon, authenticated;
grant select on public.seller_pilot_settings to authenticated;
grant select on public.seller_pilot_invites to authenticated;

drop policy if exists seller_pilot_settings_admin_read on public.seller_pilot_settings;
create policy seller_pilot_settings_admin_read on public.seller_pilot_settings
  for select to authenticated using (public.is_admin());
drop policy if exists seller_pilot_invites_owner_or_admin_read on public.seller_pilot_invites;
create policy seller_pilot_invites_owner_or_admin_read on public.seller_pilot_invites
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

create or replace function public.seller_pilot_access(p_module text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_enabled boolean;
  v_modules text[];
  v_allowed boolean;
begin
  if auth.uid() is null then
    raise exception 'Login required' using errcode = '42501';
  end if;
  if p_module is not null and p_module not in ('plant_market','marketplace','sell_harvest','transport','farm_management','employer') then
    raise exception 'Invalid seller module' using errcode = '22023';
  end if;

  select enabled into v_enabled
  from public.seller_pilot_settings where singleton = true;

  if not coalesce(v_enabled, false) then
    return jsonb_build_object(
      'pilot_enabled', false,
      'allowed', true,
      'allowed_modules', jsonb_build_array('plant_market','marketplace','sell_harvest','transport','farm_management','employer')
    );
  end if;

  select coalesce(array_agg(module_name), array[]::text[])
    into v_modules
  from public.seller_pilot_invites invite
  cross join lateral unnest(invite.modules) as module_name
  where invite.user_id = auth.uid() and invite.revoked_at is null;

  v_allowed := exists (
    select 1 from public.seller_pilot_invites invite
    where invite.user_id = auth.uid() and invite.revoked_at is null
      and (p_module is null or p_module = any(invite.modules))
  );

  return jsonb_build_object(
    'pilot_enabled', true,
    'allowed', v_allowed,
    'allowed_modules', to_jsonb(v_modules)
  );
end;
$function$;

create or replace function public.admin_upsert_seller_pilot_invite(
  p_user_id uuid,
  p_modules text[],
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_capacity integer;
  v_existing boolean;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_user_id is null
    or p_modules is null
    or cardinality(p_modules) < 1
    or cardinality(p_modules) > 6
    or not (p_modules <@ array['plant_market','marketplace','sell_harvest','transport','farm_management','employer']::text[])
    or char_length(coalesce(p_note,'')) > 500 then
    raise exception 'Invalid Pilot invitation details' using errcode = '22023';
  end if;
  perform 1 from auth.users where id = p_user_id;
  if not found then raise exception 'Seller account not found' using errcode = 'P0002'; end if;

  select capacity into v_capacity from public.seller_pilot_settings
  where singleton = true for update;
  select exists(select 1 from public.seller_pilot_invites where user_id = p_user_id and revoked_at is null)
    into v_existing;
  if not v_existing and (select count(*) from public.seller_pilot_invites where revoked_at is null) >= v_capacity then
    raise exception 'Pilot capacity reached' using errcode = '54000';
  end if;

  insert into public.seller_pilot_invites(user_id, modules, note, invited_by, invited_at, revoked_at)
  values (p_user_id, p_modules, coalesce(p_note,''), auth.uid(), now(), null)
  on conflict (user_id) do update
    set modules = excluded.modules, note = excluded.note,
        invited_by = excluded.invited_by, invited_at = now(), revoked_at = null;
end;
$function$;

create or replace function public.admin_revoke_seller_pilot_invite(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  update public.seller_pilot_invites set revoked_at = now()
  where user_id = p_user_id and revoked_at is null;
end;
$function$;

create or replace function public.admin_set_seller_pilot_enabled(p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if p_enabled and (select count(*) from public.seller_pilot_invites where revoked_at is null) = 0 then
    raise exception 'Invite at least one Seller before enabling Pilot mode' using errcode = '22023';
  end if;
  update public.seller_pilot_settings
    set enabled = p_enabled, updated_by = auth.uid(), updated_at = now()
  where singleton = true;
end;
$function$;

revoke all on function public.seller_pilot_access(text) from public, anon;
grant execute on function public.seller_pilot_access(text) to authenticated;
revoke all on function public.admin_upsert_seller_pilot_invite(uuid,text[],text) from public, anon;
grant execute on function public.admin_upsert_seller_pilot_invite(uuid,text[],text) to authenticated;
revoke all on function public.admin_revoke_seller_pilot_invite(uuid) from public, anon;
grant execute on function public.admin_revoke_seller_pilot_invite(uuid) to authenticated;
revoke all on function public.admin_set_seller_pilot_enabled(boolean) from public, anon;
grant execute on function public.admin_set_seller_pilot_enabled(boolean) to authenticated;

comment on table public.seller_pilot_invites is
  'Invite-only Seller Pilot allowlist. Revoke invitations to remove access immediately.';
comment on table public.seller_pilot_settings is
  'Global Seller Pilot switch and maximum active invite capacity; disabled by default.';
