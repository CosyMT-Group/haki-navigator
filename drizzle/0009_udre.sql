-- ============================================================
-- Migration 0009: Universal Decision & Rules Engine (UDRE)
-- Phase 24: Haki Navigator
-- ============================================================
-- DESIGN PRINCIPLE: Application code contains ZERO business logic.
-- All decisions originate from reusable, declarative, versioned rules.
-- AI explains outcomes. Rules determine them.
-- ============================================================

-- ── Stage 1: Decision Model ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_decisions (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  slug                  TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  description           TEXT,
  category              TEXT NOT NULL, -- 'eligibility'|'routing'|'document'|'fee'|'timeline'|'emergency'|'notification'|'recommendation'|'journey'|'escalation'
  jurisdictionCode      TEXT NOT NULL DEFAULT 'KE',
  priority              INTEGER NOT NULL DEFAULT 50,  -- 1 (highest) to 100 (lowest)
  version               TEXT NOT NULL DEFAULT '1.0.0',
  status                TEXT NOT NULL DEFAULT 'draft', -- 'draft'|'active'|'deprecated'|'archived'
  activationDate        TEXT,
  expiryDate            TEXT,
  ownerOrganisationSlug TEXT,
  ownerRole             TEXT,
  verificationStatus    TEXT NOT NULL DEFAULT 'unverified', -- 'unverified'|'verified'|'disputed'
  applicableDomains     TEXT, -- JSON array of taxonomy slugs
  applicableServices    TEXT, -- JSON array of service slugs
  applicableOrgs        TEXT, -- JSON array of org slugs
  applicableLaws        TEXT, -- JSON array of law slugs
  applicableWorkflows   TEXT, -- JSON array of workflow slugs
  dependencies          TEXT, -- JSON array of decision slugs this depends on
  relatedDecisions      TEXT, -- JSON array of related decision slugs
  confidenceScore       INTEGER NOT NULL DEFAULT 80,
  sourceReferences      TEXT, -- JSON array of {url, title, type}
  auditHistory          TEXT, -- JSON array of {timestamp, userId, action, note}
  translations          TEXT, -- JSON {en:{name,description}, sw:{...}}
  metadata              TEXT, -- JSON for jurisdiction-specific extensions
  isActive              INTEGER NOT NULL DEFAULT 1,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Stage 2: Rule Model ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_rules (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  decisionId            INTEGER NOT NULL REFERENCES udre_decisions(id),
  slug                  TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  purpose               TEXT,
  decisionType          TEXT NOT NULL, -- 'boolean'|'value'|'list'|'route'|'score'|'action_set'
  priority              INTEGER NOT NULL DEFAULT 50,
  weight                REAL NOT NULL DEFAULT 1.0,
  version               TEXT NOT NULL DEFAULT '1.0.0',
  status                TEXT NOT NULL DEFAULT 'draft', -- 'draft'|'active'|'deprecated'
  activationCriteria    TEXT, -- JSON condition block
  activationDate        TEXT,
  expiryDate            TEXT,
  verificationStatus    TEXT NOT NULL DEFAULT 'unverified',
  explanation           TEXT, -- Human-readable explanation for citizens
  explanationSw         TEXT, -- Kiswahili explanation
  evidence              TEXT, -- JSON array of {url, title, type}
  sourceSlug            TEXT, -- Reference to gov_sources
  reviewDate            TEXT,
  fallbackRuleSlug      TEXT, -- Rule to execute if this rule cannot be evaluated
  exceptionConditions   TEXT, -- JSON condition block — if true, skip this rule
  isActive              INTEGER NOT NULL DEFAULT 1,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Stage 3: Input Definitions ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_inputs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  slug                  TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  description           TEXT,
  inputType             TEXT NOT NULL, -- 'citizen_profile'|'document'|'location'|'operational'|'workflow_state'|'device'|'sensor'|'external_api'
  dataType              TEXT NOT NULL, -- 'string'|'number'|'boolean'|'date'|'list'|'object'
  sourceSystem          TEXT, -- 'user_profile'|'ckm'|'ops'|'journey'|'device'|'external'
  sourcePath            TEXT, -- JSON path to extract value e.g. "profile.county"
  defaultValue          TEXT,
  validationSchema      TEXT, -- JSON schema
  isRequired            INTEGER NOT NULL DEFAULT 0,
  isSensitive           INTEGER NOT NULL DEFAULT 0, -- PII flag
  jurisdictionCode      TEXT NOT NULL DEFAULT 'ALL',
  isActive              INTEGER NOT NULL DEFAULT 1,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Stage 4: Condition Groups ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_condition_groups (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  ruleId                INTEGER NOT NULL REFERENCES udre_rules(id),
  parentGroupId         INTEGER REFERENCES udre_condition_groups(id), -- for nesting
  logicalOperator       TEXT NOT NULL DEFAULT 'AND', -- 'AND'|'OR'|'NOT'
  groupOrder            INTEGER NOT NULL DEFAULT 0,
  isActive              INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS udre_conditions (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  groupId               INTEGER NOT NULL REFERENCES udre_condition_groups(id),
  inputSlug             TEXT NOT NULL, -- references udre_inputs.slug
  operator              TEXT NOT NULL, -- 'eq'|'neq'|'gt'|'gte'|'lt'|'lte'|'in'|'not_in'|'contains'|'starts_with'|'ends_with'|'between'|'is_null'|'is_not_null'|'geofence'|'date_before'|'date_after'|'date_between'|'matches_regex'|'graph_has_edge'|'ops_status_is'|'confidence_gte'
  value                 TEXT,          -- JSON-encoded expected value
  valueType             TEXT NOT NULL DEFAULT 'literal', -- 'literal'|'input_ref'|'ckm_ref'|'ops_ref'|'computed'
  conditionOrder        INTEGER NOT NULL DEFAULT 0,
  explanation           TEXT,          -- Human-readable condition description
  isActive              INTEGER NOT NULL DEFAULT 1
);

-- ── Stage 5: Action Definitions ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_actions (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  ruleId                INTEGER NOT NULL REFERENCES udre_rules(id),
  actionType            TEXT NOT NULL, -- 'select_workflow'|'branch_workflow'|'request_document'|'recommend_office'|'escalate_emergency'|'recommend_hospital'|'recommend_org'|'recommend_alternative'|'send_notification'|'set_reminder'|'suggest_appointment'|'return_eligibility'|'calculate_fee'|'estimate_timeline'|'navigate'|'recommend_offline_pack'|'create_case'|'recommend_appeal'|'recommend_article'|'explain_with_ai'|'record_analytics'|'set_variable'|'trigger_decision'
  actionOrder           INTEGER NOT NULL DEFAULT 0,
  parameters            TEXT NOT NULL DEFAULT '{}', -- JSON parameters for the action
  isConditional         INTEGER NOT NULL DEFAULT 0,
  conditionExpression   TEXT, -- JSON condition to evaluate before executing this action
  outputVariable        TEXT, -- Variable name to store action result in context
  isActive              INTEGER NOT NULL DEFAULT 1
);

-- ── Stage 6: Journey Plans ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_journey_plans (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  slug                  TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  description           TEXT,
  triggerDecisionSlug   TEXT NOT NULL, -- Decision that initiates this journey
  jurisdictionCode      TEXT NOT NULL DEFAULT 'KE',
  domainSlug            TEXT,
  targetPersonaType     TEXT, -- 'citizen'|'business'|'ngo'|'government'|'visitor'
  estimatedDurationDays INTEGER,
  maxDurationDays       INTEGER,
  isActive              INTEGER NOT NULL DEFAULT 1,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS udre_journey_steps (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  journeyPlanId         INTEGER NOT NULL REFERENCES udre_journey_plans(id),
  stepOrder             INTEGER NOT NULL,
  stepType              TEXT NOT NULL, -- 'decision'|'workflow'|'document'|'office_visit'|'online_service'|'wait'|'notification'|'checkpoint'
  decisionSlug          TEXT,          -- If stepType = 'decision'
  workflowSlug          TEXT,          -- If stepType = 'workflow'
  name                  TEXT NOT NULL,
  description           TEXT,
  isOptional            INTEGER NOT NULL DEFAULT 0,
  branchCondition       TEXT,          -- JSON condition — if true, include this step
  onCompleteDecision    TEXT,          -- Decision to evaluate after this step
  onBlockDecision       TEXT,          -- Decision to evaluate if step is blocked
  estimatedDurationDays INTEGER,
  isActive              INTEGER NOT NULL DEFAULT 1
);

-- ── Stage 7: Emergency Routing ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_emergency_rules (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  emergencyType         TEXT NOT NULL, -- 'road_accident'|'medical'|'fire'|'flood'|'crime'|'gbv'|'lost_child'|'natural_disaster'|'mental_health'|'poisoning'|'animal_attack'|'civil_unrest'|'structural_collapse'|'missing_person'
  jurisdictionCode      TEXT NOT NULL DEFAULT 'KE',
  priority              INTEGER NOT NULL DEFAULT 1, -- 1 = critical
  immediateActions      TEXT NOT NULL, -- JSON array of immediate action strings
  primaryContacts       TEXT NOT NULL, -- JSON array of {name, number, type}
  nearestFacilityType   TEXT,          -- 'hospital'|'police'|'fire_station'|'rescue'
  alternativeFacilityType TEXT,
  escalationPath        TEXT,          -- JSON array of escalation steps
  safetyProtocol        TEXT,          -- JSON array of safety steps
  evidenceGuidance      TEXT,          -- JSON array of evidence collection steps
  recoveryWorkflowSlug  TEXT,          -- CKM workflow to start after emergency
  caseTrackingEnabled   INTEGER NOT NULL DEFAULT 1,
  offlineAvailable      INTEGER NOT NULL DEFAULT 1,
  isActive              INTEGER NOT NULL DEFAULT 1,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Stage 8: Execution History & Explainability ───────────────────────────────

CREATE TABLE IF NOT EXISTS udre_executions (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  sessionHash           TEXT NOT NULL, -- Anonymised session identifier
  decisionSlug          TEXT NOT NULL,
  journeyPlanSlug       TEXT,
  inputSnapshot         TEXT NOT NULL, -- JSON snapshot of all inputs at execution time
  rulesEvaluated        TEXT NOT NULL, -- JSON array of {ruleSlug, matched, reason}
  conditionsEvaluated   TEXT NOT NULL, -- JSON array of {conditionId, result, value}
  actionsTriggered      TEXT NOT NULL, -- JSON array of {actionType, parameters, result}
  outputSummary         TEXT NOT NULL, -- JSON final output
  explanation           TEXT,          -- Human-readable explanation for citizen
  alternativePaths      TEXT,          -- JSON array of alternative outcomes
  confidenceScore       INTEGER NOT NULL DEFAULT 80,
  executionTimeMs       INTEGER,
  fromCache             INTEGER NOT NULL DEFAULT 0,
  offlineExecution      INTEGER NOT NULL DEFAULT 0,
  jurisdictionCode      TEXT NOT NULL DEFAULT 'KE',
  createdAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Stage 9: AI Integration Boundary ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_ai_interactions (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  sessionHash           TEXT NOT NULL,
  interactionType       TEXT NOT NULL, -- 'intent_interpretation'|'decision_mapping'|'outcome_explanation'|'knowledge_summary'|'question_answer'|'translation'|'language_simplification'
  userInput             TEXT,          -- Raw user query (no PII)
  interpretedIntent     TEXT,          -- AI-extracted intent
  mappedDecisionSlug    TEXT,          -- Decision the AI mapped to
  aiExplanation         TEXT,          -- AI-generated explanation
  rulesUsed             TEXT,          -- JSON array of rule slugs the AI referenced
  aiModel               TEXT,
  confidenceScore       INTEGER,
  wasHelpful            INTEGER,       -- User feedback: 1=yes, 0=no, NULL=no feedback
  jurisdictionCode      TEXT NOT NULL DEFAULT 'KE',
  createdAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Stage 10: Rule Administration ────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_rule_tests (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  ruleSlug              TEXT NOT NULL,
  testName              TEXT NOT NULL,
  description           TEXT,
  inputFixture          TEXT NOT NULL, -- JSON test inputs
  expectedOutput        TEXT NOT NULL, -- JSON expected output
  expectedActionsJson   TEXT,          -- JSON array of expected action types
  lastRunAt             TEXT,
  lastRunResult         TEXT,          -- 'pass'|'fail'|'error'
  lastRunOutput         TEXT,          -- JSON actual output
  createdByUserId       INTEGER,
  isActive              INTEGER NOT NULL DEFAULT 1,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS udre_conflict_log (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  detectedAt            TEXT NOT NULL DEFAULT (datetime('now')),
  conflictType          TEXT NOT NULL, -- 'overlapping_conditions'|'contradictory_actions'|'circular_dependency'|'priority_tie'
  ruleSlugA             TEXT NOT NULL,
  ruleSlugB             TEXT NOT NULL,
  description           TEXT,
  severity              TEXT NOT NULL DEFAULT 'warning', -- 'info'|'warning'|'critical'
  resolvedAt            TEXT,
  resolvedBy            TEXT,
  resolutionNote        TEXT
);

-- ── Stage 11: Execution Cache ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS udre_execution_cache (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  cacheKey              TEXT NOT NULL UNIQUE, -- SHA256 of decisionSlug + sorted inputs
  decisionSlug          TEXT NOT NULL,
  outputSummary         TEXT NOT NULL,
  actionsTriggered      TEXT NOT NULL,
  confidenceScore       INTEGER NOT NULL,
  hitCount              INTEGER NOT NULL DEFAULT 0,
  jurisdictionCode      TEXT NOT NULL DEFAULT 'KE',
  expiresAt             TEXT NOT NULL,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ── Indexes ───────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_udre_decisions_jurisdiction ON udre_decisions(jurisdictionCode, status, isActive);
CREATE INDEX IF NOT EXISTS idx_udre_decisions_category ON udre_decisions(category, isActive);
CREATE INDEX IF NOT EXISTS idx_udre_rules_decision ON udre_rules(decisionId, priority, isActive);
CREATE INDEX IF NOT EXISTS idx_udre_conditions_group ON udre_conditions(groupId, conditionOrder);
CREATE INDEX IF NOT EXISTS idx_udre_actions_rule ON udre_actions(ruleId, actionOrder);
CREATE INDEX IF NOT EXISTS idx_udre_executions_session ON udre_executions(sessionHash, createdAt);
CREATE INDEX IF NOT EXISTS idx_udre_executions_decision ON udre_executions(decisionSlug, createdAt);
CREATE INDEX IF NOT EXISTS idx_udre_emergency_type ON udre_emergency_rules(emergencyType, jurisdictionCode, isActive);
CREATE INDEX IF NOT EXISTS idx_udre_cache_key ON udre_execution_cache(cacheKey, expiresAt);
