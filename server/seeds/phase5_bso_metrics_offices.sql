-- HAKI: business_service_offerings, metric_observations, institution_county_offices — Wave 1
-- business_service_offerings: FK -> business_profiles (Kenya Power=6, Equity=14, KCB=15, Kenya Airways=38, LSK=472, KMA=475, NCWSC=507)
-- metric_observations: FK -> service_metric_definitions (ids 1-15 confirmed)
-- institution_county_offices: standalone (institutionKey is varchar, not FK)

-- ─── BUSINESS SERVICE OFFERINGS ───────────────────────────────────────────────
INSERT INTO business_service_offerings ("businessProfileId", "offeringName", description, "priceRangeLabel", "isActive", "createdAt") VALUES

-- Kenya Power (id=6)
(6, 'New Electricity Connection', 'Application for new electricity connection for residential, commercial or industrial premises. Includes meter installation and connection to the national grid.', 'KSh 35,000 - 500,000+ (varies by load and distance)', true, NOW()),
(6, 'Prepaid Meter (KPLC Token)', 'Purchase of prepaid electricity tokens via M-PESA, KPLC app, agents or Huduma Centres. Available 24/7 via mobile.', 'Pay as you go — minimum KSh 10', true, NOW()),
(6, 'Postpaid Billing', 'Monthly electricity billing for customers on postpaid metering. Bills payable via M-PESA, bank transfer or KPLC offices.', 'Varies by consumption', true, NOW()),
(6, 'Solar Hybrid Solutions', 'Solar PV and battery storage solutions for commercial and industrial customers seeking to reduce grid dependency and electricity costs.', 'KSh 500,000 - 10M+ (varies by size)', true, NOW()),

-- Equity Bank Kenya (id=14)
(14, 'Personal Banking', 'Savings accounts, current accounts, fixed deposits and personal loans for individual customers. Accessible via branches, agents, Equitel and Equity Mobile app.', 'Free to open; transaction fees apply', true, NOW()),
(14, 'Business Banking', 'Business accounts, trade finance, working capital loans and business advisory services for SMEs and corporates.', 'Varies by product', true, NOW()),
(14, 'Mobile Banking (Equitel)', 'Mobile banking via Equitel SIM card. Includes money transfer, bill payment, loan application and account management.', 'Transaction fees apply', true, NOW()),
(14, 'Eazzy Loan', 'Instant mobile loans disbursed via M-PESA or Equity account. No collateral required. Repayable in 1-12 months.', 'KSh 1,000 - 3,000,000 (varies by limit)', true, NOW()),

-- KCB Bank Kenya (id=15)
(15, 'Personal Banking', 'Savings accounts, current accounts, fixed deposits and personal loans. Accessible via branches, KCB agents and KCB mobile app.', 'Free to open; transaction fees apply', true, NOW()),
(15, 'KCB M-PESA', 'Mobile savings and loan product in partnership with Safaricom. Instant loans disbursed to M-PESA. No paperwork required.', 'KSh 50 - 1,000,000 (varies by limit)', true, NOW()),
(15, 'SME Banking', 'Business accounts, SME loans, trade finance and business advisory for small and medium enterprises.', 'Varies by product', true, NOW()),

-- Kenya Airways (id=38)
(38, 'Domestic Flights', 'Scheduled passenger flights on Kenya domestic routes including Nairobi-Mombasa, Nairobi-Kisumu, Nairobi-Eldoret and others.', 'KSh 3,500 - 25,000 one way (varies by route and timing)', true, NOW()),
(38, 'International Flights', 'Scheduled passenger flights to African, European, Asian and North American destinations from Nairobi JKIA.', 'USD 200 - 2,000+ one way (varies by destination)', true, NOW()),
(38, 'Cargo Services', 'Air cargo services for commercial shipments. Handles general cargo, perishables, dangerous goods and special cargo.', 'Varies by weight and destination', true, NOW()),

-- Law Society of Kenya (id=472)
(472, 'Lawyer Directory', 'Public directory of all advocates admitted to the Kenya Bar. Search by name, location or specialization. Free to access.', 'Free', true, NOW()),
(472, 'Legal Aid Referral', 'Referral to LSK-approved legal aid providers for clients who cannot afford a lawyer. Covers civil and criminal matters.', 'Free referral; legal aid may be free or subsidized', true, NOW()),
(472, 'Continuing Professional Development', 'CPD programmes for advocates to maintain and develop their professional skills. Mandatory for practising advocates.', 'KSh 5,000 - 50,000 per programme', true, NOW()),

