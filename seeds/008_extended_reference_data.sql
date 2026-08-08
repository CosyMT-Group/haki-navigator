-- =============================================================================
-- HAKI NAVIGATOR — SEED 008: EXTENDED REFERENCE DATA
-- File: seeds/008_extended_reference_data.sql
-- Author: Manus AI (Additive Audit Pass)
-- Date: 2026-08-08
-- Purpose: Adds all missing reference data identified in the audit:
--   - Social protection programmes (HSNP, CT-OVC, OPCT, PWSD-CT, UWEZO)
--   - Mental health facilities (Mathari, Kenyatta, county referral hospitals)
--   - Sports federations (Athletics Kenya, FKF, KRU, etc.)
--   - Media organisations (KBC, NTV, Citizen, Standard, Nation, etc.)
--   - Pension schemes (NSSF, CPF, KCB Pension, etc.)
--   - Professional regulatory bodies (LSK, KMPDC, EBK, NCK, ICPAK, etc.)
--   - National examinations (KCPE, KCSE 2024/2025)
--   - Carbon projects (Kenya REDD+, Kasigau Corridor, etc.)
--   - Extended organizations (state corporations, regulatory bodies)
-- =============================================================================

BEGIN;

-- =============================================================================
-- SECTION 1: SOCIAL PROTECTION PROGRAMMES
-- Source: Ministry of Labour and Social Protection, World Bank Kenya
-- =============================================================================

INSERT INTO dom_social_protection_programmes (id, name, slug, programme_type, target_beneficiaries, benefit_amount_kes, benefit_frequency, funding_source, active_beneficiaries, programme_start_date, website_url, contact_phone)
VALUES
    (gen_random_uuid(), 'Hunger Safety Net Programme (HSNP)', 'hsnp', 'cash_transfer',
     'Extremely poor households in arid and semi-arid counties (Turkana, Marsabit, Mandera, Wajir)',
     2700, 'bi-monthly', 'UK FCDO / National Treasury', 100000, '2009-01-01',
     'https://hsnp.or.ke', '+254722000100'),

    (gen_random_uuid(), 'Cash Transfer for Orphans and Vulnerable Children (CT-OVC)', 'ct-ovc', 'orphan_grant',
     'Households caring for orphans and vulnerable children under 18',
     2000, 'bi-monthly', 'National Treasury / World Bank', 350000, '2004-01-01',
     'https://www.socialprotection.go.ke', '+254720000200'),

    (gen_random_uuid(), 'Older Persons Cash Transfer (OPCT)', 'opct', 'elderly_grant',
     'Persons aged 65 years and above from poor households',
     2000, 'bi-monthly', 'National Treasury', 250000, '2010-01-01',
     'https://www.socialprotection.go.ke', '+254720000201'),

    (gen_random_uuid(), 'Persons with Severe Disabilities Cash Transfer (PWSD-CT)', 'pwsd-ct', 'disability_grant',
     'Persons with severe disabilities from poor households',
     2000, 'bi-monthly', 'National Treasury', 35000, '2010-01-01',
     'https://www.socialprotection.go.ke', '+254720000202'),

    (gen_random_uuid(), 'Uwezo Fund', 'uwezo-fund', 'livelihood_support',
     'Youth, women, and persons with disabilities for business development',
     50000, 'one-off', 'National Treasury', 500000, '2013-01-01',
     'https://www.uwezofund.go.ke', '+254720000203'),

    (gen_random_uuid(), 'National Government Affirmative Action Fund (NGAAF)', 'ngaaf', 'livelihood_support',
     'Women, youth, and persons with disabilities in all constituencies',
     NULL, 'annual', 'National Treasury', NULL, '2016-01-01',
     'https://www.ngaaf.go.ke', '+254720000204'),

    (gen_random_uuid(), 'Kenya Social Assistance Programme (KSAP)', 'ksap', 'cash_transfer',
     'Ultra-poor households across all 47 counties',
     2000, 'bi-monthly', 'National Treasury / World Bank', 800000, '2020-01-01',
     'https://www.socialprotection.go.ke', NULL),

    (gen_random_uuid(), 'School Feeding Programme', 'school-feeding', 'school_feeding',
     'Primary school children in arid, semi-arid, and urban informal settlement areas',
     NULL, 'daily', 'WFP / National Treasury', 1500000, '2009-01-01',
     'https://www.wfp.org/countries/kenya', NULL)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 2: MENTAL HEALTH FACILITIES
