-- ============================================================================
-- SEED FILE: 007_relationships.sql
-- PURPOSE:   Knowledge graph relationships — Organisation→Service,
--            Law→Service, Service→Document, Organisation→Jurisdiction
-- SOURCES:   Derived from 003–006 seed data (internal cross-references)
-- VERSION:   1.0 | 2024-01-01
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. SERVICE LOCATIONS (Organisation → Jurisdiction)
-- Maps each service to the jurisdictions where it is available
-- ============================================================================

INSERT INTO srv_service_locations (id, service_id, jurisdiction_id, is_primary) VALUES
-- Business Name Registration — available nationally
('sloc-001', 'svc-brs-001', 'j-ke-00000000-0000-0000-0000-000000000000', TRUE),
-- Company Incorporation — available nationally
('sloc-002', 'svc-brs-002', 'j-ke-00000000-0000-0000-0000-000000000000', TRUE),
-- KRA PIN — available nationally (online)
('sloc-003', 'svc-kra-001', 'j-ke-00000000-0000-0000-0000-000000000000', TRUE),
-- NTSA Driving Licence — available in all 47 counties
('sloc-004', 'svc-ntsa-002', 'j-ke-00000000-0000-0000-0000-000000000000', TRUE),
-- Passport — available nationally
('sloc-005', 'svc-id-002',   'j-ke-00000000-0000-0000-0000-000000000000', TRUE),
-- National ID — available nationally
('sloc-006', 'svc-id-001',   'j-ke-00000000-0000-0000-0000-000000000000', TRUE),
-- Birth Certificate — available nationally
('sloc-007', 'svc-id-004',   'j-ke-00000000-0000-0000-0000-000000000000', TRUE),
-- Land Title Search — available nationally
('sloc-008', 'svc-lnd-001',  'j-ke-00000000-0000-0000-0000-000000000000', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. SERVICE → LEGAL BASIS (Service governed by which Law)
-- ============================================================================

INSERT INTO srv_service_legal_basis (id, service_id, law_id, regulation_id, notes) VALUES
('slb-001', 'svc-brs-001', 'law-ke-002', NULL,        'Business Name Registration governed by Companies Act, 2015'),
('slb-002', 'svc-brs-002', 'law-ke-002', 'reg-ke-001','Company Incorporation governed by Companies Act + General Regulations'),
('slb-003', 'svc-kra-001', 'law-ke-003', NULL,        'PIN Registration governed by Income Tax Act Cap. 470'),
('slb-004', 'svc-kra-003', 'law-ke-004', NULL,        'VAT Registration governed by VAT Act, 2013'),
('slb-005', 'svc-ntsa-002','law-ke-007', 'reg-ke-003','Driving Licence governed by Traffic Act + Driving Licences Rules'),
('slb-006', 'svc-ntsa-003','law-ke-008', NULL,        'Vehicle Registration governed by NTSA Act, 2012'),
('slb-007', 'svc-nhif-001','law-ke-009', NULL,        'NHIF Registration governed by Health Act, 2017'),
('slb-008', 'svc-nssf-001','law-ke-014', NULL,        'NSSF Registration governed by NSSF Act, 2013'),
('slb-009', 'svc-id-002',  'law-ke-001', NULL,        'Passport governed by Constitution Art. 12 — right to citizenship'),
('slb-010', 'svc-lnd-001', 'law-ke-006', NULL,        'Land Title Search governed by Land Registration Act, 2012')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. ORGANISATION → REGULATORY MANDATE
-- Maps which organisation regulates which sector/domain
-- ============================================================================

INSERT INTO org_regulatory_mandates (id, org_id, domain_id, mandate_description, legal_basis_law_id) VALUES
('mandate-001', 'org-ke-reg-001', '00000000-0000-0000-0000-000000000006', 'Tax collection and compliance for all individuals and businesses in Kenya',              'law-ke-003'),
('mandate-002', 'org-ke-reg-002', '00000000-0000-0000-0000-000000000008', 'Road transport safety, vehicle registration, and driving licence management',           'law-ke-008'),
('mandate-003', 'org-ke-reg-005', '00000000-0000-0000-0000-000000000014', 'Licensing and supervision of banks and financial institutions in Kenya',                 'law-ke-015'),
('mandate-004', 'org-ke-reg-009', '00000000-0000-0000-0000-000000000009', 'Environmental regulation, EIA approvals, and natural resource management',              'law-ke-012'),
('mandate-005', 'org-ke-reg-018', '00000000-0000-0000-0000-000000000007', 'Management and administration of public land on behalf of national and county governments','law-ke-005'),
('mandate-006', 'org-ke-reg-019', '00000000-0000-0000-0000-000000000002', 'Conduct and supervision of elections and referenda in Kenya',                           'law-ke-001'),
('mandate-007', 'org-ke-reg-025', '00000000-0000-0000-0000-000000000004', 'Registration and licensing of medical practitioners and dentists in Kenya',              'law-ke-009'),
('mandate-008', 'org-ke-pro-001', '00000000-0000-0000-0000-000000000003', 'Regulation of the legal profession and admission of advocates in Kenya',                 'law-ke-001'),
('mandate-009', 'org-ke-pro-006', '00000000-0000-0000-0000-000000000005', 'Accreditation and quality assurance of university education in Kenya',                  'law-ke-011'),
('mandate-010', 'org-ke-reg-015', '00000000-0000-0000-0000-000000000006', 'Business registration, company incorporation, and NGO registration',                    'law-ke-002')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. ORGANISATION HIERARCHY (Parent → Child)
-- Maps ministry → agency relationships
-- ============================================================================

INSERT INTO org_hierarchy (id, parent_org_id, child_org_id, relationship_type) VALUES
('hier-001', 'org-ke-min-004', 'org-ke-reg-001', 'SUPERVISES'),  -- Treasury → KRA
('hier-002', 'org-ke-min-004', 'org-ke-reg-005', 'SUPERVISES'),  -- Treasury → CBK
('hier-003', 'org-ke-min-004', 'org-ke-reg-006', 'SUPERVISES'),  -- Treasury → CMA
('hier-004', 'org-ke-min-004', 'org-ke-reg-007', 'SUPERVISES'),  -- Treasury → IRA
('hier-005', 'org-ke-min-005', 'org-ke-reg-004', 'SUPERVISES'),  -- Health → NHIF
('hier-006', 'org-ke-min-005', 'org-ke-reg-025', 'SUPERVISES'),  -- Health → KMPDC
('hier-007', 'org-ke-min-012', 'org-ke-reg-002', 'SUPERVISES'),  -- Roads → NTSA
('hier-008', 'org-ke-min-012', 'org-ke-reg-010', 'SUPERVISES'),  -- Roads → KeNHA
('hier-009', 'org-ke-min-012', 'org-ke-reg-013', 'SUPERVISES'),  -- Roads → KAA
('hier-010', 'org-ke-min-009', 'org-ke-reg-009', 'SUPERVISES'),  -- Environment → NEMA
('hier-011', 'org-ke-min-015', 'org-ke-reg-003', 'SUPERVISES'),  -- Labour → NSSF
('hier-012', 'org-ke-min-014', 'org-ke-reg-015', 'SUPERVISES'),  -- Trade → BRS
('hier-013', 'org-ke-min-014', 'org-ke-reg-016', 'SUPERVISES'),  -- Trade → KEBS
('hier-014', 'org-ke-min-013', 'org-ke-reg-008', 'SUPERVISES'),  -- ICT → CA
('hier-015', 'org-ke-min-008', 'org-ke-reg-018', 'SUPERVISES')   -- Lands → NLC
ON CONFLICT (id) DO NOTHING;

COMMIT;
