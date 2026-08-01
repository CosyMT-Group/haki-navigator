-- Real Kenya Life Navigation Journey Templates & Taxonomy
-- Based on actual citizen scenarios from Kenya's institutional landscape

-- 1. TAXONOMY CATEGORIES (Life Situation Categories)
INSERT INTO "taxonomy_categories" (
  "id", "slug", "parentSlug", "jurisdiction", "label", "description", 
  "icon", "colorToken", "sortOrder", "isPinned", "isActive", 
  "exampleQuery", "journeyDomain", "createdAt", "updatedAt"
) VALUES
(1, 'legal-disputes', NULL, 'KE', 'Legal Disputes', 'Navigate legal conflicts, contracts, and disputes', 'scales', 'bg-red-50', 1, true, true, 'I have a dispute with my landlord', 'legal', NOW(), NOW()),
(2, 'housing-land', NULL, 'KE', 'Housing & Land', 'Property ownership, tenancy, and land rights', 'home', 'bg-blue-50', 2, true, true, 'My landlord is trying to evict me', 'housing', NOW(), NOW()),
(3, 'business-registration', NULL, 'KE', 'Business Registration', 'Start, register, and formalize a business', 'briefcase', 'bg-green-50', 3, true, true, 'I want to start a small business', 'business', NOW(), NOW()),
(4, 'healthcare-access', NULL, 'KE', 'Healthcare Access', 'Medical services, insurance, and health rights', 'heart', 'bg-pink-50', 4, true, true, 'I need to register for health insurance', 'health', NOW(), NOW()),
(5, 'education-training', NULL, 'KE', 'Education & Training', 'School enrollment, scholarships, and skills training', 'book', 'bg-purple-50', 5, true, true, 'I need to register my child for school', 'education', NOW(), NOW()),
(6, 'employment-labor', NULL, 'KE', 'Employment & Labor', 'Job rights, contracts, and workplace disputes', 'users', 'bg-orange-50', 6, true, true, 'I was fired without proper notice', 'employment', NOW(), NOW()),
(7, 'civil-registration', NULL, 'KE', 'Civil Registration', 'Birth, marriage, death certificates', 'id-card', 'bg-indigo-50', 7, true, true, 'I need to register my newborn', 'civil', NOW(), NOW()),
(8, 'tax-compliance', NULL, 'KE', 'Tax & Compliance', 'Income tax, business taxes, and compliance', 'calculator', 'bg-yellow-50', 8, true, true, 'I need to file my income tax return', 'tax', NOW(), NOW()),
(9, 'family-matters', NULL, 'KE', 'Family Matters', 'Marriage, divorce, child custody, inheritance', 'users-3', 'bg-rose-50', 9, true, true, 'I need to file for child support', 'family', NOW(), NOW()),
(10, 'consumer-rights', NULL, 'KE', 'Consumer Rights', 'Product defects, unfair trading, complaints', 'shopping-cart', 'bg-teal-50', 10, true, true, 'I bought a defective product', 'consumer', NOW(), NOW());

-- 2. JOURNEY TEMPLATES (Real Kenya Life Navigation Workflows)
INSERT INTO "journey_templates" (
  "id", "slug", "title", "domain", "situationTriggers", "description", 
  "jurisdiction", "estimatedDays", "complexity", "tags", "isActive", 
  "lastVerifiedAt", "verifiedBy", "createdAt", "updatedAt"
) VALUES
-- Housing & Tenancy
(1, 'eviction-defense', 'Defend Against Unlawful Eviction', 'housing', '["landlord eviction notice", "tenant rights violation"]', 
 'Step-by-step guide to challenge an unlawful eviction in Kenya. Includes legal grounds, documentation requirements, and court procedures.', 
 'KE', 30, 'high', '["legal", "housing", "tenant-rights", "court"]', true, NOW(), 'system', NOW(), NOW()),

-- Business Registration
(2, 'business-registration-sole-trader', 'Register as a Sole Trader', 'business', '["start business", "self-employment", "sole proprietor"]', 
 'Complete guide to registering a sole trader business in Kenya. Covers business name registration, tax registration (KRA), and licensing requirements.', 
 'KE', 14, 'medium', '["business", "registration", "kra", "licensing"]', true, NOW(), 'system', NOW(), NOW()),

