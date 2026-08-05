CREATE TABLE "human_intent_mappings" (
	"id" serial PRIMARY KEY NOT NULL,
	"intentId" integer NOT NULL,
	"targetType" varchar(32) NOT NULL,
	"selector" json NOT NULL,
	"coverageStatus" varchar(32) DEFAULT 'configured' NOT NULL,
	"isRequired" boolean DEFAULT true NOT NULL,
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "human_intents" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"label" text NOT NULL,
	"category" varchar(64) NOT NULL,
	"description" text NOT NULL,
	"searchTerms" json NOT NULL,
	"taxonomyCategorySlug" varchar(128),
	"lifecycleStatus" varchar(32) DEFAULT 'active' NOT NULL,
	"coverageStatus" varchar(32) DEFAULT 'configured' NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "human_intents_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_archetype_journey_mappings" (
	"id" serial PRIMARY KEY NOT NULL,
	"archetypeId" integer NOT NULL,
	"journeyTemplateId" integer NOT NULL,
	"relevanceScore" integer DEFAULT 0 NOT NULL,
	"coverageStatus" varchar(32) DEFAULT 'configured' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_archetypes" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(128) NOT NULL,
	"label" text NOT NULL,
	"group" varchar(64) NOT NULL,
	"description" text NOT NULL,
	"primaryNeeds" json NOT NULL,
	"primaryCapabilities" json NOT NULL,
	"constraints" json NOT NULL,
	"preferredInteractions" json NOT NULL,
	"trustConsiderations" text,
	"accessibilityFlags" json NOT NULL,
	"supportedIntentSlugs" json NOT NULL,
	"lifecycleStatus" varchar(32) DEFAULT 'active' NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"metadata" json,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_archetypes_slug_unique" UNIQUE("slug")
);
