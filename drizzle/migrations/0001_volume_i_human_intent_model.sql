-- Volume I Chapter 3: additive canonical Human Intent taxonomy and target mappings.
-- PostgreSQL / Drizzle migration. Existing taxonomy and CKM records remain authoritative.

CREATE TABLE IF NOT EXISTS "human_intents" (
  "id" serial PRIMARY KEY NOT NULL,
  "slug" varchar(128) NOT NULL UNIQUE,
  "label" text NOT NULL,
  "category" varchar(64) NOT NULL,
  "description" text NOT NULL,
  "searchTerms" jsonb NOT NULL,
  "taxonomyCategorySlug" varchar(128),
  "lifecycleStatus" varchar(32) NOT NULL DEFAULT 'active',
  "coverageStatus" varchar(32) NOT NULL DEFAULT 'configured',
  "isActive" boolean NOT NULL DEFAULT true,
  "metadata" jsonb,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "human_intent_mappings" (
  "id" serial PRIMARY KEY NOT NULL,
  "intentId" integer NOT NULL,
  "targetType" varchar(32) NOT NULL,
  "selector" jsonb NOT NULL,
  "coverageStatus" varchar(32) NOT NULL DEFAULT 'configured',
  "isRequired" boolean NOT NULL DEFAULT true,
  "sortOrder" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  CONSTRAINT "human_intent_mappings_intent_target_unique" UNIQUE("intentId", "targetType")
);

CREATE INDEX IF NOT EXISTS "human_intents_active_category_idx" ON "human_intents" ("isActive", "category");
CREATE INDEX IF NOT EXISTS "human_intent_mappings_intent_idx" ON "human_intent_mappings" ("intentId", "targetType");

INSERT INTO "human_intents" ("slug", "label", "category", "description", "searchTerms", "coverageStatus", "metadata") VALUES
  ('find-health-support','Find health support','health','Find trustworthy health services, journeys, information, and local support.','["health","clinic","hospital","treatment"]','configured','{"volume":"I","chapter":3}'),
  ('manage-mental-wellbeing','Manage mental wellbeing','health','Find mental wellbeing guidance, care, and support pathways.','["mental health","wellbeing","counselling","stress"]','configured','{"volume":"I","chapter":3}'),
  ('protect-personal-safety','Protect personal safety','safety','Find urgent and non-urgent personal safety information and response pathways.','["safety","danger","violence","protection"]','configured','{"volume":"I","chapter":3}'),
  ('resolve-family-matters','Resolve family matters','family','Navigate family, caregiving, child, and household matters.','["family","child","caregiving","household"]','configured','{"volume":"I","chapter":3}'),
  ('secure-housing','Secure housing','housing','Find housing rights, shelter, tenancy, and home-related support.','["housing","tenant","rent","shelter"]','configured','{"volume":"I","chapter":3}'),
  ('access-food-and-basic-needs','Access food and basic needs','basic_needs','Find food, essential supplies, and basic-needs assistance.','["food","basic needs","relief","support"]','configured','{"volume":"I","chapter":3}'),
  ('find-work-and-income','Find work and income','employment','Find work, livelihood, income, and employment-rights pathways.','["work","job","income","employment"]','configured','{"volume":"I","chapter":3}'),
  ('start-or-grow-a-business','Start or grow a business','business','Find business registration, finance, compliance, and growth support.','["business","enterprise","trade","startup"]','configured','{"volume":"I","chapter":3}'),
  ('learn-and-build-skills','Learn and build skills','education','Find education, training, certification, and skill-building opportunities.','["education","training","skills","learning"]','configured','{"volume":"I","chapter":3}'),
  ('manage-money-and-debt','Manage money and debt','financial','Find financial literacy, benefits, debt, and consumer-protection support.','["money","debt","finance","benefits"]','configured','{"volume":"I","chapter":3}'),
  ('access-public-services','Access public services','public_services','Find and complete public-service processes with verified requirements.','["public service","government","application","permit"]','configured','{"volume":"I","chapter":3}'),
  ('understand-rights-and-law','Understand rights and law','legal','Find clear, verified legal rights, obligations, and regulatory information.','["rights","law","legal","regulation"]','configured','{"volume":"I","chapter":3}'),
  ('resolve-a-dispute','Resolve a dispute','legal','Find fair dispute-resolution, complaint, and justice pathways.','["dispute","complaint","justice","mediation"]','configured','{"volume":"I","chapter":3}'),
  ('navigate-justice-processes','Navigate justice processes','legal','Understand judicial and justice-system processes without substituting professional advice.','["court","justice","case","legal process"]','configured','{"volume":"I","chapter":3}'),
  ('move-or-relocate','Move or relocate','mobility','Find relocation, migration, transport, and local-settlement support.','["move","relocate","migration","transport"]','configured','{"volume":"I","chapter":3}'),
  ('care-for-someone','Care for someone','care','Find support for caregiving, disability, older persons, and dependants.','["care","caregiver","disability","older person"]','configured','{"volume":"I","chapter":3}'),
  ('plan-for-a-life-event','Plan for a life event','life_events','Prepare for major life events with structured, rights-aware pathways.','["birth","death","marriage","life event"]','configured','{"volume":"I","chapter":3}'),
  ('recover-from-an-emergency','Recover from an emergency','emergency','Find recovery, continuity, and resilience information after an emergency.','["emergency","recovery","disaster","crisis"]','configured','{"volume":"I","chapter":3}'),
  ('prepare-for-risk','Prepare for risk','safety','Find prevention, preparedness, and resilience information before risk escalates.','["risk","preparedness","resilience","warning"]','configured','{"volume":"I","chapter":3}'),
  ('participate-in-community','Participate in community','community','Find community participation, civic engagement, and mutual-support pathways.','["community","participation","civic","volunteer"]','configured','{"volume":"I","chapter":3}'),
  ('access-digital-support','Access digital support','digital','Find safe digital access, identity, connectivity, and digital-literacy support.','["digital","internet","identity","technology"]','configured','{"volume":"I","chapter":3}'),
  ('find-trusted-information','Find trusted information','information','Find verified, current, understandable information and source provenance.','["trusted information","verified","knowledge","source"]','configured','{"volume":"I","chapter":3}'),
  ('save-or-resume-progress','Save or resume progress','continuity','Continue a saved journey, recover progress, or prepare an offline alternative.','["resume","continue","save progress","offline"]','configured','{"volume":"I","chapter":3}'),
  ('find-nearby-support','Find nearby support','location','Find location-aware support while respecting privacy and accessibility needs.','["nearby","location","local","directions"]','configured','{"volume":"I","chapter":3}')
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "human_intent_mappings" ("intentId", "targetType", "selector", "coverageStatus", "isRequired", "sortOrder")
SELECT i."id", targets."targetType", jsonb_build_object('intentSlug', i."slug", 'terms', i."searchTerms"), 'configured', true, targets."sortOrder"
FROM "human_intents" i
CROSS JOIN (VALUES
  ('journey', 1), ('organization', 2), ('knowledge', 3), ('document', 4), ('location', 5), ('service', 6), ('regulation', 7)
) AS targets("targetType", "sortOrder")
ON CONFLICT ("intentId", "targetType") DO NOTHING;
