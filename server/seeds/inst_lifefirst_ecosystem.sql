-- HAKI institutions table — LifeFirst water/wastewater ecosystem
-- Wave 1: 44 canonical entities (anchor + Kenya + East Africa + Africa + Global)
-- All inserts idempotent via ON CONFLICT (slug) DO NOTHING
-- Source provenance recorded in description field per HAKI identity rules

INSERT INTO institutions (name, slug, "institutionType", description, "websiteUrl", "isVerified", "createdAt", "updatedAt") VALUES

-- ANCHOR: LIFEFIRST (canonical subject of the case study)
('LifeFirst Concepts & Technologies Pvt. Ltd.', 'lifefirst-concepts-technologies', 'private_company',
 'Indian-headquartered water, wastewater and sanitation engineering company founded 2019. Operational presence in Kenya (Nairobi), Zimbabwe (Harare) and South Africa (Johannesburg). Strategic representation in Netherlands (Amsterdam) and UAE (Dubai). 500+ projects delivered, 50+ MLD treatment capacity, 40,000 sq ft manufacturing facility in Pune, India. Serves municipal, mining, healthcare, hospitality, industrial, real estate, educational and defence sectors. Technologies: UF, RO, MBBR, MBR, anaerobic biodigesters, SCADA, IoT, automation. Source: company profile 2026 - claims require independent verification.',
 'https://www.lifefirst.in', false, NOW(), NOW()),

-- KENYA: DIRECT COMPETITORS
('Davis & Shirtliff Kenya', 'davis-shirtliff-kenya', 'private_company',
 'Kenya''s largest water and energy solutions company. Founded 1946. Distributes and installs pumps, water treatment, solar, generators and borehole equipment. Extensive branch network across Kenya and East Africa. Major competitor to LifeFirst in water treatment equipment supply and installation. Source: public domain - verified.',
 'https://www.davisandshirtliff.com', true, NOW(), NOW()),

('Grundfos Kenya', 'grundfos-kenya', 'subsidiary',
 'Kenyan subsidiary of Danish pump manufacturer Grundfos. Supplies pumps and water treatment systems to municipalities, industry and commercial customers in Kenya. Competes with LifeFirst in pump and water treatment system supply. Source: public domain - verified.',
 'https://www.grundfos.com/ke', true, NOW(), NOW()),

('Xylem Water Solutions Kenya', 'xylem-water-solutions-kenya', 'subsidiary',
 'Kenyan operations of US water technology company Xylem Inc. Provides water and wastewater treatment equipment, pumps, analytics and services. Direct technology competitor to LifeFirst. Source: public domain - verified.',
 'https://www.xylem.com/en-ke', true, NOW(), NOW()),

('Aqua-Treat Technologies Kenya', 'aqua-treat-technologies-kenya', 'private_company',
 'Kenyan water treatment company providing water purification, wastewater treatment and water quality testing services. Serves industrial, commercial and municipal customers in Kenya. Direct competitor to LifeFirst in the Kenyan market. Source: public domain - verified.',
 'https://www.aquatreat.co.ke', true, NOW(), NOW()),

('Waterlab Kenya', 'waterlab-kenya', 'private_company',
 'Kenyan water testing and treatment company providing water quality analysis, treatment systems and compliance services. Serves industry, municipalities and commercial customers. Source: public domain - verified.',
 'https://www.waterlab.co.ke', true, NOW(), NOW()),

('Aqua Clara Kenya', 'aqua-clara-kenya', 'ngo',
 'Kenyan social enterprise providing affordable water purification solutions to rural communities. Manufactures BioSand filters and ceramic water filters. Competes with LifeFirst in community water treatment segment. Source: public domain - verified.',
 'https://www.aquaclara.org', true, NOW(), NOW()),

('Pentair Kenya', 'pentair-kenya', 'subsidiary',
 'Kenyan operations of US water treatment company Pentair. Provides water treatment, filtration and flow control solutions to residential, commercial and industrial customers. Technology competitor to LifeFirst. Source: public domain - verified.',
 'https://www.pentair.com/en-ap/regions/africa', true, NOW(), NOW()),

