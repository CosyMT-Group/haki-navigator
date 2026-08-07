-- HAKI: opportunities, pcp_announcements, notice_tags — Wave 1
-- opportunities: jobs, tenders, grants relevant to Kenya civic/water/legal sector
-- pcp_announcements: platform-level announcements for Kenyan users
-- notice_tags: tags for existing notices (IDs 1-5 confirmed in live DB)

-- ─── OPPORTUNITIES ────────────────────────────────────────────────────────────
INSERT INTO opportunities (
  title, type, provider, description, eligibility, "targetDomains", "targetLifeStages",
  amount, currency, deadline, "applicationUrl", county, jurisdiction,
  "isActive", "lastVerifiedAt", "sourceName", "sourceUrl", "createdAt", "updatedAt"
) VALUES

-- Water sector tenders
('Water Treatment Plant Construction — Nairobi County', 'tender',
 'Nairobi City Water and Sewerage Company',
 'Tender for the design, supply, installation and commissioning of a 5 MLD water treatment plant in Nairobi. Open to registered water treatment companies with relevant experience.',
 '["Registered company in Kenya", "Minimum 3 similar projects", "Valid tax compliance certificate", "NEMA EIA approval required"]',
 '["water", "infrastructure", "environment"]',
 '["entrepreneur", "large-business"]',
 'KSh 50M - 150M (estimate - to verify)', 'KES', 'Rolling — check NCWSC website',
 'https://www.nairobiwater.co.ke/tenders', 'Nairobi', 'KE',
 true, NOW(), 'Nairobi City Water and Sewerage Company', 'https://www.nairobiwater.co.ke', NOW(), NOW()),

('Borehole Drilling Services — County Government', 'tender',
 'Various County Governments',
 'County governments periodically tender for borehole drilling and equipping services for rural water supply. Check individual county procurement portals for current tenders.',
 '["Registered drilling company", "Valid tax compliance certificate", "Relevant equipment and experience"]',
 '["water", "infrastructure"]',
 '["entrepreneur", "msme"]',
 'Varies by county and scope', 'KES', 'Rolling — check county portals',
 'https://www.ppip.go.ke', NULL, 'KE',
 true, NOW(), 'Public Procurement Information Portal', 'https://www.ppip.go.ke', NOW(), NOW()),

-- Legal sector opportunities
('Legal Aid Volunteer Lawyer Programme — LSK', 'volunteer',
 'Law Society of Kenya',
 'LSK invites qualified advocates to volunteer in its legal aid programme providing free legal representation to indigent clients. Volunteers gain pro bono experience and LSK CPD points.',
 '["Qualified advocate with valid LSK practising certificate"]',
 '["legal", "justice"]',
 '["lawyer"]',
 NULL, 'KES', 'Open — ongoing programme',
 'https://www.lsk.or.ke/legal-aid', 'Nairobi', 'KE',
 true, NOW(), 'Law Society of Kenya', 'https://www.lsk.or.ke', NOW(), NOW()),

-- Education and training
('Kenya Water Institute Short Courses', 'training',
 'Kenya Water Institute',
 'KEWI offers short courses in water supply, sanitation, wastewater treatment and water resources management. Open to water sector professionals, government officers and NGO staff.',
 '["Open to all water sector professionals", "Relevant educational background preferred"]',
 '["water", "environment", "education"]',
 '["worker", "government-officer", "researcher"]',
 'KSh 15,000 - 80,000 per course (estimate - to verify)', 'KES', 'Rolling — check KEWI website',
 'https://www.kewi.or.ke/courses', NULL, 'KE',
 true, NOW(), 'Kenya Water Institute', 'https://www.kewi.or.ke', NOW(), NOW()),

-- Government employment
('Kenya Revenue Authority Graduate Recruitment', 'job',
 'Kenya Revenue Authority',
 'KRA periodically recruits graduates for various positions including tax officers, customs officers, IT officers and administrative staff. Check KRA website for current vacancies.',
 '["Kenyan citizen", "Relevant degree or diploma", "Age 35 years or below (for graduate entry)"]',
 '["employment", "government"]',
 '["student", "youth", "worker"]',
 'KSh 40,000 - 120,000 per month (Grade dependent)', 'KES', 'Rolling — check KRA website',
 'https://www.kra.go.ke/careers', NULL, 'KE',
 true, NOW(), 'Kenya Revenue Authority', 'https://www.kra.go.ke', NOW(), NOW()),

-- Business registration support
('eCitizen Business Registration — BRS', 'service',
 'Business Registration Service',
 'Register your business online through eCitizen. Sole proprietorships, partnerships and limited companies can be registered. Fast-tracked processing available.',
 '["Kenyan citizen or resident", "Valid national ID or passport", "KRA PIN"]',
 '["business", "employment"]',
 '["entrepreneur", "msme", "youth"]',
 'KSh 950 - 10,650 (varies by entity type)', 'KES', 'Open — ongoing service',
 'https://www.ecitizen.go.ke', NULL, 'KE',
 true, NOW(), 'Business Registration Service', 'https://www.brs.go.ke', NOW(), NOW()),

