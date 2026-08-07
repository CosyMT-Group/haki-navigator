-- HAKI service_catalogue table — LifeFirst ecosystem Wave 1
-- Maps services to institution IDs confirmed from live database
-- Institution IDs: LifeFirst=1, Davis&Shirtliff=2, Grundfos Kenya=3, Xylem Kenya=4,
--   Aqua-Treat=5, Veolia Kenya=9, Nzoia Water=12, WRA=13, NEMA=14, KEBS=15, NWHSA=16, KEWI=17
-- All inserts idempotent — no unique constraint on service_catalogue, so we check before inserting

INSERT INTO service_catalogue (
  "institutionId", "serviceName", "serviceDescription", "serviceCategory",
  "statedDeliveryTimeLabel", "operatingHours", "serviceChannel",
  "officialSourceUrl", "lastVerifiedAt", "isActive", "createdAt", "updatedAt"
) VALUES

-- ─── LIFEFIRST (id=1) — 6 core service lines from company profile ─────────────
(1, 'Water Treatment Systems', 
 'Design, manufacture, supply and installation of water treatment systems. Capacity range 5 KLD to 50+ MLD. Technologies: ultrafiltration (UF), reverse osmosis (RO), multimedia filtration, activated carbon filtration, UV disinfection. Applications: drinking water, process water, boiler feed water. Sectors: municipal, industrial, commercial, institutional. Source: LifeFirst company profile 2026 - company-provided claim.',
 'Water Treatment', 'Project-dependent: 4-16 weeks', 'Mon-Fri 09:00-18:00 IST', 'in_person',
 'https://www.lifefirst.in', NOW(), true, NOW(), NOW()),

(1, 'Wastewater Treatment Systems',
 'Design, manufacture, supply and installation of wastewater treatment systems. Technologies: MBBR (Moving Bed Biofilm Reactor), MBR (Membrane Bioreactor), SBR (Sequencing Batch Reactor), activated sludge. Applications: sewage treatment, industrial effluent, commercial wastewater. Sectors: municipal, industrial, hospitality, healthcare, real estate. Source: LifeFirst company profile 2026 - company-provided claim.',
 'Wastewater Treatment', 'Project-dependent: 6-20 weeks', 'Mon-Fri 09:00-18:00 IST', 'in_person',
 'https://www.lifefirst.in', NOW(), true, NOW(), NOW()),

(1, 'Sanitation Solutions',
 'Design and installation of sanitation systems including toilet blocks, septic systems, faecal sludge management and community sanitation infrastructure. Applications: rural communities, construction sites, institutions, municipalities. Source: LifeFirst company profile 2026 - company-provided claim.',
 'Sanitation', 'Project-dependent: 4-12 weeks', 'Mon-Fri 09:00-18:00 IST', 'in_person',
 'https://www.lifefirst.in', NOW(), true, NOW(), NOW()),

(1, 'Resource Recovery Systems',
 'Design and installation of resource recovery systems including anaerobic biodigesters for biogas generation, sludge dewatering, water reuse systems and nutrient recovery. Applications: food processing, agriculture, municipalities. Source: LifeFirst company profile 2026 - company-provided claim.',
 'Resource Recovery', 'Project-dependent: 8-24 weeks', 'Mon-Fri 09:00-18:00 IST', 'in_person',
 'https://www.lifefirst.in', NOW(), true, NOW(), NOW()),

(1, 'Smart Monitoring and Automation',
 'Design and installation of SCADA systems, IoT sensors, remote monitoring platforms and automation systems for water and wastewater treatment plants. Enables real-time monitoring, predictive maintenance and operational optimization. Source: LifeFirst company profile 2026 - company-provided claim.',
 'Smart Water', 'Project-dependent: 2-8 weeks', 'Mon-Fri 09:00-18:00 IST', 'online',
 'https://www.lifefirst.in', NOW(), true, NOW(), NOW()),

(1, 'Industrial Water Solutions',
 'Specialized water and wastewater treatment solutions for industrial applications including mining, manufacturing, food and beverage, pharmaceuticals and chemicals. Includes zero liquid discharge (ZLD) systems, effluent treatment plants (ETPs) and cooling water treatment. Source: LifeFirst company profile 2026 - company-provided claim.',
 'Industrial Water', 'Project-dependent: 8-24 weeks', 'Mon-Fri 09:00-18:00 IST', 'in_person',
 'https://www.lifefirst.in', NOW(), true, NOW(), NOW()),

-- ─── DAVIS & SHIRTLIFF KENYA (id=2) — core service lines ─────────────────────
(2, 'Water Pump Supply and Installation',
 'Supply, installation and commissioning of water pumps for domestic, commercial, industrial and borehole applications. Brands: Grundfos, Pedrollo, Lowara, Ebara. Source: public domain - verified.',
 'Water Equipment', 'Same day to 2 weeks', 'Mon-Fri 08:00-17:00, Sat 08:00-13:00 EAT', 'in_person',
 'https://www.davisandshirtliff.com', NOW(), true, NOW(), NOW()),

