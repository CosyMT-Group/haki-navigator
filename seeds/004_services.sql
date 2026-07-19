-- ============================================================================
-- SEED FILE: 004_services.sql
-- PURPOSE:   Kenya public service catalogue (eCitizen + official service charters)
-- SOURCES:   eCitizen (ecitizen.go.ke), BRS, KRA, NTSA, NSSF, NHIF,
--            Kenya Citizen Service Delivery Charter 2023
-- VERSION:   1.0 | 2024-01-01
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. SERVICE TAXONOMY CATEGORIES
-- ============================================================================

INSERT INTO tax_categories (id, domain_id, parent_id, code, name, slug) VALUES
-- Business Services
('cat-biz-001', '00000000-0000-0000-0000-000000000006', NULL, 'BIZ',        'Business Services',           'business-services'),
('cat-biz-002', '00000000-0000-0000-0000-000000000006', 'cat-biz-001', 'BIZ-REG', 'Business Registration',  'business-registration'),
('cat-biz-003', '00000000-0000-0000-0000-000000000006', 'cat-biz-001', 'BIZ-TAX', 'Tax Compliance',         'tax-compliance'),
('cat-biz-004', '00000000-0000-0000-0000-000000000006', 'cat-biz-001', 'BIZ-LIC', 'Business Licensing',     'business-licensing'),
-- Identity Services
('cat-id-001',  '00000000-0000-0000-0000-000000000002', NULL, 'ID',         'Identity Services',           'identity-services'),
('cat-id-002',  '00000000-0000-0000-0000-000000000002', 'cat-id-001', 'ID-NID',  'National ID',             'national-id'),
('cat-id-003',  '00000000-0000-0000-0000-000000000002', 'cat-id-001', 'ID-PASS', 'Passport',                'passport'),
('cat-id-004',  '00000000-0000-0000-0000-000000000002', 'cat-id-001', 'ID-BIRTH','Birth Certificate',       'birth-certificate'),
-- Transport Services
('cat-trn-001', '00000000-0000-0000-0000-000000000008', NULL, 'TRN',        'Transport Services',          'transport-services'),
('cat-trn-002', '00000000-0000-0000-0000-000000000008', 'cat-trn-001', 'TRN-DL',  'Driving Licence',        'driving-licence'),
('cat-trn-003', '00000000-0000-0000-0000-000000000008', 'cat-trn-001', 'TRN-VEH', 'Vehicle Registration',   'vehicle-registration'),
-- Health Services
('cat-hlt-001', '00000000-0000-0000-0000-000000000004', NULL, 'HLT',        'Health Services',             'health-services'),
('cat-hlt-002', '00000000-0000-0000-0000-000000000004', 'cat-hlt-001', 'HLT-INS', 'Health Insurance',       'health-insurance'),
-- Land Services
('cat-lnd-001', '00000000-0000-0000-0000-000000000007', NULL, 'LND',        'Land Services',               'land-services'),
('cat-lnd-002', '00000000-0000-0000-0000-000000000007', 'cat-lnd-001', 'LND-TTL', 'Land Title',             'land-title'),
-- Education Services
('cat-edu-001', '00000000-0000-0000-0000-000000000005', NULL, 'EDU',        'Education Services',          'education-services'),
('cat-edu-002', '00000000-0000-0000-0000-000000000005', 'cat-edu-001', 'EDU-ADM', 'Admissions',             'admissions'),
-- Social Protection
('cat-soc-001', '00000000-0000-0000-0000-000000000016', NULL, 'SOC',        'Social Protection',           'social-protection'),
('cat-soc-002', '00000000-0000-0000-0000-000000000016', 'cat-soc-001', 'SOC-PEN', 'Pension & NSSF',         'pension-nssf')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. SERVICES CATALOGUE
-- ============================================================================

INSERT INTO srv_services (id, org_id, category_id, name, slug, description, cost_type, cost_amount, channels, processing_time_days, is_active) VALUES

-- BUSINESS REGISTRATION SERVICE (BRS)
('svc-brs-001', 'org-ke-reg-015', 'cat-biz-002',
 'Business Name Registration',
 'business-name-registration',
 'Register a sole proprietorship or partnership business name with the Business Registration Service.',
 'FIXED', 950.00, ARRAY['ONLINE','IN_PERSON'], 3, TRUE),

('svc-brs-002', 'org-ke-reg-015', 'cat-biz-002',
 'Private Limited Company Incorporation',
 'private-limited-company-incorporation',
 'Incorporate a private limited liability company under the Companies Act, 2015.',
 'FIXED', 10650.00, ARRAY['ONLINE','IN_PERSON'], 5, TRUE),

