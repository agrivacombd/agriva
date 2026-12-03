-- Execute after applying 20261203090000_plant_market_guest_checkout_buyer_guard.sql.
begin;

insert into auth.users (id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at)
values
  ('a0000000-0000-4000-8000-000000000001','authenticated','authenticated','pm-guest-buyer@example.invalid','', '{}'::jsonb, '{}'::jsonb, true, now(), now()),
  ('a0000000-0000-4000-8000-000000000002','authenticated','authenticated','pm-guest-admin@example.invalid','', '{}'::jsonb, '{}'::jsonb, true, now(), now()),
  ('a0000000-0000-4000-8000-000000000003','authenticated','authenticated','pm-registered@example.invalid','', '{}'::jsonb, '{}'::jsonb, false, now(), now())
on conflict (id) do update set is_anonymous=excluded.is_anonymous;

insert into public.profiles (id, role, selected_roles) values
  ('a0000000-0000-4000-8000-000000000001','buyer',array['buyer']::text[]),
  ('a0000000-0000-4000-8000-000000000002','admin',array['admin']::text[]),
  ('a0000000-0000-4000-8000-000000000003','buyer',array['buyer']::text[])
on conflict (id) do update set role=excluded.role, selected_roles=excluded.selected_roles;

-- Valid anonymous buyer and normal registered buyer remain insertable.
insert into public.plant_market_checkouts (buyer_id)
values ('a0000000-0000-4000-8000-000000000001'),
       ('a0000000-0000-4000-8000-000000000003');
insert into public.plant_market_orders (checkout_id, buyer_id, seller_id)
values
  ('a0000000-0000-4000-8000-000000000011','a0000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000099'),
  ('a0000000-0000-4000-8000-000000000012','a0000000-0000-4000-8000-000000000003','a0000000-0000-4000-8000-000000000099');

-- Anonymous non-buyer identities must be rejected by both table triggers.
do $$
begin
  begin
    insert into public.plant_market_checkouts (buyer_id)
    values ('a0000000-0000-4000-8000-000000000002');
    raise exception 'Expected guest checkout buyer guard to reject anonymous admin';
  exception when others then
    if sqlerrm not like '%Guest account is not restricted to buyer permissions%' then
      raise;
    end if;
  end;

  begin
    insert into public.plant_market_orders (checkout_id, buyer_id, seller_id)
    values ('a0000000-0000-4000-8000-000000000013','a0000000-0000-4000-8000-000000000002','a0000000-0000-4000-8000-000000000099');
    raise exception 'Expected guest order buyer guard to reject anonymous admin';
  exception when others then
    if sqlerrm not like '%Guest account is not restricted to buyer permissions%' then
      raise;
    end if;
  end;
end $$;

rollback;
