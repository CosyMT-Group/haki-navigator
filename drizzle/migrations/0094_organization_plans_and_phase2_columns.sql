-- HAKI commercial packages document: the organization_plans catalog
-- (Phase 1, 2026-10-02) and organization_subscriptions.planSlug /
-- business_inquiries.response+respondedAt+respondedByUserId (Phase 2,
-- 2026-10-03) were all applied directly to the live DB via hand-written
-- SQL through temporary scripts, per this project's documented
-- drizzle-kit-generate-collision workaround -- never a real migration
-- file, since production already has them. This file exists purely so the
-- embedded PGlite test fallback (server/db.ts's initPgliteSchema, which
-- replays every drizzle/migrations/*.sql file against the in-memory test
-- DB) gets the same columns/table, closing a real test-parity gap caught
-- by pricingPhase2Entitlements.test.ts: every query touching these three
-- things failed with "relation/column does not exist" under the embedded
-- fallback even though production has them. Purely additive; every
-- statement is a no-op against production, which already has all of this.

CREATE TABLE IF NOT EXISTS public.organization_plans (
  id SERIAL PRIMARY KEY,
  "slug" varchar(32) NOT NULL UNIQUE,
  "name" varchar(64) NOT NULL,
  "tagline" text NOT NULL,
  "priceKesMonthly" integer,
  "priceKesAnnual" integer,
  "priceLabel" varchar(64) NOT NULL,
  "features" json NOT NULL,
  "ctaLabel" varchar(64) NOT NULL,
  "ctaType" varchar(16) NOT NULL,
  "isPopular" boolean NOT NULL DEFAULT false,
  "sortOrder" integer NOT NULL,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp DEFAULT NOW() NOT NULL,
  "updatedAt" timestamp DEFAULT NOW() NOT NULL
);

ALTER TABLE public.organization_subscriptions ADD COLUMN IF NOT EXISTS "planSlug" varchar(32) NOT NULL DEFAULT 'organization_intelligence';

ALTER TABLE public.business_inquiries ADD COLUMN IF NOT EXISTS "response" text;
ALTER TABLE public.business_inquiries ADD COLUMN IF NOT EXISTS "respondedAt" timestamp;
ALTER TABLE public.business_inquiries ADD COLUMN IF NOT EXISTS "respondedByUserId" integer REFERENCES public.users(id) ON DELETE SET NULL;
