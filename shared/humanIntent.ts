export const HUMAN_INTENT_TARGET_TYPES = [
  "journey",
  "organization",
  "knowledge",
  "document",
  "location",
  "service",
  "regulation",
] as const;

export type HumanIntentTargetType = (typeof HUMAN_INTENT_TARGET_TYPES)[number];

export const HUMAN_INTENT_CATALOG = [
  ["find-health-support", "Find health support", "health", "Find trustworthy health services, journeys, information, and local support.", ["health", "clinic", "hospital", "treatment"]],
  ["manage-mental-wellbeing", "Manage mental wellbeing", "health", "Find mental wellbeing guidance, care, and support pathways.", ["mental health", "wellbeing", "counselling", "stress"]],
  ["protect-personal-safety", "Protect personal safety", "safety", "Find urgent and non-urgent personal safety information and response pathways.", ["safety", "danger", "violence", "protection"]],
  ["resolve-family-matters", "Resolve family matters", "family", "Navigate family, caregiving, child, and household matters.", ["family", "child", "caregiving", "household"]],
  ["secure-housing", "Secure housing", "housing", "Find housing rights, shelter, tenancy, and home-related support.", ["housing", "tenant", "rent", "shelter"]],
  ["access-food-and-basic-needs", "Access food and basic needs", "basic_needs", "Find food, essential supplies, and basic-needs assistance.", ["food", "basic needs", "relief", "support"]],
  ["find-work-and-income", "Find work and income", "employment", "Find work, livelihood, income, and employment-rights pathways.", ["work", "job", "income", "employment"]],
  ["start-or-grow-a-business", "Start or grow a business", "business", "Find business registration, finance, compliance, and growth support.", ["business", "enterprise", "trade", "startup"]],
  ["learn-and-build-skills", "Learn and build skills", "education", "Find education, training, certification, and skill-building opportunities.", ["education", "training", "skills", "learning"]],
  ["manage-money-and-debt", "Manage money and debt", "financial", "Find financial literacy, benefits, debt, and consumer-protection support.", ["money", "debt", "finance", "benefits"]],
  ["access-public-services", "Access public services", "public_services", "Find and complete public-service processes with verified requirements.", ["public service", "government", "application", "permit"]],
  ["understand-rights-and-law", "Understand rights and law", "legal", "Find clear, verified legal rights, obligations, and regulatory information.", ["rights", "law", "legal", "regulation"]],
  ["resolve-a-dispute", "Resolve a dispute", "legal", "Find fair dispute-resolution, complaint, and justice pathways.", ["dispute", "complaint", "justice", "mediation"]],
  ["navigate-justice-processes", "Navigate justice processes", "legal", "Understand judicial and justice-system processes without substituting professional advice.", ["court", "justice", "case", "legal process"]],
  ["move-or-relocate", "Move or relocate", "mobility", "Find relocation, migration, transport, and local-settlement support.", ["move", "relocate", "migration", "transport"]],
  ["care-for-someone", "Care for someone", "care", "Find support for caregiving, disability, older persons, and dependants.", ["care", "caregiver", "disability", "older person"]],
  ["plan-for-a-life-event", "Plan for a life event", "life_events", "Prepare for major life events with structured, rights-aware pathways.", ["birth", "death", "marriage", "life event"]],
  ["recover-from-an-emergency", "Recover from an emergency", "emergency", "Find recovery, continuity, and resilience information after an emergency.", ["emergency", "recovery", "disaster", "crisis"]],
  ["prepare-for-risk", "Prepare for risk", "safety", "Find prevention, preparedness, and resilience information before risk escalates.", ["risk", "preparedness", "resilience", "warning"]],
  ["participate-in-community", "Participate in community", "community", "Find community participation, civic engagement, and mutual-support pathways.", ["community", "participation", "civic", "volunteer"]],
  ["access-digital-support", "Access digital support", "digital", "Find safe digital access, identity, connectivity, and digital-literacy support.", ["digital", "internet", "identity", "technology"]],
  ["find-trusted-information", "Find trusted information", "information", "Find verified, current, understandable information and source provenance.", ["trusted information", "verified", "knowledge", "source"]],
  ["save-or-resume-progress", "Save or resume progress", "continuity", "Continue a saved journey, recover progress, or prepare an offline alternative.", ["resume", "continue", "save progress", "offline"]],
  ["find-nearby-support", "Find nearby support", "location", "Find location-aware support while respecting privacy and accessibility needs.", ["nearby", "location", "local", "directions"]],
] as const;

export function isHumanIntentTargetType(value: string): value is HumanIntentTargetType {
  return HUMAN_INTENT_TARGET_TYPES.includes(value as HumanIntentTargetType);
}

/**
 * Canonical mapping blueprint used by migration review and focused tests.
 * A mapping establishes an accountable resolution surface, not fabricated content.
 */
export function humanIntentMappingBlueprints() {
  return HUMAN_INTENT_CATALOG.flatMap(([slug, _label, _category, _description, terms]) =>
    HUMAN_INTENT_TARGET_TYPES.map((targetType, index) => ({
      intentSlug: slug,
      targetType,
      selector: { intentSlug: slug, terms },
      sortOrder: index + 1,
    }))
  );
}