('svc-brs-003', 'org-ke-reg-015', 'cat-biz-002',
 'Public Limited Company Incorporation',
 'public-limited-company-incorporation',
 'Incorporate a public limited liability company under the Companies Act, 2015.',
 'FIXED', 10650.00, ARRAY['ONLINE','IN_PERSON'], 7, TRUE),

('svc-brs-004', 'org-ke-reg-015', 'cat-biz-002',
 'NGO Registration',
 'ngo-registration',
 'Register a Non-Governmental Organization under the NGO Coordination Act.',
 'FIXED', 5000.00, ARRAY['ONLINE','IN_PERSON'], 30, TRUE),

-- KRA SERVICES
('svc-kra-001', 'org-ke-reg-001', 'cat-biz-003',
 'PIN Registration (Individual)',
 'pin-registration-individual',
 'Obtain a Personal Identification Number (PIN) from the Kenya Revenue Authority for tax compliance.',
 'FREE', 0.00, ARRAY['ONLINE'], 1, TRUE),

('svc-kra-002', 'org-ke-reg-001', 'cat-biz-003',
 'PIN Registration (Company)',
 'pin-registration-company',
 'Obtain a company PIN from KRA for corporate tax obligations.',
 'FREE', 0.00, ARRAY['ONLINE'], 1, TRUE),

('svc-kra-003', 'org-ke-reg-001', 'cat-biz-003',
 'VAT Registration',
 'vat-registration',
 'Register for Value Added Tax (VAT) once annual turnover exceeds KES 5 million.',
 'FREE', 0.00, ARRAY['ONLINE'], 3, TRUE),

('svc-kra-004', 'org-ke-reg-001', 'cat-biz-003',
 'Annual Income Tax Return Filing',
 'annual-income-tax-return',
 'File annual income tax return by 30th June each year.',
 'FREE', 0.00, ARRAY['ONLINE'], 1, TRUE),

-- NTSA SERVICES
('svc-ntsa-001', 'org-ke-reg-002', 'cat-trn-002',
 'Driving Licence Application (Class A)',
 'driving-licence-class-a',
 'Apply for a Class A motorcycle driving licence.',
 'FIXED', 600.00, ARRAY['ONLINE','IN_PERSON'], 14, TRUE),

('svc-ntsa-002', 'org-ke-reg-002', 'cat-trn-002',
 'Driving Licence Application (Class B)',
 'driving-licence-class-b',
 'Apply for a Class B light motor vehicle driving licence.',
 'FIXED', 600.00, ARRAY['ONLINE','IN_PERSON'], 14, TRUE),

('svc-ntsa-003', 'org-ke-reg-002', 'cat-trn-003',
 'Motor Vehicle Registration',
 'motor-vehicle-registration',
 'Register a new motor vehicle and obtain number plates.',
 'VARIABLE', 3000.00, ARRAY['ONLINE','IN_PERSON'], 7, TRUE),

('svc-ntsa-004', 'org-ke-reg-002', 'cat-trn-003',
 'Motor Vehicle Inspection',
 'motor-vehicle-inspection',
 'Annual motor vehicle inspection for roadworthiness certification.',
 'FIXED', 1000.00, ARRAY['IN_PERSON'], 1, TRUE),

('svc-ntsa-005', 'org-ke-reg-002', 'cat-trn-003',
 'Transfer of Motor Vehicle Ownership',
 'motor-vehicle-ownership-transfer',
 'Transfer ownership of a registered motor vehicle to a new owner.',
 'FIXED', 3250.00, ARRAY['ONLINE','IN_PERSON'], 5, TRUE),

-- NHIF SERVICES
('svc-nhif-001', 'org-ke-reg-004', 'cat-hlt-002',
 'NHIF Member Registration',
 'nhif-member-registration',
 'Register as a National Hospital Insurance Fund member for health insurance coverage.',
 'FREE', 0.00, ARRAY['ONLINE','IN_PERSON'], 3, TRUE),

('svc-nhif-002', 'org-ke-reg-004', 'cat-hlt-002',
 'NHIF Dependant Registration',
 'nhif-dependant-registration',
 'Register a spouse or child as a dependant under your NHIF membership.',
 'FREE', 0.00, ARRAY['ONLINE','IN_PERSON'], 3, TRUE),

-- NSSF SERVICES
('svc-nssf-001', 'org-ke-reg-003', 'cat-soc-002',
 'NSSF Member Registration',
 'nssf-member-registration',
 'Register as a National Social Security Fund member for retirement savings.',
 'FREE', 0.00, ARRAY['ONLINE','IN_PERSON'], 3, TRUE),

