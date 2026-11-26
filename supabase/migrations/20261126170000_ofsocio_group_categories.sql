-- Ofsocio group categories. Existing groups are retained and default to general.
ALTER TABLE public.groups
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'general';

UPDATE public.groups SET category = 'general'
WHERE category IS NULL OR btrim(category) = '';

ALTER TABLE public.groups DROP CONSTRAINT IF EXISTS groups_category_check;
ALTER TABLE public.groups ADD CONSTRAINT groups_category_check CHECK (category IN (
  'business','marketplace','services','education','technology','health','creators',
  'nonprofit','food','fashion','agriculture','entertainment','sports','travel','general'
));

-- The prior security migration intentionally revoked broad column privileges.
-- Grant only the category column needed by the authenticated group workflow.
GRANT SELECT (category) ON TABLE public.groups TO authenticated;
GRANT INSERT (category) ON TABLE public.groups TO authenticated;
