-- The migration must issue exactly two documents for each of the three source paths.
do $$
declare
  v_count integer;
  v_total numeric;
begin
  select count(*) into v_count from public.trade_documents;
  if v_count <> 6 then raise exception 'Expected 6 documents, got %', v_count; end if;

  select total_amount into v_total from public.trade_documents
  where source_type='marketplace_order' and document_type='invoice';
  if v_total <> 1050 then raise exception 'Marketplace total mismatch: %', v_total; end if;

  select total_amount into v_total from public.trade_documents
  where source_type='bulk_item_award' and document_type='invoice';
  if v_total <> 115 then raise exception 'Bulk item award total mismatch: %', v_total; end if;

  select total_amount into v_total from public.trade_documents
  where source_type='bulk_selection' and document_type='invoice';
  if v_total <> 180 then raise exception 'Legacy bulk selection total mismatch: %', v_total; end if;
end;
$$;

-- Buyer and seller can read their own documents; unrelated users cannot.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$
declare v_count integer;
begin
  select count(*) into v_count from public.trade_documents;
  if v_count <> 4 then raise exception 'Buyer one should see 4 documents, got %', v_count; end if;
end;
$$;
commit;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$
declare v_count integer;
begin
  select count(*) into v_count from public.trade_documents;
  if v_count <> 4 then raise exception 'Seller one should see 4 documents, got %', v_count; end if;
end;
$$;
commit;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000005',true);
do $$
declare v_count integer;
begin
  select count(*) into v_count from public.trade_documents;
  if v_count <> 0 then raise exception 'Unrelated user should see 0 documents, got %', v_count; end if;
end;
$$;
commit;

begin;
set local role authenticated;
select set_config('request.jwt.claim.is_admin','true',true);
do $$
declare v_count integer;
begin
  select count(*) into v_count from public.trade_documents;
  if v_count <> 6 then raise exception 'Admin should see 6 documents, got %', v_count; end if;
end;
$$;
commit;

-- Authenticated clients must not write documents directly.
begin;
set local role authenticated;
do $$
begin
  begin
    insert into public.trade_documents (
      document_number,document_type,source_type,source_id,seller_id,
      subtotal,total_amount,payment_method,payment_status,snapshot
    ) values (
      'SHOULD-NOT-WRITE','invoice','marketplace_order',
      '00000000-0000-0000-0000-000000000777',
      '00000000-0000-0000-0000-000000000002',
      1,1,'cod','pending','{}'
    );
    raise exception 'Authenticated direct INSERT unexpectedly succeeded';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;
commit;

-- Even the table owner cannot rewrite an issued snapshot.
do $$
begin
  begin
    update public.trade_documents set payment_status='paid';
    raise exception 'Immutable document UPDATE unexpectedly succeeded';
  exception when sqlstate '55000' then
    null;
  end;
end;
$$;

select 'trade document PostgreSQL assertions passed' as result;