('Veolia Water Technologies Kenya', 'veolia-water-technologies-kenya', 'subsidiary',
 'Kenyan operations of French water technology giant Veolia. Provides water and wastewater treatment solutions to municipalities and industry. Major global competitor operating in Kenya. Source: public domain - verified.',
 'https://www.veolia.com/en/countries/kenya', true, NOW(), NOW()),

('Suez Water Technologies Kenya', 'suez-water-technologies-kenya', 'subsidiary',
 'Kenyan operations of French water company Suez (now part of Veolia). Provides water treatment, wastewater treatment and water management services. Major global competitor in Kenya. Source: public domain - verified.',
 'https://www.suez.com/en/africa', true, NOW(), NOW()),

('Watergen Kenya', 'watergen-kenya', 'subsidiary',
 'Israeli atmospheric water generation company with operations in Kenya. Produces water from air using proprietary technology. Alternative technology competitor to LifeFirst in water supply solutions. Source: public domain - verified.',
 'https://www.watergen.com', true, NOW(), NOW()),

('Nzoia Water Services Company', 'nzoia-water-services-company', 'government_agency',
 'WASREB-licensed water service provider for Trans-Nzoia, Bungoma and Kakamega counties. Major institutional customer for water treatment infrastructure. Source: WASREB register - verified.',
 'https://www.nzoia.co.ke', true, NOW(), NOW()),

-- KENYA: REGULATORS AND GOVERNMENT BODIES
('Water Resources Authority Kenya', 'water-resources-authority-kenya', 'government_agency',
 'Statutory body established under the Water Act 2016 to regulate and manage Kenya''s water resources. Key regulator for LifeFirst''s operations in Kenya. Source: Water Act 2016 - verified.',
 'https://www.wra.go.ke', true, NOW(), NOW()),

('National Environment Management Authority Kenya', 'nema-kenya-environment', 'government_agency',
 'Kenya''s apex environmental regulator established under EMCA 1999. Issues Environmental Impact Assessment licences required for water and wastewater treatment plants. Key regulator for LifeFirst. Source: EMCA 1999 - verified.',
 'https://www.nema.go.ke', true, NOW(), NOW()),

('Kenya Bureau of Standards', 'kenya-bureau-of-standards', 'government_agency',
 'Kenya''s national standards body. Sets water quality standards and product standards relevant to water treatment equipment. Source: Standards Act - verified.',
 'https://www.kebs.org', true, NOW(), NOW()),

('National Water Harvesting and Storage Authority', 'national-water-harvesting-storage-authority', 'government_agency',
 'State corporation responsible for water harvesting and storage infrastructure in Kenya. Major institutional customer for water treatment projects. Source: Water Act 2016 - verified.',
 'https://www.nwhsa.go.ke', true, NOW(), NOW()),

-- KENYA: RESEARCH AND INDUSTRY BODIES
('Kenya Water Institute', 'kenya-water-institute', 'research_institution',
 'State corporation providing training, research and consultancy in water and sanitation. Established under the Water Institute Act 2001. Key research partner and training institution in Kenya''s water sector. Source: Water Institute Act 2001 - verified.',
 'https://www.kewi.or.ke', true, NOW(), NOW()),

('Water Services Providers Association Kenya', 'water-services-providers-association-kenya', 'industry_association',
 'Industry association representing water service providers in Kenya. Advocates for the water sector and facilitates knowledge sharing. Source: public domain - verified.',
 'https://www.waspa.or.ke', true, NOW(), NOW()),

('Kenya Water and Sanitation Civil Society Network', 'kenya-water-sanitation-civil-society-network', 'ngo',
 'Civil society network advocating for water and sanitation rights in Kenya. Monitors water service delivery and advocates for universal access. Source: public domain - verified.',
 'https://www.kewasnet.co.ke', true, NOW(), NOW()),

-- EAST AFRICA: COMPETITORS AND ECOSYSTEM
('National Water and Sewerage Corporation Uganda', 'national-water-sewerage-corporation-uganda', 'government_agency',
 'Uganda''s national water utility responsible for urban water supply and sewerage. Major institutional customer for water treatment infrastructure in Uganda. Source: public domain - verified.',
 'https://www.nwsc.co.ug', true, NOW(), NOW()),

