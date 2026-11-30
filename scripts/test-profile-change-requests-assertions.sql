-- End-to-end migration and privilege assertions for profile change requests.
-- Runs only against the disposable local Supabase database.
begin;

do $test$
declare
  v_admin uuid;
  v_user uuid;
  v_result jsonb;
  v_request_id uuid;
  v_name text;
begin
  select id into v_admin
  from public.profiles
  where role::text = 'admin'
  order by id
  limit 1;

  select id into v_user
  from auth.users
  where email like 'agriva-buyer-%@example.test'
  order by created_at desc
  limit 1;

  if v_admin is null or v_user is null then
    raise exception 'Synthetic Admin and buyer users are required';
  end if;

  insert into public.profiles(id, role, full_name)
  values (v_user, 'user', 'Synthetic CI Buyer')
  on conflict (id) do update
    set role = 'user', full_name = 'Synthetic CI Buyer';

  if has_column_privilege('authenticated','public.profiles','full_name','UPDATE')
     or has_column_privilege('authenticated','public.profiles','business_name','UPDATE')
     or has_column_privilege('authenticated','public.profiles','phone','UPDATE') then
    raise exception 'Authenticated users still have direct profile update privileges';
  end if;

  if has_table_privilege('authenticated','public.profile_change_requests','INSERT')
     or has_table_privilege('authenticated','public.profile_change_request_events','INSERT') then
    raise exception 'Authenticated users can directly insert profile-change records';
  end if;
  if not has_table_privilege('authenticated','public.profile_change_requests','SELECT') then
    raise exception 'Authenticated users cannot read their own request history';
  end if;
  if has_function_privilege('anon','public.submit_profile_change_request(jsonb)','EXECUTE') then
    raise exception 'Anonymous callers can submit profile-change requests';
  end if;
  if not has_function_privilege('authenticated','public.submit_profile_change_request(jsonb)','EXECUTE')
     or not has_function_privilege('authenticated','public.admin_review_profile_change_request(uuid,text,text)','EXECUTE') then
    raise exception 'Expected authenticated RPC grants are missing';
  end if;

  perform set_config('request.jwt.claim.sub', v_user::text, true);
  select public.submit_profile_change_request(jsonb_build_object('full_name','Updated CI Buyer'))
    into v_result;
  v_request_id := (v_result->>'id')::uuid;
  if v_request_id is null or v_result->>'status' <> 'pending' then
    raise exception 'Profile change request was not created';
  end if;

  begin
    perform public.submit_profile_change_request(jsonb_build_object('role','admin'));
    raise exception 'Role change unexpectedly passed the profile request allowlist';
  exception when sqlstate '22023' then
    null;
  end;

  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  perform public.admin_review_profile_change_request(v_request_id, 'approved', 'CI approval');
  select full_name into v_name from public.profiles where id = v_user;
  if v_name <> 'Updated CI Buyer' then
    raise exception 'Admin approval did not update the profile';
  end if;
  if not exists (
    select 1 from public.profile_change_request_events
    where request_id = v_request_id and event_type = 'approved'
  ) then
    raise exception 'Profile change approval event was not recorded';
  end if;
  if (select status from public.profile_change_requests where id = v_request_id) <> 'approved' then
    raise exception 'Profile change request status was not updated';
  end if;
end;
$test$;

rollback;
