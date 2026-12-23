/*
  The free assessment is now called the "Personality Preview" in everything people see (reviewed website copy, December 2026).
  Only the display name changes; the slug, type, questions and scoring are untouched.
*/
UPDATE "Assessment"
SET "name" = 'Free personality preview'
WHERE "slug" = 'ocean-snapshot' AND "organization_id" IS NULL;