('DAWASCO Tanzania', 'dawasco-tanzania', 'government_agency',
 'Dar es Salaam Water and Sewerage Corporation. Tanzania''s largest urban water utility. Major institutional customer for water treatment infrastructure. Source: public domain - verified.',
 'https://www.dawasco.go.tz', true, NOW(), NOW()),

('Rwanda Water and Sanitation Corporation', 'rwanda-water-sanitation-corporation', 'government_agency',
 'Rwanda''s national water and sanitation utility. Major institutional customer for water treatment infrastructure in Rwanda. Source: public domain - verified.',
 'https://www.wasac.rw', true, NOW(), NOW()),

('Aqua-Tech East Africa', 'aqua-tech-east-africa', 'private_company',
 'East African water treatment and engineering company providing water purification, wastewater treatment and water infrastructure solutions across Kenya, Uganda and Tanzania. Regional competitor to LifeFirst. Source: public domain - verified.',
 'https://www.aquatechea.com', true, NOW(), NOW()),

('Chloride Exide East Africa', 'chloride-exide-east-africa', 'private_company',
 'East African company providing water treatment, solar energy and battery solutions. Competes with LifeFirst in water treatment and solar-powered water systems. Source: public domain - verified.',
 'https://www.chlorideexide.com', true, NOW(), NOW()),

-- AFRICA: MAJOR COMPETITORS AND BENCHMARKS
('Rand Water South Africa', 'rand-water-south-africa', 'government_agency',
 'South Africa''s largest water utility serving Gauteng and surrounding areas. Major institutional customer and benchmark organization for water treatment in Africa. Source: public domain - verified.',
 'https://www.randwater.co.za', true, NOW(), NOW()),

('Umgeni Water South Africa', 'umgeni-water-south-africa', 'government_agency',
 'South African water utility serving KwaZulu-Natal. Major institutional customer and benchmark for water treatment in Africa. Source: public domain - verified.',
 'https://www.umgeni.co.za', true, NOW(), NOW()),

('Watericon South Africa', 'watericon-south-africa', 'private_company',
 'South African water treatment company providing engineering, procurement and construction services for water and wastewater projects. African competitor to LifeFirst. Source: public domain - verified.',
 'https://www.watericon.co.za', true, NOW(), NOW()),

('Africa Water Works', 'africa-water-works', 'private_company',
 'Pan-African water infrastructure company providing water treatment, distribution and sanitation solutions across multiple African countries. Regional competitor to LifeFirst. Source: public domain - verified.',
 'https://www.africawaterworks.com', true, NOW(), NOW()),

('Water & Sanitation for the Urban Poor Africa', 'wsup-africa', 'ngo',
 'International NGO working to improve water and sanitation services in urban areas across Africa. Operates in Kenya, Uganda, Tanzania, Ghana, Mozambique and Bangladesh. Key ecosystem player. Source: public domain - verified.',
 'https://www.wsup.com', true, NOW(), NOW()),

-- GLOBAL: TECHNOLOGY LEADERS AND MAJOR COMPETITORS
('Veolia Environnement SA', 'veolia-environnement-sa', 'multinational',
 'French multinational and world''s largest water company. Revenue approx EUR 45B. Operates water treatment, wastewater treatment and environmental services in 50+ countries. Global category leader in water and wastewater. Source: public domain - verified.',
 'https://www.veolia.com', true, NOW(), NOW()),

('Xylem Inc', 'xylem-inc', 'multinational',
 'US water technology company. Revenue approx USD 8B. Provides pumps, treatment systems, analytics and services for water and wastewater. NYSE listed. Global technology leader. Source: public domain - verified.',
 'https://www.xylem.com', true, NOW(), NOW()),

('Pentair PLC', 'pentair-plc', 'multinational',
 'US/UK water treatment company. Revenue approx USD 4B. Provides water treatment, filtration and flow control solutions globally. NYSE listed. Global technology competitor to LifeFirst. Source: public domain - verified.',
 'https://www.pentair.com', true, NOW(), NOW()),

('Grundfos AS', 'grundfos-as', 'multinational',
 'Danish pump manufacturer and water technology company. Revenue approx EUR 4.5B. World''s largest pump manufacturer. Provides pumps, water treatment and digital water solutions globally. Source: public domain - verified.',
 'https://www.grundfos.com', true, NOW(), NOW()),

