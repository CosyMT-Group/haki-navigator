-- ============================================================================
-- SEED FILE: 003_organizations.sql
-- PURPOSE:   Real organisation master data — Kenya government + international
-- SOURCES:   Kenya Government Portal (mygov.go.ke), Judiciary of Kenya,
--            CBK, KMHFL, CUE, KNBS, UN System Registry
-- VERSION:   1.0 | 2024-01-01
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. KENYA — GOVERNMENT MINISTRIES (22 Ministries, post-2022 Cabinet)
-- Source: https://www.president.go.ke/cabinet/
-- ============================================================================

INSERT INTO org_organisations (id, country_id, jurisdiction_id, legal_name, acronym, type, operating_status, verification_status, website_url, is_active) VALUES
('org-ke-min-001', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Interior and National Administration',                    'MINA',    'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.interior.go.ke',         TRUE),
('org-ke-min-002', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Foreign and Diaspora Affairs',                            'MFA',     'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.mfa.go.ke',              TRUE),
('org-ke-min-003', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Defence',                                                 'MOD',     'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.mod.go.ke',              TRUE),
('org-ke-min-004', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'National Treasury and Economic Planning',                             'NTEP',    'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.treasury.go.ke',         TRUE),
('org-ke-min-005', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Health',                                                  'MOH',     'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.health.go.ke',           TRUE),
('org-ke-min-006', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Education',                                               'MOE',     'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.education.go.ke',        TRUE),
('org-ke-min-007', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Agriculture, Livestock, Fisheries and Cooperatives',      'MALFC',   'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.kilimo.go.ke',           TRUE),
('org-ke-min-008', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Lands, Public Works, Housing and Urban Development',      'MLPWHUD', 'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.lands.go.ke',            TRUE),
('org-ke-min-009', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Environment, Climate Change and Forestry',                'MECCF',   'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.environment.go.ke',      TRUE),
('org-ke-min-010', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Water, Sanitation and Irrigation',                        'MWSI',    'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.water.go.ke',            TRUE),
('org-ke-min-011', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Energy and Petroleum',                                    'MEP',     'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.energy.go.ke',           TRUE),
('org-ke-min-012', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Roads and Transport',                                     'MRT',     'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.roads.go.ke',            TRUE),
('org-ke-min-013', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Information, Communications and the Digital Economy',     'MICDE',   'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.ict.go.ke',              TRUE),
('org-ke-min-014', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Trade, Investments and Industry',                         'MTII',    'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.trade.go.ke',            TRUE),
('org-ke-min-015', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Labour and Social Protection',                            'MLSP',    'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.labour.go.ke',           TRUE),
('org-ke-min-016', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Gender, Culture, the Arts and Heritage',                  'MGCAH',   'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.gender.go.ke',           TRUE),
('org-ke-min-017', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Youth Affairs, Creative Economy and Sports',              'MYACES',  'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.youth.go.ke',            TRUE),
('org-ke-min-018', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Mining, Blue Economy and Maritime Affairs',               'MBEMA',   'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.mining.go.ke',           TRUE),
('org-ke-min-019', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Tourism, Wildlife and Heritage',                          'MTWH',    'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.tourism.go.ke',          TRUE),
('org-ke-min-020', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Public Service, Gender and Affirmative Action',           'MPSGAA',  'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.publicservice.go.ke',    TRUE),
('org-ke-min-021', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ministry of Co-operatives and Micro, Small and Medium Enterprises',   'MCMSME',  'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.co-operatives.go.ke',    TRUE),
('org-ke-min-022', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'State House',                                                         'SH',      'GOVERNMENT_MINISTRY', 'ACTIVE', 'VERIFIED', 'https://www.president.go.ke',        TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. KENYA — KEY REGULATORY AGENCIES & COMMISSIONS
-- Source: SCAC Register, Kenya Gazette
-- ============================================================================

INSERT INTO org_organisations (id, country_id, jurisdiction_id, legal_name, acronym, type, operating_status, verification_status, website_url, is_active) VALUES
('org-ke-reg-001', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Revenue Authority',                             'KRA',    'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.kra.go.ke',      TRUE),
('org-ke-reg-002', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'National Transport and Safety Authority',             'NTSA',   'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.ntsa.go.ke',     TRUE),
('org-ke-reg-003', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'National Social Security Fund',                       'NSSF',   'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.nssf.or.ke',     TRUE),
('org-ke-reg-004', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'National Hospital Insurance Fund',                    'NHIF',   'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.nhif.or.ke',     TRUE),
('org-ke-reg-005', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Central Bank of Kenya',                               'CBK',    'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.centralbank.go.ke', TRUE),
('org-ke-reg-006', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Capital Markets Authority',                           'CMA',    'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.cma.or.ke',      TRUE),
('org-ke-reg-007', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Insurance Regulatory Authority',                      'IRA',    'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.ira.go.ke',      TRUE),
('org-ke-reg-008', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Communications Authority of Kenya',                   'CA',     'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.ca.go.ke',       TRUE),
('org-ke-reg-009', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'National Environment Management Authority',           'NEMA',   'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.nema.go.ke',     TRUE),
('org-ke-reg-010', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya National Highways Authority',                   'KeNHA',  'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.kenha.co.ke',    TRUE),
('org-ke-reg-011', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Power and Lighting Company',                    'KPLC',   'STATE_CORPORATION',  'ACTIVE', 'VERIFIED', 'https://www.kplc.co.ke',     TRUE),
('org-ke-reg-012', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Ports Authority',                               'KPA',    'STATE_CORPORATION',  'ACTIVE', 'VERIFIED', 'https://www.kpa.co.ke',      TRUE),
('org-ke-reg-013', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Airports Authority',                            'KAA',    'STATE_CORPORATION',  'ACTIVE', 'VERIFIED', 'https://www.kaa.go.ke',      TRUE),
('org-ke-reg-014', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya National Bureau of Statistics',                 'KNBS',   'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.knbs.or.ke',     TRUE),
('org-ke-reg-015', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Business Registration Service',                       'BRS',    'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.brs.go.ke',      TRUE),
('org-ke-reg-016', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Bureau of Standards',                           'KEBS',   'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.kebs.org',       TRUE),
('org-ke-reg-017', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Civil Aviation Authority',                      'KCAA',   'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.kcaa.or.ke',     TRUE),
('org-ke-reg-018', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'National Land Commission',                            'NLC',    'CONSTITUTIONAL_COMMISSION', 'ACTIVE', 'VERIFIED', 'https://www.nlc.go.ke', TRUE),
('org-ke-reg-019', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Independent Electoral and Boundaries Commission',     'IEBC',   'CONSTITUTIONAL_COMMISSION', 'ACTIVE', 'VERIFIED', 'https://www.iebc.or.ke', TRUE),
('org-ke-reg-020', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya National Human Rights Commission',              'KNHRC',  'CONSTITUTIONAL_COMMISSION', 'ACTIVE', 'VERIFIED', 'https://www.knchr.org',  TRUE),
('org-ke-reg-021', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Ethics and Anti-Corruption Commission',               'EACC',   'CONSTITUTIONAL_COMMISSION', 'ACTIVE', 'VERIFIED', 'https://www.eacc.go.ke', TRUE),
('org-ke-reg-022', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Directorate of Criminal Investigations',              'DCI',    'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.dci.go.ke',      TRUE),
('org-ke-reg-023', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Office of the Director of Public Prosecutions',       'ODPP',   'CONSTITUTIONAL_COMMISSION', 'ACTIVE', 'VERIFIED', 'https://www.odpp.go.ke', TRUE),
('org-ke-reg-024', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Film Classification Board',                     'KFCB',   'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.kfcb.go.ke',     TRUE),
('org-ke-reg-025', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Medical Practitioners and Dentists Council',    'KMPDC',  'PROFESSIONAL_BODY',  'ACTIVE', 'VERIFIED', 'https://www.kmpdc.go.ke',    TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. KENYA — JUDICIARY COURTS
-- Source: https://www.judiciary.go.ke
-- ============================================================================

INSERT INTO org_organisations (id, country_id, jurisdiction_id, legal_name, acronym, type, operating_status, verification_status, website_url, is_active) VALUES
('org-ke-crt-001', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Supreme Court of Kenya',                              'SCK',    'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE),
('org-ke-crt-002', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Court of Appeal of Kenya',                            'CAK',    'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE),
('org-ke-crt-003', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'High Court of Kenya — Nairobi',                       'HCN',    'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE),
('org-ke-crt-004', 'a0000001-0000-0000-0000-000000000001', 'j-ke-001', 'High Court of Kenya — Mombasa',                       'HCM',    'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE),
('org-ke-crt-005', 'a0000001-0000-0000-0000-000000000001', 'j-ke-042', 'High Court of Kenya — Kisumu',                        'HCKi',   'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE),
('org-ke-crt-006', 'a0000001-0000-0000-0000-000000000001', 'j-ke-032', 'High Court of Kenya — Nakuru',                        'HCNk',   'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE),
('org-ke-crt-007', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Employment and Labour Relations Court',               'ELRC',   'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE),
('org-ke-crt-008', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Environment and Land Court',                          'ELC',    'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE),
('org-ke-crt-009', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Anti-Corruption and Economic Crimes Division',        'ACECD',  'COURT',              'ACTIVE', 'VERIFIED', 'https://www.judiciary.go.ke', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. KENYA — LICENSED COMMERCIAL BANKS (CBK Licensed)
-- Source: https://www.centralbank.go.ke/commercial-banks/
-- ============================================================================

INSERT INTO org_organisations (id, country_id, jurisdiction_id, legal_name, acronym, type, operating_status, verification_status, website_url, is_active) VALUES
('org-ke-bnk-001', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Commercial Bank Group PLC',                     'KCB',    'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.kcbgroup.com',    TRUE),
('org-ke-bnk-002', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Equity Bank Kenya Limited',                           'EQUITY', 'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.equitybank.co.ke',TRUE),
('org-ke-bnk-003', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Co-operative Bank of Kenya Limited',                  'COOP',   'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.co-opbank.co.ke', TRUE),
('org-ke-bnk-004', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'NCBA Bank Kenya PLC',                                 'NCBA',   'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.ncbagroup.com',   TRUE),
('org-ke-bnk-005', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Absa Bank Kenya PLC',                                 'ABSA',   'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.absa.co.ke',      TRUE),
('org-ke-bnk-006', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Standard Chartered Bank Kenya Limited',               'SCBK',   'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.sc.com/ke',       TRUE),
('org-ke-bnk-007', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Diamond Trust Bank Kenya Limited',                    'DTB',    'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.dtbafrica.com',   TRUE),
('org-ke-bnk-008', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'I&M Bank Limited',                                    'I&M',    'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.imbank.com',      TRUE),
('org-ke-bnk-009', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Stanbic Bank Kenya Limited',                          'STANBIC','COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.stanbicbank.co.ke',TRUE),
('org-ke-bnk-010', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Family Bank Limited',                                 'FAMILY', 'COMMERCIAL_BANK',    'ACTIVE', 'VERIFIED', 'https://www.familybank.co.ke',TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 5. KENYA — PUBLIC UNIVERSITIES (CUE Accredited)
-- Source: https://www.cue.or.ke/index.php/universities
-- ============================================================================

INSERT INTO org_organisations (id, country_id, jurisdiction_id, legal_name, acronym, type, operating_status, verification_status, website_url, is_active) VALUES
('org-ke-uni-001', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'University of Nairobi',                               'UoN',    'PUBLIC_UNIVERSITY',  'ACTIVE', 'VERIFIED', 'https://www.uonbi.ac.ke',     TRUE),
('org-ke-uni-002', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenyatta University',                                 'KU',     'PUBLIC_UNIVERSITY',  'ACTIVE', 'VERIFIED', 'https://www.ku.ac.ke',        TRUE),
('org-ke-uni-003', 'a0000001-0000-0000-0000-000000000001', 'j-ke-027', 'Moi University',                                      'MU',     'PUBLIC_UNIVERSITY',  'ACTIVE', 'VERIFIED', 'https://www.mu.ac.ke',        TRUE),
('org-ke-uni-004', 'a0000001-0000-0000-0000-000000000001', 'j-ke-032', 'Egerton University',                                  'EU',     'PUBLIC_UNIVERSITY',  'ACTIVE', 'VERIFIED', 'https://www.egerton.ac.ke',   TRUE),
('org-ke-uni-005', 'a0000001-0000-0000-0000-000000000001', 'j-ke-042', 'Maseno University',                                   'MASENO', 'PUBLIC_UNIVERSITY',  'ACTIVE', 'VERIFIED', 'https://www.maseno.ac.ke',    TRUE),
('org-ke-uni-006', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Jomo Kenyatta University of Agriculture and Technology','JKUAT', 'PUBLIC_UNIVERSITY',  'ACTIVE', 'VERIFIED', 'https://www.jkuat.ac.ke',     TRUE),
('org-ke-uni-007', 'a0000001-0000-0000-0000-000000000001', 'j-ke-001', 'Technical University of Mombasa',                    'TUM',    'PUBLIC_UNIVERSITY',  'ACTIVE', 'VERIFIED', 'https://www.tum.ac.ke',       TRUE),
('org-ke-uni-008', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Strathmore University',                               'SU',     'PRIVATE_UNIVERSITY', 'ACTIVE', 'VERIFIED', 'https://www.strathmore.edu',  TRUE),
('org-ke-uni-009', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'United States International University Africa',       'USIU-A', 'PRIVATE_UNIVERSITY', 'ACTIVE', 'VERIFIED', 'https://www.usiu.ac.ke',      TRUE),
('org-ke-uni-010', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Aga Khan University',                                 'AKU',    'PRIVATE_UNIVERSITY', 'ACTIVE', 'VERIFIED', 'https://www.aku.edu',         TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 6. INTERNATIONAL ORGANIZATIONS
-- Source: UN System Registry, African Union
-- ============================================================================

INSERT INTO org_organisations (id, country_id, jurisdiction_id, legal_name, acronym, type, operating_status, verification_status, website_url, is_active) VALUES
('org-int-001', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'United Nations Environment Programme',                   'UNEP',   'INTERNATIONAL_ORG',  'ACTIVE', 'VERIFIED', 'https://www.unep.org',        TRUE),
('org-int-002', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'United Nations Human Settlements Programme',             'UN-Habitat','INTERNATIONAL_ORG','ACTIVE','VERIFIED', 'https://unhabitat.org',       TRUE),
('org-int-003', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'World Food Programme — Kenya',                           'WFP-KE', 'INTERNATIONAL_ORG',  'ACTIVE', 'VERIFIED', 'https://www.wfp.org/countries/kenya', TRUE),
('org-int-004', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'United Nations High Commissioner for Refugees — Kenya',  'UNHCR-KE','INTERNATIONAL_ORG', 'ACTIVE', 'VERIFIED', 'https://www.unhcr.org/ke',    TRUE),
('org-int-005', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'World Health Organization — Kenya',                      'WHO-KE', 'INTERNATIONAL_ORG',  'ACTIVE', 'VERIFIED', 'https://www.afro.who.int/countries/kenya', TRUE),
('org-int-006', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'African Development Bank',                               'AfDB',   'INTERNATIONAL_ORG',  'ACTIVE', 'VERIFIED', 'https://www.afdb.org',        TRUE),
('org-int-007', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'East African Community',                                 'EAC',    'REGIONAL_BODY',      'ACTIVE', 'VERIFIED', 'https://www.eac.int',         TRUE),
('org-int-008', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Intergovernmental Authority on Development',             'IGAD',   'REGIONAL_BODY',      'ACTIVE', 'VERIFIED', 'https://igad.int',            TRUE),
('org-int-009', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'African Union Commission',                               'AUC',    'REGIONAL_BODY',      'ACTIVE', 'VERIFIED', 'https://au.int',              TRUE),
('org-int-010', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'World Bank Kenya',                                       'WB-KE',  'INTERNATIONAL_ORG',  'ACTIVE', 'VERIFIED', 'https://www.worldbank.org/en/country/kenya', TRUE)
ON CONFLICT (id) DO NOTHING;

COMMIT;
