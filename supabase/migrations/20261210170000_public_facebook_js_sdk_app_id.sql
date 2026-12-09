-- Allow the public site to read only the enabled Facebook SDK App ID configuration.
-- The App ID is a public client identifier; all other marketing integrations remain private.
drop policy if exists "Public reads enabled Facebook JavaScript SDK" on public.site_integrations;
create policy "Public reads enabled Facebook JavaScript SDK"
on public.site_integrations for select
to anon, authenticated
using (
  provider_key = 'facebook_js_sdk'
  and category = 'marketing'
  and enabled = true
);
