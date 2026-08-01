-- ============================================================
-- Migration 0008: Operational Intelligence Framework
-- Phase 23 — Haki Navigator
-- Operational intelligence is ALWAYS separate from official knowledge.
-- Signals NEVER overwrite verified CKM facts.
-- All tables are jurisdiction-independent and entity-agnostic.
-- ============================================================

-- ── Stage 1: Operational Observability Model ──────────────────────────────────
-- One row per monitored entity. Reusable for any entity type.
CREATE TABLE IF NOT EXISTS ops_entity_status (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode      VARCHAR(10)   NOT NULL DEFAULT 'KE',
  entityType            VARCHAR(80)   NOT NULL,  -- e.g. ckm_organisations, ckm_locations
  entityId              INT           NOT NULL,
  entitySlug            VARCHAR(200),

  -- Current operational state
  operationalStatus     ENUM(
    'open','closed','busy','offline','limited_service','emergency_mode',
    'strike','maintenance','holiday_schedule','appointment_only',
    'partial_outage','system_unavailable','power_interruption','network_disruption'
  ) NOT NULL DEFAULT 'open',

  -- Availability & capacity
  availabilityScore     TINYINT UNSIGNED DEFAULT 100 COMMENT '0-100',
  capacityPercent       TINYINT UNSIGNED DEFAULT NULL COMMENT '0-100 percent of capacity',
  estimatedWaitMinutes  SMALLINT UNSIGNED DEFAULT NULL,
  averageCompletionMins SMALLINT UNSIGNED DEFAULT NULL,
  throughputPerHour     SMALLINT UNSIGNED DEFAULT NULL,
  responseTimeMinutes   SMALLINT UNSIGNED DEFAULT NULL,
  failureRatePct        DECIMAL(5,2)  DEFAULT NULL,
  escalationRatePct     DECIMAL(5,2)  DEFAULT NULL,
  citizenSatisfaction   DECIMAL(4,2)  DEFAULT NULL COMMENT '0.00-5.00',
  accessibilityScore    TINYINT UNSIGNED DEFAULT NULL COMMENT '0-100',
  reliabilityScore      TINYINT UNSIGNED DEFAULT NULL COMMENT '0-100',
  operationalConfidence TINYINT UNSIGNED DEFAULT 50 COMMENT '0-100',

  -- Peak periods (JSON array of {dayOfWeek, startHour, endHour, intensity})
  peakPeriodsJson       JSON,
  -- Known disruptions (JSON array of {type, description, startDate, endDate})
  knownDisruptionsJson  JSON,
  -- Service advisories (JSON array of {message, severity, expiresAt})
  advisoriesJson        JSON,
  -- Seasonal behaviour (JSON {month: {score, notes}})
  seasonalBehaviourJson JSON,
  -- Historical trends snapshot (JSON)
  historicalTrendsJson  JSON,

  -- Status metadata
  statusMessage         TEXT,
  statusExpiresAt       DATETIME,
  alternativeLocations  JSON COMMENT 'Array of {entityType, entityId, entitySlug, label}',
  recommendedActions    JSON COMMENT 'Array of action strings',
  operationalNotes      TEXT,

  -- Confidence & attribution
  confidenceScore       TINYINT UNSIGNED DEFAULT 50,
  signalCount           INT UNSIGNED DEFAULT 0 COMMENT 'Number of signals supporting this status',
  lastSignalAt          DATETIME,
  lastVerifiedAt        DATETIME,
  verifiedByType        ENUM('system','citizen','field_agent','official','partner') DEFAULT 'system',

  createdAt             DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt             DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_entity (entityType, entityId),
  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_status (operationalStatus),
  INDEX idx_confidence (operationalConfidence)
) ENGINE=InnoDB;

-- Status history — immutable record of every status change
CREATE TABLE IF NOT EXISTS ops_status_history (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  entityType        VARCHAR(80)  NOT NULL,
  entityId          INT          NOT NULL,
  entitySlug        VARCHAR(200),
  previousStatus    VARCHAR(60),
  newStatus         VARCHAR(60)  NOT NULL,
  changedByType     ENUM('system','citizen','field_agent','official','partner') DEFAULT 'system',
  changedById       INT,
  changedByName     VARCHAR(200),
  reason            TEXT,
  signalId          INT,
  createdAt         DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_entity (entityType, entityId),
  INDEX idx_created (createdAt)
) ENGINE=InnoDB;

