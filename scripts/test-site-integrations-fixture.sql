-- Disposable local Supabase fixture for site_integrations migration security tests.
create table if not exists public.profiles (
  id uuid primary key,
  role text not null
);
grant select on public.profiles to authenticated;
insert into public.profiles (id, role) values
  ('10000000-0000-4000-8000-000000000001', 'admin'),
  ('10000000-0000-4000-8000-000000000002', 'user')
on conflict (id) do update set role = excluded.role;
