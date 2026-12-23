-- Run once in the Supabase SQL editor on any project created with the earlier scripts. Safe to run again.
-- Before: anyone holding the anon key (it ships inside the app) could read and change every patient record and photo.
-- After: only signed-in staff can.
--
-- Also needed in the dashboard, or strangers can register themselves as "staff":
--   Authentication > Sign In / Providers > turn OFF "Allow new users to sign up" and anonymous sign-ins.
--   Authentication > Users > add one account per staff member (and remove any you don't recognize).
BEGIN;

DO $$
DECLARE
  t TEXT;
  p RECORD;
BEGIN
  FOREACH t IN ARRAY ARRAY['sites', 'patients', 'visits', 'screenings', 'ailments', 'patient_ailments',
                           'diagnoses', 'visit_diagnoses', 'attachments']
  LOOP
    CONTINUE WHEN to_regclass('public.' || t) IS NULL;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    IF t IN ('sites', 'ailments', 'diagnoses') THEN
      EXECUTE format('CREATE POLICY "Staff can view" ON public.%I FOR SELECT TO authenticated USING (true)', t);
    ELSE
      EXECUTE format('CREATE POLICY "Staff can manage" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t);
    END IF;
  END LOOP;

  FOR p IN SELECT policyname FROM pg_policies
           WHERE schemaname = 'storage' AND tablename = 'objects'
             AND concat(qual, with_check) LIKE '%patient_assets%'
  LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', p.policyname);
  END LOOP;

  IF to_regprocedure('public.get_or_create_diagnosis(text)') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.get_or_create_diagnosis(TEXT) FROM PUBLIC, anon;
    GRANT EXECUTE ON FUNCTION public.get_or_create_diagnosis(TEXT) TO authenticated;
    ALTER FUNCTION public.get_or_create_diagnosis(TEXT) SET search_path = '';
  END IF;
END $$;

UPDATE storage.buckets SET public = false WHERE id = 'patient_assets';
CREATE POLICY "Staff can manage patient assets" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'patient_assets') WITH CHECK (bucket_id = 'patient_assets');

COMMIT;