-- ── Stage 2: Operational Signal Engine ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS ops_signals (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode  VARCHAR(10)  NOT NULL DEFAULT 'KE',

  -- Origin
  signalSource      ENUM(
    'citizen_report','official_announcement','government_api','organisation_update',
    'sensor_feed','emergency_alert','system_monitoring','field_verification',
    'partner_organisation','ai_observation','scheduled_check'
  ) NOT NULL,
  originatorType    ENUM('citizen','official','system','partner','ai') DEFAULT 'citizen',
  originatorId      INT COMMENT 'Anonymised or hashed; never raw user ID',
  originatorHash    VARCHAR(64) COMMENT 'SHA-256 of userId+salt for privacy',

  -- What
  signalCategory    VARCHAR(80)  NOT NULL,  -- e.g. 'status_change','fee_change','disruption'
  signalTitle       VARCHAR(300),
  signalBody        TEXT,
  severity          ENUM('info','warning','critical','emergency') DEFAULT 'info',
  evidenceJson      JSON COMMENT 'Array of {type, value, url, timestamp}',
  confidenceScore   TINYINT UNSIGNED DEFAULT 50,

  -- Where
  locationJson      JSON COMMENT '{lat, lng, county, ward, placeId}',
  affectedEntities  JSON COMMENT 'Array of {entityType, entityId, entitySlug}',

  -- When
  observedAt        DATETIME DEFAULT CURRENT_TIMESTAMP,
  estimatedDuration SMALLINT UNSIGNED COMMENT 'Minutes',
  expiresAt         DATETIME,

  -- Review state
  reviewStatus      ENUM('pending','under_review','accepted','rejected','expired') DEFAULT 'pending',
  reviewedById      INT,
  reviewedAt        DATETIME,
  reviewNotes       TEXT,

  -- Resolution
  resolutionStatus  ENUM('open','monitoring','resolved','dismissed') DEFAULT 'open',
  resolvedAt        DATETIME,
  resolutionNotes   TEXT,

  -- Relationships
  parentSignalId    INT COMMENT 'For corroborating or conflicting signals',
  relatedSignals    JSON COMMENT 'Array of signal IDs',

  -- Never modifies official knowledge — only creates operational intelligence
  governanceTaskId  INT COMMENT 'If signal triggers a governance review task',

  createdAt         DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt         DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_source (signalSource),
  INDEX idx_category (signalCategory),
  INDEX idx_severity (severity),
  INDEX idx_review (reviewStatus),
  INDEX idx_observed (observedAt)
) ENGINE=InnoDB;

-- ── Stage 3: Service Performance Engine ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS ops_service_performance (
  id                      INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode        VARCHAR(10)  NOT NULL DEFAULT 'KE',
  entityType              VARCHAR(80)  NOT NULL,
  entityId                INT          NOT NULL,
  entitySlug              VARCHAR(200),
  periodType              ENUM('daily','weekly','monthly','quarterly','annual') NOT NULL DEFAULT 'monthly',
  periodStart             DATE         NOT NULL,
  periodEnd               DATE         NOT NULL,

  -- Official vs actual
  officialTimelineDays    SMALLINT UNSIGNED,
  actualMedianDays        DECIMAL(6,2),
  actualP90Days           DECIMAL(6,2),

  -- Volume
  totalRequests           INT UNSIGNED DEFAULT 0,
  completedRequests       INT UNSIGNED DEFAULT 0,
  failedRequests          INT UNSIGNED DEFAULT 0,
  abandonedRequests       INT UNSIGNED DEFAULT 0,
  repeatVisits            INT UNSIGNED DEFAULT 0,

  -- Rates
  completionRatePct       DECIMAL(5,2),
  failureRatePct          DECIMAL(5,2),
  abandonmentRatePct      DECIMAL(5,2),
  appealRatePct           DECIMAL(5,2),
  escalationRatePct       DECIMAL(5,2),

  -- Effort
  avgOfficeVisits         DECIMAL(4,2),
  avgWaitTimeMinutes      DECIMAL(6,2),
  citizenEffortScore      TINYINT UNSIGNED COMMENT '0-100, lower is better',
  resolutionQualityScore  TINYINT UNSIGNED COMMENT '0-100',

  -- Stability
  operationalStabilityPct DECIMAL(5,2),
  uptimePct               DECIMAL(5,2),

  -- Comparative dimensions (JSON for extensibility)
  regionalBreakdownJson   JSON COMMENT '{county: {completionRate, avgDays}}',
  departmentBreakdownJson JSON,

  -- Confidence
  sampleSize              INT UNSIGNED DEFAULT 0,
  confidenceScore         TINYINT UNSIGNED DEFAULT 50,
  dataQualityNotes        TEXT,

  createdAt               DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt               DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_period (entityType, entityId, periodType, periodStart),
  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_period (periodType, periodStart)
) ENGINE=InnoDB;

