-- HAKI: service_metric_definitions, partner_services, partner_locations — Wave 1
-- FK deps: service_metric_definitions.institutionId -> institutions (1=LifeFirst, 13=WRA, 14=NEMA, 12=Nzoia Water)
-- FK deps: partner_services.partnerId -> service_partners (1=Kituo, 2=FIDA, 3=Huduma, 4=LSK, 5=Haki Navigator)
-- FK deps: partner_locations.partnerId -> service_partners (same IDs)

-- ─── SERVICE METRIC DEFINITIONS ───────────────────────────────────────────────
-- Defines what HAKI will eventually measure for each institution
-- Covers LifeFirst (water treatment KPIs) + key regulators (permit processing KPIs)

INSERT INTO service_metric_definitions (
  "institutionId", "metricName", "metricDescription", unit, "collectionMethod", methodology, "createdAt"
) VALUES

-- LifeFirst (id=1): operational and delivery KPIs
(1, 'Project Delivery Time', 'Average time from contract signing to project commissioning for water/wastewater treatment systems.', 'weeks', 'self_reported', 'Calculated from contract date to commissioning certificate date. Source: LifeFirst project records (not yet collected).', NOW()),
(1, 'Treatment Capacity Delivered', 'Total treatment capacity (KLD/MLD) delivered to customers in the reporting period.', 'KLD', 'self_reported', 'Sum of all commissioned plant capacities in period. Source: LifeFirst project records (not yet collected).', NOW()),
(1, 'Plant Uptime Rate', 'Percentage of time that commissioned treatment plants are operational and meeting design parameters.', '%', 'self_reported', 'Operational hours / total hours × 100. Source: SCADA/IoT monitoring data (not yet collected).', NOW()),
(1, 'Customer Satisfaction Score', 'Customer satisfaction rating collected after project commissioning.', 'score (1-10)', 'self_reported', 'Post-commissioning survey. Source: LifeFirst customer surveys (not yet collected).', NOW()),
(1, 'Water Recovery Rate', 'Percentage of feed water recovered as treated product water in RO/UF systems.', '%', 'self_reported', 'Permeate flow / feed flow × 100. Source: plant monitoring data (not yet collected).', NOW()),
(1, 'Energy Consumption per KL Treated', 'Energy consumed per kilolitre of water treated. Key efficiency metric.', 'kWh/KL', 'self_reported', 'Total energy consumed / total volume treated. Source: plant monitoring data (not yet collected).', NOW()),
(1, 'Effluent Quality Compliance Rate', 'Percentage of treated effluent samples meeting regulatory discharge standards.', '%', 'third_party_audit', 'Samples tested by accredited laboratory vs regulatory limits. Source: laboratory test reports (not yet collected).', NOW()),
(1, 'Projects Delivered (Cumulative)', 'Total number of water/wastewater treatment projects delivered since founding.', 'count', 'self_reported', 'Count of commissioned projects. Source: LifeFirst company profile states 500+ as of 2026 (company-provided claim).', NOW()),

-- WRA Kenya (id=13): permit processing KPIs
(13, 'Water Abstraction Permit Processing Time', 'Average time from complete application submission to permit decision.', 'days', 'administrative_data', 'Calculated from application receipt date to decision date. Source: WRA administrative records (not yet collected).', NOW()),
(13, 'Permit Application Approval Rate', 'Percentage of water abstraction permit applications approved.', '%', 'administrative_data', 'Approved applications / total applications × 100. Source: WRA administrative records (not yet collected).', NOW()),

-- NEMA Kenya (id=14): EIA processing KPIs
(14, 'EIA Licence Processing Time', 'Average time from complete EIA report submission to licence decision.', 'days', 'administrative_data', 'Calculated from submission date to decision date. Source: NEMA administrative records (not yet collected).', NOW()),
(14, 'EIA Licence Approval Rate', 'Percentage of EIA licence applications approved.', '%', 'administrative_data', 'Approved licences / total applications × 100. Source: NEMA administrative records (not yet collected).', NOW()),

-- Nzoia Water (id=12): utility service KPIs
(12, 'Water Coverage Rate', 'Percentage of population in service area with access to piped water supply.', '%', 'administrative_data', 'Connections × average household size / total population. Source: WASREB annual report (not yet collected).', NOW()),
(12, 'Non-Revenue Water Rate', 'Percentage of water produced that is lost before reaching customers (leakage + billing losses).', '%', 'administrative_data', '(Water produced - water billed) / water produced × 100. Source: WASREB annual report (not yet collected).', NOW()),
(12, 'Water Quality Compliance Rate', 'Percentage of water quality samples meeting WHO/KEBS drinking water standards.', '%', 'third_party_audit', 'Compliant samples / total samples × 100. Source: WASREB annual report (not yet collected).', NOW());

-- ─── PARTNER SERVICES ─────────────────────────────────────────────────────────
-- Services offered by existing service_partners (Kituo=1, FIDA=2, Huduma=3, LSK=4, Haki Navigator=5)

INSERT INTO partner_services (
  "partnerId", "serviceName", "serviceDescription", "costType", "costAmount", "costNotes", "timelineEstimate", "createdAt"
) VALUES

