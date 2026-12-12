-- Run only against the disposable local Supabase database.
\set ON_ERROR_STOP on
begin;

do $$
begin
  if not (select relrowsecurity from pg_class where oid = 'public.site_integrations'::regclass) then
    raise exception 'site_integrations RLS is not enabled';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.site_integration_audit'::regclass) then
    raise exception 'site_integration_audit RLS is not enabled';
  end if;
  if not has_table_privilege('anon', 'public.site_integrations', 'select') then
    raise exception 'anon is missing site_integrations SELECT grant';
  end if;
  if has_table_privilege('anon', 'public.site_integrations', 'insert') then
    raise exception 'anon unexpectedly has site_integrations INSERT grant';
  end if;
  if has_sequence_privilege('anon', 'public.site_integration_audit_id_seq', 'USAGE')
     or has_sequence_privilege('anon', 'public.site_integration_audit_id_seq', 'SELECT')
     or has_sequence_privilege('anon', 'public.site_integration_audit_id_seq', 'UPDATE') then
    raise exception 'anon unexpectedly has audit sequence privileges';
  end if;
  if not has_sequence_privilege('authenticated', 'public.site_integration_audit_id_seq', 'USAGE') then
    raise exception 'authenticated is missing audit sequence USAGE';
  end if;
  if not has_sequence_privilege('authenticated', 'public.site_integration_audit_id_seq', 'SELECT') then
    raise exception 'authenticated is missing audit sequence SELECT';
  end if;
  if has_sequence_privilege('authenticated', 'public.site_integration_audit_id_seq', 'UPDATE') then
    raise exception 'authenticated unexpectedly has audit sequence UPDATE';
  end if;
end $$;

insert into public.site_integrations(provider_key, category, enabled, config) values
  ('google_site_verification', 'verification', true, '{"token":"fixture"}'),
  ('ga4', 'analytics', true, '{"measurement_id":"fixture"}'),
  ('facebook_js_sdk', 'marketing', true, '{"app_id":"fixture"}'),
  ('other_marketing', 'marketing', true, '{}');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$
declare visible_count integer;
begin
  select count(*) into visible_count from public.site_integrations;
  if visible_count <> 2 then
    raise exception 'anon should see exactly verification + enabled Facebook SDK rows; saw %', visible_count;
  end if;
  begin
    insert into public.site_integrations(provider_key, category, enabled)
    values ('anon_write', 'verification', true);
    raise exception 'anon unexpectedly inserted site_integrations row';
  exception when insufficient_privilege then
    null;
  end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$
declare visible_count integer; audit_id bigint;
begin
  select count(*) into visible_count from public.site_integrations;
  if visible_count <> 4 then
    raise exception 'admin should see all four rows; saw %', visible_count;
  end if;
  update public.site_integrations set enabled = false where provider_key = 'ga4';
  if not found then raise exception 'admin could not update integration'; end if;
  insert into public.site_integrations(provider_key, category, enabled)
  values ('admin_fixture', 'analytics', false);
  insert into public.site_integration_audit(provider_key, action, actor_id)
  values ('admin_fixture', 'test', auth.uid()) returning id into audit_id;
  if audit_id is null then raise exception 'admin audit identity was not generated'; end if;
  if (select count(*) from public.site_integration_audit) <> 1 then
    raise exception 'admin could not read integration audit';
  end if;
  begin
    insert into public.site_integration_audit(provider_key, action, actor_id)
    values ('admin_fixture', 'forged_actor', '10000000-0000-4000-8000-000000000002');
    raise exception 'admin unexpectedly inserted audit row for another actor';
  exception when insufficient_privilege then
    null;
  end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
declare visible_count integer;
begin
  select count(*) into visible_count from public.site_integrations;
  if visible_count <> 2 then
    raise exception 'non-admin should see only public rows; saw %', visible_count;
  end if;
  begin
    insert into public.site_integrations(provider_key, category, enabled)
    values ('nonadmin_write', 'analytics', false);
    raise exception 'non-admin unexpectedly inserted site_integrations row';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.site_integration_audit(provider_key, action, actor_id)
    values ('nonadmin', 'test', auth.uid());
    raise exception 'non-admin unexpectedly inserted audit row';
  exception when insufficient_privilege then
    null;
  end;
  if (select count(*) from public.site_integration_audit) <> 0 then
    raise exception 'non-admin unexpectedly read integration audit';
  end if;
  update public.site_integrations set enabled = true where provider_key = 'ga4';
  if found then raise exception 'non-admin unexpectedly updated integration'; end if;
end $$;
reset role;

rollback;
