-- ============================================================================
-- SEED FILE: 005_regulations.sql
-- PURPOSE:   Kenya legal framework — Acts, Regulations, and Compliance Rules
-- SOURCES:   Kenya Law Reports (eKLR — kenyalaw.org),
--            Kenya Gazette, National Council for Law Reporting
-- VERSION:   1.0 | 2024-01-01
-- ============================================================================

BEGIN;

-- ============================================================================
-- 1. KENYA CONSTITUTION AND FOUNDATIONAL LAWS
-- Source: https://www.kenyalaw.org
-- ============================================================================

INSERT INTO knw_laws (id, jurisdiction_id, org_id, title, short_title, law_type, year_enacted, chapter_number, is_in_force, plain_summary, source_url) VALUES

('law-ke-001', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Constitution of Kenya, 2010',
 'Constitution of Kenya',
 'CONSTITUTION', 2010, NULL, TRUE,
 'The supreme law of Kenya, establishing the structure of government, fundamental rights and freedoms, and the devolved system of 47 county governments.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=Const2010'),

('law-ke-002', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Companies Act, 2015',
 'Companies Act',
 'ACT', 2015, 'No. 17 of 2015', TRUE,
 'Governs the incorporation, management, and dissolution of companies in Kenya, replacing the Companies Act Cap. 486.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2017%20of%202015'),

('law-ke-003', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Income Tax Act, Cap. 470',
 'Income Tax Act',
 'ACT', 1974, 'Cap. 470', TRUE,
 'Provides for the imposition of income tax on individuals and corporations in Kenya, administered by the Kenya Revenue Authority.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20470'),

('law-ke-004', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Value Added Tax Act, 2013',
 'VAT Act',
 'ACT', 2013, 'No. 35 of 2013', TRUE,
 'Provides for the imposition of value added tax on the supply of goods and services in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2035%20of%202013'),

('law-ke-005', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'National Land Commission Act, 2012',
 'NLC Act',
 'ACT', 2012, 'No. 5 of 2012', TRUE,
 'Establishes the National Land Commission and provides for its functions in managing public land.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%205%20of%202012'),

('law-ke-006', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Land Registration Act, 2012',
 'Land Registration Act',
 'ACT', 2012, 'No. 3 of 2012', TRUE,
 'Provides for the registration of title to land and rights and obligations affecting land in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%203%20of%202012'),

('law-ke-007', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Traffic Act, Cap. 403',
 'Traffic Act',
 'ACT', 1953, 'Cap. 403', TRUE,
 'Regulates traffic on public roads, licensing of vehicles and drivers, and road safety in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20403'),

('law-ke-008', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'National Transport and Safety Authority Act, 2012',
 'NTSA Act',
 'ACT', 2012, 'No. 33 of 2012', TRUE,
 'Establishes the National Transport and Safety Authority to manage road transport and safety.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2033%20of%202012'),

('law-ke-009', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Health Act, 2017',
 'Health Act',
 'ACT', 2017, 'No. 21 of 2017', TRUE,
 'Provides for the regulation, management, and promotion of health services in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2021%20of%202017'),

('law-ke-010', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Basic Education Act, 2013',
 'Basic Education Act',
 'ACT', 2013, 'No. 14 of 2013', TRUE,
 'Provides for free and compulsory basic education and establishes the framework for early childhood, primary, and secondary education.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2014%20of%202013'),

('law-ke-011', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Universities Act, 2012',
 'Universities Act',
 'ACT', 2012, 'No. 42 of 2012', TRUE,
 'Provides for the establishment, accreditation, and governance of universities in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2042%20of%202012'),

('law-ke-012', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Environmental Management and Co-ordination Act, 1999',
 'EMCA',
 'ACT', 1999, 'No. 8 of 1999', TRUE,
 'Provides for the establishment of an appropriate legal and institutional framework for the management of the environment in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%208%20of%201999'),

