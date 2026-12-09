-- Atomic claim/ack/retry RPCs for the private Meta event outbox.
-- Source-only migration. Apply to a non-production project for validation first.

begin;

create or replace function public.claim_meta_event_outbox(p_batch_size integer default 20)
returns setof public.meta_event_outbox
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
begin
  if p_batch_size is null or p_batch_size < 1 or p_batch_size > 50 then
    raise exception 'Invalid batch size';
  end if;

  update public.meta_event_outbox
     set status = 'dead_letter', locked_until = null, updated_at = now(),
         last_error_code = coalesce(last_error_code, 'lease_expired_max_attempts')
   where status = 'processing' and locked_until < now() and attempt_count >= 8;

  return query
  with candidates as (
    select id
    from public.meta_event_outbox
    where (
      status = 'pending'
      or (status = 'processing' and locked_until < now() and attempt_count < 8)
    )
      and available_at <= now()
    order by created_at
    for update skip locked
    limit p_batch_size
  )
  update public.meta_event_outbox o
     set status = 'processing',
         locked_until = now() + interval '2 minutes',
         attempt_count = attempt_count + 1,
         updated_at = now()
    from candidates c
   where o.id = c.id
  returning o.*;
end;
$function$;

create or replace function public.complete_meta_event_outbox(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  affected integer;
begin
  update public.meta_event_outbox
     set status = 'sent',
         sent_at = now(),
         locked_until = null,
         last_error_code = null,
         updated_at = now()
   where id = p_id and status = 'processing';
  get diagnostics affected = row_count;
  return affected = 1;
end;
$function$;

create or replace function public.fail_meta_event_outbox(p_id uuid, p_error_code text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  current_attempt integer;
  affected integer;
begin
  select attempt_count into current_attempt
    from public.meta_event_outbox
   where id = p_id and status = 'processing'
   for update;

  if not found then return false; end if;

  update public.meta_event_outbox
     set status = case when current_attempt >= 8 then 'dead_letter' else 'pending' end,
         available_at = case
           when current_attempt >= 8 then available_at
           else now() + make_interval(secs => least(3600, (30 * power(2, greatest(0, current_attempt - 1)))::integer))
         end,
         locked_until = null,
         last_error_code = left(coalesce(nullif(p_error_code, ''), 'delivery_failed'), 80),
         updated_at = now()
   where id = p_id;
  return true;
end;
$function$;

revoke all on function public.claim_meta_event_outbox(integer) from public, anon, authenticated;
revoke all on function public.complete_meta_event_outbox(uuid) from public, anon, authenticated;
revoke all on function public.fail_meta_event_outbox(uuid, text) from public, anon, authenticated;

grant execute on function public.claim_meta_event_outbox(integer) to service_role;
grant execute on function public.complete_meta_event_outbox(uuid) to service_role;
grant execute on function public.fail_meta_event_outbox(uuid, text) to service_role;

commit;
