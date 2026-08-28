-- Business Formation Reference Journey: first-class Form/Document knowledge object.
--
-- CR1/CR2/CR8/BN2 previously existed only as free-text strings inside
-- journeyNodes.requiredDocuments -- this gives official forms their own
-- identity (official code, title, purpose, issuing organisation, official
-- source) so multiple journeys/entity types can reference the same form
-- without duplicating content. Generic/universal naming deliberately --
-- not scoped to any one journey domain (business, land, etc.).
CREATE TABLE IF NOT EXISTS official_forms (
  id serial PRIMARY KEY,
  "formCode" varchar(32) NOT NULL UNIQUE,
  title text NOT NULL,
  purpose text NOT NULL,
  "issuingOrganisationSlug" varchar(128),
  "applicableEntityTypes" json,
  "applicableJourneySlugs" json,
  "officialUrl" text,
  "sourceUrl" text,
  "sourceName" text,
  "verificationTier" text DEFAULT 'verified',
  "lastVerifiedAt" timestamp NOT NULL DEFAULT now(),
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

-- Lets a journey node reference rich form detail instead of only having form
-- names embedded in free-text titles. Nullable, existing rows unaffected.
ALTER TABLE journey_nodes ADD COLUMN IF NOT EXISTS "relatedFormCodes" json;
