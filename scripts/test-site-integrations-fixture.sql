-- Disposable local Supabase fixture for site_integrations migration security tests.
insert into auth.users (id, aud, role, email, created_at, updated_at) values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'site-admin-fixture@agriva.invalid', now(), now()),
  ('10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'site-user-fixture@agriva.invalid', now(), now())
on conflict (id) do nothing;
create table if not exists public.profiles (
  id uuid primary key,
  role text not null
);
grant select on public.profiles to authenticated;
insert into public.profiles (id, role) values
  ('10000000-0000-4000-8000-000000000001', 'admin'),
  ('10000000-0000-4000-8000-000000000002', 'user')
on conflict (id) do update set role = excluded.role;
