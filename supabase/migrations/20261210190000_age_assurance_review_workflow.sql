BEGIN;

-- OFSOCIO combined age-assurance and private evidence-storage migration.
-- Manual document review is the initial workflow; provider integration is future work.

-- OFSOCIO age assurance: registration, eligibility, review queue and decisions.
-- Manual document review is the initial method. Third-party provider callbacks
-- should be implemented later as a separate trusted server-side integration.

-- 1. Dedicated permission. super_admin is handled by has_permission().
INSERT INTO public.role_permissions (role, permission)
VALUES
  ('admin', 'age_assurance.review'),
  ('kyc_reviewer', 'age_assurance.review')
ON CONFLICT (role, permission) DO NOTHING;

-- 2. New accounts begin pending. Preserve profile, role and free entitlements.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  INSERT INTO public.profiles (id, display_name, date_of_birth)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', ''),
    (NEW.raw_user_meta_data->>'date_of_birth')::date
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.age_assurance (
    user_id, status, method, provider_reference, verified_at
  )
  VALUES (NEW.id, 'pending', 'self_declared_dob', NULL, NULL)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.user_entitlements (user_id, entitlement_key, plan_code)
  SELECT NEW.id, pe.entitlement_key, 'free'
  FROM public.plan_entitlements pe
  WHERE pe.plan_code = 'free' AND pe.enabled
  ON CONFLICT (user_id, entitlement_key) DO NOTHING;

  RETURN NEW;
END;
$function$;

-- 3. A DOB change always resets assurance and creates a missing row if needed.
CREATE OR REPLACE FUNCTION public.reset_age_assurance_on_dob_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
BEGIN
  IF NEW.date_of_birth IS DISTINCT FROM OLD.date_of_birth THEN
    INSERT INTO public.age_assurance (
      user_id, status, method, provider_reference, verified_at, updated_at
    )
    VALUES (
      NEW.id, 'pending', 'self_declared_dob', NULL, NULL, now()
    )
    ON CONFLICT (user_id) DO UPDATE
    SET status = 'pending',
        method = 'self_declared_dob',
        provider_reference = NULL,
        verified_at = NULL,
        updated_at = now();
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.reset_age_assurance_on_dob_change()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS reset_age_assurance_on_dob_change ON public.profiles;
CREATE TRIGGER reset_age_assurance_on_dob_change
BEFORE UPDATE OF date_of_birth ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.reset_age_assurance_on_dob_change();

-- 4. Central eligibility rule. All 15 inspected RLS policies call this
-- private function, so their existing policy expressions remain unchanged.
CREATE OR REPLACE FUNCTION private.is_age_eligible(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT
    p_user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.age_assurance aa
      JOIN public.profiles p ON p.id = aa.user_id
      WHERE aa.user_id = p_user_id
        AND aa.status = 'eligible'
        AND aa.verified_at IS NOT NULL
        AND aa.provider_reference IS NOT NULL
        AND NULLIF(btrim(aa.method), '') IS NOT NULL
        AND lower(btrim(aa.method)) <> 'self_declared_dob'
        AND p.date_of_birth IS NOT NULL
        AND p.date_of_birth <= (current_date - interval '18 years')::date
    );
$function$;

-- Keep the public helper's existing restricted execution model.
CREATE OR REPLACE FUNCTION public.is_age_eligible(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT
    p_user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.age_assurance aa
      JOIN public.profiles p ON p.id = aa.user_id
      WHERE aa.user_id = p_user_id
        AND aa.status = 'eligible'
        AND aa.verified_at IS NOT NULL
        AND aa.provider_reference IS NOT NULL
        AND NULLIF(btrim(aa.method), '') IS NOT NULL
        AND lower(btrim(aa.method)) <> 'self_declared_dob'
        AND p.date_of_birth IS NOT NULL
        AND p.date_of_birth <= (current_date - interval '18 years')::date
    );
$function$;

-- Explicitly preserve the inspected private-function grants.
REVOKE ALL ON FUNCTION private.is_age_eligible(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_age_eligible(uuid)
TO authenticated, service_role, postgres;

-- The public helper was previously executable only by service_role/postgres.
REVOKE ALL ON FUNCTION public.is_age_eligible(uuid)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_age_eligible(uuid)
TO service_role, postgres;

-- 5. Backfill legacy rows that were marked eligible without complete evidence.
-- This intentionally returns self-declared / unverifiable eligibility to pending.
UPDATE public.age_assurance aa
SET status = 'pending',
    method = 'self_declared_dob',
    provider_reference = NULL,
    verified_at = NULL,
    updated_at = now()
WHERE aa.status = 'eligible'
  AND (
    aa.verified_at IS NULL
    OR aa.provider_reference IS NULL
    OR NULLIF(btrim(aa.method), '') IS NULL
    OR lower(btrim(aa.method)) = 'self_declared_dob'
    OR NOT EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = aa.user_id
        AND p.date_of_birth IS NOT NULL
        AND p.date_of_birth <= (current_date - interval '18 years')::date
    )
  );

