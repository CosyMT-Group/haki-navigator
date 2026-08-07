CREATE TABLE IF NOT EXISTS cipe_memoranda (
  id SERIAL PRIMARY KEY,
  "consultationId" INT NOT NULL,
  "submitterName" VARCHAR(255) NOT NULL,
  "organizationName" VARCHAR(255),
  "submitterType" VARCHAR(64) NOT NULL DEFAULT 'individual',
  title VARCHAR(512) NOT NULL,
  "executiveSummary" TEXT NOT NULL,
  "fullText" TEXT,
  "documentUrl" VARCHAR(512),
  "keyRecommendations" JSON,
  status VARCHAR(64) NOT NULL DEFAULT 'submitted',
  "submittedAt" TIMESTAMP DEFAULT NOW(),
  "verificationId" INT,
  "identityHash" VARCHAR(128),
  "isIdentityVerified" BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS cipe_analytics_daily (
  id SERIAL PRIMARY KEY,
  "consultationId" INT NOT NULL,
  date VARCHAR(32) NOT NULL,
  "viewsCount" INT NOT NULL DEFAULT 0,
  "readingCompletionCount" INT NOT NULL DEFAULT 0,
  "askHakiQuestionsCount" INT NOT NULL DEFAULT 0,
  "responsesCount" INT NOT NULL DEFAULT 0,
  "memorandaCount" INT NOT NULL DEFAULT 0,
  "countyDistributionJson" JSON,
  "topConcernThemesJson" JSON,
  "topSupportThemesJson" JSON
);

CREATE INDEX IF NOT EXISTS cipe_memoranda_consultation_idx ON cipe_memoranda ("consultationId");
CREATE INDEX IF NOT EXISTS cipe_analytics_daily_consultation_idx ON cipe_analytics_daily ("consultationId", date);