-- Healthcare
('NHIF Voluntary Membership Registration', 'service',
 'National Hospital Insurance Fund',
 'Kenyans not in formal employment can register for NHIF voluntary membership to access health insurance coverage for themselves and their dependants.',
 '["Kenyan citizen", "Not in formal employment (for voluntary membership)", "Valid national ID"]',
 '["health", "social-protection"]',
 '["entrepreneur", "msme", "farmer", "parent", "senior-citizen"]',
 'KSh 500 per month (voluntary contribution)', 'KES', 'Open — ongoing service',
 'https://www.nhif.or.ke/registration', NULL, 'KE',
 true, NOW(), 'National Hospital Insurance Fund', 'https://www.nhif.or.ke', NOW(), NOW()),

-- Youth and SME finance
('Youth Enterprise Development Fund Loans', 'grant',
 'Youth Enterprise Development Fund',
 'Government fund providing affordable loans to young Kenyans (18-35 years) to start or expand businesses. Loans available through constituency offices and partner financial institutions.',
 '["Kenyan citizen aged 18-35 years", "Viable business plan", "Group or individual application"]',
 '["business", "employment", "finance"]',
 '["youth", "entrepreneur", "msme"]',
 'KSh 10,000 - 500,000', 'KES', 'Rolling — check YEDF website',
 'https://www.youthfund.go.ke', NULL, 'KE',
 true, NOW(), 'Youth Enterprise Development Fund', 'https://www.youthfund.go.ke', NOW(), NOW()),

('Women Enterprise Fund Loans', 'grant',
 'Women Enterprise Fund',
 'Government fund providing affordable loans to women entrepreneurs to start or expand businesses. Available through constituency offices and partner financial institutions.',
 '["Kenyan woman aged 18 years or above", "Viable business plan", "Group or individual application"]',
 '["business", "employment", "finance"]',
 '["parent", "entrepreneur", "msme"]',
 'KSh 10,000 - 500,000', 'KES', 'Rolling — check WEF website',
 'https://www.wef.co.ke', NULL, 'KE',
 true, NOW(), 'Women Enterprise Fund', 'https://www.wef.co.ke', NOW(), NOW()),

('Uwezo Fund Community Loans', 'grant',
 'Uwezo Fund',
 'Government fund providing interest-free loans to youth, women and persons with disabilities groups at constituency level to start or expand businesses.',
 '["Kenyan citizen", "Member of registered youth, women or PWD group", "Group must have a bank account"]',
 '["business", "employment", "finance"]',
 '["youth", "parent", "person-with-disability", "entrepreneur"]',
 'KSh 50,000 - 500,000 per group', 'KES', 'Rolling — check constituency offices',
 'https://www.uwezo.go.ke', NULL, 'KE',
 true, NOW(), 'Uwezo Fund', 'https://www.uwezo.go.ke', NOW(), NOW());

-- ─── PCP ANNOUNCEMENTS ────────────────────────────────────────────────────────
INSERT INTO pcp_announcements (
  key, title, message, "announcementType", severity, "jurisdictionCode",
  "targetAudience", "isActive", "startDate", "endDate", "createdAt", "updatedAt"
) VALUES

('welcome-haki-navigator-2026',
 'Welcome to Haki Navigator',
 'Haki Navigator is Kenya''s civic life-navigation platform. Use it to find government services, understand your rights, navigate civic journeys and connect with legal aid providers. The platform is free and available in English and Swahili.',
 'info', 'info', 'KE', 'all', true,
 NOW(), NULL, NOW(), NOW()),

('new-water-sector-intelligence',
 'New: Water Sector Organization Intelligence',
 'Haki Navigator now includes a comprehensive directory of water treatment, wastewater and sanitation organizations operating in Kenya and East Africa. Search for water sector companies, regulators, utilities and NGOs.',
 'feature', 'info', 'KE', 'all', true,
 NOW(), NULL, NOW(), NOW()),

('eia-requirement-reminder',
 'Reminder: EIA Required Before Construction',
 'All water and wastewater treatment plant projects require an Environmental Impact Assessment (EIA) licence from NEMA before construction begins. Failure to obtain an EIA licence is an offence under EMCA 1999. Apply early as processing takes 60-120 days.',
 'regulatory', 'warning', 'KE', 'all', true,
 NOW(), NULL, NOW(), NOW()),

('water-abstraction-permit-reminder',
 'Reminder: Water Abstraction Permit Required',
 'Any person or organization abstracting water from a river, lake, borehole or spring in Kenya requires a Water Abstraction Permit from the Water Resources Authority (WRA). Apply at your nearest WRA Regional Office.',
 'regulatory', 'info', 'KE', 'all', true,
 NOW(), NULL, NOW(), NOW()),

('business-registration-guide',
 'Register Your Business Online via eCitizen',
 'You can now register your business online through eCitizen (ecitizen.go.ke). Sole proprietorships cost KSh 950. Limited companies cost KSh 10,650. Processing takes 1-3 business days for online applications.',
 'service', 'info', 'KE', 'all', true,
 NOW(), NULL, NOW(), NOW());

-- ─── NOTICE TAGS ──────────────────────────────────────────────────────────────
-- Tags for existing notices (IDs 1-5 confirmed in live DB)
INSERT INTO notice_tags ("noticeId", tag) VALUES
(1, 'government'),
(1, 'official'),
(1, 'policy'),
(2, 'health'),
(2, 'public-health'),
(2, 'government'),
(3, 'legal'),
(3, 'rights'),
(3, 'justice'),
(4, 'education'),
(4, 'government'),
(4, 'policy'),
(5, 'water'),
(5, 'environment'),
(5, 'infrastructure');
