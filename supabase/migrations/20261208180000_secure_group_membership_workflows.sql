-- OFSOCIO private/hidden group membership workflows.
-- Preserve existing public-group direct joining and existing group_members RLS.
-- Apply only after reviewing against the live database.

BEGIN;

-- Internal eligibility check for a target user. Returns only a boolean.
-- Ordinary clients cannot execute this helper directly.
CREATE OR REPLACE FUNCTION private.ofsocio_is_group_invitee_eligible(p_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT p_user_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.age_assurance aa
      WHERE aa.user_id = p_user_id AND aa.status = 'eligible'
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.account_restrictions ar
      WHERE ar.user_id = p_user_id
        AND ar.restriction_type = 'account_access'
        AND ar.lifted_at IS NULL
        AND ar.starts_at <= now()
        AND (ar.ends_at IS NULL OR ar.ends_at > now())
    );
$function$;
ALTER FUNCTION private.ofsocio_is_group_invitee_eligible(uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION private.ofsocio_is_group_invitee_eligible(uuid)
  FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.group_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  invited_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invited_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','declined','revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  responded_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS group_invitations_one_pending_per_user
  ON public.group_invitations(group_id, invited_user_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS group_invitations_recipient_pending_idx
  ON public.group_invitations(invited_user_id, created_at DESC) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS group_members_pending_by_group_idx
  ON public.group_members(group_id, created_at DESC) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS group_members_active_by_user_idx
  ON public.group_members(user_id, group_id) WHERE status = 'active';

ALTER TABLE public.group_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.group_invitations FROM PUBLIC, anon, authenticated;

-- RLS helper for active membership; avoids recursive groups/group_members policies.
CREATE OR REPLACE FUNCTION private.ofsocio_is_active_group_member(p_group_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT (SELECT auth.uid()) IS NOT NULL
    AND private.ofsocio_member_is_eligible((SELECT auth.uid()), false)
    AND EXISTS (
      SELECT 1 FROM public.group_members gm
      JOIN public.groups g ON g.id = gm.group_id
      WHERE gm.group_id = p_group_id
        AND gm.user_id = (SELECT auth.uid())
        AND gm.status = 'active'
        AND NOT private.ofsocio_blocked_with(g.owner_id)
    );
$function$;
ALTER FUNCTION private.ofsocio_is_active_group_member(uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION private.ofsocio_is_active_group_member(uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.ofsocio_is_active_group_member(uuid) TO authenticated;

DROP POLICY IF EXISTS "Public groups visible" ON public.groups;
DROP POLICY IF EXISTS "Groups visible to public owner or active members" ON public.groups;
CREATE POLICY "Groups visible to public owner or active members"
  ON public.groups FOR SELECT TO authenticated
  USING (
    visibility = 'public'
    OR owner_id = (SELECT auth.uid())
    OR private.ofsocio_is_active_group_member(id)
  );

-- Private groups expose basic metadata for discovery; hidden groups are excluded.
CREATE OR REPLACE FUNCTION public.discover_groups(p_search text DEFAULT NULL)
RETURNS TABLE (
  id uuid, owner_id uuid, name text, description text,
  category text, visibility text, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT g.id, g.owner_id, g.name, g.description, g.category, g.visibility, g.created_at
  FROM public.groups g
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND private.ofsocio_is_group_invitee_eligible((SELECT auth.uid()))
    AND g.visibility IN ('public','private')
    AND NOT private.ofsocio_blocked_with(g.owner_id)
    AND (
      NULLIF(btrim(coalesce(p_search,'')), '') IS NULL
      OR g.name ILIKE '%' || btrim(p_search) || '%'
      OR coalesce(g.description,'') ILIKE '%' || btrim(p_search) || '%'
      OR g.category ILIKE '%' || btrim(p_search) || '%'
    )
  ORDER BY g.created_at DESC LIMIT 100;
$function$;

CREATE OR REPLACE FUNCTION public.request_private_group_membership(p_group_id uuid)
RETURNS TABLE(group_id uuid, status text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_owner uuid;
  v_visibility text;
  v_status text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in first.' USING ERRCODE='42501'; END IF;
  SELECT owner_id, visibility INTO v_owner, v_visibility
  FROM public.groups WHERE id = p_group_id;
  IF NOT FOUND OR v_visibility <> 'private' THEN
    RAISE EXCEPTION 'Private group unavailable.' USING ERRCODE='22023';
  END IF;
  IF v_owner = v_uid THEN RAISE EXCEPTION 'You own this group.'; END IF;
  IF NOT private.ofsocio_is_group_invitee_eligible(v_uid)
     OR private.ofsocio_blocked_with(v_owner) THEN
    RAISE EXCEPTION 'Your account cannot request membership.' USING ERRCODE='42501';
  END IF;
  SELECT gm.status INTO v_status FROM public.group_members gm
  WHERE gm.group_id=p_group_id AND gm.user_id=v_uid;
  IF FOUND THEN
    IF v_status='banned' THEN RAISE EXCEPTION 'You cannot join this group.' USING ERRCODE='42501'; END IF;
    RETURN QUERY SELECT p_group_id, v_status; RETURN;
  END IF;
  INSERT INTO public.group_members(group_id,user_id,role,status)
  VALUES(p_group_id,v_uid,'member','pending')
  ON CONFLICT(group_id,user_id) DO NOTHING;
  SELECT gm.status INTO v_status FROM public.group_members gm
  WHERE gm.group_id=p_group_id AND gm.user_id=v_uid;
  IF v_status='banned' THEN RAISE EXCEPTION 'You cannot join this group.' USING ERRCODE='42501'; END IF;
  RETURN QUERY SELECT p_group_id, v_status;
END;
$function$;

CREATE OR REPLACE FUNCTION public.approve_group_membership_request(p_group_id uuid,p_user_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE v_owner uuid;
BEGIN
  SELECT owner_id INTO v_owner FROM public.groups WHERE id=p_group_id;
  IF NOT FOUND OR v_owner IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'Only the group owner can approve requests.' USING ERRCODE='42501';
  END IF;
  IF NOT private.ofsocio_is_group_invitee_eligible(p_user_id)
     OR private.ofsocio_blocked_with(p_user_id) THEN
    RAISE EXCEPTION 'This account cannot be approved.' USING ERRCODE='42501';
  END IF;
  UPDATE public.group_members SET status='active'
  WHERE group_id=p_group_id AND user_id=p_user_id AND status='pending';
  RETURN FOUND;
END;
$function$;

CREATE OR REPLACE FUNCTION public.decline_group_membership_request(p_group_id uuid,p_user_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE v_owner uuid;
BEGIN
  SELECT owner_id INTO v_owner FROM public.groups WHERE id=p_group_id;
  IF NOT FOUND OR v_owner IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'Only the group owner can decline requests.' USING ERRCODE='42501';
  END IF;
  DELETE FROM public.group_members
  WHERE group_id=p_group_id AND user_id=p_user_id AND status='pending';
  RETURN FOUND;
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_group_invitation(p_group_id uuid,p_invited_user_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_owner uuid;
  v_visibility text;
  v_member_status text;
  v_invitation_id uuid;
BEGIN
  IF v_uid IS NULL OR p_invited_user_id IS NULL OR p_invited_user_id=v_uid THEN
    RAISE EXCEPTION 'Invalid invitation request.' USING ERRCODE='42501';
  END IF;
  SELECT owner_id,visibility INTO v_owner,v_visibility
  FROM public.groups WHERE id=p_group_id;
  IF NOT FOUND OR v_owner IS DISTINCT FROM v_uid OR v_visibility NOT IN ('private','hidden') THEN
    RAISE EXCEPTION 'Only the owner can invite to private or hidden groups.' USING ERRCODE='42501';
  END IF;
  IF NOT private.ofsocio_is_group_invitee_eligible(p_invited_user_id)
     OR private.ofsocio_blocked_with(p_invited_user_id) THEN
    RAISE EXCEPTION 'This account cannot be invited.' USING ERRCODE='42501';
  END IF;
  SELECT status INTO v_member_status FROM public.group_members
  WHERE group_id=p_group_id AND user_id=p_invited_user_id;
  IF v_member_status='banned' THEN RAISE EXCEPTION 'This account cannot join.' USING ERRCODE='42501'; END IF;
  IF v_member_status='active' THEN RAISE EXCEPTION 'Already a member.'; END IF;
  INSERT INTO public.group_invitations(group_id,invited_user_id,invited_by,status,expires_at)
  VALUES(p_group_id,p_invited_user_id,v_uid,'pending',now()+interval '30 days')
  ON CONFLICT(group_id,invited_user_id) WHERE status='pending'
  DO UPDATE SET invited_by=EXCLUDED.invited_by,created_at=now(),
    expires_at=EXCLUDED.expires_at,responded_at=NULL
  RETURNING id INTO v_invitation_id;
  RETURN v_invitation_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.accept_group_invitation(p_invitation_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_group uuid;
  v_inviter uuid;
  v_status text;
  v_expiry timestamptz;
  v_visibility text;
  v_member_status text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in first.' USING ERRCODE='42501'; END IF;
  SELECT group_id,invited_by,status,expires_at
  INTO v_group,v_inviter,v_status,v_expiry
  FROM public.group_invitations
  WHERE id=p_invitation_id AND invited_user_id=v_uid FOR UPDATE;
  IF NOT FOUND OR v_status<>'pending' OR v_expiry<=now() THEN
    RAISE EXCEPTION 'Invitation unavailable or expired.' USING ERRCODE='22023';
  END IF;
  SELECT visibility INTO v_visibility FROM public.groups WHERE id=v_group;
  IF NOT FOUND OR v_visibility NOT IN ('private','hidden') THEN
    RAISE EXCEPTION 'Group invitation is no longer valid.' USING ERRCODE='22023';
  END IF;
  IF NOT private.ofsocio_is_group_invitee_eligible(v_uid)
     OR private.ofsocio_blocked_with(v_inviter) THEN
    RAISE EXCEPTION 'Your account cannot accept this invitation.' USING ERRCODE='42501';
  END IF;
  SELECT status INTO v_member_status FROM public.group_members
  WHERE group_id=v_group AND user_id=v_uid;
  IF v_member_status='banned' THEN RAISE EXCEPTION 'You cannot join this group.' USING ERRCODE='42501'; END IF;
  INSERT INTO public.group_members(group_id,user_id,role,status)
  VALUES(v_group,v_uid,'member','active')
  ON CONFLICT(group_id,user_id) DO UPDATE SET status='active'
  WHERE group_members.status='pending';
  UPDATE public.group_invitations SET status='accepted',responded_at=now()
  WHERE id=p_invitation_id AND invited_user_id=v_uid AND status='pending';
  RETURN v_group;
END;
$function$;

CREATE OR REPLACE FUNCTION public.decline_group_invitation(p_invitation_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RAISE EXCEPTION 'Sign in first.' USING ERRCODE='42501'; END IF;
  UPDATE public.group_invitations SET status='declined',responded_at=now()
  WHERE id=p_invitation_id AND invited_user_id=(SELECT auth.uid())
    AND status='pending' AND expires_at>now();
  RETURN FOUND;
END;
$function$;

CREATE OR REPLACE FUNCTION public.revoke_group_invitation(p_invitation_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE v_owner uuid;
BEGIN
  SELECT g.owner_id INTO v_owner
  FROM public.group_invitations gi JOIN public.groups g ON g.id=gi.group_id
  WHERE gi.id=p_invitation_id;
  IF NOT FOUND OR v_owner IS DISTINCT FROM (SELECT auth.uid()) THEN
    RAISE EXCEPTION 'Only the group owner can revoke this invitation.' USING ERRCODE='42501';
  END IF;
  UPDATE public.group_invitations SET status='revoked',responded_at=now()
  WHERE id=p_invitation_id AND status='pending';
  RETURN FOUND;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_group_invitations()
RETURNS TABLE(invitation_id uuid,group_id uuid,group_name text,group_visibility text,
  invited_by uuid,created_at timestamptz,expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $function$
  SELECT gi.id,gi.group_id,g.name,g.visibility,gi.invited_by,gi.created_at,gi.expires_at
  FROM public.group_invitations gi JOIN public.groups g ON g.id=gi.group_id
  WHERE gi.invited_user_id=(SELECT auth.uid())
    AND gi.status='pending' AND gi.expires_at>now()
  ORDER BY gi.created_at DESC;
$function$;

-- RPCs are callable by authenticated users only. Internal helper remains private.
REVOKE ALL ON FUNCTION public.discover_groups(text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.request_private_group_membership(uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.approve_group_membership_request(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.decline_group_membership_request(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.create_group_invitation(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.accept_group_invitation(uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.decline_group_invitation(uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.revoke_group_invitation(uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.get_my_group_invitations() FROM PUBLIC,anon,authenticated;

GRANT EXECUTE ON FUNCTION public.discover_groups(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_private_group_membership(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_group_membership_request(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decline_group_membership_request(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_group_invitation(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_group_invitation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decline_group_invitation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_group_invitation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_group_invitations() TO authenticated;

COMMIT;
