-- Give Plant Market products a four-photo gallery and remove the bucket-level
-- size cap; the admin upload endpoint optimizes each stored image to <= 5 MiB.
alter table public.plant_market_products
  add column if not exists image_urls text[] not null default '{}'::text[];

update public.plant_market_products
set image_urls = array[image_url]
where image_url is not null
  and btrim(image_url) <> ''
  and coalesce(cardinality(image_urls), 0) = 0;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.plant_market_products'::regclass
      and conname = 'plant_market_products_image_urls_max_four'
  ) then
    alter table public.plant_market_products
      add constraint plant_market_products_image_urls_max_four
      check (cardinality(image_urls) <= 4);
  end if;
end;
$$;

update storage.buckets set file_size_limit = null where id = 'product-images';
