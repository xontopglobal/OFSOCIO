BEGIN;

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
            WHERE aa.user_id = p_user_id
              AND aa.status = 'eligible'
        );
$function$;

REVOKE ALL ON FUNCTION private.is_age_eligible(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION private.is_age_eligible(uuid)
TO authenticated, service_role;

COMMIT;