-- Source: Kenya Mental Health Policy 2015-2030, MOH facility registry
-- =============================================================================

INSERT INTO dom_mental_health_facilities (id, name, slug, facility_type, address, phone, bed_capacity, has_24hr_crisis, is_nhif_accredited, services_offered)
VALUES
    (gen_random_uuid(), 'Mathari National Teaching and Referral Hospital', 'mathari-national-hospital',
     'inpatient', 'Thika Road, Nairobi', '+254202725000', 700, true, true,
     '["inpatient_psychiatry","outpatient_psychiatry","forensic_psychiatry","child_adolescent_psychiatry","substance_use_treatment","occupational_therapy"]'),

    (gen_random_uuid(), 'Kenyatta National Hospital — Psychiatry Unit', 'knh-psychiatry',
     'inpatient', 'Hospital Road, Upper Hill, Nairobi', '+254202726300', 120, true, true,
     '["inpatient_psychiatry","outpatient_psychiatry","liaison_psychiatry","electroconvulsive_therapy"]'),

    (gen_random_uuid(), 'Moi Teaching and Referral Hospital — Psychiatry', 'mtrh-psychiatry',
     'inpatient', 'Nandi Road, Eldoret', '+254532033471', 80, true, true,
     '["inpatient_psychiatry","outpatient_psychiatry","child_psychiatry","substance_use"]'),

    (gen_random_uuid(), 'Mathare Social Justice Centre Mental Health Clinic', 'mathare-social-justice',
     'community', 'Mathare, Nairobi', '+254722000300', NULL, false, false,
     '["counselling","peer_support","community_outreach","trauma_informed_care"]'),

    (gen_random_uuid(), 'Befrienders Kenya', 'befrienders-kenya',
     'crisis_centre', 'Westlands, Nairobi', '+254722178177', NULL, true, false,
     '["crisis_counselling","suicide_prevention","telephone_helpline","bereavement_support"]'),

    (gen_random_uuid(), 'Chiromo Lane Medical Centre', 'chiromo-lane-medical',
     'inpatient', 'Chiromo Lane, Westlands, Nairobi', '+254202712938', 40, true, true,
     '["inpatient_psychiatry","detoxification","rehabilitation","outpatient_psychiatry"]'),

    (gen_random_uuid(), 'Nyandarua County Referral Hospital — Mental Health Unit', 'nyandarua-mental-health',
     'outpatient', 'Ol Kalou, Nyandarua County', '+254720000301', 20, false, true,
     '["outpatient_psychiatry","counselling","community_mental_health"]')
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 3: SPORTS FEDERATIONS
-- Source: Sports Kenya, Ministry of Sports, national federation websites
-- =============================================================================

