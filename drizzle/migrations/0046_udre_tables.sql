-- Deferred Work Audit remediation, Phase 2 — provisions the 11 tables
-- server/routers/udre.ts has assumed since Phase 24 but that were never
-- created (the router was also calling driver methods that don't exist on
-- this app's real Postgres client, so every call silently no-opped).
-- Column set matches udre.ts's own SQL and shared/udre.ts's exported types.
CREATE TABLE IF NOT EXISTS udre_decisions (
  id SERIAL PRIMARY KEY,
  "slug" VARCHAR(255) NOT NULL UNIQUE,
  "name" VARCHAR(255) NOT NULL,
  "description" TEXT,
  "category" VARCHAR(32) NOT NULL,
  "jurisdictionCode" VARCHAR(16) NOT NULL DEFAULT 'KE',
  "priority" INTEGER NOT NULL DEFAULT 50,
  "status" VARCHAR(16) NOT NULL DEFAULT 'draft',
  "applicableLaws" JSON,
  "applicableWorkflows" JSON,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS udre_rules (
  id SERIAL PRIMARY KEY,
  "decisionId" INTEGER NOT NULL REFERENCES udre_decisions(id) ON DELETE CASCADE,
  "slug" VARCHAR(255) NOT NULL UNIQUE,
  "name" VARCHAR(255) NOT NULL,
  "purpose" TEXT,
  "decisionType" VARCHAR(32) NOT NULL DEFAULT 'boolean',
  "priority" INTEGER NOT NULL DEFAULT 50,
  "explanation" TEXT,
  "explanationSw" TEXT,
  "exceptionConditions" JSON,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS udre_rules_decision_idx ON udre_rules ("decisionId");

CREATE TABLE IF NOT EXISTS udre_condition_groups (
  id SERIAL PRIMARY KEY,
  "ruleId" INTEGER NOT NULL REFERENCES udre_rules(id) ON DELETE CASCADE,
  "logicalOperator" VARCHAR(8) NOT NULL DEFAULT 'AND',
  "groupOrder" INTEGER NOT NULL DEFAULT 0,
  "parentGroupId" INTEGER REFERENCES udre_condition_groups(id) ON DELETE CASCADE,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS udre_condition_groups_rule_idx ON udre_condition_groups ("ruleId");

CREATE TABLE IF NOT EXISTS udre_conditions (
  id SERIAL PRIMARY KEY,
  "groupId" INTEGER NOT NULL REFERENCES udre_condition_groups(id) ON DELETE CASCADE,
  "inputSlug" VARCHAR(128) NOT NULL,
  "operator" VARCHAR(32) NOT NULL,
  "value" TEXT,
  "valueType" VARCHAR(16) NOT NULL DEFAULT 'literal',
  "explanation" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS udre_conditions_group_idx ON udre_conditions ("groupId");

CREATE TABLE IF NOT EXISTS udre_actions (
  id SERIAL PRIMARY KEY,
  "ruleId" INTEGER NOT NULL REFERENCES udre_rules(id) ON DELETE CASCADE,
  "actionType" VARCHAR(32) NOT NULL,
  "actionOrder" INTEGER NOT NULL DEFAULT 0,
  "parameters" JSON,
  "outputVariable" VARCHAR(128),
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS udre_actions_rule_idx ON udre_actions ("ruleId");

CREATE TABLE IF NOT EXISTS udre_executions (
  id SERIAL PRIMARY KEY,
  "sessionHash" VARCHAR(255),
  "decisionSlug" VARCHAR(255) NOT NULL,
  "inputSnapshot" JSON,
  "rulesEvaluated" JSON,
  "conditionsEvaluated" JSON,
  "actionsTriggered" JSON,
  "outputSummary" JSON,
  "explanation" TEXT,
  "alternativePaths" JSON,
  "confidenceScore" INTEGER,
  "executionTimeMs" INTEGER,
  "fromCache" BOOLEAN NOT NULL DEFAULT FALSE,
  "offlineExecution" BOOLEAN NOT NULL DEFAULT FALSE,
  "jurisdictionCode" VARCHAR(16) NOT NULL DEFAULT 'KE',
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS udre_executions_decision_idx ON udre_executions ("decisionSlug");
CREATE INDEX IF NOT EXISTS udre_executions_created_idx ON udre_executions ("createdAt");

CREATE TABLE IF NOT EXISTS udre_emergency_rules (
  id SERIAL PRIMARY KEY,
  "emergencyType" VARCHAR(32) NOT NULL,
  "jurisdictionCode" VARCHAR(16) NOT NULL DEFAULT 'KE',
  "priority" INTEGER NOT NULL DEFAULT 50,
  "immediateActions" JSON,
  "primaryContacts" JSON,
  "nearestFacilityType" VARCHAR(64),
  "alternativeFacilityType" VARCHAR(64),
  "escalationPath" JSON,
  "safetyProtocol" JSON,
  "evidenceGuidance" JSON,
  "recoveryWorkflowSlug" VARCHAR(255),
  "caseTrackingEnabled" BOOLEAN NOT NULL DEFAULT FALSE,
  "offlineAvailable" BOOLEAN NOT NULL DEFAULT TRUE,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS udre_emergency_rules_type_idx ON udre_emergency_rules ("emergencyType", "jurisdictionCode");

CREATE TABLE IF NOT EXISTS udre_journey_plans (
  id SERIAL PRIMARY KEY,
  "slug" VARCHAR(255) NOT NULL UNIQUE,
  "name" VARCHAR(255) NOT NULL,
  "description" TEXT,
  "triggerDecisionSlug" VARCHAR(255),
  "jurisdictionCode" VARCHAR(16) NOT NULL DEFAULT 'KE',
  "domainSlug" VARCHAR(128),
  "targetPersonaType" VARCHAR(32),
  "estimatedDurationDays" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS udre_journey_steps (
  id SERIAL PRIMARY KEY,
  "journeyPlanId" INTEGER NOT NULL REFERENCES udre_journey_plans(id) ON DELETE CASCADE,
  "stepOrder" INTEGER NOT NULL,
  "stepType" VARCHAR(32) NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "description" TEXT,
  "decisionSlug" VARCHAR(255),
  "workflowSlug" VARCHAR(255),
  "isOptional" BOOLEAN NOT NULL DEFAULT FALSE,
  "branchCondition" JSON,
  "onCompleteDecision" VARCHAR(255),
  "onBlockDecision" VARCHAR(255),
  "estimatedDurationDays" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS udre_journey_steps_plan_idx ON udre_journey_steps ("journeyPlanId");

CREATE TABLE IF NOT EXISTS udre_inputs (
  id SERIAL PRIMARY KEY,
  "name" VARCHAR(128) NOT NULL,
  "inputType" VARCHAR(32) NOT NULL,
  "dataType" VARCHAR(16),
  "description" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS udre_conflict_log (
  id SERIAL PRIMARY KEY,
  "conflictType" VARCHAR(32) NOT NULL,
  "ruleSlugA" VARCHAR(255) NOT NULL,
  "ruleSlugB" VARCHAR(255),
  "description" TEXT,
  "severity" VARCHAR(16) NOT NULL DEFAULT 'info',
  "detectedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "resolvedAt" TIMESTAMP,
  "resolvedById" INTEGER
);