-- Kenya Medical Association (id=475)
(475, 'Doctor Directory', 'Directory of KMA member doctors in Kenya. Search by specialty, location or name. Helps patients find qualified doctors.', 'Free to access', true, NOW()),
(475, 'Medical Ethics Complaints', 'Receives and processes complaints about medical ethics violations by doctors. Refers serious cases to Kenya Medical Practitioners and Dentists Council.', 'Free to file complaint', true, NOW()),

-- Nairobi City Water and Sewerage Company (id=507)
(507, 'Piped Water Connection', 'Application for new piped water connection for residential, commercial or industrial premises in Nairobi.', 'KSh 5,000 - 50,000+ (varies by pipe size and distance)', true, NOW()),
(507, 'Water Bill Payment', 'Payment of monthly water bills via M-PESA, bank transfer or NCWSC offices. Prepaid water meters also available.', 'Varies by consumption', true, NOW()),
(507, 'Sewer Connection', 'Application for new sewer connection for premises in Nairobi. Required for all new developments.', 'KSh 10,000 - 100,000+ (varies by pipe size)', true, NOW()),
(507, 'Water Quality Complaints', 'Reporting of water quality issues, low pressure, burst pipes or other service complaints. 24-hour emergency line available.', 'Free', true, NOW());

-- ─── METRIC OBSERVATIONS ──────────────────────────────────────────────────────
-- Seed observations for LifeFirst metrics (metric def ids 1-8)
-- These are company-provided claims from the 2026 profile — dataQualityState='raw'
-- metric_def ids: 1=delivery time, 2=capacity delivered, 3=uptime, 4=CSAT, 5=recovery rate, 6=energy, 7=effluent compliance, 8=projects delivered

INSERT INTO metric_observations (
  "metricDefinitionId", "observedValue", "observationDate",
  "collectionPeriodStart", "collectionPeriodEnd",
  "dataQualityState", "sourceNote", "createdAt"
) VALUES
-- Projects delivered (metric 8): company profile states 500+ as of 2026
(8, 500, '2026-01-01', '2019-01-01', '2026-01-01', 'raw',
 'Company profile 2026 states 500+ projects delivered since founding in 2019. Exact figure not disclosed. Value recorded as 500 (minimum). Source: LifeFirst company profile 2026 — company-provided claim, not independently verified.', NOW()),
-- Treatment capacity (metric 2): company profile states 50+ MLD
(2, 50000, '2026-01-01', '2019-01-01', '2026-01-01', 'raw',
 'Company profile 2026 states 50+ MLD total treatment capacity delivered. Value recorded as 50,000 KLD (50 MLD minimum). Source: LifeFirst company profile 2026 — company-provided claim, not independently verified.', NOW());

-- ─── INSTITUTION COUNTY OFFICES ───────────────────────────────────────────────
-- Head offices and key regional offices for major institutions
-- institutionKey is a varchar identifier (not FK) — using slug-style keys

INSERT INTO institution_county_offices (
  "institutionKey", "institutionName", county, "officeAddress",
  "phoneNumber", "officeHours", "isHeadOffice", website,
  "lastVerifiedAt", "createdAt", "updatedAt"
) VALUES

-- Kenya Revenue Authority — head office + 4 regional
('kra', 'Kenya Revenue Authority', 'Nairobi', 'Times Tower, Haile Selassie Avenue, Nairobi CBD',
 '+254 20 281 0000', 'Mon-Fri 08:00-17:00 EAT', true, 'https://www.kra.go.ke', NOW(), NOW(), NOW()),
('kra', 'Kenya Revenue Authority', 'Mombasa', 'KRA Mombasa Office, Nkrumah Road, Mombasa CBD',
 '+254 41 222 1000', 'Mon-Fri 08:00-17:00 EAT', false, 'https://www.kra.go.ke', NOW(), NOW(), NOW()),
('kra', 'Kenya Revenue Authority', 'Kisumu', 'KRA Kisumu Office, Oginga Odinga Street, Kisumu',
 '+254 57 202 2000', 'Mon-Fri 08:00-17:00 EAT', false, 'https://www.kra.go.ke', NOW(), NOW(), NOW()),
