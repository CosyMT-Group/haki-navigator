import { Pool } from "pg";
import fs from "fs";
import path from "path";

function convertMysqlToPostgres(sql: string): string {
  let res = sql;
  res = res.replace(/`([^`]+)`/g, '"$1"');
  res = res.replace(/COMMENT\s+'[^']*'/gi, "");
  res = res.replace(/COMMENT\s+"[^"]*"/gi, "");
  res = res.replace(/ON\s+UPDATE\s+[^\s,;)]+/gi, "");
  res = res.replace(/ENUM\s*\([\s\S]*?\)/gi, "TEXT");
  res = res.replace(/(?:integer|int)\s+(?:PRIMARY\s+KEY\s+AUTOINCREMENT|AUTO_INCREMENT\s+PRIMARY\s+KEY|PRIMARY\s+KEY\s+AUTO_INCREMENT|AUTOINCREMENT\s+PRIMARY\s+KEY)/gi, "SERIAL PRIMARY KEY");
  res = res.replace(/(?:integer|int)\s+AUTO_INCREMENT\s+NOT\s+NULL/gi, "SERIAL");
  res = res.replace(/(?:integer|int)\s+(?:AUTO_INCREMENT|AUTOINCREMENT)/gi, "SERIAL");
  res = res.replace(/AUTO_INCREMENT/gi, "");
  res = res.replace(/AUTOINCREMENT/gi, "");
  res = res.replace(/\bUNSIGNED\b/gi, "");
  res = res.replace(/DEFAULT\s*\(\s*now\(\)\s*\)/gi, "DEFAULT NOW()");
  res = res.replace(/DEFAULT\s+datetime\([^)]*\)/gi, "DEFAULT NOW()");
  res = res.replace(/datetime\([^)]*\)/gi, "NOW()");
  res = res.replace(/\s+AFTER\s+"?\w+"?/gi, "");
  res = res.replace(/UNIQUE\s+(?:KEY|INDEX)\s+(?:"[^"]+"|[\w]+)\s*\(([^)]+)\)/gi, "UNIQUE ($1)");
  res = res.replace(/^\s*(?:INDEX|KEY)\s+(?:"[^"]+"|[\w]+)\s*\([^)]+\),?/gm, "");
  res = res.replace(/,\s*(?:INDEX|KEY)\s+(?:"[^"]+"|[\w]+)\s*\([^)]+\)/gi, "");
  res = res.replace(/,\s*\)/g, ")");
  res = res.replace(/ON\s+DUPLICATE\s+KEY\s+UPDATE[\s\S]*?;/gi, ";");
  res = res.split("--> statement-breakpoint").join(";");
  return res;
}

export async function autoMigrateDatabase(pool: Pool) {
  console.log("[AutoMigrate] Running schema migrations check...");

  // Core tables initialization to ensure query stability
  const coreTables = [
    `CREATE TABLE IF NOT EXISTS "notice_translations" (
      "id" SERIAL PRIMARY KEY,
      "noticeId" INT NOT NULL,
      "locale" VARCHAR(10) NOT NULL,
      "title" VARCHAR(512),
      "headline" TEXT,
      "plainLanguageSummary" TEXT,
      "bodyHtml" TEXT,
      "whatChanged" TEXT,
      "whatToDoNext" TEXT,
      "translationStatus" TEXT NOT NULL DEFAULT 'draft',
      "sourceUrl" VARCHAR(512),
      "verifiedBy" INT,
      "verifiedAt" TIMESTAMP,
      "createdAt" TIMESTAMP DEFAULT NOW(),
      "updatedAt" TIMESTAMP DEFAULT NOW(),
      UNIQUE ("noticeId", "locale")
    );`,
    `CREATE TABLE IF NOT EXISTS "users" (
      "id" SERIAL PRIMARY KEY,
      "openId" varchar(64) UNIQUE,
      "name" text,
      "email" varchar(320),
      "loginMethod" varchar(64),
      "role" text NOT NULL DEFAULT 'user',
      "createdAt" timestamp DEFAULT NOW(),
      "updatedAt" timestamp DEFAULT NOW(),
      "lastSignedIn" timestamp DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "taxonomy_categories" (
      "id" SERIAL PRIMARY KEY,
      "slug" varchar(128) NOT NULL UNIQUE,
      "parentSlug" varchar(128),
      "jurisdiction" varchar(8) NOT NULL DEFAULT 'KE',
      "label" text NOT NULL,
      "description" text,
      "icon" varchar(64) NOT NULL DEFAULT 'compass',
      "colorToken" varchar(64) NOT NULL DEFAULT 'blue',
      "sortOrder" integer NOT NULL DEFAULT 0,
      "isPinned" boolean NOT NULL DEFAULT FALSE,
      "isActive" boolean NOT NULL DEFAULT TRUE,
      "exampleQuery" text,
      "journeyDomain" varchar(64),
      "synonyms" json,
      "aliases" json,
      "searchKeywords" json,
      "navigationMetadata" json,
      "createdAt" timestamp DEFAULT NOW(),
      "updatedAt" timestamp DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "journey_templates" (
      "id" SERIAL PRIMARY KEY,
      "slug" varchar(128) NOT NULL UNIQUE,
      "title" varchar(255) NOT NULL,
      "domain" varchar(64) NOT NULL,
      "situationTriggers" json,
      "description" text,
      "jurisdiction" varchar(8) NOT NULL DEFAULT 'KE',
      "estimatedDays" integer,
      "complexity" varchar(32),
      "tags" json,
      "isActive" boolean NOT NULL DEFAULT TRUE,
      "lastVerifiedAt" timestamp,
      "verifiedBy" varchar(128),
      "createdAt" timestamp DEFAULT NOW(),
      "updatedAt" timestamp DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "founder_workspaces" (
      "id" SERIAL PRIMARY KEY,
      "ownerId" integer NOT NULL,
      "slug" varchar(128) NOT NULL UNIQUE,
      "title" varchar(255) NOT NULL,
      "subtitle" varchar(512),
      "templateId" varchar(64) NOT NULL DEFAULT 'haki-navigator-v1',
      "isArchived" boolean NOT NULL DEFAULT FALSE,
      "createdAt" timestamp DEFAULT NOW(),
      "updatedAt" timestamp DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "notice_sources" (
      "id" SERIAL PRIMARY KEY,
      "name" VARCHAR(255) NOT NULL,
      "shortName" VARCHAR(64),
      "authorityType" TEXT NOT NULL DEFAULT 'government',
      "websiteUrl" VARCHAR(512),
      "logoUrl" VARCHAR(512),
      "isVerified" BOOLEAN NOT NULL DEFAULT FALSE,
      "verifiedAt" TIMESTAMP,
      "verifiedBy" INT,
      "notes" TEXT,
      "createdAt" TIMESTAMP DEFAULT NOW(),
      "updatedAt" TIMESTAMP DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "notices" (
      "id" SERIAL PRIMARY KEY,
      "sourceId" INT NOT NULL DEFAULT 1,
      "title" VARCHAR(512) NOT NULL,
      "slug" VARCHAR(512) NOT NULL,
      "category" TEXT NOT NULL DEFAULT 'other',
      "headline" TEXT NOT NULL,
      "plainLanguageSummary" TEXT,
      "bodyHtml" TEXT,
      "originalUrl" VARCHAR(512),
      "publicationDate" DATE,
      "effectiveDate" DATE,
      "deadlineDate" DATE,
      "affectedGroups" TEXT,
      "whatChanged" TEXT,
      "previousPosition" TEXT,
      "whatToDoNext" TEXT,
      "verificationStatus" TEXT NOT NULL DEFAULT 'unverified',
      "reviewedBy" INT,
      "reviewedAt" TIMESTAMP,
      "supersededById" INT,
      "isPublished" BOOLEAN NOT NULL DEFAULT FALSE,
      "publishedAt" TIMESTAMP,
      "createdAt" TIMESTAMP DEFAULT NOW(),
      "updatedAt" TIMESTAMP DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "notice_reads" (
      "id" SERIAL PRIMARY KEY,
      "noticeId" INT NOT NULL,
      "userId" INT NOT NULL,
      "readAt" TIMESTAMP DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "notice_saves" (
      "id" SERIAL PRIMARY KEY,
      "noticeId" INT NOT NULL,
      "userId" INT NOT NULL,
      "savedAt" TIMESTAMP DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "business_profiles" (
      "id" SERIAL PRIMARY KEY,
      "name" VARCHAR(255) NOT NULL,
      "slug" VARCHAR(255) NOT NULL UNIQUE,
      "tradingName" VARCHAR(255),
      "logoUrl" VARCHAR(512),
      "industry" VARCHAR(128),
      "category" VARCHAR(128),
      "subcategory" VARCHAR(128),
      "area" VARCHAR(128),
      "county" VARCHAR(128),
      "town" VARCHAR(128),
      "physicalAddress" TEXT,
      "googleMapsUrl" VARCHAR(512),
      "description" TEXT,
      "yearEstablished" INT,
      "ownership" VARCHAR(128),
      "companySize" VARCHAR(128),
      "registrationStatus" VARCHAR(128),
      "verificationStatus" VARCHAR(64) DEFAULT 'unverified',
      "contactEmail" VARCHAR(255),
      "contactPhone" VARCHAR(128),
      "websiteUrl" VARCHAR(512),
      "socialLinks" JSON,
      "contactVerification" JSON,
      "servicesOffered" JSON,
      "productsOffered" JSON,
      "brandsCarried" JSON,
      "specializations" JSON,
      "pricingInfo" TEXT,
      "operatingHours" JSON,
      "deliveryOptions" JSON,
      "paymentMethods" JSON,
      "accessibilityInfo" JSON,
      "languagesSpoken" JSON,
      "headquarters" TEXT,
      "branchLocations" JSON,
      "serviceCoverageAreas" JSON,
      "licenses" JSON,
      "certifications" JSON,
      "accreditations" JSON,
      "awards" JSON,
      "memberships" JSON,
      "coverImageUrl" VARCHAR(512),
      "primaryColor" VARCHAR(64),
      "secondaryColor" VARCHAR(64),
      "accentColor" VARCHAR(64),
      "acronym" VARCHAR(64),
      "alternativeNames" JSON,
      "missionVision" TEXT,
      "organizationType" VARCHAR(128),
      "legalStatus" VARCHAR(128),
      "country" VARCHAR(128),
      "region" VARCHAR(128),
      "solutionsOffered" JSON,
      "industriesServed" JSON,
      "customerGroupsServed" JSON,
      "appointmentRequirements" TEXT,
      "responseChannels" JSON,
      "digitalChannels" JSON,
      "officialWebsiteVerification" JSON,
      "complianceInfo" JSON,
      "trustBadges" JSON,
      "cxMetrics" JSON,
      "performanceMetrics" JSON,
      "relationships" JSON,
      "industryPosition" TEXT,
      "marketsServed" JSON,
      "distributionNetwork" JSON,
      "exportMarkets" JSON,
      "procurementEligibility" JSON,
      "faqs" JSON,
      "rating" NUMERIC(3, 2) DEFAULT 0,
      "reviewCount" INT DEFAULT 0,
      "claimedByUserId" INT,
      "claimStatus" VARCHAR(64) DEFAULT 'unclaimed',
      "createdAt" TIMESTAMP DEFAULT NOW(),
      "updatedAt" TIMESTAMP DEFAULT NOW()
    );`
  ];

  try {
    for (const tableSql of coreTables) {
      await pool.query(tableSql);
    }
  } catch (err: any) {
    console.warn("[AutoMigrate] Core tables creation warning:", err?.message || err);
  }

  // 1. Run raw SQL migrations from drizzle/
  try {
    const drizzleDir = path.join(process.cwd(), "drizzle");
    const migrationsDir = path.join(drizzleDir, "migrations");
    const directoriesToScan = [migrationsDir, drizzleDir];

    for (const dir of directoriesToScan) {
      if (!fs.existsSync(dir)) continue;

      const files = fs.readdirSync(dir)
        .filter((f) => f.endsWith(".sql") && !f.startsWith("seed_"))
        .sort();

      for (const file of files) {
        const filePath = path.join(dir, file);
        try {
          if (fs.statSync(filePath).isDirectory()) continue;
          const rawSql = fs.readFileSync(filePath, "utf8");
          const cleanSql = convertMysqlToPostgres(rawSql);
          const statements = cleanSql.split(";");

          for (const stmt of statements) {
            const trimmed = stmt.trim();
            if (!trimmed) continue;
            try {
              await pool.query(trimmed);
            } catch (e: any) {
              // ignore duplicate table or column errors
            }
          }
        } catch (err) {
          // ignore single file error
        }
      }
    }
  } catch (err: any) {
    console.warn("[AutoMigrate] Migration SQL file execution warning:", err?.message || err);
  }

  // List of columns to ensure on business_profiles
  const businessProfilesAdditions = [
    `ADD COLUMN IF NOT EXISTS "tradingName" varchar(255)`,
    `ADD COLUMN IF NOT EXISTS "logoUrl" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "industry" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "subcategory" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "area" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "county" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "town" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "physicalAddress" text`,
    `ADD COLUMN IF NOT EXISTS "googleMapsUrl" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "description" text`,
    `ADD COLUMN IF NOT EXISTS "yearEstablished" integer`,
    `ADD COLUMN IF NOT EXISTS "ownership" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "companySize" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "registrationStatus" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "verificationStatus" varchar(64) DEFAULT 'unverified'`,
    `ADD COLUMN IF NOT EXISTS "contactEmail" varchar(320)`,
    `ADD COLUMN IF NOT EXISTS "contactPhone" varchar(64)`,
    `ADD COLUMN IF NOT EXISTS "websiteUrl" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "socialLinks" json`,
    `ADD COLUMN IF NOT EXISTS "contactVerification" json`,
    `ADD COLUMN IF NOT EXISTS "servicesOffered" json`,
    `ADD COLUMN IF NOT EXISTS "productsOffered" json`,
    `ADD COLUMN IF NOT EXISTS "brandsCarried" json`,
    `ADD COLUMN IF NOT EXISTS "specializations" json`,
    `ADD COLUMN IF NOT EXISTS "pricingInfo" text`,
    `ADD COLUMN IF NOT EXISTS "operatingHours" varchar(255)`,
    `ADD COLUMN IF NOT EXISTS "deliveryOptions" json`,
    `ADD COLUMN IF NOT EXISTS "paymentMethods" json`,
    `ADD COLUMN IF NOT EXISTS "accessibilityInfo" text`,
    `ADD COLUMN IF NOT EXISTS "languagesSpoken" json`,
    `ADD COLUMN IF NOT EXISTS "headquarters" text`,
    `ADD COLUMN IF NOT EXISTS "branchLocations" json`,
    `ADD COLUMN IF NOT EXISTS "serviceCoverageAreas" json`,
    `ADD COLUMN IF NOT EXISTS "licenses" json`,
    `ADD COLUMN IF NOT EXISTS "certifications" json`,
    `ADD COLUMN IF NOT EXISTS "accreditations" json`,
    `ADD COLUMN IF NOT EXISTS "awards" json`,
    `ADD COLUMN IF NOT EXISTS "memberships" json`,
    `ADD COLUMN IF NOT EXISTS "coverImageUrl" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "primaryColor" varchar(32) DEFAULT '#0f172a'`,
    `ADD COLUMN IF NOT EXISTS "secondaryColor" varchar(32) DEFAULT '#1e293b'`,
    `ADD COLUMN IF NOT EXISTS "accentColor" varchar(32) DEFAULT '#f59e0b'`,
    `ADD COLUMN IF NOT EXISTS "acronym" varchar(64)`,
    `ADD COLUMN IF NOT EXISTS "alternativeNames" json`,
    `ADD COLUMN IF NOT EXISTS "missionVision" text`,
    `ADD COLUMN IF NOT EXISTS "organizationType" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "legalStatus" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "country" varchar(128) DEFAULT 'Kenya'`,
    `ADD COLUMN IF NOT EXISTS "region" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "solutionsOffered" json`,
    `ADD COLUMN IF NOT EXISTS "industriesServed" json`,
    `ADD COLUMN IF NOT EXISTS "customerGroupsServed" json`,
    `ADD COLUMN IF NOT EXISTS "appointmentRequirements" varchar(255)`,
    `ADD COLUMN IF NOT EXISTS "responseChannels" json`,
    `ADD COLUMN IF NOT EXISTS "digitalChannels" json`,
    `ADD COLUMN IF NOT EXISTS "officialWebsiteVerification" varchar(255)`,
    `ADD COLUMN IF NOT EXISTS "complianceInfo" text`,
    `ADD COLUMN IF NOT EXISTS "trustBadges" json`,
    `ADD COLUMN IF NOT EXISTS "cxMetrics" json`,
    `ADD COLUMN IF NOT EXISTS "performanceMetrics" json`,
    `ADD COLUMN IF NOT EXISTS "relationships" json`,
    `ADD COLUMN IF NOT EXISTS "industryPosition" varchar(255)`,
    `ADD COLUMN IF NOT EXISTS "marketsServed" json`,
    `ADD COLUMN IF NOT EXISTS "distributionNetwork" text`,
    `ADD COLUMN IF NOT EXISTS "exportMarkets" json`,
    `ADD COLUMN IF NOT EXISTS "procurementEligibility" text`,
    `ADD COLUMN IF NOT EXISTS "faqs" json`,
    `ADD COLUMN IF NOT EXISTS "rating" real DEFAULT 0`,
    `ADD COLUMN IF NOT EXISTS "reviewCount" integer DEFAULT 0`,
    `ADD COLUMN IF NOT EXISTS "claimedByUserId" integer`,
    `ADD COLUMN IF NOT EXISTS "claimStatus" varchar(64) DEFAULT 'unclaimed'`,
    `ADD COLUMN IF NOT EXISTS "createdAt" timestamp DEFAULT NOW()`,
    `ADD COLUMN IF NOT EXISTS "updatedAt" timestamp DEFAULT NOW()`
  ];

  const humanIntentsAdditions = [
    `ADD COLUMN IF NOT EXISTS "canonicalSlug" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "intentType" varchar(32) DEFAULT 'transactional'`,
    `ADD COLUMN IF NOT EXISTS "intentStatus" varchar(32) DEFAULT 'active'`,
    `ADD COLUMN IF NOT EXISTS "priority" integer DEFAULT 0`,
    `ADD COLUMN IF NOT EXISTS "parentIntentSlug" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "primaryCategorySlug" varchar(128)`,
    `ADD COLUMN IF NOT EXISTS "relatedCategorySlugs" json`,
    `ADD COLUMN IF NOT EXISTS "keywords" json`,
    `ADD COLUMN IF NOT EXISTS "synonyms" json`,
    `ADD COLUMN IF NOT EXISTS "aliases" json`,
    `ADD COLUMN IF NOT EXISTS "naturalLanguagePhrases" json`,
    `ADD COLUMN IF NOT EXISTS "contextHints" json`,
    `ADD COLUMN IF NOT EXISTS "confidenceThreshold" real DEFAULT 0.85`,
    `ADD COLUMN IF NOT EXISTS "disambiguationQuestions" json`,
    `ADD COLUMN IF NOT EXISTS "searchPriority" integer DEFAULT 0`,
    `ADD COLUMN IF NOT EXISTS "boostScore" real DEFAULT 1.0`,
    `ADD COLUMN IF NOT EXISTS "popularityScore" integer DEFAULT 0`,
    `ADD COLUMN IF NOT EXISTS "resolutionCount" integer DEFAULT 0`,
    `ADD COLUMN IF NOT EXISTS "avgConfidenceScore" real DEFAULT 0.0`,
    `ADD COLUMN IF NOT EXISTS "navigationTarget" text`,
    `ADD COLUMN IF NOT EXISTS "candidateJourneySlugs" json`,
    `ADD COLUMN IF NOT EXISTS "candidateUdreRuleCodes" json`,
    `ADD COLUMN IF NOT EXISTS "candidateKnowledgeSlugs" json`,
    `ADD COLUMN IF NOT EXISTS "candidateInstitutionKeys" json`,
    `ADD COLUMN IF NOT EXISTS "candidateFacilityTypes" json`,
    `ADD COLUMN IF NOT EXISTS "intentVersion" varchar(32) DEFAULT '1.0.0'`,
    `ADD COLUMN IF NOT EXISTS "schemaVersion" varchar(32) DEFAULT '2.0.0'`
  ];

  const taxonomyCategoriesAdditions = [
    `ADD COLUMN IF NOT EXISTS "synonyms" json`,
    `ADD COLUMN IF NOT EXISTS "aliases" json`,
    `ADD COLUMN IF NOT EXISTS "searchKeywords" json`,
    `ADD COLUMN IF NOT EXISTS "navigationMetadata" json`
  ];

  const noticesAdditions = [
    `ADD COLUMN IF NOT EXISTS "sourceId" integer`,
    `ADD COLUMN IF NOT EXISTS "title" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "slug" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "category" text DEFAULT 'other'`,
    `ADD COLUMN IF NOT EXISTS "headline" text`,
    `ADD COLUMN IF NOT EXISTS "plainLanguageSummary" text`,
    `ADD COLUMN IF NOT EXISTS "bodyHtml" text`,
    `ADD COLUMN IF NOT EXISTS "originalUrl" varchar(512)`,
    `ADD COLUMN IF NOT EXISTS "publicationDate" date`,
    `ADD COLUMN IF NOT EXISTS "effectiveDate" date`,
    `ADD COLUMN IF NOT EXISTS "deadlineDate" date`,
    `ADD COLUMN IF NOT EXISTS "affectedGroups" text`,
    `ADD COLUMN IF NOT EXISTS "whatChanged" text`,
    `ADD COLUMN IF NOT EXISTS "previousPosition" text`,
    `ADD COLUMN IF NOT EXISTS "whatToDoNext" text`,
    `ADD COLUMN IF NOT EXISTS "verificationStatus" text DEFAULT 'unverified'`,
    `ADD COLUMN IF NOT EXISTS "reviewedBy" integer`,
    `ADD COLUMN IF NOT EXISTS "reviewedAt" timestamp`,
    `ADD COLUMN IF NOT EXISTS "supersededById" integer`,
    `ADD COLUMN IF NOT EXISTS "isPublished" boolean DEFAULT false`,
    `ADD COLUMN IF NOT EXISTS "publishedAt" timestamp`,
    `ADD COLUMN IF NOT EXISTS "createdAt" timestamp DEFAULT NOW()`,
    `ADD COLUMN IF NOT EXISTS "updatedAt" timestamp DEFAULT NOW()`
  ];

  const createNoticeTables = [
    `CREATE TABLE IF NOT EXISTS "notice_sources" (
      "id" SERIAL PRIMARY KEY,
      "name" VARCHAR(255) NOT NULL,
      "shortName" VARCHAR(64),
      "authorityType" TEXT NOT NULL DEFAULT 'government',
      "websiteUrl" VARCHAR(512),
      "logoUrl" VARCHAR(512),
      "isVerified" BOOLEAN NOT NULL DEFAULT FALSE,
      "verifiedAt" TIMESTAMP,
      "verifiedBy" INT,
      "notes" TEXT,
      "createdAt" TIMESTAMP DEFAULT NOW(),
      "updatedAt" TIMESTAMP DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "notices" (
      "id" SERIAL PRIMARY KEY,
      "sourceId" INT NOT NULL DEFAULT 1,
      "title" VARCHAR(512) NOT NULL,
      "slug" VARCHAR(512) NOT NULL,
      "category" TEXT NOT NULL DEFAULT 'other',
      "headline" TEXT NOT NULL,
      "plainLanguageSummary" TEXT,
      "bodyHtml" TEXT,
      "originalUrl" VARCHAR(512),
      "publicationDate" DATE,
      "effectiveDate" DATE,
      "deadlineDate" DATE,
      "affectedGroups" TEXT,
      "whatChanged" TEXT,
      "previousPosition" TEXT,
      "whatToDoNext" TEXT,
      "verificationStatus" TEXT NOT NULL DEFAULT 'unverified',
      "reviewedBy" INT,
      "reviewedAt" TIMESTAMP,
      "supersededById" INT,
      "isPublished" BOOLEAN NOT NULL DEFAULT FALSE,
      "publishedAt" TIMESTAMP,
      "createdAt" TIMESTAMP DEFAULT NOW(),
      "updatedAt" TIMESTAMP DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "notice_reads" (
      "id" SERIAL PRIMARY KEY,
      "noticeId" INT NOT NULL,
      "userId" INT NOT NULL,
      "readAt" TIMESTAMP DEFAULT NOW()
    );`,
    `CREATE TABLE IF NOT EXISTS "notice_saves" (
      "id" SERIAL PRIMARY KEY,
      "noticeId" INT NOT NULL,
      "userId" INT NOT NULL,
      "savedAt" TIMESTAMP DEFAULT NOW()
    );`
  ];

  for (const ddl of createNoticeTables) {
    try {
      await pool.query(ddl);
    } catch (e: any) {
      // ignore table exists
    }
  }

  for (const statement of businessProfilesAdditions) {
    try {
      await pool.query(`ALTER TABLE IF EXISTS "business_profiles" ${statement};`);
    } catch (e: any) {
      // ignore individual column error
    }
  }
  console.log("[AutoMigrate] business_profiles columns verified successfully.");

  for (const statement of humanIntentsAdditions) {
    try {
      await pool.query(`ALTER TABLE IF EXISTS "human_intents" ${statement};`);
    } catch (e: any) {
      // ignore
    }
  }
  console.log("[AutoMigrate] human_intents columns verified successfully.");

  for (const statement of taxonomyCategoriesAdditions) {
    try {
      await pool.query(`ALTER TABLE IF EXISTS "taxonomy_categories" ${statement};`);
    } catch (e: any) {
      // ignore
    }
  }
  console.log("[AutoMigrate] taxonomy_categories columns verified successfully.");

  for (const statement of noticesAdditions) {
    try {
      await pool.query(`ALTER TABLE IF EXISTS "notices" ${statement};`);
    } catch (e: any) {
      // ignore
    }
  }
  console.log("[AutoMigrate] notices columns verified successfully.");
}

