CREATE TABLE IF NOT EXISTS "notice_translations" (
	"id" serial PRIMARY KEY NOT NULL,
	"noticeId" integer NOT NULL,
	"locale" varchar(10) NOT NULL,
	"title" varchar(512),
	"headline" text,
	"plainLanguageSummary" text,
	"bodyHtml" text,
	"whatChanged" text,
	"whatToDoNext" text,
	"translationStatus" text DEFAULT 'draft' NOT NULL,
	"sourceUrl" varchar(512),
	"verifiedBy" integer,
	"verifiedAt" timestamp,
	"createdAt" timestamp DEFAULT now(),
	"updatedAt" timestamp DEFAULT now(),
	CONSTRAINT "notice_translations_notice_locale_unique" UNIQUE("noticeId","locale")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notice_translations_notice_id_idx" ON "notice_translations" USING btree ("noticeId");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notice_translations_locale_idx" ON "notice_translations" USING btree ("locale");

/*
 * This migration is intentionally additive. No notice rows are inserted here:
 * translated civic content must enter through the verified editorial intake
 * contract and may not be fabricated by the application.
 */

/* drizzle-kit generate is currently blocked by the repository's historical
 * snapshot collision (0002_snapshot.json/0003_snapshot.json). This reviewed
 * migration therefore remains explicit and preserves that metadata unchanged.
 */

