-- ============================================================================
-- SEED FILE: 006_trust.sql
-- PURPOSE:   Trust infrastructure — accreditations, professional bodies,
--            verification records, and data provenance metadata
-- SOURCES:   CUE, KMPDC, LSK, ICPAK, TVETA, Kenya Gazette
-- VERSION:   1.0 | 2024-01-01
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. PROFESSIONAL BODIES (as organisations)
-- ============================================================================

INSERT INTO org_organisations (id, country_id, jurisdiction_id, legal_name, acronym, type, operating_status, verification_status, website_url, is_active) VALUES
('org-ke-pro-001', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Law Society of Kenya',                                    'LSK',    'PROFESSIONAL_BODY',  'ACTIVE', 'VERIFIED', 'https://www.lsk.or.ke',       TRUE),
('org-ke-pro-002', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Institute of Certified Public Accountants of Kenya',      'ICPAK',  'PROFESSIONAL_BODY',  'ACTIVE', 'VERIFIED', 'https://www.icpak.com',       TRUE),
('org-ke-pro-003', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Engineers Board of Kenya',                                'EBK',    'PROFESSIONAL_BODY',  'ACTIVE', 'VERIFIED', 'https://www.ebk.or.ke',       TRUE),
('org-ke-pro-004', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Nursing Council of Kenya',                                'NCK',    'PROFESSIONAL_BODY',  'ACTIVE', 'VERIFIED', 'https://www.nck.or.ke',       TRUE),
('org-ke-pro-005', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Pharmacy and Poisons Board',                              'PPB',    'PROFESSIONAL_BODY',  'ACTIVE', 'VERIFIED', 'https://www.pharmacyboardkenya.org', TRUE),
('org-ke-pro-006', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Commission for University Education',                     'CUE',    'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.cue.or.ke',       TRUE),
('org-ke-pro-007', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Technical and Vocational Education and Training Authority','TVETA', 'GOVERNMENT_AGENCY',  'ACTIVE', 'VERIFIED', 'https://www.tveta.go.ke',     TRUE),
('org-ke-pro-008', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Accountants and Secretaries National Examinations Board','KASNEB','GOVERNMENT_AGENCY','ACTIVE','VERIFIED','https://www.kasneb.or.ke',    TRUE),
('org-ke-pro-009', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Architects and Quantity Surveyors Registration Board',    'AQSRB',  'PROFESSIONAL_BODY',  'ACTIVE', 'VERIFIED', 'https://www.aqsrb.go.ke',     TRUE),
('org-ke-pro-010', 'a0000001-0000-0000-0000-000000000001', 'j-ke-047', 'Kenya Medical Laboratory Technicians and Technologists Board','KMLTTB','PROFESSIONAL_BODY','ACTIVE','VERIFIED','https://www.kmlttb.go.ke',    TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. ORGANISATION ACCREDITATIONS (trust records)
-- ============================================================================

INSERT INTO org_accreditations (id, org_id, accrediting_org_id, accreditation_type, reference_number, issued_date, expiry_date, status) VALUES
('acc-001', 'org-ke-uni-001', 'org-ke-pro-006', 'UNIVERSITY_CHARTER',  'CUE/UON/001',   '1970-01-01', NULL,         'ACTIVE'),
('acc-002', 'org-ke-uni-002', 'org-ke-pro-006', 'UNIVERSITY_CHARTER',  'CUE/KU/001',    '1985-01-01', NULL,         'ACTIVE'),
('acc-003', 'org-ke-uni-003', 'org-ke-pro-006', 'UNIVERSITY_CHARTER',  'CUE/MU/001',    '1984-01-01', NULL,         'ACTIVE'),
('acc-004', 'org-ke-uni-008', 'org-ke-pro-006', 'UNIVERSITY_CHARTER',  'CUE/SU/001',    '2008-01-01', NULL,         'ACTIVE'),
('acc-005', 'org-ke-bnk-001', 'org-ke-reg-005', 'BANKING_LICENCE',     'CBK/BANK/001',  '1896-01-01', NULL,         'ACTIVE'),
('acc-006', 'org-ke-bnk-002', 'org-ke-reg-005', 'BANKING_LICENCE',     'CBK/BANK/002',  '1984-01-01', NULL,         'ACTIVE'),
('acc-007', 'org-ke-bnk-003', 'org-ke-reg-005', 'BANKING_LICENCE',     'CBK/BANK/003',  '1968-01-01', NULL,         'ACTIVE'),
('acc-008', 'org-ke-bnk-004', 'org-ke-reg-005', 'BANKING_LICENCE',     'CBK/BANK/004',  '2019-01-01', NULL,         'ACTIVE'),
('acc-009', 'org-ke-bnk-005', 'org-ke-reg-005', 'BANKING_LICENCE',     'CBK/BANK/005',  '2000-01-01', NULL,         'ACTIVE'),
('acc-010', 'org-ke-bnk-006', 'org-ke-reg-005', 'BANKING_LICENCE',     'CBK/BANK/006',  '1911-01-01', NULL,         'ACTIVE')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. DATA PROVENANCE RECORDS (source metadata for all seed data)
-- ============================================================================

INSERT INTO sys_configuration (id, config_key, config_value, description) VALUES
('cfg-prov-001', 'seed.provenance.001_global_reference', '{
  "source_name": "ISO Standards",
  "source_type": "INTERNATIONAL_STANDARD",
  "source_url": "https://www.iso.org",
  "verification_status": "VERIFIED",
  "last_verified_date": "2024-01-01",
  "confidence_score": 1.0
}', 'Provenance metadata for 001_global_reference.sql seed data'),

('cfg-prov-002', 'seed.provenance.002_geography', '{
  "source_name": "Kenya National Bureau of Statistics",
  "source_type": "GOVERNMENT_OPEN_DATA",
  "source_url": "https://www.knbs.or.ke",
  "verification_status": "VERIFIED",
  "last_verified_date": "2024-01-01",
  "confidence_score": 1.0
}', 'Provenance metadata for 002_geography.sql seed data'),

('cfg-prov-003', 'seed.provenance.003_organizations', '{
  "source_name": "Kenya Government Portal / CBK / CUE",
  "source_type": "GOVERNMENT_OPEN_DATA",
  "source_url": "https://www.mygov.go.ke",
  "verification_status": "VERIFIED",
  "last_verified_date": "2024-01-01",
  "confidence_score": 1.0
}', 'Provenance metadata for 003_organizations.sql seed data'),

('cfg-prov-004', 'seed.provenance.004_services', '{
  "source_name": "eCitizen / Kenya Citizen Service Charter",
  "source_type": "GOVERNMENT_OPEN_DATA",
  "source_url": "https://www.ecitizen.go.ke",
  "verification_status": "VERIFIED",
  "last_verified_date": "2024-01-01",
  "confidence_score": 0.95
}', 'Provenance metadata for 004_services.sql seed data'),

('cfg-prov-005', 'seed.provenance.005_regulations', '{
  "source_name": "Kenya Law Reports (eKLR)",
  "source_type": "OFFICIAL_LEGAL_REGISTRY",
  "source_url": "https://www.kenyalaw.org",
  "verification_status": "VERIFIED",
  "last_verified_date": "2024-01-01",
  "confidence_score": 1.0
}', 'Provenance metadata for 005_regulations.sql seed data')
ON CONFLICT (config_key) DO NOTHING;

COMMIT;
