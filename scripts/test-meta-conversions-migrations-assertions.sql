-- Assertions for the Meta Purchase outbox migrations.
do $assert$
begin
  if not exists (select 1 from pg_class where oid='public.meta_event_outbox'::regclass and relrowsecurity) then
    raise exception 'meta_event_outbox must have RLS enabled';
  end if;
  if not exists (select 1 from pg_class where oid='public.meta_marketing_consents'::regclass and relrowsecurity) then
    raise exception 'meta_marketing_consents must have RLS enabled';
  end if;
  if not exists (select 1 from pg_class where oid='public.cod_order_collection_events'::regclass and relrowsecurity) then
    raise exception 'cod_order_collection_events must have RLS enabled';
  end if;
  if not exists (select 1 from pg_class where oid='public.meta_marketing_order_consents'::regclass and relrowsecurity) then
    raise exception 'meta_marketing_order_consents must have RLS enabled';
  end if;
  if has_table_privilege('authenticated','public.meta_event_outbox','SELECT')
     or has_table_privilege('anon','public.meta_event_outbox','SELECT') then
    raise exception 'Client roles must not read the Meta outbox';
  end if;
  if has_table_privilege('authenticated','public.meta_marketing_consents','SELECT')
     or has_table_privilege('anon','public.meta_marketing_order_consents','SELECT') then
    raise exception 'Client roles must not read stored marketing consent evidence';
  end if;
  if has_function_privilege('authenticated','public.claim_meta_event_outbox(integer)','EXECUTE')
     or has_function_privilege('anon','public.claim_meta_event_outbox(integer)','EXECUTE') then
    raise exception 'Only service_role may claim outbox events';
  end if;
  if not has_function_privilege('service_role','public.claim_meta_event_outbox(integer)','EXECUTE') then
    raise exception 'service_role must be able to claim outbox events';
  end if;
  if not has_function_privilege('authenticated','public.record_cod_order_collection(uuid,numeric,text)','EXECUTE') then
    raise exception 'Authenticated role must be able to call the admin-guarded collection RPC';
  end if;
  if has_function_privilege('anon','public.record_cod_order_collection(uuid,numeric,text)','EXECUTE') then
    raise exception 'Anonymous role must not call direct COD collection RPC';
  end if;
  if not exists (select 1 from pg_trigger where tgname='marketplace_checkout_meta_purchase_outbox' and not tgisinternal) then
    raise exception 'Checkout Purchase trigger missing';
  end if;
  if not exists (select 1 from pg_trigger where tgname='marketplace_order_meta_purchase_outbox' and not tgisinternal) then
    raise exception 'Direct COD Purchase trigger missing';
  end if;
end;
$assert$;