-- ── Stage 4: Real-Time Status Events ─────────────────────────────────────────
-- Lightweight events that drive the ops_entity_status table
CREATE TABLE IF NOT EXISTS ops_status_events (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode      VARCHAR(10)  NOT NULL DEFAULT 'KE',
  entityType            VARCHAR(80)  NOT NULL,
  entityId              INT          NOT NULL,
  entitySlug            VARCHAR(200),
  newStatus             VARCHAR(60)  NOT NULL,
  statusMessage         TEXT,
  expectedDurationMins  INT UNSIGNED,
  expiresAt             DATETIME,
  alternativeLocations  JSON,
  recommendedActions    JSON,
  confidenceScore       TINYINT UNSIGNED DEFAULT 50,
  sourceSignalId        INT,
  reportedByType        ENUM('citizen','official','system','partner','ai') DEFAULT 'system',
  reportedById          INT,
  isActive              BOOLEAN DEFAULT TRUE,
  resolvedAt            DATETIME,
  createdAt             DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_entity (entityType, entityId),
  INDEX idx_active (isActive),
  INDEX idx_expires (expiresAt)
) ENGINE=InnoDB;

-- ── Stage 5: Citizen Experience Engine ───────────────────────────────────────
-- Fully anonymised — no PII, no individual exposure
CREATE TABLE IF NOT EXISTS ops_citizen_experiences (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode      VARCHAR(10)  NOT NULL DEFAULT 'KE',
  entityType            VARCHAR(80)  NOT NULL,
  entityId              INT          NOT NULL,
  entitySlug            VARCHAR(200),
  workflowSlug          VARCHAR(200),

  -- Outcome category
  outcomeType           ENUM(
    'journey_completed','journey_abandoned','delay_encountered',
    'requirement_inconsistency','broker_pressure','unofficial_payment_request',
    'poor_accessibility','positive_experience','exceptional_service',
    'missing_information','broken_workflow','confusing_guidance',
    'navigation_issue','support_request','emergency_outcome'
  ) NOT NULL,

  -- Aggregated context (never individual)
  sessionHash           VARCHAR(64) COMMENT 'Anonymised session hash, not user ID',
  countyCode            VARCHAR(10),
  deviceType            ENUM('mobile','desktop','tablet','offline') DEFAULT 'mobile',
  networkType           ENUM('online','offline','low_bandwidth') DEFAULT 'online',

  -- Experience quality
  satisfactionScore     TINYINT UNSIGNED COMMENT '1-5',
  effortScore           TINYINT UNSIGNED COMMENT '1-5, lower is better',
  completionTimeMinutes SMALLINT UNSIGNED,
  stepsCompleted        TINYINT UNSIGNED,
  totalSteps            TINYINT UNSIGNED,

  -- Feedback (free text — moderated before any use)
  feedbackText          TEXT COMMENT 'Moderated; never attributed to individual',
  feedbackLanguage      VARCHAR(10) DEFAULT 'en',

  -- Privacy flags
  isAnonymised          BOOLEAN DEFAULT TRUE,
  consentGiven          BOOLEAN DEFAULT FALSE,

  observedAt            DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_entity (entityType, entityId),
  INDEX idx_outcome (outcomeType),
  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_observed (observedAt)
) ENGINE=InnoDB;

-- ── Stage 6: Operational Quality Engine ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS ops_quality_scores (
  id                      INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode        VARCHAR(10)  NOT NULL DEFAULT 'KE',
  entityType              VARCHAR(80)  NOT NULL,
  entityId                INT          NOT NULL,
  entitySlug              VARCHAR(200),
  scoredAt                DATETIME DEFAULT CURRENT_TIMESTAMP,

  -- 9 quality dimensions (0-100 each)
  informationQuality      TINYINT UNSIGNED DEFAULT 0,
  operationalQuality      TINYINT UNSIGNED DEFAULT 0,
  serviceQuality          TINYINT UNSIGNED DEFAULT 0,
  experienceQuality       TINYINT UNSIGNED DEFAULT 0,
  infrastructureQuality   TINYINT UNSIGNED DEFAULT 0,
  accessibilityQuality    TINYINT UNSIGNED DEFAULT 0,
  timeliness              TINYINT UNSIGNED DEFAULT 0,
  consistency             TINYINT UNSIGNED DEFAULT 0,
  availability            TINYINT UNSIGNED DEFAULT 0,
  responsiveness          TINYINT UNSIGNED DEFAULT 0,

  -- Composite
  overallOpsScore         TINYINT UNSIGNED DEFAULT 0,
  confidenceScore         TINYINT UNSIGNED DEFAULT 50,
  sampleSize              INT UNSIGNED DEFAULT 0,
  requiresAdditionalEvidence BOOLEAN DEFAULT FALSE,
  scoringNotes            TEXT,

  INDEX idx_entity (entityType, entityId),
  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_scored (scoredAt)
) ENGINE=InnoDB;

