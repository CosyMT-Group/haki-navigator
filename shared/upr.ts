/**
 * Haki Navigator — Universal Platform Registry (UPR) v1.0
 * 
 * Single authoritative registry for every canonical object in HAKI Navigator.
 * Enables discoverability, governance, dependency management, AI navigation, and platform integrity
 * WITHOUT duplicating domain business data from canonical tables.
 * 
 * Governed By:
 * - DAC v1.0, PIC v1.0, PEL v1.0, CLCF v1.0, CKP v1.0, PDC v1.0, PEC v1.0
 * - Platform Impact Rule & Additive Database Evolution Constitution
 * - ARCHITECTURE_BASELINE_v1.0
 */

export type RegistryObjectType =
  // Governance Objects
  | "Constitution"
  | "Policy"
  | "Standard"
  | "Framework"
  | "Registry"
  | "Specification"
  // Knowledge Objects
  | "Article"
  | "Law"
  | "Regulation"
  | "FAQ"
  | "Guide"
  | "Procedure"
  | "Workflow"
  // Citizen Objects
  | "LifeEvent"
  | "Journey"
  | "Intent"
  | "ContextProfile"
  | "DigitalTwinProjection"
  // Decision Objects
  | "UdreRule"
  | "DecisionTree"
  | "EligibilityRule"
  | "ValidationRule"
  // Service Objects
  | "Service"
  | "Program"
  | "Benefit"
  | "Licence"
  | "Permit"
  // Organization Objects
  | "Institution"
  | "Agency"
  | "Ministry"
  | "County"
  | "Department"
  | "Office"
  // Geography Objects
  | "Country"
  | "CountyGeo"
  | "Constituency"
  | "Ward"
  | "Location"
  | "Facility"
  // Platform & Engineering Objects
  | "Router"
  | "API"
  | "Event"
  | "Notification"
  | "OfflineBundle"
  | "AnalyticsEvent"
  | "AiSkill"
  | "DatabaseTable"
  | "DatabaseView"
  | "MaterializedView"
  | "DatabaseEnum"
  | "DatabaseFunction"
  | "ReactPage"
  | "UIComponent"
  | "BackgroundJob"
  | "TestSuite"
  | "Documentation"
  | "DatabaseMigration"
  | "FeatureFlag";

export type LifecycleStatus = "ACTIVE" | "DEPRECATED" | "DRAFT" | "UNDER_REVIEW";

export interface UprIdentity {
  registryId: string; // UUID
  slug: string; // Unique URL safe slug
  objectType: RegistryObjectType;
  displayName: string;
  description: string;
}

export interface UprOwnership {
  canonicalOwner: string; // e.g. "Digital Twin Engine", "Intent Engine Domain"
  sourceTable: string; // e.g. "human_intents", "journey_templates"
  sourceRouter: string; // e.g. "humanIntent", "pel"
  sourceService?: string;
}

export interface UprGovernance {
  lifecycleStatus: LifecycleStatus;
  schemaVersion: string; // SemVer
  platformVersion: string; // e.g. "v1.0"
}

export interface UprJurisdiction {
  jurisdiction: "NATIONAL" | "COUNTY" | "LOCAL";
  counties: string[]; // e.g. ["All"] or ["Nairobi", "Mombasa"]
}

export interface UprAiMetadata {
  aliases: string[];
  synonyms: string[];
  searchKeywords: string[];
  embeddingReference?: string;
}

export interface UprPlatformMetadata {
  searchable: boolean;
  executable: boolean;
  offlineAvailable: boolean;
  analyticsEnabled: boolean;
}

export interface UprRelationships {
  dependsOn: string[]; // Slugs or UUIDs of prerequisite UPR objects
  referencedBy: string[]; // Slugs or UUIDs of downstream dependent objects
  parentObject?: string; // Slug or UUID of parent object
  childObjects: string[]; // Slugs or UUIDs of child objects
}

export interface UprVerification {
  verified: boolean;
  verifiedAt: string;
  verifiedBy: string;
}

export interface UprRegistryEntry {
  identity: UprIdentity;
  ownership: UprOwnership;
  governance: UprGovernance;
  jurisdiction: UprJurisdiction;
  aiMetadata: UprAiMetadata;
  platformMetadata: UprPlatformMetadata;
  relationships: UprRelationships;
  verification: UprVerification;
}

export interface UprValidationResult {
  isValid: boolean;
  totalRegisteredObjects: number;
  duplicateSlugs: string[];
  duplicateUuids: string[];
  orphanObjects: string[];
  brokenReferences: string[];
  missingOwners: string[];
  missingSourceTables: string[];
  missingRouters: string[];
  deprecatedInUse: string[];
  validationTimestamp: string;
}

