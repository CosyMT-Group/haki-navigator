-- Advertisements: rotating advertiser-board slots for AdBoardRotator.tsx
-- (the /watch/:slug advertiser board). New table, additive only.
--
-- isDemo follows this codebase's existing convention (civic_polls.isDemo,
-- consultations.isDemo) for distinguishing seed/example rows from real
-- paid placements. There are zero real paid placements today.

CREATE TABLE IF NOT EXISTS advertisements (
  id serial PRIMARY KEY,
  "name" varchar(255) NOT NULL,
  description text,
  href text NOT NULL,
  "isExternal" boolean NOT NULL DEFAULT true,
  "videoUrl" text,
  "accentColor" varchar(64),
  "displayOrder" integer NOT NULL DEFAULT 0,
  "isActive" boolean NOT NULL DEFAULT true,
  "isDemo" boolean NOT NULL DEFAULT true,
  "clickCount" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS advertisements_active_order_idx
  ON advertisements ("isActive", "displayOrder");