-- Kituo Cha Haki (id=1)
(1, 'Free Legal Advice', 'Walk-in legal advice clinic providing free legal advice on civil and criminal matters. Covers employment, land, family, criminal and constitutional issues.', 'free', NULL, 'Free to all clients. No appointment needed for walk-in clinic.', '1-2 hours', NOW()),
(1, 'Legal Aid Representation', 'Free legal representation in court for clients who cannot afford a lawyer. Covers civil and criminal cases.', 'free', NULL, 'Free for qualifying clients. Subject to case assessment.', '1-24 months', NOW()),
(1, 'Paralegal Training', 'Training community paralegals to provide basic legal information and referrals at community level.', 'free', NULL, 'Free for community organizations.', '3-5 days', NOW()),

-- FIDA Kenya (id=2)
(2, 'Legal Aid for Women', 'Free legal advice and representation for women and children on gender-based violence, family law, property rights and employment matters.', 'free', NULL, 'Free for women and children clients.', '1-12 months', NOW()),
(2, 'Gender-Based Violence Legal Support', 'Specialized legal support for survivors of gender-based violence including police station accompaniment, court representation and protection orders.', 'free', NULL, 'Free for GBV survivors.', '1-6 months', NOW()),

-- Huduma Kenya (id=3)
(3, 'Government Service Facilitation', 'One-stop-shop for accessing government services including ID registration, passport, KRA PIN, NHIF, NSSF and other government services.', 'free', NULL, 'Free facilitation service. Individual service fees may apply.', '1 day to 2 weeks', NOW()),
(3, 'Citizen Feedback and Complaints', 'Receives and processes citizen feedback and complaints about government services. Escalates to relevant government agencies.', 'free', NULL, 'Free service.', '1-30 days', NOW()),

-- LSK Legal Aid (id=4)
(4, 'Pro Bono Legal Representation', 'Free legal representation through LSK''s pro bono programme. Covers civil and criminal matters for qualifying clients.', 'free', NULL, 'Free for qualifying clients. Subject to case assessment by LSK.', '1-24 months', NOW()),
(4, 'Lawyer Referral Service', 'Referral to qualified lawyers for matters requiring paid legal representation. Helps citizens find appropriate legal counsel.', 'free', NULL, 'Referral is free. Lawyer fees are separate.', '1-3 days', NOW()),

-- Haki Navigator Secretariat (id=5)
(5, 'Platform Support and Guidance', 'Help using the Haki Navigator platform including journey navigation, search and civic information access.', 'free', NULL, 'Free platform support.', 'Immediate', NOW()),
(5, 'Civic Information Requests', 'Responds to citizen requests for civic information not available on the platform. Researches and provides verified information.', 'free', NULL, 'Free service.', '1-5 business days', NOW());

-- ─── PARTNER LOCATIONS ────────────────────────────────────────────────────────
-- Physical locations for existing service_partners

INSERT INTO partner_locations (
  "partnerId", name, address, county, "subCounty", latitude, longitude, phone, email, "isPrimary", "createdAt"
) VALUES

-- Kituo Cha Haki (id=1) — Nairobi head office
(1, 'Kituo Cha Haki Head Office', 'Gitanga Road, Off Ngong Road, Lavington, Nairobi', 'Nairobi', 'Dagoretti North', -1.2921, 36.7820, '+254 20 387 4998', 'info@kituochahaki.or.ke', true, NOW()),

-- FIDA Kenya (id=2) — Nairobi head office
(2, 'FIDA Kenya Head Office', 'Amboseli Road, Off Gitanga Road, Lavington, Nairobi', 'Nairobi', 'Dagoretti North', -1.2890, 36.7800, '+254 20 386 0753', 'fida@fidakenya.org', true, NOW()),

-- Huduma Kenya (id=3) — Nairobi CBD centre
(3, 'Huduma Centre Nairobi CBD', 'Anniversary Towers, University Way, Nairobi CBD', 'Nairobi', 'Nairobi Central', -1.2833, 36.8219, '+254 20 271 6000', 'info@huduma.go.ke', true, NOW()),
(3, 'Huduma Centre Mombasa', 'Mombasa GPO Building, Digo Road, Mombasa CBD', 'Mombasa', 'Mvita', -4.0435, 39.6682, '+254 41 231 0000', 'mombasa@huduma.go.ke', false, NOW()),
(3, 'Huduma Centre Kisumu', 'Mega Plaza, Oginga Odinga Street, Kisumu CBD', 'Kisumu', 'Kisumu Central', -0.1022, 34.7617, '+254 57 202 0000', 'kisumu@huduma.go.ke', false, NOW()),

-- LSK Legal Aid (id=4) — Nairobi head office
(4, 'Law Society of Kenya Head Office', 'Gitanga Road, Lavington, Nairobi', 'Nairobi', 'Dagoretti North', -1.2895, 36.7815, '+254 20 271 3765', 'lsk@lsk.or.ke', true, NOW()),

-- Haki Navigator Secretariat (id=5) — online/virtual
(5, 'Haki Navigator Online Platform', 'Online — accessible at haki.navigator', 'Nairobi', 'Nairobi Central', -1.2921, 36.8219, NULL, 'support@hakinav.org', true, NOW());
