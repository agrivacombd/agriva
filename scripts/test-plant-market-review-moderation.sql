\set ON_ERROR_STOP on
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  role text NOT NULL,
  full_name text
);
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin') $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;

CREATE TABLE public.plant_market_products (
  id uuid PRIMARY KEY,
  seller_id uuid NOT NULL REFERENCES auth.users(id),
  name text NOT NULL,
  slug text NOT NULL,
  status text NOT NULL
);
CREATE TABLE public.plant_market_orders (
  id uuid PRIMARY KEY,
  buyer_id uuid NOT NULL REFERENCES auth.users(id),
  seller_id uuid NOT NULL REFERENCES auth.users(id),
  status text NOT NULL
);
CREATE TABLE public.plant_market_order_items (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES public.plant_market_orders(id),
  product_id uuid NOT NULL REFERENCES public.plant_market_products(id)
);

INSERT INTO auth.users(id) VALUES
 ('10000000-0000-4000-8000-000000000001'),
 ('10000000-0000-4000-8000-000000000002'),
 ('10000000-0000-4000-8000-000000000003'),
 ('10000000-0000-4000-8000-000000000004');
INSERT INTO public.profiles(id, role, full_name) VALUES
 ('10000000-0000-4000-8000-000000000001','buyer','Buyer One'),
 ('10000000-0000-4000-8000-000000000002','buyer','Buyer Two'),
 ('10000000-0000-4000-8000-000000000003','buyer','Buyer Three'),
 ('10000000-0000-4000-8000-000000000004','admin','Review Admin');
INSERT INTO public.plant_market_products(id,seller_id,name,slug,status)
VALUES ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000004','Test plant','test-plant','active');
INSERT INTO public.plant_market_orders(id,buyer_id,seller_id,status) VALUES
 ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000004','delivered'),
 ('30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000004','completed');
INSERT INTO public.plant_market_order_items(id,order_id,product_id) VALUES
 ('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001'),
 ('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001');

\echo 'Apply verified buyer review schema'
\i supabase/migrations/20261205145008_plant_market_verified_buyer_reviews.sql
\echo 'Apply review reporting and moderation schema'
\i supabase/migrations/20261205145017_plant_market_review_moderation.sql

INSERT INTO public.plant_market_product_reviews(
 id,product_id,order_item_id,buyer_id,rating,review,status
) VALUES (
 '50000000-0000-4000-8000-000000000001',
 '20000000-0000-4000-8000-000000000001',
 '40000000-0000-4000-8000-000000000001',
 '10000000-0000-4000-8000-000000000001',
 5,'Healthy plant arrived safely.','published'
);

\echo 'Verified buyer can report a review once'
SET ROLE authenticated;
SET request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
SELECT public.report_plant_market_product_review(
 '50000000-0000-4000-8000-000000000001','misleading','The description did not match the plant.'
);
DO $$
BEGIN
  PERFORM public.report_plant_market_product_review(
    '50000000-0000-4000-8000-000000000001','spam','duplicate attempt'
  );
  RAISE EXCEPTION 'duplicate report unexpectedly succeeded';
EXCEPTION WHEN unique_violation THEN
  NULL;
END $$;

\echo 'Own-review and non-buyer reports are rejected'
SET request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
DO $$
BEGIN
  PERFORM public.report_plant_market_product_review(
    '50000000-0000-4000-8000-000000000001','spam','own review'
  );
  RAISE EXCEPTION 'self-report unexpectedly succeeded';
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END $$;
SET request.jwt.claim.sub = '10000000-0000-4000-8000-000000000003';
DO $$
BEGIN
  PERFORM public.report_plant_market_product_review(
    '50000000-0000-4000-8000-000000000001','spam','no delivered purchase'
  );
  RAISE EXCEPTION 'non-buyer report unexpectedly succeeded';
EXCEPTION WHEN insufficient_privilege THEN
  NULL;
END $$;

