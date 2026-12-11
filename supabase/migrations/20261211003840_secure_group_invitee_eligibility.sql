BEGIN;

CREATE OR REPLACE FUNCTION private.ofsocio_is_group_invitee_eligible(
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    p_user_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.age_assurance aa
      JOIN public.profiles p ON p.id = aa.user_id
      WHERE aa.user_id = p_user_id
        AND aa.status = 'eligible'
        AND aa.verified_at IS NOT NULL
        AND NULLIF(btrim(aa.method), '') IS NOT NULL
        AND aa.method <> 'self_declared_dob'
        AND NULLIF(btrim(aa.provider_reference), '') IS NOT NULL
        AND p.date_of_birth IS NOT NULL
        AND p.date_of_birth <=
            (CURRENT_DATE - INTERVAL '18 years')::date
    )
    AND NOT private.is_account_restricted(
      p_user_id,
      'account_access'
    );
$function$;

ALTER FUNCTION private.ofsocio_is_group_invitee_eligible(uuid)
  OWNER TO postgres;

REVOKE ALL ON FUNCTION
  private.ofsocio_is_group_invitee_eligible(uuid)
  FROM PUBLIC, anon, authenticated;

COMMIT;