export interface UprDependencyGraphNode {
  registryId: string;
  slug: string;
  displayName: string;
  objectType: RegistryObjectType;
  dependsOn: string[];
  referencedBy: string[];
}

/**
 * Initial Seed Registry Population (Registry of Registries)
 * Maps every canonical entity without duplicating domain business data.
 */
export const INITIAL_UPR_REGISTRY: UprRegistryEntry[] = [
  // --- GOVERNANCE OBJECTS ---
  {
    identity: {
      registryId: "upr-gov-dac-001",
      slug: "constitution-dac",
      objectType: "Constitution",
      displayName: "Database Architecture Constitution (DAC v1.0)",
      description: "Governs database schema, additive changes, naming, indexing, and vector rules.",
    },
    ownership: {
      canonicalOwner: "Architecture Governance Board",
      sourceTable: "governance_logs",
      sourceRouter: "governance",
      sourceService: "Drizzle Schema Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["DAC", "Database Rules", "Schema Constitution"],
      synonyms: ["database constitution", "additive migration policy"],
      searchKeywords: ["dac", "database", "schema", "tables", "migration", "drizzle"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: [],
      referencedBy: ["constitution-pic", "constitution-pel", "constitution-clcf"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Governance Committee",
    },
  },
  {
    identity: {
      registryId: "upr-gov-pic-002",
      slug: "constitution-pic",
      objectType: "Constitution",
      displayName: "Platform Integration Constitution (PIC v1.0)",
      description: "Governs subsystem integration, canonical domain ownership, and zero-bypass rules.",
    },
    ownership: {
      canonicalOwner: "Architecture Governance Board",
      sourceTable: "governance_logs",
      sourceRouter: "governance",
      sourceService: "Platform Integration Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["PIC", "Integration Rules", "Router Rules"],
      synonyms: ["platform integration constitution", "router governance"],
      searchKeywords: ["pic", "integration", "routers", "subsystems", "ownership"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac"],
      referencedBy: ["constitution-pel"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Governance Committee",
    },
  },
  {
    identity: {
      registryId: "upr-gov-pel-003",
      slug: "constitution-pel",
      objectType: "Constitution",
      displayName: "Platform Execution Constitution (PEL v1.0)",
      description: "Governs citizen intent execution pipelines, execution state machines, and event buses.",
    },
    ownership: {
      canonicalOwner: "PEL Core",
      sourceTable: "pel_execution_logs",
      sourceRouter: "pel",
      sourceService: "PEL Execution Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["PEL", "Execution Rules", "Pipeline Contract"],
      synonyms: ["execution constitution", "pel engine"],
      searchKeywords: ["pel", "execution", "pipeline", "orchestration", "state machine"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac", "constitution-pic"],
      referencedBy: ["intent-national-id", "intent-passport", "intent-sha-registration"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Governance Committee",
    },
  },
  {
    identity: {
      registryId: "upr-gov-clcf-004",
      slug: "constitution-clcf",
      objectType: "Constitution",
      displayName: "Citizen Life Coverage Framework (CLCF v1.0)",
      description: "Governs national life stages, life events catalog, and readiness scoring.",
    },
    ownership: {
      canonicalOwner: "CLCF Domain Board",
      sourceTable: "clcf_life_events",
      sourceRouter: "clcf",
      sourceService: "CLCF Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["CLCF", "Life Coverage Rules"],
      synonyms: ["citizen life coverage framework"],
      searchKeywords: ["clcf", "life stages", "life events", "coverage"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac"],
      referencedBy: [],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Governance Committee",
    },
  },
  {
    identity: {
      registryId: "upr-gov-ckp-005",
      slug: "constitution-ckp",
      objectType: "Constitution",
      displayName: "Canonical Knowledge Platform (CKP v1.0)",
      description: "Governs single source of truth for laws, documents, organizations, and procedures.",
    },
    ownership: {
      canonicalOwner: "CKP Core",
      sourceTable: "ckm_entities",
      sourceRouter: "ckm",
      sourceService: "CKP Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["CKP", "Knowledge Platform"],
      synonyms: ["canonical knowledge platform"],
      searchKeywords: ["ckp", "knowledge", "laws", "documents"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac"],
      referencedBy: [],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Governance Committee",
    },
  },
  {
    identity: {
      registryId: "upr-gov-pdc-006",
      slug: "constitution-pdc",
      objectType: "Constitution",
      displayName: "Platform Data Constitution (PDC v1.0)",
      description: "Governs identity, versioning, provenance, AI metadata, and governance standard dimensions.",
    },
    ownership: {
      canonicalOwner: "Architecture Board",
      sourceTable: "governance_logs",
      sourceRouter: "governance",
      sourceService: "PDC Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["PDC", "Data Standard"],
      synonyms: ["platform data constitution"],
      searchKeywords: ["pdc", "data constitution", "schema standards"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac"],
      referencedBy: [],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Governance Committee",
    },
  },
  {
    identity: {
      registryId: "upr-gov-pec-007",
      slug: "constitution-pec",
      objectType: "Constitution",
      displayName: "Platform Evolution Constitution (PEC v1.0)",
      description: "Governs non-destructive growth, PIR requirements, and baseline freezes.",
    },
    ownership: {
      canonicalOwner: "Architecture Board",
      sourceTable: "governance_logs",
      sourceRouter: "governance",
      sourceService: "PEC Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["PEC", "Evolution Rules"],
      synonyms: ["platform evolution constitution"],
      searchKeywords: ["pec", "evolution", "freeze", "baseline"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac"],
      referencedBy: [],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Governance Committee",
    },
  },

  // --- INTENT OBJECTS ---
  {
    identity: {
      registryId: "upr-int-id-001",
      slug: "intent-national-id",
      objectType: "Intent",
      displayName: "National Identity Card Intent (Maisha Namba)",
      description: "Citizen intent to apply for first-time or replacement National ID card.",
    },
    ownership: {
      canonicalOwner: "Intent Engine Domain",
      sourceTable: "human_intents",
      sourceRouter: "humanIntent",
      sourceService: "Intent Resolver",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Lost ID", "Maisha Card", "ID Application", "Kitavitamaki"],
      synonyms: ["vitamaki", "kitambisho", "identity card", "get national id"],
      searchKeywords: ["national id", "maisha namba", "id application", "lost id", "replacement id"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["law-cap107", "institution-nrb", "life-event-youth-01"],
      referencedBy: ["journey-national-id", "udre-rule-id-eligibility"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "National Registration Bureau Liaison",
    },
  },
  {
    identity: {
      registryId: "upr-int-passport-002",
      slug: "intent-passport",
      objectType: "Intent",
      displayName: "Kenyan Passport Application Intent",
      description: "Citizen intent to apply for new or renewed e-Passport.",
    },
    ownership: {
      canonicalOwner: "Intent Engine Domain",
      sourceTable: "human_intents",
      sourceRouter: "humanIntent",
      sourceService: "Intent Resolver",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["ePassport", "International Travel Document", "Pasi"],
      synonyms: ["passport", "apply passport", "renew passport", "nyayo house booking"],
      searchKeywords: ["passport", "epassport", "immigration", "travel document", "biometrics"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["intent-national-id", "institution-immigration", "life-event-travel-01"],
      referencedBy: ["journey-passport"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Immigration Services Liaison",
    },
  },
  {
    identity: {
      registryId: "upr-int-sha-003",
      slug: "intent-sha-registration",
      objectType: "Intent",
      displayName: "SHA Taifa Care Health Insurance Enrolment Intent",
      description: "Citizen intent to register household under Social Health Authority.",
    },
    ownership: {
      canonicalOwner: "Intent Engine Domain",
      sourceTable: "human_intents",
      sourceRouter: "humanIntent",
      sourceService: "Intent Resolver",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Taifa Care", "NHIF Replacement", "Health Insurance"],
      synonyms: ["sha", "afya", "taifa care", "hospital cover"],
      searchKeywords: ["sha", "taifa care", "health insurance", "nhif", "afyaya jamii"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["intent-national-id", "institution-sha", "life-event-health-01"],
      referencedBy: ["journey-sha-enrolment"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Social Health Authority Liaison",
    },
  },

  // --- LIFE EVENT OBJECTS ---
  {
    identity: {
      registryId: "upr-le-birth-01",
      slug: "life-event-birth-02",
      objectType: "LifeEvent",
      displayName: "Birth Certificate Application Life Event",
      description: "Official registration and acquisition of citizen birth certificate.",
    },
    ownership: {
      canonicalOwner: "CLCF Domain",
      sourceTable: "clcf_life_events",
      sourceRouter: "clcf",
      sourceService: "Citizen Lifecycle Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Birth Reg", "Kitambulisho cha Kuzaliwa"],
      synonyms: ["birth certificate", "newborn registration"],
      searchKeywords: ["birth certificate", "crs", "civil registration", "newborn"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["institution-crs", "law-cap149"],
      referencedBy: ["life-event-youth-01"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Civil Registration Services Liaison",
    },
  },
  {
    identity: {
      registryId: "upr-le-youth-01",
      slug: "life-event-youth-01",
      objectType: "LifeEvent",
      displayName: "National ID Application Life Event",
      description: "First-time 18+ citizen identity card issuance.",
    },
    ownership: {
      canonicalOwner: "CLCF Domain",
      sourceTable: "clcf_life_events",
      sourceRouter: "clcf",
      sourceService: "Citizen Lifecycle Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Youth Identity", "Maisha Namba Milestone"],
      synonyms: ["turn 18 id", "adult identity"],
      searchKeywords: ["national id", "youth stage", "maisha namba"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["life-event-birth-02", "institution-nrb"],
      referencedBy: ["intent-passport", "intent-sha-registration"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "National Registration Bureau Liaison",
    },
  },
  {
    identity: {
      registryId: "upr-le-health-01",
      slug: "life-event-health-01",
      objectType: "LifeEvent",
      displayName: "Healthcare Access & SHA Registration Life Event",
      description: "Health insurance enrolment and facility registration lifecycle milestone.",
    },
    ownership: {
      canonicalOwner: "CLCF Domain",
      sourceTable: "clcf_life_events",
      sourceRouter: "clcf",
      sourceService: "Citizen Lifecycle Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Health Stage", "SHA Milestone"],
      synonyms: ["health coverage", "taifa care registration"],
      searchKeywords: ["sha", "health event", "medical insurance"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["institution-sha"],
      referencedBy: ["intent-sha-registration"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Social Health Authority Liaison",
    },
  },
  {
    identity: {
      registryId: "upr-le-travel-01",
      slug: "life-event-travel-01",
      objectType: "LifeEvent",
      displayName: "International Travel & Passport Milestone",
      description: "Acquisition of international travel documentation.",
    },
    ownership: {
      canonicalOwner: "CLCF Domain",
      sourceTable: "clcf_life_events",
      sourceRouter: "clcf",
      sourceService: "Citizen Lifecycle Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Travel Milestone", "Passport Stage"],
      synonyms: ["international travel", "passport event"],
      searchKeywords: ["travel", "passport", "immigration"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["institution-immigration"],
      referencedBy: ["intent-passport"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Immigration Services Liaison",
    },
  },

  // --- JOURNEY OBJECTS ---
  {
    identity: {
      registryId: "upr-jrn-id-001",
      slug: "journey-national-id",
      objectType: "Journey",
      displayName: "National ID Application Guided Journey",
      description: "Interactive step-by-step citizen workflow for National ID issuance.",
    },
    ownership: {
      canonicalOwner: "Journey Engine Domain",
      sourceTable: "journey_templates",
      sourceRouter: "journey",
      sourceService: "Journey Execution Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["ID Journey", "Maisha Card Guide"],
      synonyms: ["how to get id", "step by step id"],
      searchKeywords: ["journey", "national id workflow", "huduma centre id"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["intent-national-id", "udre-rule-id-eligibility"],
      referencedBy: ["router-pel"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Journey Specialist",
    },
  },
  {
    identity: {
      registryId: "upr-jrn-passport-002",
      slug: "journey-passport",
      objectType: "Journey",
      displayName: "Passport Application & Renewal Guided Journey",
      description: "Step-by-step workflow for e-Passport application, biometrics, and tracking.",
    },
    ownership: {
      canonicalOwner: "Journey Engine Domain",
      sourceTable: "journey_templates",
      sourceRouter: "journey",
      sourceService: "Journey Execution Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Passport Journey", "Nyayo House Booking"],
      synonyms: ["how to apply passport"],
      searchKeywords: ["passport journey", "immigration workflow"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["intent-passport"],
      referencedBy: ["router-pel"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Journey Specialist",
    },
  },
  {
    identity: {
      registryId: "upr-jrn-sha-003",
      slug: "journey-sha-enrolment",
      objectType: "Journey",
      displayName: "SHA Taifa Care Household Registration Journey",
      description: "Guided registration workflow for household Social Health Authority enrolment.",
    },
    ownership: {
      canonicalOwner: "Journey Engine Domain",
      sourceTable: "journey_templates",
      sourceRouter: "journey",
      sourceService: "Journey Execution Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["SHA Journey", "Taifa Care Registration"],
      synonyms: ["how to register sha"],
      searchKeywords: ["sha journey", "taifa care workflow"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["intent-sha-registration"],
      referencedBy: ["router-pel"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Platform Journey Specialist",
    },
  },

  // --- DECISION (UDRE) OBJECTS ---
  {
    identity: {
      registryId: "upr-udre-id-001",
      slug: "udre-rule-id-eligibility",
      objectType: "UdreRule",
      displayName: "National ID Eligibility Decision Rule Set",
      description: "Evaluates citizen age, birth certificate possession, and parent ID requirements.",
    },
    ownership: {
      canonicalOwner: "UDRE Engine Domain",
      sourceTable: "udre_rule_sets",
      sourceRouter: "udre",
      sourceService: "Universal Decision Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["ID Eligibility Rule", "Age Check 18"],
      synonyms: ["id rule", "am i eligible for id"],
      searchKeywords: ["udre", "id eligibility", "birth certificate check", "age 18"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["law-cap107"],
      referencedBy: ["journey-national-id"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Legal Compliance Specialist",
    },
  },

  // --- KNOWLEDGE (CKM) OBJECTS ---
  {
    identity: {
      registryId: "upr-ckm-law-107",
      slug: "law-cap107",
      objectType: "Law",
      displayName: "Registration of Persons Act (Cap 107)",
      description: "Primary statute governing identity registration, national ID cards, and NRB.",
    },
    ownership: {
      canonicalOwner: "CKP Core",
      sourceTable: "ckm_entities",
      sourceRouter: "ckm",
      sourceService: "Canonical Knowledge Platform",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Cap 107", "ID Act", "Persons Reg Act"],
      synonyms: ["registration of persons act", "cap 107 kenya law"],
      searchKeywords: ["cap 107", "law", "national id law", "registration of persons"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: [],
      referencedBy: ["intent-national-id", "udre-rule-id-eligibility"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Kenya Law Reporting Council",
    },
  },
  {
    identity: {
      registryId: "upr-ckm-law-149",
      slug: "law-cap149",
      objectType: "Law",
      displayName: "Births and Deaths Registration Act (Cap 149)",
      description: "Statute governing compulsory birth and death notifications and certificates.",
    },
    ownership: {
      canonicalOwner: "CKP Core",
      sourceTable: "ckm_entities",
      sourceRouter: "ckm",
      sourceService: "Canonical Knowledge Platform",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Cap 149", "Births Act"],
      synonyms: ["births and deaths registration act"],
      searchKeywords: ["cap 149", "birth law", "death registration law"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: [],
      referencedBy: ["life-event-birth-02"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Kenya Law Reporting Council",
    },
  },

  // --- INSTITUTION OBJECTS ---
  {
    identity: {
      registryId: "upr-inst-nrb-001",
      slug: "institution-nrb",
      objectType: "Institution",
      displayName: "National Registration Bureau (NRB)",
      description: "State agency responsible for national identity registration and Maisha Namba.",
    },
    ownership: {
      canonicalOwner: "Organization Domain",
      sourceTable: "institutions",
      sourceRouter: "institutions",
      sourceService: "Directory Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["NRB", "Identity Bureau"],
      synonyms: ["national registration bureau", "id office"],
      searchKeywords: ["nrb", "national registration bureau", "id registration office"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: [],
      referencedBy: ["intent-national-id", "life-event-youth-01"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "State Department for Immigration & Citizen Services",
    },
  },
  {
    identity: {
      registryId: "upr-inst-crs-002",
      slug: "institution-crs",
      objectType: "Institution",
      displayName: "Civil Registration Services (CRS)",
      description: "Department responsible for issuing official birth and death certificates.",
    },
    ownership: {
      canonicalOwner: "Organization Domain",
      sourceTable: "institutions",
      sourceRouter: "institutions",
      sourceService: "Directory Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["CRS", "Births & Deaths Dept"],
      synonyms: ["civil registration services"],
      searchKeywords: ["crs", "civil registration", "birth certificate office"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: [],
      referencedBy: ["life-event-birth-02"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "State Department for Citizen Services",
    },
  },
  {
    identity: {
      registryId: "upr-inst-immigration-003",
      slug: "institution-immigration",
      objectType: "Institution",
      displayName: "Directorate of Immigration Services",
      description: "State agency responsible for passports, visas, work permits, and border control.",
    },
    ownership: {
      canonicalOwner: "Organization Domain",
      sourceTable: "institutions",
      sourceRouter: "institutions",
      sourceService: "Directory Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Nyayo House Immigration", "Immigration Dept"],
      synonyms: ["directorate of immigration services"],
      searchKeywords: ["immigration", "nyayo house", "passport office"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: [],
      referencedBy: ["intent-passport"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "State Department for Immigration",
    },
  },
  {
    identity: {
      registryId: "upr-inst-sha-004",
      slug: "institution-sha",
      objectType: "Institution",
      displayName: "Social Health Authority (SHA)",
      description: "Statutory body managing Taifa Care national health insurance fund.",
    },
    ownership: {
      canonicalOwner: "Organization Domain",
      sourceTable: "institutions",
      sourceRouter: "institutions",
      sourceService: "Directory Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["SHA", "Taifa Care Health"],
      synonyms: ["social health authority", "nhif successor"],
      searchKeywords: ["sha", "social health authority", "taifa care"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: [],
      referencedBy: ["intent-sha-registration"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Ministry of Health Liaison",
    },
  },

  // --- PLATFORM / ROUTER OBJECTS ---
  {
    identity: {
      registryId: "upr-plt-router-pel",
      slug: "router-pel",
      objectType: "Router",
      displayName: "Platform Execution Layer tRPC Router",
      description: "API router exposing pel.execute(), pel.resume(), and offline bundle compilation.",
    },
    ownership: {
      canonicalOwner: "PEL Core",
      sourceTable: "pel_execution_logs",
      sourceRouter: "pel",
      sourceService: "tRPC App Router",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.0",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["PEL Router", "Execution API"],
      synonyms: ["trpc pel router"],
      searchKeywords: ["router", "trpc", "pel router", "api endpoint"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-pel"],
      referencedBy: ["journey-national-id"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-25T00:00:00Z",
      verifiedBy: "Lead System Architect",
    },
  },

  // --- SPRINT 5 SPREAD: OFFICIAL DOCUMENTS REGISTRY & KNOWLEDGE GRAPH ---
  {
    identity: {
      registryId: "upr-doc-001",
      slug: "doc-national-id",
      objectType: "Specification",
      displayName: "Official Document: Kenyan National Identity Card",
      description: "Primary citizen identity document issued by National Registration Bureau.",
    },
    ownership: {
      canonicalOwner: "Official Documents Registry",
      sourceTable: "official_documents",
      sourceRouter: "psa",
      sourceService: "Document Model Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.2.0",
      platformVersion: "v1.2",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["National ID", "Maisha Card", "Kitambulisho"],
      synonyms: ["kenya identity card", "3rd gen id"],
      searchKeywords: ["id", "identity", "national id", "kitambulisho", "maisha"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac"],
      referencedBy: ["intent-lost-id", "intent-passport"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-26T00:00:00Z",
      verifiedBy: "National Registration Bureau",
    },
  },
  {
    identity: {
      registryId: "upr-doc-002",
      slug: "doc-passport",
      objectType: "Specification",
      displayName: "Official Document: EAC e-Passport",
      description: "East African Community biometric travel document issued by Immigration.",
    },
    ownership: {
      canonicalOwner: "Official Documents Registry",
      sourceTable: "official_documents",
      sourceRouter: "psa",
      sourceService: "Document Model Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.1.0",
      platformVersion: "v1.2",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["Passport", "e-Passport", "Travel Document"],
      synonyms: ["eac passport", "ordinary passport"],
      searchKeywords: ["passport", "travel", "immigration", "nyayo house"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["doc-national-id"],
      referencedBy: ["intent-passport"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-26T00:00:00Z",
      verifiedBy: "Department of Immigration Services",
    },
  },
  {
    identity: {
      registryId: "upr-doc-008",
      slug: "doc-sha-card",
      objectType: "Specification",
      displayName: "Official Document: SHA Digital Health Membership ID",
      description: "Social Health Authority membership credential for universal healthcare access.",
    },
    ownership: {
      canonicalOwner: "Official Documents Registry",
      sourceTable: "official_documents",
      sourceRouter: "psa",
      sourceService: "Document Model Service",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.2",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["SHA Card", "SHIF Card", "Afya Yangu ID"],
      synonyms: ["social health insurance card", "nhif successor card"],
      searchKeywords: ["sha", "shif", "health card", "taifa care"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["doc-national-id"],
      referencedBy: ["intent-sha-registration"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-26T00:00:00Z",
      verifiedBy: "Social Health Authority",
    },
  },
  {
    identity: {
      registryId: "upr-db-table-022",
      slug: "table-official-documents",
      objectType: "DatabaseTable",
      displayName: "Official Documents Registry Table",
      description: "Drizzle table storing canonical Kenyan document specifications, issuing authorities, fees, and lifecycles.",
    },
    ownership: {
      canonicalOwner: "Drizzle Schema Engine",
      sourceTable: "official_documents",
      sourceRouter: "psa",
      sourceService: "Database Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.0.0",
      platformVersion: "v1.2",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["official_documents", "Document Table"],
      synonyms: ["canonical document schema"],
      searchKeywords: ["table", "database", "official_documents", "drizzle"],
    },
    platformMetadata: {
      searchable: true,
      executable: false,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac"],
      referencedBy: ["doc-national-id", "doc-passport"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-26T00:00:00Z",
      verifiedBy: "Sprint 5 DER Governance Audit",
    },
  },
  {
    identity: {
      registryId: "upr-mig-022",
      slug: "migration-0022-national-knowledge-service-expansion",
      objectType: "DatabaseMigration",
      displayName: "Migration 0022: National Knowledge & Service Expansion",
      description: "Additive schema migration introducing official_documents, service_quality_scores, national_relationship_graph, and knowledge_governance_logs.",
    },
    ownership: {
      canonicalOwner: "Universal Migration Registry",
      sourceTable: "official_documents",
      sourceRouter: "psa",
      sourceService: "UMR Migration Engine",
    },
    governance: {
      lifecycleStatus: "ACTIVE",
      schemaVersion: "1.2.0",
      platformVersion: "v1.2",
    },
    jurisdiction: {
      jurisdiction: "NATIONAL",
      counties: ["All"],
    },
    aiMetadata: {
      aliases: ["0022_national_knowledge_service_expansion.sql", "Migration 0022"],
      synonyms: ["nkse migration", "sprint 5 migration"],
      searchKeywords: ["migration", "0022", "sprint 5", "umr"],
    },
    platformMetadata: {
      searchable: true,
      executable: true,
      offlineAvailable: true,
      analyticsEnabled: true,
    },
    relationships: {
      dependsOn: ["constitution-dac"],
      referencedBy: ["table-official-documents"],
      childObjects: [],
    },
    verification: {
      verified: true,
      verifiedAt: "2026-07-26T00:00:00Z",
      verifiedBy: "Universal Migration Registry v1.0",
    },
  },
];

/**
 * Universal Platform Registry Engine & Validation Service
 */
export class UniversalPlatformRegistry {
  private registry: Map<string, UprRegistryEntry> = new Map();

  constructor(initialEntries: UprRegistryEntry[] = INITIAL_UPR_REGISTRY) {
    for (const entry of initialEntries) {
      this.registry.set(entry.identity.slug, entry);
    }
  }

  /**
   * List all registered platform objects with optional type filter
   */
  public listObjects(typeFilter?: RegistryObjectType): UprRegistryEntry[] {
    const list = Array.from(this.registry.values());
    if (!typeFilter) return list;
    return list.filter((e) => e.identity.objectType === typeFilter);
  }

  /**
   * Get single registry entry by immutable slug
   */
  public getObjectBySlug(slug: string): UprRegistryEntry | undefined {
    return this.registry.get(slug);
  }

  /**
   * Get single registry entry by UUID registryId
   */
  public getObjectById(registryId: string): UprRegistryEntry | undefined {
    for (const entry of this.registry.values()) {
      if (entry.identity.registryId === registryId) return entry;
    }
    return undefined;
  }

  /**
   * Universal search across registered entries (displayName, slug, keywords, aliases)
   */
  public searchObjects(query: string): UprRegistryEntry[] {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return this.listObjects();

    return Array.from(this.registry.values()).filter((entry) => {
      const matchName = entry.identity.displayName.toLowerCase().includes(normalized);
      const matchSlug = entry.identity.slug.toLowerCase().includes(normalized);
      const matchDesc = entry.identity.description.toLowerCase().includes(normalized);
      const matchOwner = entry.ownership.canonicalOwner.toLowerCase().includes(normalized);
      const matchType = entry.identity.objectType.toLowerCase().includes(normalized);
      const matchKeywords = entry.aiMetadata.searchKeywords.some((k) =>
        k.toLowerCase().includes(normalized)
      );
      const matchAliases = entry.aiMetadata.aliases.some((a) =>
        a.toLowerCase().includes(normalized)
      );

      return (
        matchName ||
        matchSlug ||
        matchDesc ||
        matchOwner ||
        matchType ||
        matchKeywords ||
        matchAliases
      );
    });
  }

  /**
   * Register a new canonical object entering the platform
   */
  public registerObject(entry: UprRegistryEntry): { success: boolean; message: string } {
    if (this.registry.has(entry.identity.slug)) {
      return {
        success: false,
        message: `Duplicate slug '${entry.identity.slug}' already registered in UPR.`,
      };
    }

    // Check duplicate UUID
    for (const existing of this.registry.values()) {
      if (existing.identity.registryId === entry.identity.registryId) {
        return {
          success: false,
          message: `Duplicate registryId '${entry.identity.registryId}' already exists in UPR.`,
        };
      }
    }

    this.registry.set(entry.identity.slug, entry);
    return {
      success: true,
      message: `Successfully registered '${entry.identity.displayName}' [${entry.identity.slug}] in UPR.`,
    };
  }

  /**
   * Update governance or metadata of an existing entry
   */
  public updateMetadata(
    slug: string,
    updates: Partial<Omit<UprRegistryEntry, "identity">>
  ): { success: boolean; message: string; entry?: UprRegistryEntry } {
    const existing = this.registry.get(slug);
    if (!existing) {
      return {
        success: false,
        message: `Registry entry with slug '${slug}' not found.`,
      };
    }

    const updatedEntry: UprRegistryEntry = {
      ...existing,
      ownership: { ...existing.ownership, ...(updates.ownership || {}) },
      governance: { ...existing.governance, ...(updates.governance || {}) },
      jurisdiction: { ...existing.jurisdiction, ...(updates.jurisdiction || {}) },
      aiMetadata: { ...existing.aiMetadata, ...(updates.aiMetadata || {}) },
      platformMetadata: { ...existing.platformMetadata, ...(updates.platformMetadata || {}) },
      relationships: { ...existing.relationships, ...(updates.relationships || {}) },
      verification: { ...existing.verification, ...(updates.verification || {}) },
    };

    this.registry.set(slug, updatedEntry);
    return {
      success: true,
      message: `Updated metadata for '${slug}'.`,
      entry: updatedEntry,
    };
  }

  /**
   * Find duplicate slugs or registry IDs
   */
  public findDuplicates(): { duplicateSlugs: string[]; duplicateUuids: string[] } {
    const slugs = new Set<string>();
    const duplicateSlugs: string[] = [];

    const uuids = new Set<string>();
    const duplicateUuids: string[] = [];

    for (const entry of this.registry.values()) {
      if (slugs.has(entry.identity.slug)) duplicateSlugs.push(entry.identity.slug);
      else slugs.add(entry.identity.slug);

      if (uuids.has(entry.identity.registryId)) duplicateUuids.push(entry.identity.registryId);
      else uuids.add(entry.identity.registryId);
    }

    return { duplicateSlugs, duplicateUuids };
  }

  /**
   * Find orphan objects (objects with zero dependencies and zero references)
   */
  public findOrphans(): string[] {
    const orphans: string[] = [];
    for (const entry of this.registry.values()) {
      const hasNoDepends = entry.relationships.dependsOn.length === 0;
      const hasNoRefs = entry.relationships.referencedBy.length === 0;
      const isNotConstitution = entry.identity.objectType !== "Constitution";

      if (hasNoDepends && hasNoRefs && isNotConstitution) {
        orphans.push(entry.identity.slug);
      }
    }
    return orphans;
  }

  /**
   * Build master platform dependency graph nodes from UPR relationships
   */
  public getDependencyGraph(): UprDependencyGraphNode[] {
    return Array.from(this.registry.values()).map((e) => ({
      registryId: e.identity.registryId,
      slug: e.identity.slug,
      displayName: e.identity.displayName,
      objectType: e.identity.objectType,
      dependsOn: e.relationships.dependsOn,
      referencedBy: e.relationships.referencedBy,
    }));
  }

  /**
   * Complete platform integrity validation engine
   */
  public validateRegistry(): UprValidationResult {
    const entries = Array.from(this.registry.values());
    const { duplicateSlugs, duplicateUuids } = this.findDuplicates();
    const orphanObjects = this.findOrphans();

    const brokenReferences: string[] = [];
    const missingOwners: string[] = [];
    const missingSourceTables: string[] = [];
    const missingRouters: string[] = [];
    const deprecatedInUse: string[] = [];

    const validSlugs = new Set(entries.map((e) => e.identity.slug));

    for (const entry of entries) {
      // Check broken dependency links
      for (const depSlug of entry.relationships.dependsOn) {
        if (!validSlugs.has(depSlug)) {
          brokenReferences.push(`Entry '${entry.identity.slug}' depends on unknown slug '${depSlug}'`);
        }
      }

      // Check missing canonical owners
      if (!entry.ownership.canonicalOwner || entry.ownership.canonicalOwner.trim() === "") {
        missingOwners.push(entry.identity.slug);
      }

      // Check missing source tables
      if (!entry.ownership.sourceTable || entry.ownership.sourceTable.trim() === "") {
        missingSourceTables.push(entry.identity.slug);
      }

      // Check missing routers
      if (!entry.ownership.sourceRouter || entry.ownership.sourceRouter.trim() === "") {
        missingRouters.push(entry.identity.slug);
      }

      // Check deprecated in use
      if (entry.governance.lifecycleStatus === "DEPRECATED" && entry.relationships.referencedBy.length > 0) {
        deprecatedInUse.push(entry.identity.slug);
      }
    }

    const isValid =
      duplicateSlugs.length === 0 &&
      duplicateUuids.length === 0 &&
      brokenReferences.length === 0 &&
      missingOwners.length === 0 &&
      missingSourceTables.length === 0 &&
      missingRouters.length === 0 &&
      deprecatedInUse.length === 0;

    return {
      isValid,
      totalRegisteredObjects: entries.length,
      duplicateSlugs,
      duplicateUuids,
      orphanObjects,
      brokenReferences,
      missingOwners,
      missingSourceTables,
      missingRouters,
      deprecatedInUse,
      validationTimestamp: new Date().toISOString(),
    };
  }
}

// Global Singleton Instance of Universal Platform Registry
export const uprInstance = new UniversalPlatformRegistry();