-- ── Stage 7: Change Intelligence ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ops_change_intelligence (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode      VARCHAR(10)  NOT NULL DEFAULT 'KE',
  entityType            VARCHAR(80)  NOT NULL,
  entityId              INT          NOT NULL,
  entitySlug            VARCHAR(200),

  changeType            ENUM(
    'office_relocated','phone_changed','website_changed','hours_changed',
    'fee_changed','law_amended','organisation_renamed','emergency_declared',
    'service_suspended','workflow_modified','infrastructure_disruption',
    'contact_changed','capacity_changed','new_requirement','requirement_removed'
  ) NOT NULL,

  detectedAt            DATETIME DEFAULT CURRENT_TIMESTAMP,
  detectionSource       VARCHAR(80),
  evidenceJson          JSON,
  confidenceScore       TINYINT UNSIGNED DEFAULT 50,
  severity              ENUM('info','warning','critical') DEFAULT 'warning',
  description           TEXT,
  sourceUrl             VARCHAR(500),

  -- ALWAYS creates a governance review task — never auto-publishes
  governanceTaskId      INT COMMENT 'FK to gov_editorial_tasks',
  reviewStatus          ENUM('pending_review','under_review','approved','dismissed') DEFAULT 'pending_review',
  reviewedById          INT,
  reviewedAt            DATETIME,
  reviewNotes           TEXT,

  createdAt             DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_entity (entityType, entityId),
  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_change_type (changeType),
  INDEX idx_review_status (reviewStatus)
) ENGINE=InnoDB;

-- ── Stage 8: Decision Support Engine ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ops_recommendations (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode      VARCHAR(10)  NOT NULL DEFAULT 'KE',
  recommendationType    ENUM(
    'nearest_office','shortest_queue','best_hospital','alternative_location',
    'best_submission_time','faster_workflow','nearby_organisation',
    'safer_emergency_route','best_service_provider','optimal_timing'
  ) NOT NULL,

  -- Context
  contextEntityType     VARCHAR(80),
  contextEntityId       INT,
  contextWorkflowSlug   VARCHAR(200),
  countyCode            VARCHAR(10),
  locationJson          JSON COMMENT '{lat, lng}',

  -- Recommendation
  recommendedEntityType VARCHAR(80)  NOT NULL,
  recommendedEntityId   INT          NOT NULL,
  recommendedEntitySlug VARCHAR(200),
  reason                TEXT         NOT NULL,
  confidenceScore       TINYINT UNSIGNED DEFAULT 50,
  supportingEvidenceJson JSON,
  alternativesJson      JSON COMMENT 'Array of {entityType, entityId, reason, confidence}',
  lastVerifiedAt        DATETIME,

  -- Validity
  validFrom             DATETIME DEFAULT CURRENT_TIMESTAMP,
  validUntil            DATETIME,
  isActive              BOOLEAN DEFAULT TRUE,

  -- AI attribution
  generatedByAI         BOOLEAN DEFAULT FALSE,
  aiModelVersion        VARCHAR(50),
  aiReasoningJson       JSON,

  createdAt             DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt             DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_type (recommendationType),
  INDEX idx_active (isActive),
  INDEX idx_context (contextEntityType, contextEntityId)
) ENGINE=InnoDB;