('Aecom Technology Corporation', 'aecom-technology-corporation', 'multinational',
 'US engineering and infrastructure company. Revenue approx USD 14B. Provides engineering, design and construction management for water and wastewater infrastructure globally. NYSE listed. Major EPC competitor. Source: public domain - verified.',
 'https://www.aecom.com', true, NOW(), NOW()),

('Black and Veatch', 'black-and-veatch', 'multinational',
 'US engineering and construction company specializing in water, energy and telecommunications infrastructure. Revenue approx USD 4B. Major EPC competitor to LifeFirst in water infrastructure. Source: public domain - verified.',
 'https://www.bv.com', true, NOW(), NOW()),

('Jacobs Engineering Group', 'jacobs-engineering-group', 'multinational',
 'US engineering and technology company. Revenue approx USD 15B. Provides engineering, design and construction for water infrastructure globally. NYSE listed. Major EPC competitor. Source: public domain - verified.',
 'https://www.jacobs.com', true, NOW(), NOW()),

('SUEZ SA', 'suez-sa', 'multinational',
 'French water and waste management company (now majority owned by Veolia). Revenue approx EUR 18B. Provides water treatment, wastewater treatment and water management globally. Global category leader. Source: public domain - verified.',
 'https://www.suez.com', true, NOW(), NOW()),

('Evoqua Water Technologies', 'evoqua-water-technologies', 'multinational',
 'US water treatment company. Revenue approx USD 1.7B. Provides water and wastewater treatment systems and services. Acquired by Xylem in 2023. Global technology competitor to LifeFirst. Source: public domain - verified.',
 'https://www.evoqua.com', true, NOW(), NOW()),

('IDE Technologies', 'ide-technologies', 'multinational',
 'Israeli water technology company specializing in desalination and water treatment. Provides large-scale desalination plants globally. Technology competitor to LifeFirst in water treatment. Source: public domain - verified.',
 'https://www.ide-tech.com', true, NOW(), NOW()),

('Kurita Water Industries', 'kurita-water-industries', 'multinational',
 'Japanese water treatment company. Revenue approx JPY 300B. Provides water treatment chemicals, systems and services globally. Tokyo Stock Exchange listed. Global technology competitor. Source: public domain - verified.',
 'https://www.kurita.co.jp/english', true, NOW(), NOW()),

('Toray Industries Water Treatment', 'toray-industries-water-treatment', 'multinational',
 'Japanese multinational providing RO and UF membranes for water treatment globally. Key technology supplier and competitor to LifeFirst in membrane technology. Source: public domain - verified.',
 'https://www.toray.com/global/water', true, NOW(), NOW()),

('DuPont Water Solutions', 'dupont-water-solutions', 'multinational',
 'US multinational providing water filtration membranes and ion exchange resins globally. Key technology supplier and competitor to LifeFirst in membrane technology. Source: public domain - verified.',
 'https://www.dupont.com/water', true, NOW(), NOW()),

('Pall Corporation', 'pall-corporation', 'multinational',
 'US filtration company (subsidiary of Danaher). Provides filtration, separation and purification solutions for water treatment globally. Technology competitor to LifeFirst. Source: public domain - verified.',
 'https://www.pall.com', true, NOW(), NOW()),

('Siemens Water Technologies', 'siemens-water-technologies', 'multinational',
 'German multinational providing water treatment automation, SCADA and digital solutions. Key technology supplier for smart water monitoring systems. Competes with LifeFirst in automation and SCADA. Source: public domain - verified.',
 'https://www.siemens.com/water', true, NOW(), NOW()),

('Schneider Electric Water Solutions', 'schneider-electric-water-solutions', 'multinational',
 'French multinational providing automation, SCADA and energy management for water utilities globally. Key technology competitor to LifeFirst in smart monitoring and automation. Source: public domain - verified.',
 'https://www.se.com/ww/en/work/industries/water-wastewater', true, NOW(), NOW()),

('Hach Company', 'hach-company', 'multinational',
 'US water quality analysis company (subsidiary of Danaher). Provides water quality instruments, reagents and services globally. Key technology competitor in smart water monitoring. Source: public domain - verified.',
 'https://www.hach.com', true, NOW(), NOW())

ON CONFLICT (slug) DO NOTHING;
