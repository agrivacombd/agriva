-- Extend the existing buyer-only guest identity invariant to Plant Market.
-- This is additive: no production data is rewritten and no client privileges change.
begin;

drop trigger if exists plant_market_checkout_require_guest_buyer
  on public.plant_market_checkouts;
create trigger plant_market_checkout_require_guest_buyer
before insert on public.plant_market_checkouts
for each row execute function public.require_guest_checkout_buyer_identity();

drop trigger if exists plant_market_order_require_guest_buyer
  on public.plant_market_orders;
create trigger plant_market_order_require_guest_buyer
before insert on public.plant_market_orders
for each row execute function public.require_guest_checkout_buyer_identity();

commit;
