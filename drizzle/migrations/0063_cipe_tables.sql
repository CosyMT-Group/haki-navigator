-- CIPE (Civic Intelligence & Participation Engine) persistence layer.
--
-- Live audit found these 4 tables were fully defined in drizzle/schema.ts
-- but NEVER migrated to production (confirmed: information_schema.tables
-- shows zero cipe_* tables exist). Every server/routers/cipe.ts write
-- (submitMemorandum, postDiscussionItem, requestIdentityOtp/confirmIdentityOtp)
-- was therefore silently falling through its catch block to an in-memory
-- SEED_* object -- a fabricated "success" that resets on every server
-- restart and was never real data. This creates the real tables so those
-- writes actually persist, exactly as the application code already
-- assumed they would.
CREATE TABLE IF NOT EXISTS cipe_discussions (
  id serial PRIMARY KEY,
  "consultationId" integer NOT NULL,
  "userId" integer,
  "authorName" varchar(255) NOT NULL,
  "authorRole" varchar(64) NOT NULL DEFAULT 'citizen',
  "questionOrComment" text NOT NULL,
  category varchar(64) NOT NULL DEFAULT 'clarification',
  "officialResponse" text,
  "respondedAt" timestamp,
  "respondedBy" varchar(255),
  upvotes integer NOT NULL DEFAULT 0,
  "isPinned" boolean NOT NULL DEFAULT false,
  "createdAt" timestamp DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cipe_discussions_consultation_idx ON cipe_discussions("consultationId");

CREATE TABLE IF NOT EXISTS cipe_memoranda (
  id serial PRIMARY KEY,
  "consultationId" integer NOT NULL,
  "submitterName" varchar(255) NOT NULL,
  "organizationName" varchar(255),
  "submitterType" varchar(64) NOT NULL DEFAULT 'individual',
  title varchar(512) NOT NULL,
  "executiveSummary" text NOT NULL,
  "fullText" text,
  "documentUrl" varchar(512),
  "keyRecommendations" json,
  status varchar(64) NOT NULL DEFAULT 'submitted',
  "submittedAt" timestamp DEFAULT now(),
  "verificationId" integer,
  "identityHash" varchar(128),
  "isIdentityVerified" boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS cipe_memoranda_consultation_idx ON cipe_memoranda("consultationId");

CREATE TABLE IF NOT EXISTS cipe_identity_verifications (
  id serial PRIMARY KEY,
  "userId" integer,
  "sessionToken" varchar(128),
  "nationalIdHash" varchar(128) NOT NULL,
  "idNumberHash" varchar(128),
  "maskedNationalId" varchar(32) NOT NULL,
  "phoneHash" varchar(128) NOT NULL,
  "phoneNumberHash" varchar(128),
  "maskedPhone" varchar(32) NOT NULL,
  "fullName" varchar(255),
  "isVerified" boolean NOT NULL DEFAULT false,
  "otpCode" varchar(12) NOT NULL,
  "otpExpiresAt" timestamp NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  "verificationToken" varchar(128) UNIQUE,
  "verifiedAt" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cipe_analytics_daily (
  id serial PRIMARY KEY,
  "consultationId" integer NOT NULL,
  date varchar(32) NOT NULL,
  "viewsCount" integer NOT NULL DEFAULT 0,
  "readingCompletionCount" integer NOT NULL DEFAULT 0,
  "askHakiQuestionsCount" integer NOT NULL DEFAULT 0,
  "responsesCount" integer NOT NULL DEFAULT 0,
  "memorandaCount" integer NOT NULL DEFAULT 0,
  "countyDistributionJson" json,
  "topConcernThemesJson" json,
  "topSupportThemesJson" json
);
CREATE INDEX IF NOT EXISTS cipe_analytics_daily_consultation_idx ON cipe_analytics_daily("consultationId");
