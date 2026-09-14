CREATE TABLE IF NOT EXISTS "business_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"businessProfileId" integer NOT NULL,
	"submittedByUserId" integer NOT NULL,
	"title" varchar(512) NOT NULL,
	"description" text,
	"eventType" varchar(32) DEFAULT 'summit' NOT NULL,
	"scheduledStart" timestamp NOT NULL,
	"scheduledEnd" timestamp,
	"venueName" varchar(255),
	"venueAddress" text,
	"county" varchar(128),
	"isVirtual" boolean DEFAULT false NOT NULL,
	"virtualLink" varchar(512),
	"registrationUrl" varchar(512),
	"registrationOpensAt" timestamp,
	"registrationClosesAt" timestamp,
	"contactEmail" varchar(255),
	"contactPhone" varchar(64),
	"status" varchar(32) DEFAULT 'upcoming' NOT NULL,
	"moderationStatus" text DEFAULT 'pending' NOT NULL,
	"moderatedByUserId" integer,
	"moderationNotes" text,
	"isActive" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_events_business_profile_id_idx" ON "business_events" ("businessProfileId");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_events_moderation_status_idx" ON "business_events" ("moderationStatus");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "business_events_scheduled_start_idx" ON "business_events" ("scheduledStart");
