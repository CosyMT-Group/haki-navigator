-- Canonical civic poll/survey persistence. All demo rows must set "isDemo"=TRUE and remain clearly labelled in the UI.
CREATE TABLE IF NOT EXISTS civic_polls (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(512) NOT NULL UNIQUE,
  title VARCHAR(512) NOT NULL,
  "organizationName" VARCHAR(255) NOT NULL,
  "organizationType" VARCHAR(64) NOT NULL DEFAULT 'other',
  "isIssuerVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  "logoUrl" VARCHAR(512),
  "whyItMatters" TEXT NOT NULL,
  "essentialBackground" TEXT NOT NULL,
  "policyComparison" JSON,
  "estimatedTimeSeconds" INT NOT NULL DEFAULT 30,
  "closingDate" TIMESTAMP,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Africa/Nairobi',
  "totalResponses" INT NOT NULL DEFAULT 0,
  category VARCHAR(128) NOT NULL,
  jurisdiction VARCHAR(64) NOT NULL DEFAULT 'national',
  county VARCHAR(128),
  "pollType" VARCHAR(64) NOT NULL DEFAULT 'single_choice',
  question TEXT NOT NULL,
  "optionsJson" JSON,
  "scenariosJson" JSON,
  "budgetCategoriesJson" JSON,
  "influenceReasonsJson" JSON,
  "relatedConsultationSlug" VARCHAR(512),
  "relatedJourneySlug" VARCHAR(512),
  "relatedLawUrl" VARCHAR(512),
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  "isDemo" BOOLEAN NOT NULL DEFAULT FALSE,
  "sourceUrl" VARCHAR(512),
  "verificationStatus" VARCHAR(32) NOT NULL DEFAULT 'unverified',
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL,
  "updatedAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS civic_poll_responses (
  id SERIAL PRIMARY KEY,
  "pollId" INT NOT NULL,
  "respondentId" INT,
  "sessionToken" VARCHAR(128),
  "voteId" VARCHAR(128) NOT NULL,
  "selectedReasonsJson" JSON,
  comment TEXT,
  county VARCHAR(128),
  "enableNotifications" BOOLEAN NOT NULL DEFAULT FALSE,
  "consentGiven" BOOLEAN NOT NULL DEFAULT FALSE,
  "isAnonymous" BOOLEAN NOT NULL DEFAULT TRUE,
  "verificationId" INT,
  "identityHash" VARCHAR(128),
  "ipHash" VARCHAR(64),
  "submittedAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS civic_poll_receipts (
  id SERIAL PRIMARY KEY,
  "responseId" INT NOT NULL UNIQUE,
  "receiptCode" VARCHAR(64) NOT NULL UNIQUE,
  "issuedAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS civic_poll_aggregates (
  id SERIAL PRIMARY KEY,
  "pollId" INT NOT NULL,
  "totalResponses" INT NOT NULL DEFAULT 0,
  "distributionJson" JSON NOT NULL,
  "topDriversJson" JSON NOT NULL,
  "regionalBreakdownJson" JSON NOT NULL,
  "aiThemesJson" JSON,
  "minimumAggregationThreshold" INT NOT NULL DEFAULT 10,
  "methodologyNotes" TEXT,
  "isPublished" BOOLEAN NOT NULL DEFAULT FALSE,
  "publishedAt" TIMESTAMP,
  "publishedBy" INT,
  "generatedAt" TIMESTAMP DEFAULT NOW() NOT NULL,
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS civic_poll_notification_subscriptions (
  id SERIAL PRIMARY KEY,
  "pollId" INT NOT NULL,
  "userId" INT,
  "sessionToken" VARCHAR(128),
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS civic_poll_responses_poll_idx ON civic_poll_responses ("pollId");
CREATE INDEX IF NOT EXISTS civic_poll_responses_county_idx ON civic_poll_responses ("pollId", county);
CREATE INDEX IF NOT EXISTS civic_poll_aggregates_poll_idx ON civic_poll_aggregates ("pollId", "isPublished");
CREATE INDEX IF NOT EXISTS civic_poll_subscriptions_poll_idx ON civic_poll_notification_subscriptions ("pollId");
