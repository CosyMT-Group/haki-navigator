-- Organization-updates-reach-the-public redesign (2026-10-04): applied
-- directly to the live DB via a temporary script, per this project's
-- documented drizzle-kit-generate-collision workaround (see
-- 0094_organization_plans_and_phase2_columns.sql's header) -- this file
-- exists so the embedded PGlite test fallback (server/db.ts's
-- initPgliteSchema, which replays every drizzle/migrations/*.sql file)
-- gets the same table/columns. Purely additive; every statement is a
-- no-op against production once applied once.
--
-- business_follows: explicit opt-in subscription, the one push channel
-- whose fan-out size is bounded by follower count rather than by how many
-- organizations or citizens exist on the platform.
--
-- archivedAt on both notices and business_announcements: a genuine stored
-- decision (not purely derivable from a deadline, since it can be set
-- early by an admin/owner override or late by the grace-period sweep).
-- Rows are never hard-deleted when archived -- only excluded from the
-- default board/list query, still fetchable with includeArchived:true.
--
-- priority/expiresAt on business_announcements: priority ranks push
-- fan-out and board sort order; expiresAt is when the organization's own
-- content is considered stale (defaults to +21 days at publish time,
-- overridable for a dated event).

CREATE TABLE IF NOT EXISTS public.business_follows (
  id SERIAL PRIMARY KEY,
  "userId" integer NOT NULL,
  "businessProfileId" integer NOT NULL,
  "createdAt" timestamp DEFAULT NOW() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS business_follows_user_business_unique
  ON public.business_follows ("userId", "businessProfileId");

ALTER TABLE public.notices ADD COLUMN IF NOT EXISTS "archivedAt" timestamp;

ALTER TABLE public.business_announcements ADD COLUMN IF NOT EXISTS "priority" varchar(32) NOT NULL DEFAULT 'normal';
ALTER TABLE public.business_announcements ADD COLUMN IF NOT EXISTS "expiresAt" timestamp;
ALTER TABLE public.business_announcements ADD COLUMN IF NOT EXISTS "archivedAt" timestamp;
