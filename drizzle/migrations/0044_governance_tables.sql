-- Deferred Work Audit remediation, Phase 1 — provisions the 11 tables
-- server/routers/governance.ts has assumed since Phase 22 but that were
-- never created. Column set matches governance.ts's own Zod input schemas
-- exactly. All additive; nothing existing is touched.
CREATE TABLE IF NOT EXISTS gov_sources (
  id SERIAL PRIMARY KEY,
  "slug" VARCHAR(255) NOT NULL UNIQUE,
  "jurisdictionCode" VARCHAR(16) NOT NULL DEFAULT 'KE',
  "title" VARCHAR(500) NOT NULL,
  "sourceType" VARCHAR(64) NOT NULL,
  "issuingAuthority" VARCHAR(255),
  "publisher" VARCHAR(255),
  "publicationDate" VARCHAR(32),
  "effectiveDate" VARCHAR(32),
  "reviewDate" VARCHAR(32),
  "url" VARCHAR(1024),
  "documentIdentifier" VARCHAR(255),
  "reliability" VARCHAR(32) NOT NULL DEFAULT 'unverified',
  "status" VARCHAR(32) NOT NULL DEFAULT 'active',
  "language" VARCHAR(16) NOT NULL DEFAULT 'en',
  "version" VARCHAR(32),
  "notes" TEXT,
  "createdBy" INTEGER,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gov_evidence (
  id SERIAL PRIMARY KEY,
  "entityType" VARCHAR(64) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "entitySlug" VARCHAR(255),
  "factField" VARCHAR(128) NOT NULL,
  "factValue" TEXT NOT NULL,
  "sourceId" INTEGER NOT NULL REFERENCES gov_sources(id) ON DELETE CASCADE,
  "evidenceType" VARCHAR(32) NOT NULL DEFAULT 'primary',
  "confidenceScore" INTEGER NOT NULL DEFAULT 80,
  "notes" TEXT,
  "expiresAt" TIMESTAMP,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdBy" INTEGER,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS gov_evidence_entity_idx ON gov_evidence ("entityType", "entityId");

CREATE TABLE IF NOT EXISTS gov_versions (
  id SERIAL PRIMARY KEY,
  "entityType" VARCHAR(64) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "entitySlug" VARCHAR(255),
  "versionNumber" INTEGER NOT NULL,
  "status" VARCHAR(32) NOT NULL DEFAULT 'draft',
  "snapshotJson" TEXT NOT NULL,
  "changeSummary" TEXT,
  "changeReason" TEXT,
  "authorId" INTEGER,
  "approverId" INTEGER,
  "publishedAt" TIMESTAMP,
  "supersededAt" TIMESTAMP,
  "effectiveAt" TIMESTAMP,
  "scheduledFor" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS gov_versions_entity_idx ON gov_versions ("entityType", "entityId");

CREATE TABLE IF NOT EXISTS gov_verification_metadata (
  id SERIAL PRIMARY KEY,
  "entityType" VARCHAR(64) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "entitySlug" VARCHAR(255),
  "verificationStatus" VARCHAR(32) NOT NULL,
  "verificationMethod" VARCHAR(64) NOT NULL DEFAULT 'manual_review',
  "reviewFrequency" VARCHAR(32) NOT NULL DEFAULT 'quarterly',
  "nextReviewDate" TIMESTAMP,
  "confidenceLevel" VARCHAR(32) NOT NULL DEFAULT 'unknown',
  "verificationNotes" TEXT,
  "verifiedById" INTEGER,
  "verifiedByName" VARCHAR(255),
  "verificationDate" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS gov_verification_metadata_entity_idx ON gov_verification_metadata ("entityType", "entityId");

CREATE TABLE IF NOT EXISTS gov_verification_history (
  id SERIAL PRIMARY KEY,
  "entityType" VARCHAR(64) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "previousStatus" VARCHAR(32),
  "newStatus" VARCHAR(32) NOT NULL,
  "changedById" INTEGER,
  "changedByName" VARCHAR(255),
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gov_editorial_tasks (
  id SERIAL PRIMARY KEY,
  "entityType" VARCHAR(64) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "entitySlug" VARCHAR(255),
  "taskType" VARCHAR(64) NOT NULL,
  "assignedToId" INTEGER,
  "assignedToName" VARCHAR(255),
  "assignedById" INTEGER,
  "dueDate" TIMESTAMP,
  "notes" TEXT,
  "priority" VARCHAR(16) NOT NULL DEFAULT 'medium',
  "status" VARCHAR(32) NOT NULL DEFAULT 'open',
  "completedAt" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gov_audit_trail (
  id SERIAL PRIMARY KEY,
  "entityType" VARCHAR(64) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "action" VARCHAR(64) NOT NULL,
  "actorId" INTEGER,
  "actorName" VARCHAR(255),
  "actorRole" VARCHAR(64),
  "changeJson" JSON,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS gov_audit_trail_entity_idx ON gov_audit_trail ("entityType", "entityId");

CREATE TABLE IF NOT EXISTS gov_quality_scores (
  id SERIAL PRIMARY KEY,
  "entityType" VARCHAR(64) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "entitySlug" VARCHAR(255),
  "completenessScore" INTEGER NOT NULL,
  "accuracyScore" INTEGER NOT NULL,
  "consistencyScore" INTEGER NOT NULL,
  "freshnessScore" INTEGER NOT NULL,
  "evidenceCoverageScore" INTEGER NOT NULL,
  "verificationScore" INTEGER NOT NULL,
  "relationshipScore" INTEGER NOT NULL,
  "languageQualityScore" INTEGER NOT NULL,
  "accessibilityScore" INTEGER NOT NULL,
  "aiReadinessScore" INTEGER NOT NULL,
  "offlineReadinessScore" INTEGER NOT NULL,
  "overallScore" INTEGER NOT NULL,
  "minimumThreshold" INTEGER NOT NULL DEFAULT 60,
  "meetsThreshold" BOOLEAN NOT NULL,
  "scoringNotes" TEXT,
  "lastScoredAt" TIMESTAMP,
  "scoredById" INTEGER,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS gov_quality_scores_entity_idx ON gov_quality_scores ("entityType", "entityId");

CREATE TABLE IF NOT EXISTS gov_change_flags (
  id SERIAL PRIMARY KEY,
  "entityType" VARCHAR(64) NOT NULL,
  "entityId" INTEGER NOT NULL,
  "entitySlug" VARCHAR(255),
  "flagType" VARCHAR(64) NOT NULL,
  "severity" VARCHAR(16) NOT NULL DEFAULT 'warning',
  "description" TEXT NOT NULL,
  "sourceUrl" VARCHAR(1024),
  "status" VARCHAR(32) NOT NULL DEFAULT 'open',
  "resolvedById" INTEGER,
  "resolvedAt" TIMESTAMP,
  "resolutionNotes" TEXT,
  "detectedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gov_import_jobs (
  id SERIAL PRIMARY KEY,
  "jobName" VARCHAR(255) NOT NULL,
  "jurisdictionCode" VARCHAR(16) NOT NULL DEFAULT 'KE',
  "entityType" VARCHAR(64) NOT NULL,
  "importFormat" VARCHAR(32) NOT NULL,
  "sourceFileUrl" VARCHAR(1024),
  "mappingJson" JSON,
  "status" VARCHAR(32) NOT NULL DEFAULT 'pending',
  "totalRecords" INTEGER,
  "validRecords" INTEGER,
  "invalidRecords" INTEGER,
  "importedRecords" INTEGER,
  "errorLog" JSON,
  "createdById" INTEGER,
  "startedAt" TIMESTAMP,
  "completedAt" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gov_knowledge_edges (
  id SERIAL PRIMARY KEY,
  "fromEntityType" VARCHAR(64) NOT NULL,
  "fromEntityId" INTEGER NOT NULL,
  "fromEntitySlug" VARCHAR(255),
  "toEntityType" VARCHAR(64) NOT NULL,
  "toEntityId" INTEGER NOT NULL,
  "toEntitySlug" VARCHAR(255),
  "relationshipType" VARCHAR(64) NOT NULL DEFAULT 'related_to',
  "weight" INTEGER NOT NULL DEFAULT 50,
  "isDirectional" BOOLEAN NOT NULL DEFAULT TRUE,
  "notes" TEXT,
  "sourceId" INTEGER REFERENCES gov_sources(id) ON DELETE SET NULL,
  "createdById" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS gov_knowledge_edges_from_idx ON gov_knowledge_edges ("fromEntityType", "fromEntityId");
CREATE INDEX IF NOT EXISTS gov_knowledge_edges_to_idx ON gov_knowledge_edges ("toEntityType", "toEntityId");