('svc-nssf-002', 'org-ke-reg-003', 'cat-soc-002',
 'NSSF Employer Registration',
 'nssf-employer-registration',
 'Register an employer with NSSF to facilitate employee pension contributions.',
 'FREE', 0.00, ARRAY['ONLINE','IN_PERSON'], 5, TRUE),

-- IDENTITY SERVICES (Immigration Department)
('svc-id-001', 'org-ke-min-001', 'cat-id-002',
 'National Identity Card Application',
 'national-id-application',
 'Apply for a Kenya National Identity Card (first-time applicants aged 18+).',
 'FREE', 0.00, ARRAY['IN_PERSON'], 30, TRUE),

('svc-id-002', 'org-ke-min-001', 'cat-id-003',
 'Kenya Passport Application (Standard)',
 'passport-application-standard',
 'Apply for a standard 34-page Kenya passport (valid 10 years for adults).',
 'FIXED', 4550.00, ARRAY['ONLINE','IN_PERSON'], 10, TRUE),

('svc-id-003', 'org-ke-min-001', 'cat-id-003',
 'Kenya Passport Application (Emergency)',
 'passport-application-emergency',
 'Apply for an emergency Kenya passport (valid 1 year).',
 'FIXED', 2550.00, ARRAY['IN_PERSON'], 3, TRUE),

('svc-id-004', 'org-ke-min-001', 'cat-id-004',
 'Birth Certificate Application',
 'birth-certificate-application',
 'Apply for a birth certificate for a child born in Kenya.',
 'FIXED', 50.00, ARRAY['ONLINE','IN_PERSON'], 7, TRUE),

-- LAND SERVICES (Ministry of Lands)
('svc-lnd-001', 'org-ke-min-008', 'cat-lnd-002',
 'Land Title Search',
 'land-title-search',
 'Conduct an official search on a land parcel to verify ownership and encumbrances.',
 'FIXED', 500.00, ARRAY['ONLINE','IN_PERSON'], 3, TRUE),

('svc-lnd-002', 'org-ke-min-008', 'cat-lnd-002',
 'Land Title Deed Replacement',
 'land-title-deed-replacement',
 'Apply for a replacement title deed for a lost or damaged land title.',
 'FIXED', 5000.00, ARRAY['IN_PERSON'], 60, TRUE),

('svc-lnd-003', 'org-ke-min-008', 'cat-lnd-002',
 'Land Transfer Registration',
 'land-transfer-registration',
 'Register the transfer of land ownership following a sale or inheritance.',
 'VARIABLE', 0.00, ARRAY['IN_PERSON'], 30, TRUE)

ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. SERVICE REQUIRED DOCUMENTS
-- ============================================================================

INSERT INTO srv_required_documents (id, service_id, document_name, is_mandatory, notes) VALUES
-- Business Name Registration
('srd-001', 'svc-brs-001', 'National Identity Card (copy)',        TRUE,  'For Kenyan citizens'),
('srd-002', 'svc-brs-001', 'Passport (copy)',                      FALSE, 'For foreign nationals'),
('srd-003', 'svc-brs-001', 'KRA PIN Certificate',                  TRUE,  'Individual PIN required'),
('srd-004', 'svc-brs-001', 'Proposed business name (3 options)',   TRUE,  'For name availability search'),
-- Driving Licence
('srd-005', 'svc-ntsa-002', 'National Identity Card',              TRUE,  'Original and copy'),
('srd-006', 'svc-ntsa-002', 'Medical Certificate (Form DL1)',      TRUE,  'From registered medical practitioner'),
('srd-007', 'svc-ntsa-002', 'Passport-size photographs (2)',       TRUE,  'Recent, white background'),
('srd-008', 'svc-ntsa-002', 'Learner''s Licence',                  TRUE,  'Valid learner''s licence'),
-- Passport Application
('srd-009', 'svc-id-002', 'National Identity Card',                TRUE,  'Original required'),
('srd-010', 'svc-id-002', 'Birth Certificate',                     TRUE,  'Certified copy'),
('srd-011', 'svc-id-002', 'Two passport-size photographs',         TRUE,  'White background, recent'),
('srd-012', 'svc-id-002', 'Previous passport (if renewal)',        FALSE, 'For renewal applications'),
-- Birth Certificate
('srd-013', 'svc-id-004', 'Hospital birth notification',           TRUE,  'From hospital of birth'),
('srd-014', 'svc-id-004', 'Parent National ID cards',              TRUE,  'Both parents if available'),
('srd-015', 'svc-id-004', 'Marriage certificate (if applicable)',  FALSE, 'For married parents')
ON CONFLICT (id) DO NOTHING;

COMMIT;