(3, 'business-registration-limited-company', 'Register a Limited Company', 'business', '["start company", "limited liability", "incorporation"]', 
 'Detailed process for incorporating a limited company in Kenya. Includes memorandum of association, articles of association, and registration with AGPO.', 
 'KE', 21, 'high', '["business", "company", "registration", "agpo"]', true, NOW(), 'system', NOW(), NOW()),

-- Healthcare
(4, 'nhif-registration', 'Register for NHIF Health Insurance', 'health', '["health insurance", "nhif", "medical coverage", "healthcare access"]', 
 'Guide to registering for National Hospital Insurance Fund (NHIF) coverage in Kenya. Includes contribution rates, benefits, and claim procedures.', 
 'KE', 7, 'low', '["health", "insurance", "nhif", "coverage"]', true, NOW(), 'system', NOW(), NOW()),

(5, 'access-public-healthcare', 'Access Public Healthcare Services', 'health', '["medical care", "hospital", "clinic", "healthcare facility"]', 
 'How to access public health facilities in Kenya. Includes finding nearest facility, registration, and understanding service charges.', 
 'KE', 1, 'low', '["health", "public-health", "facilities", "access"]', true, NOW(), 'system', NOW(), NOW()),

-- Civil Registration
(6, 'birth-certificate-registration', 'Register a Birth Certificate', 'civil', '["newborn registration", "birth certificate", "civil registration"]', 
 'Process for registering a newborn and obtaining a birth certificate in Kenya. Includes required documents and registration offices.', 
 'KE', 14, 'low', '["civil", "registration", "birth", "documentation"]', true, NOW(), 'system', NOW(), NOW()),

(7, 'marriage-registration', 'Register a Marriage', 'civil', '["marriage", "wedding", "civil registration", "legal marriage"]', 
 'Guide to legally registering a marriage in Kenya. Covers civil, Islamic, and customary marriage registration procedures.', 
 'KE', 30, 'medium', '["civil", "registration", "marriage", "legal"]', true, NOW(), 'system', NOW(), NOW()),

-- Employment & Labor
(8, 'wrongful-termination-claim', 'Challenge Wrongful Termination', 'employment', '["fired", "dismissed", "termination", "employment dispute"]', 
 'Step-by-step guide to challenging wrongful termination in Kenya. Includes labor law rights, documentation, and dispute resolution procedures.', 
 'KE', 45, 'high', '["employment", "labor", "dispute", "court"]', true, NOW(), 'system', NOW(), NOW()),

-- Tax Compliance
(9, 'income-tax-filing', 'File Your Income Tax Return', 'tax', '["income tax", "tax filing", "kra", "self-employed"]', 
 'Complete guide to filing income tax returns with KRA (Kenya Revenue Authority). Includes deadlines, required documents, and filing methods.', 
 'KE', 5, 'medium', '["tax", "kra", "compliance", "filing"]', true, NOW(), 'system', NOW(), NOW()),

-- Legal Disputes
(10, 'small-claims-court', 'File a Small Claims Case', 'legal', '["small claim", "debt recovery", "dispute", "court"]', 
 'Guide to filing a case in small claims court in Kenya. Covers jurisdiction limits, filing procedures, and evidence requirements.', 
 'KE', 60, 'medium', '["legal", "court", "dispute", "claims"]', true, NOW(), 'system', NOW(), NOW());

-- 3. JOURNEY NODES (Steps within each journey) - Sample for eviction-defense journey
INSERT INTO "journey_nodes" (
  "id", "templateId", "stepNumber", "title", "description", 
  "institution", "institutionType", "requiredDocuments", "estimatedDays", 
  "createdAt", "updatedAt"
) VALUES
(1, 1, 1, 'Understand Your Tenant Rights', 'Review Kenya Landlord and Tenant Act to understand your legal protections', 
 'Self-study', 'information', '["Landlord and Tenant Act (Cap 296)"]', 1, NOW(), NOW()),

