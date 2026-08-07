-- HAKI: user_archetype_journey_mappings, inclusion_profiles, ckm_administrative_areas — Wave 1
-- user_archetype_journey_mappings: links 30 archetypes to 18 journey templates with relevance scores
-- inclusion_profiles: one seed profile for user id=1 (the only user in the system)
-- ckm_administrative_areas: Kenya's 47 counties as canonical administrative areas

-- ─── USER ARCHETYPE JOURNEY MAPPINGS ─────────────────────────────────────────
-- archetypes: child=1,youth=2,student=3,parent=4,worker=5,employer=6,entrepreneur=7,msme=8,
--   large-business=9,farmer=10,exporter=11,importer=12,driver=13,traveller=14,migrant=15,
--   visitor=16,tourist=17,researcher=18,ngo=19,investor=20,journalist=21,lawyer=22,doctor=23,
--   pwdisability=24,senior=25,low-literacy=26,offline=27,govt-officer=28,community-leader=29,emergency-responder=30
-- journeys: eviction=1,biz-sole=2,biz-ltd=3,nhif=4,healthcare=5,birth=6,marriage=7,
--   termination=8,tax=9,small-claims=10,haki-idea=100,report-crime=101,replace-id=102,
--   landlord=103,arrest=104,emergency-health=105,labour=106,caj=107

INSERT INTO user_archetype_journey_mappings ("archetypeId", "journeyTemplateId", "relevanceScore", "coverageStatus", "createdAt") VALUES
-- CHILD (1): birth certificate, healthcare
(1, 6, 95, 'configured', NOW()), -- birth certificate
(1, 5, 85, 'configured', NOW()), -- healthcare
(1, 105, 80, 'configured', NOW()), -- emergency health
-- YOUTH (2): ID, healthcare, business, crime, arrest
(2, 102, 95, 'configured', NOW()), -- replace lost ID
(2, 5, 80, 'configured', NOW()), -- healthcare
(2, 2, 75, 'configured', NOW()), -- business registration sole trader
(2, 101, 70, 'configured', NOW()), -- report a crime
(2, 104, 70, 'configured', NOW()), -- arrest rights
-- STUDENT (3): ID, healthcare, NHIF
(3, 102, 90, 'configured', NOW()), -- replace lost ID
(3, 4, 85, 'configured', NOW()), -- NHIF registration
(3, 5, 80, 'configured', NOW()), -- healthcare
-- PARENT (4): birth, healthcare, NHIF, eviction, marriage
(4, 6, 95, 'configured', NOW()), -- birth certificate
(4, 4, 90, 'configured', NOW()), -- NHIF
(4, 5, 85, 'configured', NOW()), -- healthcare
(4, 7, 80, 'configured', NOW()), -- marriage
(4, 1, 75, 'configured', NOW()), -- eviction defense
-- WORKER (5): NHIF, NSSF, termination, labour, tax
(5, 4, 95, 'configured', NOW()), -- NHIF
(5, 8, 90, 'configured', NOW()), -- wrongful termination
(5, 106, 90, 'configured', NOW()), -- labour dispute
(5, 9, 80, 'configured', NOW()), -- income tax
-- EMPLOYER (6): business registration, tax, labour
(6, 3, 95, 'configured', NOW()), -- business registration limited company
(6, 9, 90, 'configured', NOW()), -- income tax
(6, 106, 85, 'configured', NOW()), -- labour dispute
-- ENTREPRENEUR (7): business registration, tax, NHIF
(7, 2, 95, 'configured', NOW()), -- business registration sole trader
(7, 3, 85, 'configured', NOW()), -- business registration limited company
(7, 9, 85, 'configured', NOW()), -- income tax
(7, 4, 75, 'configured', NOW()), -- NHIF
-- MSME (8): business registration, tax, labour
(8, 2, 95, 'configured', NOW()), -- business registration sole trader
(8, 9, 90, 'configured', NOW()), -- income tax
(8, 106, 75, 'configured', NOW()), -- labour dispute
-- LARGE BUSINESS (9): business registration, tax, labour
(9, 3, 95, 'configured', NOW()), -- business registration limited company
(9, 9, 95, 'configured', NOW()), -- income tax
(9, 106, 80, 'configured', NOW()), -- labour dispute
-- FARMER (10): business, tax, healthcare
(10, 2, 80, 'configured', NOW()), -- business registration
(10, 9, 75, 'configured', NOW()), -- income tax
(10, 5, 70, 'configured', NOW()), -- healthcare
-- WORKER/DRIVER (13): NHIF, labour, small claims
(13, 4, 90, 'configured', NOW()), -- NHIF
(13, 106, 85, 'configured', NOW()), -- labour dispute
(13, 10, 75, 'configured', NOW()), -- small claims
-- TRAVELLER (14): healthcare, emergency health, arrest rights
(14, 5, 85, 'configured', NOW()), -- healthcare
(14, 105, 80, 'configured', NOW()), -- emergency health
(14, 104, 70, 'configured', NOW()), -- arrest rights
-- MIGRANT (15): ID, healthcare, labour, arrest
(15, 102, 90, 'configured', NOW()), -- replace lost ID
(15, 5, 85, 'configured', NOW()), -- healthcare
(15, 106, 80, 'configured', NOW()), -- labour dispute
(15, 104, 75, 'configured', NOW()), -- arrest rights
-- RESEARCHER (18): haki-idea, report crime, caj
(18, 100, 85, 'configured', NOW()), -- haki reference idea
(18, 107, 75, 'configured', NOW()), -- CAJ ombudsman
-- NGO (19): business registration, tax, haki-idea
(19, 3, 85, 'configured', NOW()), -- business registration limited company
(19, 9, 80, 'configured', NOW()), -- income tax
(19, 100, 80, 'configured', NOW()), -- haki reference idea
-- LAWYER (22): all legal journeys
(22, 1, 90, 'configured', NOW()), -- eviction defense
(22, 8, 90, 'configured', NOW()), -- wrongful termination
(22, 10, 90, 'configured', NOW()), -- small claims
(22, 101, 85, 'configured', NOW()), -- report crime
(22, 103, 85, 'configured', NOW()), -- landlord eviction
(22, 104, 85, 'configured', NOW()), -- arrest rights
(22, 106, 85, 'configured', NOW()), -- labour dispute
(22, 107, 80, 'configured', NOW()), -- CAJ ombudsman
-- DOCTOR (23): healthcare, emergency health, NHIF
(23, 5, 90, 'configured', NOW()), -- healthcare
(23, 105, 90, 'configured', NOW()), -- emergency health
(23, 4, 80, 'configured', NOW()), -- NHIF
-- PWD (24): healthcare, NHIF, emergency health, small claims
(24, 5, 90, 'configured', NOW()), -- healthcare
(24, 4, 85, 'configured', NOW()), -- NHIF
(24, 105, 85, 'configured', NOW()), -- emergency health
(24, 10, 75, 'configured', NOW()), -- small claims
-- SENIOR CITIZEN (25): healthcare, NHIF, emergency health
(25, 5, 95, 'configured', NOW()), -- healthcare
(25, 4, 90, 'configured', NOW()), -- NHIF
(25, 105, 85, 'configured', NOW()), -- emergency health
-- GOVERNMENT OFFICER (28): all government journeys
(28, 9, 85, 'configured', NOW()), -- income tax
(28, 107, 85, 'configured', NOW()), -- CAJ ombudsman
(28, 100, 80, 'configured', NOW()), -- haki reference idea
-- COMMUNITY LEADER (29): all civic journeys
(29, 100, 85, 'configured', NOW()), -- haki reference idea
(29, 107, 80, 'configured', NOW()), -- CAJ ombudsman
(29, 101, 75, 'configured', NOW()), -- report crime
-- EMERGENCY RESPONDER (30): emergency health, report crime, arrest
(30, 105, 95, 'configured', NOW()), -- emergency health
(30, 101, 90, 'configured', NOW()), -- report crime
(30, 104, 85, 'configured', NOW()); -- arrest rights

