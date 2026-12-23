/*
  The free preview no longer includes a written analysis, so its description stops promising one.
  Only the display text changes.
*/
UPDATE "Assessment"
SET "description" = 'A quick first look at your personality, with your initial personality class.'
WHERE "slug" = 'ocean-snapshot' AND "organization_id" IS NULL;
