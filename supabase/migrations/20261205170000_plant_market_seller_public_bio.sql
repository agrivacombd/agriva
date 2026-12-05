-- Seller-controlled public display name and short bio for Plant Market.
-- Contact details and Gardener verification evidence remain private.
BEGIN;

CREATE TABLE IF NOT EXISTS public.plant_market_seller_public_profiles (
  seller_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 80),
  bio text CHECK (bio IS NULL OR char_length(btrim(bio)) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plant_market_seller_public_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.plant_market_seller_public_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (seller_id, display_name, bio, updated_at)
  ON public.plant_market_seller_public_profiles TO anon, authenticated;
GRANT INSERT (seller_id, display_name, bio)
  ON public.plant_market_seller_public_profiles TO authenticated;
GRANT UPDATE (display_name, bio, updated_at)
  ON public.plant_market_seller_public_profiles TO authenticated;

DROP POLICY IF EXISTS plant_market_seller_public_profiles_public_read
  ON public.plant_market_seller_public_profiles;
CREATE POLICY plant_market_seller_public_profiles_public_read
  ON public.plant_market_seller_public_profiles
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.plant_market_products p
      WHERE p.seller_id = plant_market_seller_public_profiles.seller_id
        AND p.status = 'active'
    )
    OR (SELECT auth.uid()) = seller_id
  );

DROP POLICY IF EXISTS plant_market_seller_public_profiles_owner_insert
  ON public.plant_market_seller_public_profiles;
CREATE POLICY plant_market_seller_public_profiles_owner_insert
  ON public.plant_market_seller_public_profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = seller_id);

DROP POLICY IF EXISTS plant_market_seller_public_profiles_owner_update
  ON public.plant_market_seller_public_profiles;
CREATE POLICY plant_market_seller_public_profiles_owner_update
  ON public.plant_market_seller_public_profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = seller_id)
  WITH CHECK ((SELECT auth.uid()) = seller_id);

COMMENT ON TABLE public.plant_market_seller_public_profiles IS
  'Seller-controlled public name and short bio only; no contact details or verification evidence. Public reads require an active Plant Market listing.';

COMMIT;
