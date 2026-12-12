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
  if has_sequence_privilege('anon', 'public.site_integration_audit_id_seq', 'USAGE') then
    raise exception 'anon unexpectedly has audit sequence USAGE';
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
  insert into public.site_integrations(provider_key, category, enabled)
  values ('admin_fixture', 'analytics', false);
  insert into public.site_integration_audit(provider_key, action, actor_id)
  values ('admin_fixture', 'test', auth.uid()) returning id into audit_id;
  if audit_id is null then raise exception 'admin audit identity was not generated'; end if;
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
end $$;
reset role;

rollback;
