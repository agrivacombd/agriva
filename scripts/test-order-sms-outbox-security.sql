do $test$
declare
  phone_columns integer;
begin
  if has_table_privilege('anon','public.order_sms_outbox','select')
     or has_table_privilege('authenticated','public.order_sms_outbox','select')
     or has_table_privilege('anon','public.order_sms_outbox','insert')
     or has_table_privilege('authenticated','public.order_sms_outbox','insert') then
    raise exception 'Browser roles must not access the SMS outbox';
  end if;

  if not has_table_privilege('service_role','public.order_sms_outbox','select')
     or not has_table_privilege('service_role','public.order_sms_outbox','insert')
     or not has_table_privilege('service_role','public.order_sms_outbox','update') then
    raise exception 'Service role must manage the SMS outbox';
  end if;

  if has_function_privilege('anon','public.claim_order_sms_outbox(integer)','execute')
     or has_function_privilege('authenticated','public.claim_order_sms_outbox(integer)','execute')
     or not has_function_privilege('service_role','public.claim_order_sms_outbox(integer)','execute') then
    raise exception 'Only service role may claim SMS outbox events';
  end if;

  select count(*) into phone_columns
  from information_schema.columns
  where table_schema='public' and table_name='order_sms_outbox'
    and column_name ilike '%phone%';
  if phone_columns <> 0 then
    raise exception 'SMS outbox must never store phone numbers';
  end if;
end;
$test$;

select 'order_sms_outbox security contract passed' as result;
