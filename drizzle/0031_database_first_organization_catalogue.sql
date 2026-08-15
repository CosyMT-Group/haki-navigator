-- Database-first Phase 4 remediation. This migration is additive and idempotent.
-- It intentionally does not modify or repair the legacy Drizzle snapshot ledger.

ALTER TABLE "business_service_offerings"
  ADD COLUMN IF NOT EXISTS "offeringType" varchar(32) NOT NULL DEFAULT 'service';
ALTER TABLE "business_service_offerings"
  ADD COLUMN IF NOT EXISTS "category" varchar(128);
ALTER TABLE "business_service_offerings"
  ADD COLUMN IF NOT EXISTS "requirements" json;
ALTER TABLE "business_service_offerings"
  ADD COLUMN IF NOT EXISTS "availability" varchar(128);
ALTER TABLE "business_service_offerings"
  ADD COLUMN IF NOT EXISTS "locationAvailability" varchar(255);
ALTER TABLE "business_service_offerings"
  ADD COLUMN IF NOT EXISTS "relatedDocuments" json;
ALTER TABLE "business_service_offerings"
  ADD COLUMN IF NOT EXISTS "relatedRegulations" json;

CREATE TABLE IF NOT EXISTS "business_locations" (
  "id" serial PRIMARY KEY,
  "businessProfileId" integer NOT NULL,
  "locationName" varchar(255) NOT NULL,
  "locationType" varchar(64) NOT NULL DEFAULT 'Branch',
  "address" text,
  "town" varchar(128),
  "county" varchar(128),
  "country" varchar(128) NOT NULL DEFAULT 'Kenya',
  "phone" varchar(64),
  "email" varchar(320),
  "openingHours" varchar(255),
  "latitude" numeric(10,7),
  "longitude" numeric(10,7),
  "availableServices" json,
  "accessibilityFeatures" json,
  "sourceUrl" varchar(512),
  "verificationStatus" varchar(32) NOT NULL DEFAULT 'unverified',
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS "business_locations_profile_name_address_uq"
  ON "business_locations" ("businessProfileId", "locationName", (COALESCE("address", '')));

CREATE TABLE IF NOT EXISTS "business_documents" (
  "id" serial PRIMARY KEY,
  "businessProfileId" integer NOT NULL,
  "title" varchar(255) NOT NULL,
  "documentType" varchar(64) NOT NULL DEFAULT 'document',
  "summary" text,
  "documentUrl" varchar(512),
  "sourceUrl" varchar(512),
  "versionLabel" varchar(64),
  "verificationStatus" varchar(32) NOT NULL DEFAULT 'unverified',
  "isPublished" boolean NOT NULL DEFAULT false,
  "publishedAt" timestamp,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "business_media" (
  "id" serial PRIMARY KEY,
  "businessProfileId" integer NOT NULL,
  "mediaType" varchar(32) NOT NULL,
  "title" varchar(255) NOT NULL,
  "caption" text,
  "mediaUrl" varchar(512) NOT NULL,
  "thumbnailUrl" varchar(512),
  "actionUrl" varchar(512),
  "sourceUrl" varchar(512),
  "verificationStatus" varchar(32) NOT NULL DEFAULT 'unverified',
  "isFeatured" boolean NOT NULL DEFAULT false,
  "isPublished" boolean NOT NULL DEFAULT false,
  "publishedAt" timestamp,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "business_content_provenance" (
  "id" serial PRIMARY KEY,
  "businessProfileId" integer NOT NULL,
  "contentType" varchar(64) NOT NULL,
  "contentId" integer,
  "sourceName" varchar(255) NOT NULL,
  "sourceUrl" varchar(512) NOT NULL,
  "sourcePublishedAt" timestamp,
  "verificationStatus" varchar(32) NOT NULL DEFAULT 'unverified',
  "verifiedAt" timestamp,
  "notes" text,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "business_inquiries" (
  "id" serial PRIMARY KEY,
  "businessProfileId" integer NOT NULL,
  "senderName" varchar(255) NOT NULL,
  "senderEmail" varchar(320) NOT NULL,
  "senderPhone" varchar(64),
  "subject" varchar(255),
  "message" text NOT NULL,
  "status" text NOT NULL DEFAULT 'unread',
  "createdAt" timestamp DEFAULT now()
);