-- 6. Restricted queue: returns only the minimum member details needed by
-- authorized reviewers. Evidence paths are returned only to permitted staff.
CREATE OR REPLACE FUNCTION public.admin_list_age_assurance_queue(
  p_limit integer DEFAULT 50
)
RETURNS TABLE (
  user_id uuid,
  display_name text,
  date_of_birth date,
  status text,
  method text,
  evidence_submitted_at timestamptz,
  updated_at timestamptz,
  evidence_paths text[]
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, storage, pg_temp
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF NOT public.has_permission('age_assurance.review') THEN
    RAISE EXCEPTION 'Age-assurance review permission required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    aa.user_id,
    p.display_name,
    p.date_of_birth,
    aa.status,
    aa.method,
    (
      SELECT min(o.created_at)
      FROM storage.objects o
      WHERE o.bucket_id = 'age-verification-documents'
        AND (storage.foldername(o.name))[1] = aa.user_id::text
        AND array_length(storage.foldername(o.name), 1) = 2
    ) AS evidence_submitted_at,
    aa.updated_at,
    ARRAY(
      SELECT o.name::text
      FROM storage.objects o
      WHERE o.bucket_id = 'age-verification-documents'
        AND (storage.foldername(o.name))[1] = aa.user_id::text
        AND array_length(storage.foldername(o.name), 1) = 2
      ORDER BY o.created_at
    ) AS evidence_paths
  FROM public.age_assurance aa
  JOIN public.profiles p ON p.id = aa.user_id
  WHERE aa.status IN ('pending', 'needs_review')
    AND EXISTS (
      SELECT 1
      FROM storage.objects o
      WHERE o.bucket_id = 'age-verification-documents'
        AND (storage.foldername(o.name))[1] = aa.user_id::text
        AND array_length(storage.foldername(o.name), 1) = 2
    )
  ORDER BY 6 ASC
LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_list_age_assurance_queue(integer)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_age_assurance_queue(integer)
TO authenticated;

-- 7. Audited staff decision. Manual approval requires a real object path in
-- the dedicated private evidence bucket. Do not call this from a browser with
-- an arbitrary reference; the reviewer must inspect the evidence first.
CREATE OR REPLACE FUNCTION public.admin_review_age_assurance(
  p_user_id uuid,
  p_decision text,
  p_method text DEFAULT NULL,
  p_provider_reference text DEFAULT NULL,
  p_reason_category text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, storage, pg_temp
AS $function$
DECLARE
  v_actor uuid;
  v_actor_role text;
  v_birth_date date;
  v_previous_status text;
  v_reference text;
BEGIN
  v_actor := auth.uid();

  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF NOT public.has_permission('age_assurance.review') THEN
    RAISE EXCEPTION 'Age-assurance review permission required' USING ERRCODE = '42501';
  END IF;

  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Member ID is required' USING ERRCODE = '22023';
  END IF;

  IF p_user_id = v_actor THEN
    RAISE EXCEPTION 'Reviewers cannot review their own age assurance'
      USING ERRCODE = '42501';
  END IF;

  IF p_decision IS NULL
     OR p_decision NOT IN ('eligible', 'restricted', 'needs_review') THEN
    RAISE EXCEPTION 'Invalid age-assurance decision' USING ERRCODE = '22023';
  END IF;

  IF p_reason_category IS NOT NULL
     AND length(btrim(p_reason_category)) > 100 THEN
    RAISE EXCEPTION 'Reason category is too long' USING ERRCODE = '22023';
  END IF;

  IF p_decision IN ('restricted', 'needs_review')
     AND NULLIF(btrim(p_reason_category), '') IS NULL THEN
    RAISE EXCEPTION 'A reason category is required for this decision'
      USING ERRCODE = '22023';
  END IF;

  IF p_method IS NOT NULL AND length(btrim(p_method)) > 80 THEN
    RAISE EXCEPTION 'Verification method is too long' USING ERRCODE = '22023';
  END IF;

  IF p_provider_reference IS NOT NULL
     AND length(btrim(p_provider_reference)) > 500 THEN
    RAISE EXCEPTION 'Verification reference is too long' USING ERRCODE = '22023';
  END IF;

  SELECT p.date_of_birth
  INTO v_birth_date
  FROM public.profiles p
  WHERE p.id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member profile not found' USING ERRCODE = 'P0002';
  END IF;

  v_reference := NULLIF(btrim(p_provider_reference), '');

  IF p_decision = 'eligible' THEN
    IF v_birth_date IS NULL
       OR v_birth_date > (current_date - interval '18 years')::date THEN
      RAISE EXCEPTION 'Member does not meet the verified minimum-age requirements'
        USING ERRCODE = '23514';
    END IF;

    IF p_method IS NULL
       OR lower(btrim(p_method)) <> 'manual_document_review' THEN
      RAISE EXCEPTION 'Initial approval must use manual_document_review'
        USING ERRCODE = '23514';
    END IF;

    IF v_reference IS NULL THEN
      RAISE EXCEPTION 'Evidence document path is required' USING ERRCODE = '23514';
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM storage.objects o
      WHERE o.bucket_id = 'age-verification-documents'
        AND o.name = v_reference
        AND (storage.foldername(o.name))[1] = p_user_id::text
        AND array_length(storage.foldername(o.name), 1) = 2
    ) THEN
      RAISE EXCEPTION 'Evidence document was not found in the member private evidence folder'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  INSERT INTO public.age_assurance (user_id, status, method)
  VALUES (p_user_id, 'pending', 'self_declared_dob')
  ON CONFLICT (user_id) DO NOTHING;

  SELECT aa.status
  INTO v_previous_status
  FROM public.age_assurance aa
  WHERE aa.user_id = p_user_id
  FOR UPDATE;
  IF v_previous_status IS NULL
     OR v_previous_status NOT IN ('pending', 'needs_review') THEN
    RAISE EXCEPTION 'This age-assurance record is not awaiting review'
      USING ERRCODE = '23514';
  END IF;


  SELECT ur.role
  INTO v_actor_role
  FROM public.user_roles ur
  WHERE ur.user_id = v_actor;

  UPDATE public.age_assurance
  SET status = p_decision,
      method = CASE
        WHEN p_decision = 'eligible' THEN 'manual_document_review'
        ELSE 'staff_review'
      END,
      provider_reference = CASE
        WHEN p_decision = 'eligible' THEN v_reference
        ELSE NULL
      END,
      verified_at = CASE WHEN p_decision = 'eligible' THEN now() ELSE NULL END,
      updated_at = now()
  WHERE user_id = p_user_id;

  INSERT INTO public.staff_audit_log (
    actor_id, actor_role, action, entity_type, entity_id, details
  )
  VALUES (
    v_actor,
    COALESCE(v_actor_role, 'unknown'),
    'age_assurance.' || p_decision,
    'age_assurance',
    p_user_id,
    jsonb_build_object(
      'previous_status', v_previous_status,
      'new_status', p_decision,
      'method', CASE
        WHEN p_decision = 'eligible' THEN 'manual_document_review'
        ELSE 'staff_review'
      END,
      'evidence_reference_recorded', (p_decision = 'eligible'),
      'reason_category', p_reason_category,
      'reviewed_at', now()
    )
  );

  RETURN p_user_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_review_age_assurance(
  uuid, text, text, text, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_age_assurance(
  uuid, text, text, text, text
) TO authenticated;


-- ============================================================
-- PRIVATE AGE-VERIFICATION EVIDENCE STORAGE
-- ============================================================

-- SECURITY DEFINER helper is required because reviewers do not receive
-- direct SELECT access to age_assurance. It checks permission and case status
-- without exposing the age_assurance table itself through storage RLS.
CREATE OR REPLACE FUNCTION private.can_review_age_evidence(p_object_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, storage, pg_temp
AS $function$
  SELECT
    array_length(storage.foldername(p_object_name), 1) = 2
    AND public.has_permission('age_assurance.review')
    AND EXISTS (
      SELECT 1
      FROM public.age_assurance aa
      WHERE aa.user_id::text = (storage.foldername(p_object_name))[1]
        AND aa.status IN ('pending', 'needs_review')
    );
$function$;

REVOKE ALL ON FUNCTION private.can_review_age_evidence(text)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_review_age_evidence(text)
TO authenticated;

-- Dedicated private bucket for age-verification evidence.
-- Members can upload/read only their own folder. Authorized age reviewers
-- can read evidence for review. No public access, UPDATE or DELETE policy.

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'age-verification-documents',
  'age-verification-documents',
  false,
  10485760,
  ARRAY['application/pdf', 'image/jpeg', 'image/png']::text[]
)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Member uploads must use the authenticated user's UUID as the first folder.
CREATE OR REPLACE FUNCTION private.can_upload_age_evidence(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT p_user_id = (SELECT auth.uid())
     AND EXISTS (
       SELECT 1
       FROM public.age_assurance aa
       WHERE aa.user_id = p_user_id
         AND aa.status IN ('pending', 'needs_review')
     );
$function$;

REVOKE ALL ON FUNCTION private.can_upload_age_evidence(uuid)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_upload_age_evidence(uuid)
TO authenticated;
DROP POLICY IF EXISTS "Members upload own age verification documents"
ON storage.objects;

CREATE POLICY "Members upload own age verification documents"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'age-verification-documents'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND array_length(storage.foldername(name), 1) = 2
  AND private.can_upload_age_evidence((SELECT auth.uid()))
);
DROP POLICY IF EXISTS "Members read own age verification documents"
ON storage.objects;
CREATE POLICY "Members read own age verification documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'age-verification-documents'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND array_length(storage.foldername(name), 1) = 2
);
-- Age-assurance reviewers can read evidence across member folders.
DROP POLICY IF EXISTS "Age reviewers read submitted verification documents"
ON storage.objects;
CREATE POLICY "Age reviewers read submitted verification documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'age-verification-documents'
  AND array_length(storage.foldername(name), 1) = 2
  AND private.can_review_age_evidence(name)
);
COMMIT;
