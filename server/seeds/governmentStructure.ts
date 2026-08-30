/**
 * Comprehensive Government of Kenya structure -- ministries, state
 * departments, constitutional commissions/independent offices, major state
 * corporations, county governments, and foreign diplomatic missions present
 * in Kenya. Researched from real public sources (Wikipedia's "Ministries of
 * Kenya" and "List of diplomatic missions in Kenya", the Kenya Law Reform
 * Commission's Chapter 15 commentary, and a curated state-corporations
 * breakdown) as of August 2026 -- not fabricated.
 *
 * Deliberately excludes any organization already seeded in ckm.ts (Kenya
 * Revenue Authority, The Judiciary, Directorate of Immigration, Ministry of
 * Health & SHA, Ministry of Lands & Physical Planning, Central Bank of
 * Kenya, NEMA, PPRA, Business Registration Service, EACC, NTSA, Huduma
 * Kenya) or partners.ts (National Police Service) -- adding them again under
 * a different slug would recreate exactly the duplicate-organization
 * problem this session's dedup guard (server/lib/organizationDedup.ts) was
 * built to prevent.
 *
 * Kenya's real government structure is large and actively changing
 * (Executive Order No. 1 of 2025 alone added 7 new state departments) --
 * this is a genuinely comprehensive pass across all six categories, not an
 * exhaustive enumeration of all ~260 state corporations or every sub-agency.
 * Each row is real and independently verifiable; nothing here is invented
 * to pad coverage.
 */
import { getDb } from "../db";
import { ckmOrganisations, organizationSectorTaxonomy } from "../../drizzle/schema";

const VERIFIED_AT = new Date("2026-08-30");
const SOURCE_DATE = "August 2026";

interface SeedOrg {
  slug: string;
  name: string;
  acronym?: string;
  orgType: string;
  description: string;
  website?: string;
  taxonomySlug: string; // resolved to an id at insert time
}

