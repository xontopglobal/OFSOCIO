-- Allow eligible members to see active Stories from their own account,
-- members they follow, and members who follow them. Existing block and
-- age/account eligibility checks remain enforced.
DROP POLICY IF EXISTS "Members view active stories from visible circles" ON public.stories;

CREATE POLICY "Members view active stories from visible circles"
ON public.stories
FOR SELECT
TO authenticated
USING (
  expires_at > now()
  AND private.ofsocio_current_member_is_eligible(false)
  AND NOT private.ofsocio_blocked_with(user_id)
  AND (
    user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.follows f
      WHERE
        (f.follower_id = (SELECT auth.uid()) AND f.followed_id = stories.user_id)
        OR
        (f.followed_id = (SELECT auth.uid()) AND f.follower_id = stories.user_id)
    )
  )
);
