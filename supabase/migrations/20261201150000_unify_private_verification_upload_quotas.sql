-- Shared private evidence upload policy for AGRIVA verification modules.
-- Additive migration: preserve existing application, review and module-grant architecture.

-- Keep identity evidence private while allowing larger, modern mobile image formats.
update storage.buckets
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = array[
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/heic',
      'image/heif',
      'application/pdf'
    ]
where id = 'identity-verification';

-- Replace the legacy five-document database constraint without changing application rows.
alter table public.module_access_applications
  drop constraint if exists module_access_applicant_data_object_check;

alter table public.module_access_applications
  add constraint module_access_applicant_data_object_check
  check (
    jsonb_typeof(applicant_data) = 'object'
    and pg_column_size(applicant_data) <= 32768
    and case
      when jsonb_typeof(applicant_data->'evidence_paths') = 'array'
      then jsonb_array_length(applicant_data->'evidence_paths') between 1 and 20
      else false
    end
  );

-- Keep the database-level ownership/existence check in sync with the new file count and formats.
create or replace function public.has_identity_evidence(p_paths jsonb)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, storage, auth, pg_temp
as $function$
  select auth.uid() is not null
    and case
      when jsonb_typeof(p_paths) = 'array'
        and jsonb_array_length(p_paths) between 1 and 20
      then not exists (
        select 1
        from jsonb_array_elements_text(p_paths) as submitted(path)
        where submitted.path !~ (
          '^' || auth.uid()::text || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|heic|heif|pdf)$'
        )
        or not exists (
          select 1
          from storage.objects stored
          where stored.bucket_id = 'identity-verification'
            and stored.name = submitted.path
        )
      )
      else false
    end;
$function$;

revoke all on function public.has_identity_evidence(jsonb) from public, anon;
grant execute on function public.has_identity_evidence(jsonb) to authenticated;

-- Enforce both per-account object count and aggregate bytes at Storage INSERT time.
-- The helper lives in a non-exposed schema and is callable only by authenticated users.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.can_upload_identity_evidence(
  p_name text,
  p_metadata jsonb
)
returns boolean
language plpgsql
volatile
security definer
set search_path = pg_catalog, storage, auth, private, pg_temp
as $function$
declare
  v_user_id uuid := auth.uid();
  v_file_size bigint;
  v_existing_count bigint;
  v_existing_bytes bigint;
begin
  if v_user_id is null
    or (storage.foldername(p_name))[1] is distinct from v_user_id::text
    or p_metadata is null
  then
    return false;
  end if;

  begin
    -- Storage's pre-upload RLS probe supplies contentLength; completed
  -- object metadata stores size. Accept both representations.
  v_file_size := coalesce(
    nullif(p_metadata->>'size', '')::bigint,
    nullif(p_metadata->>'contentLength', '')::bigint
  );
  exception when others then
    return false;
  end;

  if v_file_size is null or v_file_size <= 0 or v_file_size > 10485760 then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));

  select
    count(*),
    coalesce(sum(
      case
        when (metadata->>'size') ~ '^[0-9]+$' then (metadata->>'size')::bigint
        else 0
      end
    ), 0)
  into v_existing_count, v_existing_bytes
  from storage.objects
  where bucket_id = 'identity-verification'
    and (storage.foldername(name))[1] = v_user_id::text;

  return v_existing_count < 20
    and v_existing_bytes + v_file_size <= 52428800;
end;
$function$;

revoke all on function private.can_upload_identity_evidence(text, jsonb) from public, anon;
grant execute on function private.can_upload_identity_evidence(text, jsonb) to authenticated;

drop policy if exists identity_evidence_insert_own on storage.objects;
create policy identity_evidence_insert_own
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'identity-verification'
  and private.can_upload_identity_evidence(name, metadata)
);

comment on function private.can_upload_identity_evidence(text, jsonb)
is 'Enforces owner-scoped verification evidence uploads: 20 objects and 50 MiB per applicant, 10 MiB per object.';