-- ── Stage 9: Analytics Platform ──────────────────────────────────────────────
-- Pre-aggregated analytics snapshots for dashboards
CREATE TABLE IF NOT EXISTS ops_analytics_snapshots (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode      VARCHAR(10)  NOT NULL DEFAULT 'KE',
  snapshotType          VARCHAR(80)  NOT NULL, -- e.g. 'county_comparison','org_ranking','workflow_trends'
  dimensionType         VARCHAR(80),           -- e.g. 'county','organisation','workflow','service'
  dimensionId           VARCHAR(200),          -- slug or code
  periodType            ENUM('daily','weekly','monthly','quarterly','annual') NOT NULL,
  periodStart           DATE         NOT NULL,
  periodEnd             DATE         NOT NULL,

  -- Aggregated metrics (no PII)
  metricsJson           JSON         NOT NULL,
  -- e.g. {"completionRate": 0.82, "avgDays": 14, "citizenEffort": 3.2, "bottlenecks": [...]}

  -- Audience targeting
  audienceType          ENUM('citizen','government','organisation','researcher','policy_maker','public') DEFAULT 'public',

  -- Confidence
  sampleSize            INT UNSIGNED DEFAULT 0,
  confidenceScore       TINYINT UNSIGNED DEFAULT 50,
  dataQualityNotes      TEXT,
  isPublishable         BOOLEAN DEFAULT FALSE COMMENT 'Only true when confidence >= threshold',

  generatedAt           DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_snapshot (snapshotType, dimensionType, dimensionId, periodType, periodStart),
  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_type (snapshotType),
  INDEX idx_period (periodType, periodStart),
  INDEX idx_publishable (isPublishable)
) ENGINE=InnoDB;

-- ── Stage 10: AI Continuous Learning ─────────────────────────────────────────
-- AI learns from operational behaviour only — never modifies official knowledge
CREATE TABLE IF NOT EXISTS ops_ai_learning_events (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  jurisdictionCode      VARCHAR(10)  NOT NULL DEFAULT 'KE',
  learningType          ENUM(
    'recommendation_feedback','workflow_sequencing','emergency_routing',
    'search_ranking','office_recommendation','service_discovery',
    'citizen_guidance','query_pattern','outcome_pattern'
  ) NOT NULL,

  -- Context (anonymised)
  sessionHash           VARCHAR(64),
  contextJson           JSON,

  -- Signal
  signalType            ENUM('positive','negative','neutral','correction') DEFAULT 'neutral',
  signalStrength        TINYINT UNSIGNED DEFAULT 50 COMMENT '0-100',
  outcomeJson           JSON,

  -- What the AI predicted vs what happened
  predictedJson         JSON,
  actualJson            JSON,
  deltaJson             JSON COMMENT 'Diff between predicted and actual',

  -- Learning metadata
  modelVersion          VARCHAR(50),
  featureVector         JSON COMMENT 'Anonymised feature representation',
  isUsedForTraining     BOOLEAN DEFAULT FALSE,
  trainingBatchId       VARCHAR(100),

  observedAt            DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_jurisdiction (jurisdictionCode),
  INDEX idx_learning_type (learningType),
  INDEX idx_signal (signalType),
  INDEX idx_training (isUsedForTraining),
  INDEX idx_observed (observedAt)
) ENGINE=InnoDB;

-- AI model performance tracking
CREATE TABLE IF NOT EXISTS ops_ai_model_performance (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  modelName             VARCHAR(100) NOT NULL,
  modelVersion          VARCHAR(50)  NOT NULL,
  learningType          VARCHAR(80)  NOT NULL,
  jurisdictionCode      VARCHAR(10)  DEFAULT 'KE',
  evaluationDate        DATE         NOT NULL,

  -- Performance metrics
  accuracyScore         DECIMAL(5,4),
  precisionScore        DECIMAL(5,4),
  recallScore           DECIMAL(5,4),
  f1Score               DECIMAL(5,4),
  citizenSatisfactionLift DECIMAL(5,4) COMMENT 'Delta vs baseline',
  completionRateLift    DECIMAL(5,4),

  -- Training data
  trainingEventCount    INT UNSIGNED DEFAULT 0,
  evaluationEventCount  INT UNSIGNED DEFAULT 0,

  notes                 TEXT,
  createdAt             DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_model_eval (modelName, modelVersion, learningType, evaluationDate),
  INDEX idx_model (modelName, modelVersion)
) ENGINE=InnoDB;

-- ── Operational Intelligence Separation Guarantee ────────────────────────────
-- This view makes the separation explicit and queryable
CREATE OR REPLACE VIEW ops_intelligence_summary AS
SELECT
  s.entityType,
  s.entityId,
  s.entitySlug,
  s.operationalStatus,
  s.availabilityScore,
  s.estimatedWaitMinutes,
  s.citizenSatisfaction,
  s.operationalConfidence,
  s.lastVerifiedAt,
  q.overallOpsScore,
  q.confidenceScore AS qualityConfidence,
  -- Official knowledge is NEVER modified by this layer
  'operational_intelligence_only' AS dataLayer,
  'official_knowledge_unchanged' AS knowledgeIntegrity
FROM ops_entity_status s
LEFT JOIN ops_quality_scores q ON q.entityType = s.entityType AND q.entityId = s.entityId;