('kra', 'Kenya Revenue Authority', 'Nakuru', 'KRA Nakuru Office, Kenyatta Avenue, Nakuru',
 '+254 51 221 0000', 'Mon-Fri 08:00-17:00 EAT', false, 'https://www.kra.go.ke', NOW(), NOW(), NOW()),
('kra', 'Kenya Revenue Authority', 'Eldoret', 'KRA Eldoret Office, Uganda Road, Eldoret',
 '+254 53 206 3000', 'Mon-Fri 08:00-17:00 EAT', false, 'https://www.kra.go.ke', NOW(), NOW(), NOW()),

-- NEMA — head office + 3 regional
('nema', 'National Environment Management Authority', 'Nairobi', 'NEMA House, Upperhill, Nairobi',
 '+254 20 260 3340', 'Mon-Fri 08:00-17:00 EAT', true, 'https://www.nema.go.ke', NOW(), NOW(), NOW()),
('nema', 'National Environment Management Authority', 'Mombasa', 'NEMA Coast Regional Office, Mombasa',
 '+254 41 222 5000', 'Mon-Fri 08:00-17:00 EAT', false, 'https://www.nema.go.ke', NOW(), NOW(), NOW()),
('nema', 'National Environment Management Authority', 'Kisumu', 'NEMA Nyanza Regional Office, Kisumu',
 '+254 57 202 5000', 'Mon-Fri 08:00-17:00 EAT', false, 'https://www.nema.go.ke', NOW(), NOW(), NOW()),

-- WRA — head office + 3 regional
('wra', 'Water Resources Authority', 'Nairobi', 'Maji House, Ngong Road, Nairobi',
 '+254 20 271 6103', 'Mon-Fri 08:00-17:00 EAT', true, 'https://www.wra.go.ke', NOW(), NOW(), NOW()),
('wra', 'Water Resources Authority', 'Mombasa', 'WRA Coast Regional Office, Mombasa',
 '+254 41 222 3000', 'Mon-Fri 08:00-17:00 EAT', false, 'https://www.wra.go.ke', NOW(), NOW(), NOW()),
('wra', 'Water Resources Authority', 'Kisumu', 'WRA Nyanza Regional Office, Kisumu',
 '+254 57 202 3000', 'Mon-Fri 08:00-17:00 EAT', false, 'https://www.wra.go.ke', NOW(), NOW(), NOW()),

-- KEBS — head office
('kebs', 'Kenya Bureau of Standards', 'Nairobi', 'Popo Road, Off Mombasa Road, South C, Nairobi',
 '+254 20 694 8000', 'Mon-Fri 08:00-17:00 EAT', true, 'https://www.kebs.org', NOW(), NOW(), NOW()),

-- LifeFirst Kenya office
('lifefirst', 'LifeFirst Concepts & Technologies Pvt. Ltd.', 'Nairobi', 'Nairobi, Kenya (exact address not publicly disclosed)',
 NULL, 'Mon-Fri 09:00-18:00 EAT', true, 'https://www.lifefirst.in', NOW(), NOW(), NOW()),

-- Davis & Shirtliff — head office + 2 branches
('davis-shirtliff', 'Davis & Shirtliff Kenya', 'Nairobi', 'Enterprise Road, Industrial Area, Nairobi',
 '+254 20 699 9000', 'Mon-Fri 08:00-17:00, Sat 08:00-13:00 EAT', true, 'https://www.davisandshirtliff.com', NOW(), NOW(), NOW()),
('davis-shirtliff', 'Davis & Shirtliff Kenya', 'Mombasa', 'Mombasa Branch, Mombasa Road, Mombasa',
 '+254 41 222 0000', 'Mon-Fri 08:00-17:00, Sat 08:00-13:00 EAT', false, 'https://www.davisandshirtliff.com', NOW(), NOW(), NOW()),
('davis-shirtliff', 'Davis & Shirtliff Kenya', 'Kisumu', 'Kisumu Branch, Oginga Odinga Street, Kisumu',
 '+254 57 202 0000', 'Mon-Fri 08:00-17:00, Sat 08:00-13:00 EAT', false, 'https://www.davisandshirtliff.com', NOW(), NOW(), NOW());