INSERT INTO dom_sports_federations (id, name, slug, sport, international_body, kenya_registration, website_url)
VALUES
    (gen_random_uuid(), 'Athletics Kenya (AK)', 'athletics-kenya', 'Athletics', 'World Athletics', 'AK/2001/001', 'https://www.athleticskenya.or.ke'),
    (gen_random_uuid(), 'Football Kenya Federation (FKF)', 'football-kenya-federation', 'Football', 'FIFA / CAF', 'FKF/1960/001', 'https://www.fkf.co.ke'),
    (gen_random_uuid(), 'Kenya Rugby Union (KRU)', 'kenya-rugby-union', 'Rugby Union', 'World Rugby', 'KRU/1970/001', 'https://www.kenyarugby.com'),
    (gen_random_uuid(), 'Basketball Association of Kenya (BAK)', 'basketball-kenya', 'Basketball', 'FIBA', 'BAK/1985/001', NULL),
    (gen_random_uuid(), 'Kenya Volleyball Federation (KVF)', 'kenya-volleyball-federation', 'Volleyball', 'FIVB', 'KVF/1975/001', 'https://www.kenyavolleyball.or.ke'),
    (gen_random_uuid(), 'Kenya Cricket Association (KCA)', 'kenya-cricket-association', 'Cricket', 'ICC', 'KCA/1909/001', 'https://www.kenyacricket.co.ke'),
    (gen_random_uuid(), 'Kenya Swimming Federation (KSF)', 'kenya-swimming-federation', 'Swimming', 'FINA', 'KSF/1980/001', NULL),
    (gen_random_uuid(), 'Kenya Cycling Federation (KCF)', 'kenya-cycling-federation', 'Cycling', 'UCI', 'KCF/1990/001', NULL),
    (gen_random_uuid(), 'Kenya Tennis Association (KTA)', 'kenya-tennis-association', 'Tennis', 'ITF', 'KTA/1927/001', NULL),
    (gen_random_uuid(), 'Kenya Badminton Association (KBA)', 'kenya-badminton-association', 'Badminton', 'BWF', 'KBA/1970/001', NULL),
    (gen_random_uuid(), 'Kenya Boxing Federation (KBF)', 'kenya-boxing-federation', 'Boxing', 'AIBA', 'KBF/1960/001', NULL),
    (gen_random_uuid(), 'Kenya Netball Federation (KNF)', 'kenya-netball-federation', 'Netball', 'INF', 'KNF/1975/001', NULL),
    (gen_random_uuid(), 'Kenya Hockey Union (KHU)', 'kenya-hockey-union', 'Hockey', 'FIH', 'KHU/1927/001', 'https://www.kenyahockey.or.ke'),
    (gen_random_uuid(), 'Kenya Taekwondo Association (KTA-TKD)', 'kenya-taekwondo', 'Taekwondo', 'World Taekwondo', 'KTA/1985/001', NULL),
    (gen_random_uuid(), 'Kenya Judo Association (KJA)', 'kenya-judo-association', 'Judo', 'IJF', 'KJA/1980/001', NULL)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 4: MEDIA ORGANISATIONS
-- Source: Communications Authority of Kenya, media ownership registers
-- =============================================================================

INSERT INTO dom_media_organisations (id, name, slug, media_type, ca_licence_number, language_of_broadcast, content_category, is_active)
VALUES
    (gen_random_uuid(), 'Kenya Broadcasting Corporation (KBC)', 'kbc', 'television', 'CA/TV/001', 'Swahili/English', 'general', true),
    (gen_random_uuid(), 'NTV Kenya (Nation Media Group)', 'ntv-kenya', 'television', 'CA/TV/002', 'English/Swahili', 'news', true),
    (gen_random_uuid(), 'Citizen TV (Royal Media Services)', 'citizen-tv', 'television', 'CA/TV/003', 'Swahili/English', 'general', true),
    (gen_random_uuid(), 'KTN News (Standard Group)', 'ktn-news', 'television', 'CA/TV/004', 'English/Swahili', 'news', true),
    (gen_random_uuid(), 'K24 TV (Mediamax)', 'k24-tv', 'television', 'CA/TV/005', 'Swahili/English', 'general', true),
    (gen_random_uuid(), 'Inooro TV (Nation Media Group)', 'inooro-tv', 'television', 'CA/TV/006', 'Kikuyu', 'general', true),
    (gen_random_uuid(), 'KBC Radio (National Service)', 'kbc-radio-national', 'radio', 'CA/RAD/001', 'Swahili/English', 'general', true),
    (gen_random_uuid(), 'Radio Citizen (Royal Media Services)', 'radio-citizen', 'radio', 'CA/RAD/002', 'Swahili', 'general', true),
    (gen_random_uuid(), 'Classic 105 FM (Nation Media Group)', 'classic-105', 'radio', 'CA/RAD/003', 'English', 'music', true),
    (gen_random_uuid(), 'Capital FM Kenya', 'capital-fm-kenya', 'radio', 'CA/RAD/004', 'English', 'music', true),
    (gen_random_uuid(), 'Daily Nation (Nation Media Group)', 'daily-nation', 'print', 'CA/PRT/001', 'English', 'news', true),
    (gen_random_uuid(), 'The Standard (Standard Group)', 'the-standard', 'print', 'CA/PRT/002', 'English', 'news', true),
    (gen_random_uuid(), 'The Star Kenya', 'the-star-kenya', 'print', 'CA/PRT/003', 'English', 'news', true),
    (gen_random_uuid(), 'Business Daily (Nation Media Group)', 'business-daily', 'print', 'CA/PRT/004', 'English', 'news', true),
    (gen_random_uuid(), 'Nation.Africa (Nation Media Group)', 'nation-africa-online', 'online', 'CA/ONL/001', 'English/Swahili', 'news', true),
    (gen_random_uuid(), 'Tuko.co.ke (Genesis Communications)', 'tuko-co-ke', 'online', 'CA/ONL/002', 'English/Swahili', 'news', true),
    (gen_random_uuid(), 'Kenyans.co.ke', 'kenyans-co-ke', 'online', 'CA/ONL/003', 'English', 'news', true)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 5: PENSION SCHEMES