(2, 1, 2, 'Gather Eviction Notice & Documentation', 'Collect the eviction notice and any related correspondence', 
 'Your home', 'personal', '["eviction-notice", "lease-agreement", "payment-records"]', 1, NOW(), NOW()),

(3, 1, 3, 'Assess Legality of Eviction', 'Review notice period, grounds, and compliance with legal requirements', 
 'Legal Aid Center', 'legal-aid', '["eviction-notice", "lease-agreement"]', 2, NOW(), NOW()),

(4, 1, 4, 'File Objection with Landlord', 'Send formal written objection citing legal grounds', 
 'Landlord address', 'personal', '["written-objection", "evidence"]', 3, NOW(), NOW()),

(5, 1, 5, 'Seek Legal Representation', 'Contact legal aid organizations or hire attorney if needed', 
 'Legal Aid Center', 'legal-aid', '["legal-aid-contacts", "attorney-list"]', 2, NOW(), NOW()),

(6, 1, 6, 'File Case in Magistrate Court', 'Prepare and file case documents with local magistrate court', 
 'Magistrate Court', 'court', '["court-application", "evidence", "affidavit"]', 5, NOW(), NOW());

-- 4. ACTIVE JOURNEYS (Sample user journeys in progress)
INSERT INTO "active_journeys" (
  "id", "userId", "forMemberId", "templateId", "resumeCode", "state", 
  "currentNodeId", "situationText", "userAnswers", "notes", "isActive", 
  "completedAt", "createdAt", "updatedAt"
) VALUES
(1, 1, NULL, 1, 'EVCT2024', 'S3_JOURNEY_IN_PROGRESS', 3, 
 'My landlord gave me a 7-day eviction notice without proper legal grounds. I have lived here for 3 years and paid rent on time.', 
 '{"node_1": "completed", "node_2": "completed", "node_3": "in_progress", "has_lease": "yes", "notice_period": "7_days"}', 
 'Tenant claims notice period is too short and no valid grounds provided. Reviewed lease agreement - appears to be valid.', 
 true, NULL, NOW(), NOW()),

(2, 2, NULL, 2, 'BSNS2024', 'S2_JOURNEY_PRESENTED', NULL, 
 'I want to start a small retail business selling mobile phone accessories', 
 '{"business_type": "retail", "location": "nairobi", "estimated_capital": "500000"}', 
 'User is ready to begin business registration process', 
 true, NULL, NOW(), NOW()),

(3, 3, NULL, 4, 'NHIF2024', 'S3_JOURNEY_IN_PROGRESS', 2, 
 'I need to register for NHIF to get health insurance coverage', 
 '{"employment_status": "self_employed", "income_range": "100000-200000", "has_id": "yes"}', 
 'Self-employed individual with stable income. Ready to complete NHIF registration.', 
 true, NULL, NOW(), NOW()),

(4, 4, NULL, 6, 'BRTH2024', 'S3_JOURNEY_IN_PROGRESS', 1, 
 'I need to register my newborn baby who was born 2 weeks ago', 
 '{"birth_date": "2026-07-08", "birth_location": "nairobi", "parents_married": "yes"}', 
 'Parents have all required documents. Birth registration in progress.', 
 true, NULL, NOW(), NOW()),

(5, 5, NULL, 9, 'TAXF2024', 'S2_JOURNEY_PRESENTED', NULL, 
 'I am a freelance consultant and need to file my income tax return for 2025', 
 '{"income_source": "freelance", "total_income": "2500000", "expenses_tracked": "yes"}', 
 'Freelancer with clear income records. Ready to proceed with tax filing.', 
 true, NULL, NOW(), NOW());

-- 5. ACTION COMPLETIONS (Track completed steps)
INSERT INTO "action_completions" (
  "id", "journeyId", "nodeId", "userId", "completedAt", "notes", 
  "wasBlocked", "blockReason"
) VALUES
(1, 1, 1, 1, NOW(), 'User read and understood tenant rights', false, NULL),
(2, 1, 2, 1, NOW(), 'Eviction notice and lease agreement collected', false, NULL),
(3, 3, 1, 3, NOW(), 'User gathered NHIF registration documents', false, NULL),
(4, 4, 1, 4, NOW(), 'Birth certificate application form completed', false, NULL);
