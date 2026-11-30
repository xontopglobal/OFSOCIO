
BEGIN;

CREATE OR REPLACE FUNCTION public.admin_review_ad_campaign(
    p_campaign_id uuid,
    p_decision text,
    p_reason text DEFAULT NULL
)
RETURNS public.ad_campaigns
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
DECLARE
    actor uuid := auth.uid();
    campaign_row public.ad_campaigns%ROWTYPE;
    next_status text;
    reason_text text := NULLIF(TRIM(COALESCE(p_reason, '')), '');
BEGIN
    -- Only authenticated advertising reviewers can review campaigns.
    IF actor IS NULL
       OR NOT private.has_permission('ads.review') THEN
        RAISE EXCEPTION 'Not authorized to review advertising campaigns'
            USING ERRCODE = '42501';
    END IF;

    -- Validate the review decision.
    IF p_decision IS NULL
       OR p_decision NOT IN (
           'approved',
           'rejected',
           'changes_requested'
       ) THEN
        RAISE EXCEPTION 'Invalid advertising review decision'
            USING ERRCODE = '22023';
    END IF;

    -- Require a reason for rejection or requested changes.
    IF p_decision IN ('rejected', 'changes_requested')
       AND reason_text IS NULL THEN
        RAISE EXCEPTION 'A reason is required for this decision'
            USING ERRCODE = '22023';
    END IF;

    -- Lock the campaign while reviewing it.
    SELECT *
    INTO campaign_row
    FROM public.ad_campaigns
    WHERE id = p_campaign_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Campaign not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF campaign_row.status NOT IN (
        'pending_review',
        'changes_requested'
    ) THEN
        RAISE EXCEPTION 'Campaign is not awaiting review'
            USING ERRCODE = '55000';
    END IF;

    next_status := CASE p_decision
        WHEN 'approved' THEN 'approved_pending_payment'
        WHEN 'rejected' THEN 'rejected'
        ELSE 'changes_requested'
    END;

    -- Record the review decision.
    INSERT INTO public.ad_reviews (
        campaign_id,
        reviewer_id,
        decision,
        reason
    )
    VALUES (
        campaign_row.id,
        actor,
        p_decision,
        reason_text
    );

    -- Update campaign status.
    UPDATE public.ad_campaigns
    SET status = next_status
    WHERE id = campaign_row.id
    RETURNING * INTO campaign_row;

    -- Record the action for auditing.
    INSERT INTO public.audit_logs (
        actor_id,
        action,
        target_type,
        target_id,
        metadata
    )
    VALUES (
        actor,
        'ads.campaign_reviewed',
        'ad_campaign',
        campaign_row.id::text,
        jsonb_build_object(
            'decision', p_decision,
            'next_status', next_status,
            'reason', reason_text
        )
    );

    RETURN campaign_row;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_review_ad_campaign(uuid, text, text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_review_ad_campaign(uuid, text, text)
TO authenticated;

COMMIT;