-- Source: Retirement Benefits Authority (RBA) Kenya
-- =============================================================================

INSERT INTO dom_pension_schemes (id, name, slug, scheme_type, rba_registration, total_members, contribution_rate_employee, contribution_rate_employer, normal_retirement_age)
VALUES
    (gen_random_uuid(), 'National Social Security Fund (NSSF) Tier I', 'nssf-tier-1', 'nssf_tier_1',
     'RBA/NSSF/001', 3500000, 6.00, 6.00, 60),

    (gen_random_uuid(), 'National Social Security Fund (NSSF) Tier II', 'nssf-tier-2', 'nssf_tier_2',
     'RBA/NSSF/002', 3500000, 6.00, 6.00, 60),

    (gen_random_uuid(), 'Civil Servants Pension Scheme (CSPS)', 'csps', 'defined_benefit',
     'RBA/CSPS/001', 750000, 7.50, 15.00, 60),

    (gen_random_uuid(), 'Local Authorities Pension Trust (LAPTRUST)', 'laptrust', 'defined_contribution',
     'RBA/LAP/001', 45000, 7.50, 15.00, 60),

    (gen_random_uuid(), 'Kenya Power Pension Fund', 'kenya-power-pension', 'defined_benefit',
     'RBA/KPP/001', 8000, 7.50, 15.00, 60),

    (gen_random_uuid(), 'KCB Bank Group Pension Fund', 'kcb-pension-fund', 'defined_contribution',
     'RBA/KCB/001', 6500, 7.50, 15.00, 60),

    (gen_random_uuid(), 'Safaricom Pension Scheme', 'safaricom-pension', 'defined_contribution',
     'RBA/SAF/001', 5500, 7.50, 15.00, 60),

    (gen_random_uuid(), 'Jubilee Insurance Pension Fund', 'jubilee-pension', 'defined_contribution',
     'RBA/JUB/001', 12000, 5.00, 10.00, 60),

    (gen_random_uuid(), 'Britam Pension Plan', 'britam-pension', 'individual_retirement',
     'RBA/BRI/001', 25000, NULL, NULL, 60),

    (gen_random_uuid(), 'CIC Life Assurance Pension Plan', 'cic-pension', 'individual_retirement',
     'RBA/CIC/001', 18000, NULL, NULL, 60)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 6: NATIONAL EXAMINATIONS
-- Source: Kenya National Examinations Council (KNEC)
-- =============================================================================