-- ─── INCLUSION PROFILES ───────────────────────────────────────────────────────
-- One seed profile for the only user in the system (id=1)
-- This table is user-generated data; we seed one example record
INSERT INTO inclusion_profiles ("userId", "preferredLanguage", "readingLevel", "assistiveTechUsed", "updatedAt")
VALUES (1, 'en', 'advanced', NULL, NOW());

-- ─── CKM ADMINISTRATIVE AREAS — Kenya's 47 Counties ──────────────────────────
INSERT INTO ckm_administrative_areas (slug, "jurisdictionCode", name, "areaType", code, "isActive", "createdAt", "updatedAt") VALUES
('nairobi-county', 'KE', 'Nairobi City County', 'county', 'KE-110', true, NOW(), NOW()),
('mombasa-county', 'KE', 'Mombasa County', 'county', 'KE-300', true, NOW(), NOW()),
('kwale-county', 'KE', 'Kwale County', 'county', 'KE-303', true, NOW(), NOW()),
('kilifi-county', 'KE', 'Kilifi County', 'county', 'KE-305', true, NOW(), NOW()),
('tana-river-county', 'KE', 'Tana River County', 'county', 'KE-309', true, NOW(), NOW()),
('lamu-county', 'KE', 'Lamu County', 'county', 'KE-311', true, NOW(), NOW()),
('taita-taveta-county', 'KE', 'Taita-Taveta County', 'county', 'KE-314', true, NOW(), NOW()),
('garissa-county', 'KE', 'Garissa County', 'county', 'KE-700', true, NOW(), NOW()),
('wajir-county', 'KE', 'Wajir County', 'county', 'KE-701', true, NOW(), NOW()),
('mandera-county', 'KE', 'Mandera County', 'county', 'KE-702', true, NOW(), NOW()),
('marsabit-county', 'KE', 'Marsabit County', 'county', 'KE-500', true, NOW(), NOW()),
('isiolo-county', 'KE', 'Isiolo County', 'county', 'KE-503', true, NOW(), NOW()),
('meru-county', 'KE', 'Meru County', 'county', 'KE-505', true, NOW(), NOW()),
('tharaka-nithi-county', 'KE', 'Tharaka-Nithi County', 'county', 'KE-506', true, NOW(), NOW()),
('embu-county', 'KE', 'Embu County', 'county', 'KE-508', true, NOW(), NOW()),
('kitui-county', 'KE', 'Kitui County', 'county', 'KE-400', true, NOW(), NOW()),
('machakos-county', 'KE', 'Machakos County', 'county', 'KE-402', true, NOW(), NOW()),
('makueni-county', 'KE', 'Makueni County', 'county', 'KE-404', true, NOW(), NOW()),
('nyandarua-county', 'KE', 'Nyandarua County', 'county', 'KE-200', true, NOW(), NOW()),
('nyeri-county', 'KE', 'Nyeri County', 'county', 'KE-206', true, NOW(), NOW()),
('kirinyaga-county', 'KE', 'Kirinyaga County', 'county', 'KE-204', true, NOW(), NOW()),
('muranga-county', 'KE', 'Murang''a County', 'county', 'KE-203', true, NOW(), NOW()),
('kiambu-county', 'KE', 'Kiambu County', 'county', 'KE-201', true, NOW(), NOW()),
('turkana-county', 'KE', 'Turkana County', 'county', 'KE-600', true, NOW(), NOW()),
('west-pokot-county', 'KE', 'West Pokot County', 'county', 'KE-603', true, NOW(), NOW()),
('samburu-county', 'KE', 'Samburu County', 'county', 'KE-604', true, NOW(), NOW()),
('trans-nzoia-county', 'KE', 'Trans-Nzoia County', 'county', 'KE-605', true, NOW(), NOW()),
('uasin-gishu-county', 'KE', 'Uasin Gishu County', 'county', 'KE-606', true, NOW(), NOW()),
('elgeyo-marakwet-county', 'KE', 'Elgeyo-Marakwet County', 'county', 'KE-607', true, NOW(), NOW()),
('nandi-county', 'KE', 'Nandi County', 'county', 'KE-608', true, NOW(), NOW()),
('baringo-county', 'KE', 'Baringo County', 'county', 'KE-609', true, NOW(), NOW()),
('laikipia-county', 'KE', 'Laikipia County', 'county', 'KE-610', true, NOW(), NOW()),
('nakuru-county', 'KE', 'Nakuru County', 'county', 'KE-611', true, NOW(), NOW()),
('narok-county', 'KE', 'Narok County', 'county', 'KE-612', true, NOW(), NOW()),
('kajiado-county', 'KE', 'Kajiado County', 'county', 'KE-613', true, NOW(), NOW()),
('kericho-county', 'KE', 'Kericho County', 'county', 'KE-614', true, NOW(), NOW()),
('bomet-county', 'KE', 'Bomet County', 'county', 'KE-615', true, NOW(), NOW()),
('kakamega-county', 'KE', 'Kakamega County', 'county', 'KE-616', true, NOW(), NOW()),
('vihiga-county', 'KE', 'Vihiga County', 'county', 'KE-617', true, NOW(), NOW()),
('bungoma-county', 'KE', 'Bungoma County', 'county', 'KE-618', true, NOW(), NOW()),
('busia-county', 'KE', 'Busia County', 'county', 'KE-619', true, NOW(), NOW()),
('siaya-county', 'KE', 'Siaya County', 'county', 'KE-620', true, NOW(), NOW()),
('kisumu-county', 'KE', 'Kisumu County', 'county', 'KE-621', true, NOW(), NOW()),
('homa-bay-county', 'KE', 'Homa Bay County', 'county', 'KE-622', true, NOW(), NOW()),
('migori-county', 'KE', 'Migori County', 'county', 'KE-623', true, NOW(), NOW()),
('kisii-county', 'KE', 'Kisii County', 'county', 'KE-624', true, NOW(), NOW()),
('nyamira-county', 'KE', 'Nyamira County', 'county', 'KE-625', true, NOW(), NOW())
ON CONFLICT (slug) DO NOTHING;