('law-ke-013', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Employment Act, 2007',
 'Employment Act',
 'ACT', 2007, 'No. 11 of 2007', TRUE,
 'Provides for fundamental rights of employees, basic conditions of employment, and regulation of employment in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2011%20of%202007'),

('law-ke-014', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'National Social Security Fund Act, 2013',
 'NSSF Act',
 'ACT', 2013, 'No. 45 of 2013', TRUE,
 'Establishes the National Social Security Fund and provides for mandatory pension contributions by employers and employees.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2045%20of%202013'),

('law-ke-015', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Banking Act, Cap. 488',
 'Banking Act',
 'ACT', 1989, 'Cap. 488', TRUE,
 'Provides for the licensing and regulation of institutions carrying on banking business in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20488'),

('law-ke-016', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Data Protection Act, 2019',
 'Data Protection Act',
 'ACT', 2019, 'No. 24 of 2019', TRUE,
 'Provides for the regulation of the processing of personal data, rights of data subjects, and obligations of data controllers and processors.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2024%20of%202019'),

('law-ke-017', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Computer Misuse and Cybercrimes Act, 2018',
 'Cybercrimes Act',
 'ACT', 2018, 'No. 5 of 2018', TRUE,
 'Provides for offences relating to computer systems, cybercrime, and electronic fraud in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%205%20of%202018'),

('law-ke-018', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Anti-Corruption and Economic Crimes Act, 2003',
 'ACECA',
 'ACT', 2003, 'No. 3 of 2003', TRUE,
 'Provides for prevention, investigation, and punishment of corruption and economic crimes in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%203%20of%202003'),

('law-ke-019', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Public Finance Management Act, 2012',
 'PFM Act',
 'ACT', 2012, 'No. 18 of 2012', TRUE,
 'Provides for the management of public finances of the national and county governments in Kenya.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2018%20of%202012'),

('law-ke-020', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-022',
 'Access to Information Act, 2016',
 'Access to Information Act',
 'ACT', 2016, 'No. 31 of 2016', TRUE,
 'Gives effect to Article 35 of the Constitution, providing citizens the right to access information held by public bodies.',
 'https://www.kenyalaw.org/lex/actview.xql?actid=No.%2031%20of%202016')

ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. KEY REGULATIONS (Subsidiary Legislation)
-- ============================================================================

INSERT INTO knw_regulations (id, law_id, jurisdiction_id, org_id, title, regulation_type, year, is_in_force, plain_summary) VALUES

('reg-ke-001', 'law-ke-002', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-reg-015',
 'Companies (General) Regulations, 2015',
 'SUBSIDIARY_LEGISLATION', 2015, TRUE,
 'Prescribes forms, fees, and procedures for company registration and filing under the Companies Act, 2015.'),

('reg-ke-002', 'law-ke-003', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-reg-001',
 'Income Tax (Withholding Tax) Rules',
 'SUBSIDIARY_LEGISLATION', 2001, TRUE,
 'Prescribes rates and procedures for withholding tax deductions on various categories of income.'),

('reg-ke-003', 'law-ke-007', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-reg-002',
 'Traffic (Driving Licences) Rules',
 'SUBSIDIARY_LEGISLATION', 2012, TRUE,
 'Prescribes the classes of driving licences, testing procedures, and fees for driving licences in Kenya.'),

('reg-ke-004', 'law-ke-012', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-reg-009',
 'Environmental Impact Assessment and Audit Regulations, 2003',
 'SUBSIDIARY_LEGISLATION', 2003, TRUE,
 'Prescribes procedures and requirements for Environmental Impact Assessments (EIA) for development projects.'),

('reg-ke-005', 'law-ke-016', 'j-ke-00000000-0000-0000-0000-000000000000', 'org-ke-min-013',
 'Data Protection (General) Regulations, 2021',
 'SUBSIDIARY_LEGISLATION', 2021, TRUE,
 'Provides detailed rules for data processing, consent, data subject rights, and cross-border data transfers under the Data Protection Act.')

ON CONFLICT (id) DO NOTHING;

COMMIT;