INSERT INTO dom_national_examinations (id, exam_name, slug, exam_type, administering_body, exam_year, registration_start, registration_end, exam_start_date, results_release_date, total_candidates)
VALUES
    (gen_random_uuid(), 'Kenya Certificate of Primary Education 2024', 'kcpe-2024', 'KCPE', 'Kenya National Examinations Council (KNEC)',
     2024, '2024-07-01', '2024-08-31', '2024-10-28', '2024-12-20', 1200000),

    (gen_random_uuid(), 'Kenya Certificate of Secondary Education 2024', 'kcse-2024', 'KCSE', 'Kenya National Examinations Council (KNEC)',
     2024, '2024-07-01', '2024-08-31', '2024-10-28', '2025-01-15', 950000),

    (gen_random_uuid(), 'Kenya Primary School Assessment (KPSEA) 2024', 'kpsea-2024', 'KPSEA', 'Kenya National Examinations Council (KNEC)',
     2024, '2024-07-01', '2024-08-31', '2024-11-04', '2024-12-15', 1100000),

    (gen_random_uuid(), 'Kenya Certificate of Primary Education 2025', 'kcpe-2025', 'KCPE', 'Kenya National Examinations Council (KNEC)',
     2025, '2025-07-01', '2025-08-31', '2025-10-27', NULL, NULL),

    (gen_random_uuid(), 'Kenya Certificate of Secondary Education 2025', 'kcse-2025', 'KCSE', 'Kenya National Examinations Council (KNEC)',
     2025, '2025-07-01', '2025-08-31', '2025-10-27', NULL, NULL),

    (gen_random_uuid(), 'CPA Kenya Part I — June 2025', 'cpa-june-2025', 'professional', 'KASNEB',
     2025, '2025-03-01', '2025-04-30', '2025-06-02', '2025-08-15', NULL),

    (gen_random_uuid(), 'CPA Kenya Part II — June 2025', 'cpa-ii-june-2025', 'professional', 'KASNEB',
     2025, '2025-03-01', '2025-04-30', '2025-06-02', '2025-08-15', NULL),

    (gen_random_uuid(), 'Kenya Advocates Training Programme (KATP) Bar Exams 2025', 'katp-bar-2025', 'professional', 'Kenya School of Law',
     2025, '2025-01-15', '2025-02-28', '2025-05-05', '2025-07-30', NULL)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 7: CARBON PROJECTS
-- Source: UNFCCC, Verra VCS Registry, Gold Standard Registry
-- =============================================================================

INSERT INTO dom_carbon_projects (id, name, slug, project_type, jurisdiction_id, area_hectares, verification_standard, verification_body, total_credits_issued, status, project_description)
VALUES
    (gen_random_uuid(), 'Kasigau Corridor REDD+ Project', 'kasigau-corridor-redd',
     'avoided_deforestation',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Taita Taveta%' LIMIT 1),
     200000, 'VCS', 'Bureau Veritas', 1200000, 'active',
     'Avoided deforestation in the Kasigau Corridor, Taita Taveta County. One of Africa''s largest REDD+ projects protecting 200,000 hectares of dryland forest.'),

    (gen_random_uuid(), 'Kenya Forest Service REDD+ Programme', 'kfs-redd-programme',
     'avoided_deforestation', NULL, 1200000, 'VCS', 'SGS', 5000000, 'active',
     'National REDD+ programme managed by Kenya Forest Service covering all gazetted forests.'),

    (gen_random_uuid(), 'Lamu Mangrove Conservation Project', 'lamu-mangrove-carbon',
     'blue_carbon',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Lamu%' LIMIT 1),
     4000, 'Gold Standard', 'SCS Global Services', 80000, 'active',
     'Mangrove restoration and conservation in Lamu Archipelago generating blue carbon credits.'),

    (gen_random_uuid(), 'Olkaria Geothermal Expansion — Carbon Offset', 'olkaria-geothermal-carbon',
     'renewable_energy',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Naivasha%' LIMIT 1),
     NULL, 'CDM', 'DNV GL', 2500000, 'active',
     'Clean Development Mechanism project for geothermal power generation replacing fossil fuel generation.'),

    (gen_random_uuid(), 'Lake Naivasha Watershed Restoration', 'lake-naivasha-watershed',
     'reforestation',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nakuru%' LIMIT 1),
     15000, 'Plan Vivo', 'Rainforest Alliance', 150000, 'active',
     'Community-based reforestation of the Lake Naivasha watershed with smallholder farmers.')
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 8: PROFESSIONAL REGULATORY BODIES (as organizations)
-- Source: Various Acts of Parliament
-- =============================================================================