\echo 'Non-admin cannot moderate and cannot read private report or audit rows'
SET request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
DO $$
DECLARE n integer;
BEGIN
  BEGIN
    PERFORM public.admin_moderate_plant_market_product_review(
      '50000000-0000-4000-8000-000000000001','hide','unauthorized hide'
    );
    RAISE EXCEPTION 'non-admin moderation unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  SELECT count(*) INTO n FROM public.plant_market_product_review_reports;
  IF n <> 0 THEN RAISE EXCEPTION 'non-admin can read buyer reports'; END IF;
  SELECT count(*) INTO n FROM public.plant_market_product_review_moderation_audit;
  IF n <> 0 THEN RAISE EXCEPTION 'non-admin can read moderation audit'; END IF;
  BEGIN
    INSERT INTO public.plant_market_product_review_reports(
      review_id,reporter_id,reason,details
    ) VALUES (
      '50000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000002','spam','direct insert'
    );
    RAISE EXCEPTION 'direct report insert unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
  BEGIN
    INSERT INTO public.plant_market_product_review_moderation_audit(
      review_id,actor_id,action,reason
    ) VALUES (
      '50000000-0000-4000-8000-000000000001',
      '10000000-0000-4000-8000-000000000002','hidden','direct insert'
    );
    RAISE EXCEPTION 'direct audit insert unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;
RESET ROLE;

\echo 'Admin can hide, restore and resolve; audit captures actor, action and reason'
SET ROLE authenticated;
SET request.jwt.claim.sub = '10000000-0000-4000-8000-000000000004';
SELECT public.admin_moderate_plant_market_product_review(
 '50000000-0000-4000-8000-000000000001','hide','Review violates content rules.'
);
SELECT public.admin_moderate_plant_market_product_review(
 '50000000-0000-4000-8000-000000000001','restore','Review checked and restored.'
);
SELECT public.admin_resolve_plant_market_product_review_report(
 (SELECT id FROM public.plant_market_product_review_reports
  WHERE review_id='50000000-0000-4000-8000-000000000001'),
 'resolved','Reviewed and actioned.'
);
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.plant_market_product_review_moderation_audit;
  IF n <> 3 THEN RAISE EXCEPTION 'admin cannot read all audit events'; END IF;
  SELECT count(*) INTO n FROM public.plant_market_product_review_reports WHERE status='resolved';
  IF n <> 1 THEN RAISE EXCEPTION 'admin cannot read resolved buyer report'; END IF;
END $$;
RESET ROLE;
DO $$
DECLARE n integer; v_status text; v_actor uuid; v_moderated_by uuid;
BEGIN
  SELECT count(*) INTO n FROM public.plant_market_product_review_moderation_audit;
  IF n <> 3 THEN RAISE EXCEPTION 'expected 3 audit events, got %', n; END IF;
  SELECT status, moderated_by INTO v_status, v_moderated_by
    FROM public.plant_market_product_reviews
    WHERE id='50000000-0000-4000-8000-000000000001';
  IF v_status <> 'published' OR v_moderated_by <> '10000000-0000-4000-8000-000000000004'::uuid THEN
    RAISE EXCEPTION 'review restore status or actor was not persisted';
  END IF;
  SELECT resolved_by INTO v_actor FROM public.plant_market_product_review_reports
    WHERE review_id='50000000-0000-4000-8000-000000000001';
  IF v_actor <> '10000000-0000-4000-8000-000000000004'::uuid THEN
    RAISE EXCEPTION 'report resolver was not persisted';
  END IF;
  SELECT count(*) INTO n FROM public.plant_market_product_review_reports WHERE status='resolved';
  IF n <> 1 THEN RAISE EXCEPTION 'report was not resolved'; END IF;
END $$;

\echo 'Anon cannot execute buyer report RPC or read private moderation tables'
DO $$
BEGIN
  IF has_table_privilege('anon','public.plant_market_product_review_reports','SELECT')
     OR has_table_privilege('anon','public.plant_market_product_review_moderation_audit','SELECT') THEN
    RAISE EXCEPTION 'anon unexpectedly has private moderation table privileges';
  END IF;
  IF has_function_privilege('anon','public.report_plant_market_product_review(uuid,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'anon unexpectedly can execute report RPC';
  END IF;
END $$;
\echo 'Plant Market review moderation PostgreSQL integration checks passed'
