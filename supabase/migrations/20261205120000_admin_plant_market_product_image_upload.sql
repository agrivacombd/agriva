-- Allow authorized AGRIVA admins to upload Plant Market product photos.
-- Keep uploads restricted to the existing public product-images bucket and safe image formats.
drop policy if exists "Admins can upload Plant Market product images" on storage.objects;
create policy "Admins can upload Plant Market product images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  )
);