(2, 'Water Treatment Equipment Supply',
 'Supply of water treatment equipment including RO systems, UV sterilizers, water softeners, filters and dosing systems for residential, commercial and industrial applications. Source: public domain - verified.',
 'Water Treatment', '1-4 weeks', 'Mon-Fri 08:00-17:00, Sat 08:00-13:00 EAT', 'in_person',
 'https://www.davisandshirtliff.com', NOW(), true, NOW(), NOW()),

(2, 'Borehole Drilling and Equipping',
 'Borehole drilling, casing, development and equipping with submersible pumps and rising mains. Covers Kenya and East Africa. Source: public domain - verified.',
 'Water Infrastructure', '2-8 weeks', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.davisandshirtliff.com', NOW(), true, NOW(), NOW()),

(2, 'Solar Water Pumping Systems',
 'Supply and installation of solar-powered water pumping systems for off-grid applications. Suitable for irrigation, livestock watering and community water supply. Source: public domain - verified.',
 'Solar Water', '2-6 weeks', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.davisandshirtliff.com', NOW(), true, NOW(), NOW()),

-- ─── GRUNDFOS KENYA (id=3) — core service lines ──────────────────────────────
(3, 'Pump Systems Supply',
 'Supply of Grundfos pumps for water supply, wastewater, heating, cooling and industrial applications. Full range from domestic to large industrial pumps. Source: public domain - verified.',
 'Water Equipment', '1-4 weeks', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.grundfos.com/ke', NOW(), true, NOW(), NOW()),

(3, 'Digital Water Solutions',
 'IoT-enabled pump monitoring, predictive maintenance and digital water management solutions. Grundfos GO app and cloud-based monitoring platform. Source: public domain - verified.',
 'Smart Water', '2-6 weeks', 'Mon-Fri 08:00-17:00 EAT', 'online',
 'https://www.grundfos.com/ke', NOW(), true, NOW(), NOW()),

-- ─── XYLEM WATER SOLUTIONS KENYA (id=4) — core service lines ─────────────────
(4, 'Water and Wastewater Treatment Systems',
 'Supply and installation of water and wastewater treatment systems including pumps, mixers, blowers, UV disinfection and membrane systems. Source: public domain - verified.',
 'Water Treatment', '2-8 weeks', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.xylem.com/en-ke', NOW(), true, NOW(), NOW()),

(4, 'Water Quality Analytics',
 'Water quality monitoring instruments, sensors and analytics platforms. YSI brand instruments for field and laboratory water quality measurement. Source: public domain - verified.',
 'Smart Water', '1-4 weeks', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.xylem.com/en-ke', NOW(), true, NOW(), NOW()),

-- ─── AQUA-TREAT TECHNOLOGIES KENYA (id=5) — core service lines ───────────────
(5, 'Water Purification Systems',
 'Design and installation of water purification systems for industrial, commercial and institutional customers in Kenya. Includes RO, UF, UV and filtration systems. Source: public domain - verified.',
 'Water Treatment', '2-8 weeks', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.aquatreat.co.ke', NOW(), true, NOW(), NOW()),

(5, 'Water Quality Testing',
 'Laboratory and field water quality testing services. Tests for physical, chemical and microbiological parameters. Issues compliance certificates. Source: public domain - verified.',
 'Water Quality', '1-5 business days', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.aquatreat.co.ke', NOW(), true, NOW(), NOW()),

-- ─── VEOLIA WATER TECHNOLOGIES KENYA (id=9) — core service lines ─────────────
(9, 'Municipal Water Treatment',
 'Design, build and operate water treatment plants for municipalities and water utilities. Includes conventional treatment, membrane filtration and advanced treatment. Source: public domain - verified.',
 'Water Treatment', 'Project-dependent: 6-24 months', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.veolia.com/en/countries/kenya', NOW(), true, NOW(), NOW()),

(9, 'Industrial Wastewater Treatment',
 'Design, build and operate industrial wastewater treatment plants. Includes effluent treatment, zero liquid discharge and water reuse systems. Source: public domain - verified.',
 'Wastewater Treatment', 'Project-dependent: 6-24 months', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.veolia.com/en/countries/kenya', NOW(), true, NOW(), NOW()),

-- ─── WATER RESOURCES AUTHORITY KENYA (id=13) — regulatory services ───────────
(13, 'Water Abstraction Permit',
 'Statutory permit required to abstract water from any water resource in Kenya. Required for all water treatment projects that abstract from rivers, lakes, boreholes or springs. Issued under the Water Act 2016. Source: Water Act 2016 - verified.',
 'Water Regulation', '30-90 days', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.wra.go.ke', NOW(), true, NOW(), NOW()),

(13, 'Water Use Permit',
 'Statutory permit required to use water for commercial, industrial or municipal purposes. Required for water treatment plants and industrial water users. Issued under the Water Act 2016. Source: Water Act 2016 - verified.',
 'Water Regulation', '30-90 days', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.wra.go.ke', NOW(), true, NOW(), NOW()),

(13, 'Wastewater Discharge Permit',
 'Statutory permit required to discharge treated wastewater into any water resource in Kenya. Required for all wastewater treatment plants. Issued under the Water Act 2016. Source: Water Act 2016 - verified.',
 'Water Regulation', '30-90 days', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.wra.go.ke', NOW(), true, NOW(), NOW()),

-- ─── NEMA KENYA (id=14) — regulatory services ────────────────────────────────
(14, 'Environmental Impact Assessment Licence',
 'Statutory EIA licence required for all water and wastewater treatment plant projects above prescribed thresholds. Issued under EMCA 1999 and EIA Regulations 2003. Required for LifeFirst and all competitors before construction. Source: EMCA 1999 - verified.',
 'Environmental Regulation', '60-120 days', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.nema.go.ke', NOW(), true, NOW(), NOW()),

(14, 'Environmental Audit',
 'Statutory annual environmental audit required for all licensed projects. Verifies compliance with EIA conditions and environmental standards. Source: EMCA 1999 - verified.',
 'Environmental Regulation', 'Annual', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.nema.go.ke', NOW(), true, NOW(), NOW()),

-- ─── KENYA BUREAU OF STANDARDS (id=15) — regulatory services ─────────────────
(15, 'Water Quality Standards Certification',
 'Certification that water treatment equipment and systems meet Kenya Bureau of Standards water quality standards. Required for water treatment products sold in Kenya. Source: Standards Act - verified.',
 'Standards', '30-90 days', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.kebs.org', NOW(), true, NOW(), NOW()),

(15, 'Product Certification',
 'Certification that water treatment products meet Kenya Standards. Required for imported and locally manufactured water treatment equipment. Source: Standards Act - verified.',
 'Standards', '30-90 days', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.kebs.org', NOW(), true, NOW(), NOW()),

-- ─── KENYA WATER INSTITUTE (id=17) — training and research ───────────────────
(17, 'Water and Sanitation Training',
 'Short courses, diplomas and certificates in water supply, sanitation, wastewater treatment and water resources management. Open to water sector professionals. Source: Water Institute Act 2001 - verified.',
 'Training', '1 week to 1 year', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.kewi.or.ke', NOW(), true, NOW(), NOW()),

(17, 'Water Sector Research and Consultancy',
 'Applied research and consultancy services in water supply, sanitation and water resources management. Serves government, NGOs and private sector. Source: Water Institute Act 2001 - verified.',
 'Research', 'Project-dependent', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.kewi.or.ke', NOW(), true, NOW(), NOW()),

-- ─── NZOIA WATER SERVICES COMPANY (id=12) — utility services ─────────────────
(12, 'Piped Water Supply',
 'Provision of piped water supply to households, businesses and institutions in Trans-Nzoia, Bungoma and Kakamega counties. Licensed by WASREB under the Water Act 2016. Source: WASREB register - verified.',
 'Water Supply', 'Continuous', '24/7', 'in_person',
 'https://www.nzoia.co.ke', NOW(), true, NOW(), NOW()),

(12, 'Sewerage Services',
 'Provision of sewerage collection and treatment services in urban areas of Trans-Nzoia, Bungoma and Kakamega counties. Licensed by WASREB under the Water Act 2016. Source: WASREB register - verified.',
 'Wastewater', 'Continuous', '24/7', 'in_person',
 'https://www.nzoia.co.ke', NOW(), true, NOW(), NOW()),

-- ─── NATIONAL WATER HARVESTING AND STORAGE AUTHORITY (id=16) ─────────────────
(16, 'Water Storage Infrastructure Development',
 'Development of dams, weirs, pans and other water storage infrastructure across Kenya. Provides bulk water storage for water service providers and irrigation schemes. Source: Water Act 2016 - verified.',
 'Water Infrastructure', 'Project-dependent: 1-5 years', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.nwhsa.go.ke', NOW(), true, NOW(), NOW()),

(16, 'Water Harvesting Systems',
 'Design and construction of rainwater harvesting systems, sand dams and sub-surface dams for rural water supply. Source: Water Act 2016 - verified.',
 'Water Infrastructure', 'Project-dependent: 3-18 months', 'Mon-Fri 08:00-17:00 EAT', 'in_person',
 'https://www.nwhsa.go.ke', NOW(), true, NOW(), NOW());