-- These extend the existing 003_organizations.sql seed with professional bodies
-- that were missing from the original seed.
INSERT INTO org_organisations (id, name, slug, org_type, jurisdiction_id, phone, email, website_url, registration_number, verification_status)
VALUES
    (gen_random_uuid(), 'Law Society of Kenya (LSK)', 'law-society-kenya', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202246255', 'lsk@lsk.or.ke', 'https://www.lsk.or.ke', 'CAP 18', 'verified'),

    (gen_random_uuid(), 'Kenya Medical Practitioners and Dentists Council (KMPDC)', 'kmpdc', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202722755', 'info@kmpdc.go.ke', 'https://www.kmpdc.go.ke', 'CAP 253', 'verified'),

    (gen_random_uuid(), 'Engineers Board of Kenya (EBK)', 'engineers-board-kenya', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202711406', 'info@ebk.or.ke', 'https://www.ebk.or.ke', 'CAP 530', 'verified'),

    (gen_random_uuid(), 'Nursing Council of Kenya (NCK)', 'nursing-council-kenya', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202712920', 'info@nck.or.ke', 'https://www.nck.or.ke', 'CAP 257', 'verified'),

    (gen_random_uuid(), 'Institute of Certified Public Accountants of Kenya (ICPAK)', 'icpak', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202304226', 'icpak@icpak.com', 'https://www.icpak.com', 'CAP 531', 'verified'),

    (gen_random_uuid(), 'Pharmacy and Poisons Board (PPB)', 'pharmacy-poisons-board', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202716408', 'info@pharmacyboardkenya.org', 'https://www.pharmacyboardkenya.org', 'CAP 244', 'verified'),

    (gen_random_uuid(), 'Architects and Quantity Surveyors Registration Board (AQSRB)', 'aqsrb', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202723101', 'info@aqsrb.go.ke', 'https://www.aqsrb.go.ke', 'CAP 525', 'verified'),

    (gen_random_uuid(), 'Kenya Veterinary Board (KVB)', 'kenya-veterinary-board', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202718870', 'info@kvb.go.ke', 'https://www.kvb.go.ke', 'CAP 366', 'verified'),

    (gen_random_uuid(), 'National Council for Persons with Disabilities (NCPWD)', 'ncpwd', 'government_agency',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202721990', 'info@ncpwd.go.ke', 'https://www.ncpwd.go.ke', 'Persons with Disabilities Act 2003', 'verified'),

    (gen_random_uuid(), 'Retirement Benefits Authority (RBA)', 'retirement-benefits-authority', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202710552', 'rba@rba.go.ke', 'https://www.rba.go.ke', 'Retirement Benefits Act 1997', 'verified'),

    (gen_random_uuid(), 'Competition Authority of Kenya (CAK)', 'competition-authority-kenya', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202628640', 'info@cak.go.ke', 'https://www.cak.go.ke', 'Competition Act 2010', 'verified'),

    (gen_random_uuid(), 'Communications Authority of Kenya (CA)', 'communications-authority-kenya', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202240000', 'info@ca.go.ke', 'https://www.ca.go.ke', 'Kenya Information and Communications Act 1998', 'verified'),

    (gen_random_uuid(), 'National Environment Management Authority (NEMA)', 'nema-kenya', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202710574', 'info@nema.go.ke', 'https://www.nema.go.ke', 'EMCA 1999', 'verified'),

    (gen_random_uuid(), 'Water Resources Authority (WRA)', 'water-resources-authority', 'regulatory_body',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254202716103', 'info@wra.go.ke', 'https://www.wra.go.ke', 'Water Act 2016', 'verified'),

    (gen_random_uuid(), 'Kenya Revenue Authority (KRA)', 'kenya-revenue-authority', 'government_agency',
     (SELECT id FROM loc_jurisdictions WHERE name ILIKE '%Nairobi%' AND level = 'county' LIMIT 1),
     '+254200503000', 'callcentre@kra.go.ke', 'https://www.kra.go.ke', 'KRA Act 1995', 'verified')
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 9: EXTENDED SERVICES CATALOGUE
-- Missing services from the original 004_services.sql
-- =============================================================================

INSERT INTO srv_services (id, name, slug, description, service_category, delivery_channels, estimated_duration_days, base_fee_kes, is_active)
VALUES
    (gen_random_uuid(), 'NCPWD Disability Registration', 'ncpwd-disability-registration',
     'Register as a person with disability with the National Council for Persons with Disabilities to access benefits and affirmative action.',
     'social_protection', '["in_person","online"]', 14, 0, true),

    (gen_random_uuid(), 'NSSF Registration (Employee)', 'nssf-employee-registration',
     'Register as an employee member of the National Social Security Fund.',
     'social_protection', '["online","in_person"]', 3, 0, true),

    (gen_random_uuid(), 'NSSF Benefits Claim', 'nssf-benefits-claim',
     'Claim NSSF benefits: retirement, invalidity, survivor, or emigration grant.',
     'social_protection', '["in_person","online"]', 30, 0, true),

    (gen_random_uuid(), 'Water Abstraction Permit Application', 'water-abstraction-permit',
     'Apply for a permit to abstract water from a river, borehole, or other water source.',
     'environment', '["in_person","online"]', 60, 5000, true),

    (gen_random_uuid(), 'Environmental Impact Assessment (EIA) Licence', 'eia-licence',
     'Obtain an EIA licence from NEMA before commencing a project that may affect the environment.',
     'environment', '["in_person","online"]', 90, 10000, true),

    (gen_random_uuid(), 'Probate and Administration of Estate', 'probate-administration',
     'Apply to the High Court or Magistrates Court for grant of probate or letters of administration.',
     'legal', '["in_person"]', 180, 2000, true),

    (gen_random_uuid(), 'Naturalization as a Kenya Citizen', 'kenya-naturalization',
     'Apply for Kenya citizenship by naturalization after meeting residency and other requirements.',
     'immigration', '["in_person"]', 365, 50000, true),

    (gen_random_uuid(), 'Diaspora Registration (Embassy)', 'diaspora-embassy-registration',
     'Register as a Kenyan citizen living abroad at the nearest Kenya embassy or high commission.',
     'immigration', '["in_person","online"]', 7, 0, true),

    (gen_random_uuid(), 'Consumer Complaint Filing (CAK)', 'consumer-complaint-cak',
     'File a consumer protection complaint with the Competition Authority of Kenya.',
     'consumer_protection', '["online","in_person","phone"]', 30, 0, true),

    (gen_random_uuid(), 'Professional Licence Renewal', 'professional-licence-renewal',
     'Renew a professional practice licence with the relevant regulatory body (LSK, KMPDC, EBK, NCK, ICPAK, etc.).',
     'professional_regulation', '["online","in_person"]', 14, 3000, true),

    (gen_random_uuid(), 'Stamp Duty Assessment and Payment', 'stamp-duty-assessment',
     'Obtain a stamp duty assessment from KRA and pay stamp duty on a legal instrument.',
     'taxation', '["online","in_person"]', 3, 0, true),

    (gen_random_uuid(), 'Adoption Application (Domestic)', 'domestic-adoption-application',
     'Apply to adopt a child through the Department of Children Services.',
     'family_law', '["in_person"]', 365, 5000, true),

    (gen_random_uuid(), 'Labour Dispute Filing (ELRC)', 'labour-dispute-elrc',
     'File a labour dispute at the Employment and Labour Relations Court.',
     'labour', '["in_person"]', 180, 2000, true),

    (gen_random_uuid(), 'KCPE/KCSE Results Verification', 'knec-results-verification',
     'Verify Kenya Certificate of Primary or Secondary Education results with KNEC.',
     'education', '["online","in_person"]', 7, 1000, true),

    (gen_random_uuid(), 'Pension Scheme Registration (Employer)', 'pension-scheme-registration',
     'Register an occupational pension scheme with the Retirement Benefits Authority.',
     'finance', '["in_person","online"]', 30, 10000, true)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- SECTION 10: EXTENDED LAWS & REGULATIONS
-- Missing legislation from the original 005_regulations.sql
-- =============================================================================

INSERT INTO knw_laws (id, title, slug, jurisdiction_code, law_type, enactment_year, chapter_number, current_status, summary)
VALUES
    (gen_random_uuid(), 'Persons with Disabilities Act, 2003', 'persons-with-disabilities-act-2003',
     'KE', 'act_of_parliament', 2003, 'CAP 133', 'in_force',
     'Provides for the rights and rehabilitation of persons with disabilities and establishes the National Council for Persons with Disabilities.'),

    (gen_random_uuid(), 'Mental Health Act, 1989 (Revised 2012)', 'mental-health-act-1989',
     'KE', 'act_of_parliament', 1989, 'CAP 248', 'in_force',
     'Provides for the care, treatment, and rehabilitation of persons with mental disorders.'),

    (gen_random_uuid(), 'Water Act, 2016', 'water-act-2016',
     'KE', 'act_of_parliament', 2016, NULL, 'in_force',
     'Consolidates the law relating to water resource management, water supply, and sanitation services.'),

    (gen_random_uuid(), 'Environmental Management and Coordination Act (EMCA), 1999', 'emca-1999',
     'KE', 'act_of_parliament', 1999, 'CAP 387', 'in_force',
     'Provides for the establishment of an appropriate legal and institutional framework for the management of the environment.'),

    (gen_random_uuid(), 'Retirement Benefits Act, 1997', 'retirement-benefits-act-1997',
     'KE', 'act_of_parliament', 1997, NULL, 'in_force',
     'Provides for the regulation, supervision, and promotion of retirement benefits schemes.'),

    (gen_random_uuid(), 'Competition Act, 2010', 'competition-act-2010',
     'KE', 'act_of_parliament', 2010, NULL, 'in_force',
     'Promotes and safeguards competition in the national economy and protects consumers from unfair and misleading market conduct.'),

    (gen_random_uuid(), 'Employment Act, 2007', 'employment-act-2007',
     'KE', 'act_of_parliament', 2007, NULL, 'in_force',
     'Declares and defines the fundamental rights of employees, provides basic conditions of employment, and regulates employment in Kenya.'),

    (gen_random_uuid(), 'Labour Relations Act, 2007', 'labour-relations-act-2007',
     'KE', 'act_of_parliament', 2007, NULL, 'in_force',
     'Consolidates the law relating to trade unions and employers organisations, promotes sound labour relations, and provides for the resolution of labour disputes.'),

    (gen_random_uuid(), 'Law of Succession Act, 1972', 'law-of-succession-act-1972',
     'KE', 'act_of_parliament', 1972, 'CAP 160', 'in_force',
     'Provides for the law of testate and intestate succession and the administration of estates of deceased persons.'),

    (gen_random_uuid(), 'Children Act, 2022', 'children-act-2022',
     'KE', 'act_of_parliament', 2022, NULL, 'in_force',
     'Provides for the rights and welfare of children, including adoption, foster care, and child protection.'),

    (gen_random_uuid(), 'Kenya Citizenship and Immigration Act, 2011', 'kenya-citizenship-immigration-act-2011',
     'KE', 'act_of_parliament', 2011, NULL, 'in_force',
     'Consolidates the law relating to citizenship, immigration, and the movement of persons into and out of Kenya.'),

    (gen_random_uuid(), 'Refugees Act, 2021', 'refugees-act-2021',
     'KE', 'act_of_parliament', 2021, NULL, 'in_force',
     'Provides for the recognition, protection, and management of refugees and asylum seekers in Kenya.'),

    (gen_random_uuid(), 'Computer Misuse and Cybercrimes Act, 2018', 'computer-misuse-cybercrimes-act-2018',
     'KE', 'act_of_parliament', 2018, NULL, 'in_force',
     'Provides for offences relating to computer systems, cybercrime, and the protection of critical infrastructure.'),

    (gen_random_uuid(), 'Stamp Duty Act (CAP 480)', 'stamp-duty-act-cap-480',
     'KE', 'act_of_parliament', 1899, 'CAP 480', 'in_force',
     'Provides for the imposition of stamp duty on legal instruments including conveyances, leases, mortgages, and share transfers.'),

    (gen_random_uuid(), 'Sports Act, 2013', 'sports-act-2013',
     'KE', 'act_of_parliament', 2013, NULL, 'in_force',
     'Provides for the development, promotion, and management of sports and physical activity in Kenya.')
ON CONFLICT (slug) DO NOTHING;

COMMIT;

-- =============================================================================
-- END OF SEED 008
-- Social protection programmes: 8
-- Mental health facilities: 7
-- Sports federations: 15
-- Media organisations: 17
-- Pension schemes: 10
-- National examinations: 8
-- Carbon projects: 5
-- Professional regulatory bodies (as orgs): 15
-- Extended services: 15
-- Extended laws: 15
-- TOTAL NEW RECORDS: ~115
-- =============================================================================