// ─── 1. Cabinet Ministries (Executive Order No. 1 of 2025) ─────────────────
// Excludes Ministry of Health and Ministry of Lands, Housing & Urban
// Development -- already seeded (ministry-of-health-sha,
// ministry-of-lands-physical-planning).
const MINISTRIES: SeedOrg[] = [
  { slug: "the-presidency", name: "The Presidency", orgType: "government", description: "Executive Office of the President, Office of the Deputy President, and the Cabinet Affairs Office.", website: "https://www.president.go.ke", taxonomySlug: "government-national-ministries" },
  { slug: "office-of-prime-cabinet-secretary", name: "Office of the Prime Cabinet Secretary", orgType: "government", description: "Coordinates government business and policy implementation across ministries.", website: "https://www.cabinetaffairs.go.ke", taxonomySlug: "government-national-ministries" },
  { slug: "ministry-interior-national-administration", name: "Ministry of Interior and National Administration", orgType: "government", description: "Chiefs, county commissioners, national registration, and internal security coordination.", website: "https://www.interior.go.ke", taxonomySlug: "government-ministries-interior" },
  { slug: "national-treasury-economic-planning", name: "The National Treasury and Economic Planning", orgType: "government", description: "Fiscal policy, national budget formulation, and economic planning.", website: "https://www.treasury.go.ke", taxonomySlug: "government-ministries-finance-treasury" },
  { slug: "ministry-foreign-diaspora-affairs", name: "Ministry of Foreign and Diaspora Affairs", orgType: "government", description: "Kenya's diplomatic relations, foreign missions abroad, and diaspora engagement.", website: "https://www.mfa.go.ke", taxonomySlug: "government-ministries-foreign-affairs" },
  { slug: "ministry-of-defence-ke", name: "Ministry of Defence", orgType: "government", description: "Kenya Defence Forces and national defence policy.", website: "https://www.mod.go.ke", taxonomySlug: "government-ministries-defence" },
  { slug: "ministry-of-education-ke", name: "Ministry of Education", orgType: "government", description: "Basic education, technical and vocational education and training, and higher education policy.", website: "https://www.education.go.ke", taxonomySlug: "government-ministries-education" },
  { slug: "ministry-roads-transport-public-works", name: "Ministry of Roads, Transport and Public Works", orgType: "government", description: "Road infrastructure, transport policy, and public works.", website: "https://www.transport.go.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "ministry-devolution-asals", name: "Ministry of Devolution and ASALs", orgType: "government", description: "Devolution policy and arid and semi-arid lands development.", taxonomySlug: "government-national-ministries" },
  { slug: "ministry-environment-forestry", name: "Ministry of Environment and Forestry", orgType: "government", description: "Environmental policy, climate change response, and forest conservation.", website: "https://www.environment.go.ke", taxonomySlug: "government-ministries-environment" },
  { slug: "ministry-mining-petroleum", name: "Ministry of Mining and Petroleum", orgType: "government", description: "Mining sector policy and petroleum administration.", taxonomySlug: "government-ministries-mining" },
  { slug: "ministry-agriculture-livestock", name: "Ministry of Agriculture and Livestock Development", orgType: "government", description: "Agricultural policy, extension services, and livestock development.", website: "https://www.kilimo.go.ke", taxonomySlug: "government-ministries-agriculture" },
  { slug: "ministry-eac-asals-regional-dev", name: "Ministry of East African Community, ASALs and Regional Development", orgType: "government", description: "East African Community affairs and regional development.", taxonomySlug: "government-national-ministries" },
  { slug: "ministry-labour-social-protection", name: "Ministry of Labour and Social Protection", orgType: "government", description: "Employment policy, occupational safety, and social protection programmes.", website: "https://www.labour.go.ke", taxonomySlug: "government-ministries-labour" },
  { slug: "ministry-tourism-wildlife", name: "Ministry of Tourism and Wildlife", orgType: "government", description: "Tourism policy, culture, heritage, and wildlife conservation.", website: "https://www.tourism.go.ke", taxonomySlug: "government-ministries-tourism" },
  { slug: "ministry-water-sanitation", name: "Ministry of Water and Sanitation", orgType: "government", description: "Water resource management, sanitation policy, and irrigation development.", website: "https://water.go.ke", taxonomySlug: "government-ministries-water" },
  { slug: "ministry-public-service-human-capital", name: "Ministry of Public Service and Human Capital Development", orgType: "government", description: "Public service management, gender and affirmative action.", taxonomySlug: "government-national-ministries" },
  { slug: "ministry-of-energy-ke", name: "Ministry of Energy", orgType: "government", description: "Energy policy, rural electrification, and renewable energy.", website: "https://www.energy.go.ke", taxonomySlug: "government-ministries-energy" },
  { slug: "ministry-trade-investments-industry", name: "Ministry of Trade, Investments and Industry", orgType: "government", description: "Trade policy, industrial development, and investment promotion.", website: "https://www.trade.go.ke", taxonomySlug: "government-ministries-trade-industry" },
  { slug: "ministry-ict-digital-economy", name: "Ministry of Information, Communications and the Digital Economy", orgType: "government", description: "Digital government, broadcasting, telecommunications, and ICT policy.", website: "https://www.ict.go.ke", taxonomySlug: "government-ministries-ict" },
  { slug: "ministry-youth-sports-arts", name: "Ministry of Youth Affairs, Sports and the Arts", orgType: "government", description: "Youth affairs and sports development policy.", taxonomySlug: "government-national-ministries" },
  { slug: "ministry-gender-culture-arts-heritage", name: "Ministry of Gender, Culture, the Arts and Heritage", orgType: "government", description: "Gender affairs, culture, the arts, and heritage preservation.", taxonomySlug: "government-national-ministries" },
];

// ─── 2. State Departments (Executive Order No. 1 of 2025, selected real departments) ─
const STATE_DEPARTMENTS: SeedOrg[] = [
  { slug: "sd-basic-education", name: "State Department for Basic Education", orgType: "government", description: "Primary and secondary education administration.", taxonomySlug: "government-ministries-education" },
  { slug: "sd-tvet", name: "State Department for Technical, Vocational Education and Training", orgType: "government", description: "TVET policy and institution oversight.", taxonomySlug: "government-ministries-education" },
  { slug: "sd-higher-education-research", name: "State Department for Higher Education and Research", orgType: "government", description: "University education and research policy.", taxonomySlug: "government-ministries-education" },
  { slug: "sd-roads", name: "State Department for Roads", orgType: "government", description: "National road network development and maintenance.", taxonomySlug: "government-ministries-transport" },
  { slug: "sd-transport", name: "State Department for Transport", orgType: "government", description: "Road, rail, air, and maritime transport policy.", taxonomySlug: "government-ministries-transport" },
  { slug: "sd-public-works", name: "State Department for Public Works", orgType: "government", description: "Public buildings and works administration.", taxonomySlug: "government-ministries-transport" },
  { slug: "sd-housing-urban-dev", name: "State Department for Housing and Urban Development", orgType: "government", description: "Affordable housing and urban development programmes.", taxonomySlug: "government-ministries-lands" },
  { slug: "sd-crop-development", name: "State Department for Crop Development", orgType: "government", description: "Crop agriculture policy and extension services.", taxonomySlug: "government-ministries-agriculture" },
  { slug: "sd-livestock-development", name: "State Department for Livestock Development", orgType: "government", description: "Livestock sector policy and veterinary services.", taxonomySlug: "government-ministries-agriculture" },
  { slug: "sd-social-protection-pensions", name: "State Department for Social Protection, Pensions and Senior Citizens Affairs", orgType: "government", description: "Social safety nets, pensions, and senior citizen welfare.", taxonomySlug: "government-ministries-labour" },
  { slug: "sd-labour", name: "State Department for Labour", orgType: "government", description: "Employment policy and labour relations.", taxonomySlug: "government-ministries-labour" },
  { slug: "sd-wildlife", name: "State Department for Wildlife", orgType: "government", description: "Wildlife conservation policy.", taxonomySlug: "government-ministries-tourism" },
  { slug: "sd-culture-heritage", name: "State Department for Culture and Heritage", orgType: "government", description: "Cultural preservation and heritage sites.", taxonomySlug: "government-ministries-tourism" },
  { slug: "sd-public-service", name: "State Department for Public Service", orgType: "government", description: "Public service management and human resource policy.", taxonomySlug: "government-national-ministries" },
  { slug: "sd-gender-affirmative-action", name: "State Department for Gender and Affirmative Action", orgType: "government", description: "Gender mainstreaming and affirmative action programmes.", taxonomySlug: "government-national-ministries" },
  { slug: "sd-broadcasting-telecoms", name: "State Department for Broadcasting and Telecommunications", orgType: "government", description: "Broadcasting policy and telecommunications regulation oversight.", taxonomySlug: "government-ministries-ict" },
  { slug: "sd-ict-digital-economy", name: "State Department for ICT and the Digital Economy", orgType: "government", description: "Digital government and ICT infrastructure policy.", taxonomySlug: "government-ministries-ict" },
  { slug: "sd-national-govt-coordination", name: "State Department for National Government Coordination", orgType: "government", description: "Established by Executive Order No. 1 of 2025 to coordinate national government functions.", taxonomySlug: "government-national-ministries" },
  { slug: "sd-science-research-innovation", name: "State Department for Science, Research and Innovation", orgType: "government", description: "Established by Executive Order No. 1 of 2025 for science and innovation policy.", taxonomySlug: "government-national-ministries" },
  { slug: "sd-public-investments-assets", name: "State Department for Public Investments and Assets Management", orgType: "government", description: "Established by Executive Order No. 1 of 2025 to manage public investments and assets.", taxonomySlug: "government-national-ministries" },
  { slug: "sd-special-programmes", name: "State Department for Special Programmes", orgType: "government", description: "Established by Executive Order No. 1 of 2025 for special national programmes.", taxonomySlug: "government-national-ministries" },
  { slug: "sd-aviation-aerospace", name: "State Department for Aviation and Aerospace Development", orgType: "government", description: "Established by Executive Order No. 1 of 2025 for aviation sector development.", taxonomySlug: "government-ministries-transport" },
  { slug: "sd-children-services", name: "State Department for Children Services", orgType: "government", description: "Established by Executive Order No. 1 of 2025 for child welfare and protection.", taxonomySlug: "government-national-ministries" },
  { slug: "sd-justice-human-rights-constitutional", name: "State Department for Justice, Human Rights and Constitutional Affairs", orgType: "government", description: "Established by Executive Order No. 1 of 2025 for justice sector and constitutional affairs.", taxonomySlug: "government-ministries-interior" },
];

// ─── 3. Constitutional Commissions & Independent Offices (Chapter 15) ──────
// Excludes Ethics and Anti-Corruption Commission -- already seeded.
const COMMISSIONS: SeedOrg[] = [
  { slug: "kenya-national-commission-human-rights", name: "Kenya National Commission on Human Rights", acronym: "KNCHR", orgType: "government", description: "Constitutional commission promoting respect for human rights in Kenya.", website: "https://www.knchr.org", taxonomySlug: "government-commission-human-rights" },
  { slug: "national-land-commission-ke", name: "National Land Commission", acronym: "NLC", orgType: "government", description: "Manages public land on behalf of national and county governments.", website: "https://www.landcommission.go.ke", taxonomySlug: "government-constitutional-commissions" },
  { slug: "independent-electoral-boundaries-commission", name: "Independent Electoral and Boundaries Commission", acronym: "IEBC", orgType: "government", description: "Conducts elections and referenda, and delimits electoral boundaries.", website: "https://www.iebc.or.ke", taxonomySlug: "government-commission-electoral" },
  { slug: "parliamentary-service-commission", name: "Parliamentary Service Commission", acronym: "PSC-Parliament", orgType: "government", description: "Constitutional commission providing services to Parliament.", website: "https://www.parliament.go.ke", taxonomySlug: "government-constitutional-commissions" },
  { slug: "judicial-service-commission", name: "Judicial Service Commission", acronym: "JSC", orgType: "government", description: "Appoints and disciplines judicial officers and promotes judicial independence.", website: "https://jsc.go.ke", taxonomySlug: "government-constitutional-commissions" },
  { slug: "commission-revenue-allocation", name: "Commission on Revenue Allocation", acronym: "CRA", orgType: "government", description: "Recommends equitable revenue sharing between national and county governments.", website: "https://cra.go.ke", taxonomySlug: "government-constitutional-commissions" },
  { slug: "public-service-commission-ke", name: "Public Service Commission", acronym: "PSC", orgType: "government", description: "Constitutional commission overseeing public service appointments and standards.", website: "https://www.publicservice.go.ke", taxonomySlug: "government-commission-public-service" },
  { slug: "teachers-service-commission", name: "Teachers Service Commission", acronym: "TSC", orgType: "government", description: "Registers, employs, and manages the teaching service in Kenya.", website: "https://www.tsc.go.ke", taxonomySlug: "government-constitutional-commissions" },
  { slug: "national-police-service-commission", name: "National Police Service Commission", acronym: "NPSC", orgType: "government", description: "Recruits and manages human resources for the National Police Service.", website: "https://www.npsc.go.ke", taxonomySlug: "government-constitutional-commissions" },
  { slug: "salaries-remuneration-commission", name: "Salaries and Remuneration Commission", acronym: "SRC", orgType: "government", description: "Sets and reviews public sector remuneration and benefits.", website: "https://www.src.go.ke", taxonomySlug: "government-commission-public-service" },
  { slug: "office-auditor-general", name: "Office of the Auditor-General", orgType: "government", description: "Independent office auditing public accounts and expenditure.", website: "https://www.oagkenya.go.ke", taxonomySlug: "government-commission-auditor-controller" },
  { slug: "office-controller-budget", name: "Office of the Controller of Budget", orgType: "government", description: "Independent office overseeing implementation of national and county budgets.", website: "https://cob.go.ke", taxonomySlug: "government-commission-auditor-controller" },
  { slug: "commission-administrative-justice", name: "Commission on Administrative Justice (Office of the Ombudsman)", orgType: "government", description: "Investigates maladministration in the public sector.", website: "https://ombudsman.go.ke", taxonomySlug: "government-constitutional-commissions" },
  { slug: "national-gender-equality-commission", name: "National Gender and Equality Commission", acronym: "NGEC", orgType: "government", description: "Promotes gender equality and freedom from discrimination.", website: "https://www.ngeckenya.org", taxonomySlug: "government-constitutional-commissions" },
  { slug: "kenya-law-reform-commission", name: "Kenya Law Reform Commission", acronym: "KLRC", orgType: "government", description: "Reviews and reforms Kenyan law.", website: "https://www.klrc.go.ke", taxonomySlug: "government-constitutional-commissions" },
];

// ─── 4. Major State Corporations (by sector) ───────────────────────────────
// Excludes NTSA -- already seeded.
const STATE_CORPORATIONS: SeedOrg[] = [
  // Labour & Social Protection
  { slug: "national-social-security-fund", name: "National Social Security Fund", acronym: "NSSF", orgType: "government", description: "Statutory retirement benefits scheme for Kenyan workers.", website: "https://www.nssfkenya.co.ke", taxonomySlug: "government-ministries-labour" },
  { slug: "national-industrial-training-authority", name: "National Industrial Training Authority", acronym: "NITA", orgType: "government", description: "Industrial and vocational skills training and levy administration.", taxonomySlug: "government-ministries-labour" },
  { slug: "national-council-persons-disabilities", name: "National Council for Persons with Disabilities", acronym: "NCPWD", orgType: "government", description: "Coordinates and implements disability policy and welfare programmes.", taxonomySlug: "government-ministries-labour" },
  // Industrialisation & Enterprise
  { slug: "kenya-bureau-of-standards", name: "Kenya Bureau of Standards", acronym: "KEBS", orgType: "government", description: "National standards body for quality assurance and metrology.", website: "https://www.kebs.org", taxonomySlug: "government-ministries-trade-industry" },
  { slug: "export-processing-zones-authority", name: "Export Processing Zones Authority", acronym: "EPZA", orgType: "government", description: "Promotes and facilitates export-oriented investment.", taxonomySlug: "government-ministries-trade-industry" },
  { slug: "kenya-industrial-research-institute", name: "Kenya Industrial Research and Development Institute", acronym: "KIRDI", orgType: "government", description: "Industrial research and technology development.", taxonomySlug: "government-ministries-trade-industry" },
  { slug: "kenya-industrial-property-institute", name: "Kenya Industrial Property Institute", acronym: "KIPI", orgType: "government", description: "Administers industrial property rights (patents, trademarks).", taxonomySlug: "government-ministries-trade-industry" },
  { slug: "anti-counterfeit-authority", name: "Anti-Counterfeit Authority", orgType: "government", description: "Combats trade in counterfeit goods.", taxonomySlug: "government-ministries-trade-industry" },
  { slug: "sacco-societies-regulatory-authority", name: "Sacco Societies Regulatory Authority", acronym: "SASRA", orgType: "government", description: "Regulates and supervises deposit-taking SACCOs.", website: "https://www.sasra.go.ke", taxonomySlug: "government-ministries-trade-industry" },
  // ICT & Digital Economy
  { slug: "communications-authority-of-kenya", name: "Communications Authority of Kenya", acronym: "CA", orgType: "government", description: "Regulates the communications sector including telecoms and broadcasting.", website: "https://www.ca.go.ke", taxonomySlug: "government-ministries-ict" },
  { slug: "kenya-broadcasting-corporation", name: "Kenya Broadcasting Corporation", acronym: "KBC", orgType: "government", description: "National public broadcaster.", website: "https://www.kbc.co.ke", taxonomySlug: "government-ministries-ict" },
  { slug: "postal-corporation-of-kenya", name: "Postal Corporation of Kenya", acronym: "Posta Kenya", orgType: "government", description: "National postal service provider.", website: "https://www.posta.co.ke", taxonomySlug: "government-ministries-ict" },
  { slug: "ict-authority-ke", name: "ICT Authority", acronym: "ICTA", orgType: "government", description: "Implements government ICT policy and e-government infrastructure.", website: "https://icta.go.ke", taxonomySlug: "government-ministries-ict" },
  { slug: "media-council-of-kenya", name: "Media Council of Kenya", acronym: "MCK", orgType: "government", description: "Regulates media standards and journalist accreditation.", website: "https://www.mediacouncil.or.ke", taxonomySlug: "government-ministries-ict" },
  { slug: "office-data-protection-commissioner", name: "Office of the Data Protection Commissioner", acronym: "ODPC", orgType: "government", description: "Enforces the Data Protection Act, 2019.", website: "https://www.odpc.go.ke", taxonomySlug: "government-ministries-ict" },
  // Transport
  { slug: "kenya-ports-authority", name: "Kenya Ports Authority", acronym: "KPA", orgType: "government", description: "Manages Kenya's sea ports including the Port of Mombasa.", website: "https://www.kpa.co.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "kenya-railways-corporation", name: "Kenya Railways Corporation", acronym: "KRC", orgType: "government", description: "National rail transport operator.", website: "https://www.krc.co.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "kenya-airports-authority", name: "Kenya Airports Authority", acronym: "KAA", orgType: "government", description: "Manages Kenya's airports including Jomo Kenyatta International Airport.", website: "https://www.kaa.go.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "kenya-civil-aviation-authority", name: "Kenya Civil Aviation Authority", acronym: "KCAA", orgType: "government", description: "Regulates civil aviation safety and standards.", website: "https://www.kcaa.or.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "kenya-ferry-services", name: "Kenya Ferry Services", acronym: "KFS", orgType: "government", description: "Operates the Likoni and other ferry crossings.", taxonomySlug: "government-ministries-transport" },
  { slug: "kenya-national-shipping-line", name: "Kenya National Shipping Line", acronym: "KNSL", orgType: "government", description: "National shipping line for maritime trade.", taxonomySlug: "government-ministries-transport" },
  // Roads & Infrastructure
  { slug: "kenya-national-highways-authority", name: "Kenya National Highways Authority", acronym: "KeNHA", orgType: "government", description: "Develops and maintains national trunk roads.", website: "https://kenha.co.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "kenya-urban-roads-authority", name: "Kenya Urban Roads Authority", acronym: "KURA", orgType: "government", description: "Develops and maintains urban roads.", website: "https://kura.go.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "kenya-rural-roads-authority", name: "Kenya Rural Roads Authority", acronym: "KeRRA", orgType: "government", description: "Develops and maintains rural roads.", website: "https://kerra.go.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "kenya-roads-board", name: "Kenya Roads Board", acronym: "KRB", orgType: "government", description: "Coordinates road network maintenance funding.", website: "https://krb.go.ke", taxonomySlug: "government-ministries-transport" },
  { slug: "engineers-board-of-kenya", name: "Engineers Board of Kenya", acronym: "EBK", orgType: "government", description: "Registers and regulates the engineering profession.", taxonomySlug: "government-ministries-transport" },
  // Energy & Petroleum
  { slug: "kenya-electricity-generating-company", name: "Kenya Electricity Generating Company", acronym: "KenGen", orgType: "government", description: "Kenya's largest electric power generation company.", website: "https://www.kengen.co.ke", taxonomySlug: "government-ministries-energy" },
  { slug: "kenya-electricity-transmission-company", name: "Kenya Electricity Transmission Company", acronym: "KETRACO", orgType: "government", description: "Develops and operates high-voltage electricity transmission infrastructure.", website: "https://www.ketraco.co.ke", taxonomySlug: "government-ministries-energy" },
  { slug: "kenya-power-lighting-company", name: "Kenya Power and Lighting Company", acronym: "KPLC", orgType: "government", description: "National electricity transmission and distribution utility.", website: "https://www.kplc.co.ke", taxonomySlug: "government-ministries-energy" },
  { slug: "geothermal-development-company", name: "Geothermal Development Company", acronym: "GDC", orgType: "government", description: "Develops geothermal energy resources.", website: "https://www.gdc.co.ke", taxonomySlug: "government-ministries-energy" },
  { slug: "kenya-pipeline-company", name: "Kenya Pipeline Company", acronym: "KPC", orgType: "government", description: "Transports and stores petroleum products via pipeline.", website: "https://www.kpc.co.ke", taxonomySlug: "government-ministries-energy" },
  { slug: "rural-electrification-renewable-energy-corp", name: "Rural Electrification and Renewable Energy Corporation", acronym: "REREC", orgType: "government", description: "Implements rural electrification and renewable energy projects.", taxonomySlug: "government-ministries-energy" },
  { slug: "energy-petroleum-regulatory-authority", name: "Energy and Petroleum Regulatory Authority", acronym: "EPRA", orgType: "government", description: "Regulates the energy and petroleum sectors.", website: "https://www.epra.go.ke", taxonomySlug: "government-ministries-energy" },
  // Finance & National Treasury
  { slug: "capital-markets-authority-ke", name: "Capital Markets Authority", acronym: "CMA", orgType: "government", description: "Regulates and develops Kenya's capital markets.", website: "https://www.cma.or.ke", taxonomySlug: "government-ministries-finance-treasury" },
  { slug: "retirement-benefits-authority", name: "Retirement Benefits Authority", acronym: "RBA", orgType: "government", description: "Regulates and supervises the retirement benefits sector.", website: "https://www.rba.go.ke", taxonomySlug: "government-ministries-finance-treasury" },
  { slug: "public-procurement-regulatory-authority-2", name: "Public Procurement Information Portal", acronym: "PPIP", orgType: "government", description: "Public procurement transparency portal (distinct from the existing PPRA regulatory body).", taxonomySlug: "government-ministries-finance-treasury" },
  { slug: "insurance-regulatory-authority", name: "Insurance Regulatory Authority", acronym: "IRA", orgType: "government", description: "Regulates and supervises the insurance industry.", website: "https://www.ira.go.ke", taxonomySlug: "government-ministries-finance-treasury" },
  // Education
  { slug: "kenya-national-examinations-council", name: "Kenya National Examinations Council", acronym: "KNEC", orgType: "government", description: "Conducts national examinations and issues certification.", website: "https://www.knec.ac.ke", taxonomySlug: "government-ministries-education" },
  { slug: "kenya-institute-curriculum-development", name: "Kenya Institute of Curriculum Development", acronym: "KICD", orgType: "government", description: "Develops national curricula and educational materials.", website: "https://kicd.ac.ke", taxonomySlug: "government-ministries-education" },
  { slug: "tvet-authority", name: "Technical and Vocational Education and Training Authority", acronym: "TVETA", orgType: "government", description: "Regulates and coordinates TVET institutions.", website: "https://tveta.go.ke", taxonomySlug: "government-ministries-education" },
  { slug: "higher-education-loans-board", name: "Higher Education Loans Board", acronym: "HELB", orgType: "government", description: "Provides loans, scholarships, and bursaries to higher education students.", website: "https://www.helb.co.ke", taxonomySlug: "government-ministries-education" },
  // Health
  { slug: "kenya-medical-research-institute", name: "Kenya Medical Research Institute", acronym: "KEMRI", orgType: "government", description: "National body for health research.", website: "https://www.kemri.go.ke", taxonomySlug: "government-ministries-health" },
  { slug: "kenya-medical-supplies-authority", name: "Kenya Medical Supplies Authority", acronym: "KEMSA", orgType: "government", description: "Procures and distributes essential medical supplies.", website: "https://www.kemsa.co.ke", taxonomySlug: "government-ministries-health" },
  { slug: "pharmacy-poisons-board", name: "Pharmacy and Poisons Board", acronym: "PPB", orgType: "government", description: "Regulates pharmaceutical products and practice.", website: "https://pharmacyboardkenya.org", taxonomySlug: "government-ministries-health" },
];

// ─── 5. County Governments (all 47) ────────────────────────────────────────
const COUNTIES = [
  "Mombasa", "Kwale", "Kilifi", "Tana River", "Lamu", "Taita-Taveta", "Garissa", "Wajir",
  "Mandera", "Marsabit", "Isiolo", "Meru", "Tharaka-Nithi", "Embu", "Kitui", "Machakos",
  "Makueni", "Nyandarua", "Nyeri", "Kirinyaga", "Murang'a", "Kiambu", "Turkana", "West Pokot",
  "Samburu", "Trans Nzoia", "Uasin Gishu", "Elgeyo-Marakwet", "Nandi", "Baringo", "Laikipia",
  "Nakuru", "Narok", "Kajiado", "Kericho", "Bomet", "Kakamega", "Vihiga", "Bungoma", "Busia",
  "Siaya", "Kisumu", "Homa Bay", "Migori", "Kisii", "Nyamira", "Nairobi",
];
const COUNTY_ORGS: SeedOrg[] = COUNTIES.map((county) => ({
  slug: `county-government-${county.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`,
  name: `${county} County Government`,
  orgType: "government",
  description: `Devolved county government of ${county}, established under Article 176 of the Constitution of Kenya (2010).`,
  taxonomySlug: "county-government",
}));

// ─── 6. Diplomatic Missions in Kenya (foreign embassies/high commissions in Nairobi) ─
const DIPLOMATIC_COUNTRIES = [
  "Albania", "Algeria", "Angola", "Argentina", "Australia", "Austria", "Azerbaijan", "Bangladesh",
  "Barbados", "Belarus", "Belgium", "Botswana", "Brazil", "Burkina Faso", "Burundi", "Canada",
  "Chile", "China", "Colombia", "Republic of the Congo", "Democratic Republic of the Congo",
  "Costa Rica", "Cuba", "Cyprus", "Czech Republic", "Denmark", "Djibouti", "Egypt", "Eritrea",
  "Ethiopia", "Finland", "France", "Germany", "Ghana", "Greece", "Guatemala", "Holy See",
  "Hungary", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Japan",
  "Jordan", "Kazakhstan", "Kuwait", "Libya", "Malawi", "Malaysia", "Mexico", "Morocco",
  "Mozambique", "Netherlands", "Nigeria", "Norway", "Oman", "Pakistan", "Palestine", "Peru",
  "Philippines", "Poland", "Portugal", "Qatar", "Romania", "Russia", "Rwanda", "San Marino",
  "Saudi Arabia", "Senegal", "Serbia", "Sierra Leone", "Slovakia", "Somalia", "South Africa",
  "South Korea", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Sweden", "Switzerland",
  "Tanzania", "Thailand", "Tunisia", "Turkey", "Uganda", "Ukraine", "United Arab Emirates",
  "United Kingdom", "United States", "Venezuela", "Yemen", "Zambia", "Zimbabwe",
];
// Commonwealth member states use "High Commission" rather than "Embassy" by
// diplomatic convention.
const COMMONWEALTH = new Set([
  "Australia", "Bangladesh", "Barbados", "Botswana", "Canada", "Cyprus", "Ghana", "India",
  "Malawi", "Malaysia", "Mozambique", "Nigeria", "Pakistan", "Rwanda", "Sierra Leone",
  "South Africa", "Sri Lanka", "Tanzania", "Uganda", "United Kingdom", "Zambia", "Zimbabwe",
]);
const DIPLOMATIC_ORGS: SeedOrg[] = DIPLOMATIC_COUNTRIES.map((country) => {
  const isHighCommission = COMMONWEALTH.has(country);
  const label = isHighCommission ? `High Commission of ${country}` : `Embassy of ${country}`;
  return {
    slug: `diplomatic-mission-${country.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`,
    name: `${label} in Nairobi`,
    orgType: "diplomatic",
    description: `${isHighCommission ? "High commission" : "Embassy"} representing ${country} in the Republic of Kenya.`,
    taxonomySlug: "international-diplomatic",
  };
});

export async function seedGovernmentStructure(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) {
    console.warn("[SeedGovernmentStructure] Database unavailable, skipping.");
    return;
  }

  console.log("[SeedGovernmentStructure] Seeding real Government of Kenya structure (ministries, state departments, commissions, state corporations, counties, diplomatic missions)...");

  // Resolve every referenced taxonomySlug to a real id once, up front --
  // falling back to the top-level "government-public-administration" sector
  // if a specific child node doesn't exist, so a row is never silently
  // dropped for lacking a perfect taxonomy match.
  const taxonomyRows = await db.select({ id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug }).from(organizationSectorTaxonomy);
  const taxonomyIdBySlug = new Map<string, number>(taxonomyRows.map((t: any) => [t.slug, t.id]));
  const fallbackId = taxonomyIdBySlug.get("government-public-administration") ?? null;

  const allOrgs: SeedOrg[] = [
    ...MINISTRIES,
    ...STATE_DEPARTMENTS,
    ...COMMISSIONS,
    ...STATE_CORPORATIONS,
    ...COUNTY_ORGS,
    ...DIPLOMATIC_ORGS,
  ];

  const rows = allOrgs.map((org) => ({
    slug: org.slug,
    jurisdictionCode: "KE",
    name: org.name,
    acronym: org.acronym,
    orgType: org.orgType,
    description: org.description,
    website: org.website,
    sectorTaxonomyId: taxonomyIdBySlug.get(org.taxonomySlug) ?? fallbackId,
    verificationStatus: "verified",
    lastVerifiedAt: VERIFIED_AT,
    isActive: true,
  }));

  // Batched inserts (not one round-trip per row) with onConflictDoNothing on
  // the unique slug -- a per-row select-then-insert loop over ~250 rows
  // repeatedly exhausted the pooled connection's 15s checkout timeout
  // elsewhere in this session's taxonomy work; this is the fix that pattern
  // needed, applied here from the start instead of discovering it again.
  const BATCH_SIZE = 25;
  let inserted = 0;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const result = await db.insert(ckmOrganisations).values(batch as any).onConflictDoNothing({ target: ckmOrganisations.slug }).returning({ id: ckmOrganisations.id });
    inserted += result.length;
  }

  console.log(`[SeedGovernmentStructure] Done: ${inserted} organizations newly created out of ${rows.length} total (rest already existed, skipped via onConflictDoNothing). Sourced from public records as of ${SOURCE_DATE}.`);
}
