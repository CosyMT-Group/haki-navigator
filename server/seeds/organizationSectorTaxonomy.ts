/**
 * Canonical Organization Taxonomy: Sector -> Industry -> Sub-industry ->
 * Specialization, authored against real Kenyan institutional/economic
 * structure (real regulators, real ministry/agency shapes, real financial
 * sub-sectors) rather than a generic global industry list.
 *
 * organization_sector_taxonomy (drizzle/schema.ts) is already an
 * adjacency-list table via parentSlug -- that IS the parent_id design this
 * taxonomy needs, just slug-keyed. This file is the authored scaffold;
 * server/scripts/backfillOrganizationSectorTaxonomy.ts's older 2-level,
 * derived-from-free-text approach is superseded by this as the population
 * mechanism (it stays in the repo as reference for its matching logic, used
 * by scripts/classifyExistingOrganizations.ts to link real orgs to these
 * nodes).
 *
 * Full Level 4 (Specialization) depth is authored only for Finance,
 * Government, Healthcare, Agriculture, and Technology -- the sectors with
 * real seed data today or the clearest genuine sub-industry granularity in
 * Kenyan practice. Every other sector gets real Level 3 depth; forcing
 * artificial Level 4 nodes everywhere was explicitly ruled out.
 */
import { organizationSectorTaxonomy } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { getDb } from "../db";

interface SectorNode {
  slug: string;
  label: string;
  description: string;
  sortOrder: number;
  children?: SectorNode[];
}

const TAXONOMY: SectorNode[] = [
  {
    slug: "government-public-administration",
    label: "Government & Public Administration",
    description: "National and county government bodies, ministries, and the constitutional/administrative apparatus of the Kenyan state.",
    sortOrder: 1,
    children: [
      {
        slug: "government-national-ministries",
        label: "National Ministries & State Departments",
        description: "Cabinet ministries and their constituent state departments.",
        sortOrder: 1,
        children: [
          { slug: "government-ministries-finance-treasury", label: "National Treasury & Economic Planning", description: "Fiscal policy, budgeting, and public finance management.", sortOrder: 1, children: [
            { slug: "government-ministries-finance-treasury-budget", label: "Budget & Fiscal Policy", description: "National budget formulation and fiscal policy units.", sortOrder: 1 },
            { slug: "government-ministries-finance-treasury-revenue", label: "Revenue Administration", description: "Domestic and customs revenue collection functions.", sortOrder: 2 },
          ] },
          { slug: "government-ministries-interior", label: "Interior & National Administration", description: "Chiefs, county commissioners, national registration, and internal security coordination.", sortOrder: 2 },
          { slug: "government-ministries-health", label: "Health", description: "National health policy, referral hospitals, and public health programs.", sortOrder: 3 },
          { slug: "government-ministries-education", label: "Education", description: "Basic, tertiary, and higher education policy and administration.", sortOrder: 4 },
          { slug: "government-ministries-lands", label: "Lands, Public Works & Physical Planning", description: "Land administration, surveying, and urban/physical planning.", sortOrder: 5 },
          { slug: "government-ministries-agriculture", label: "Agriculture & Livestock Development", description: "Agricultural policy, extension services, and livestock development.", sortOrder: 6 },
          { slug: "government-ministries-trade-industry", label: "Investments, Trade & Industry", description: "Trade policy, industrial development, and investment promotion.", sortOrder: 7 },
          { slug: "government-ministries-ict", label: "ICT, Innovation & Youth Affairs", description: "Digital government, innovation policy, and youth programs.", sortOrder: 8 },
          { slug: "government-ministries-energy", label: "Energy & Petroleum", description: "Energy policy, rural electrification, and petroleum sector administration.", sortOrder: 9 },
          { slug: "government-ministries-transport", label: "Roads & Transport", description: "Road infrastructure, transport policy, and maritime/aviation administration.", sortOrder: 10 },
          { slug: "government-ministries-environment", label: "Environment, Climate Change & Forestry", description: "Environmental policy, climate change response, and forest conservation.", sortOrder: 11 },
          { slug: "government-ministries-water", label: "Water, Sanitation & Irrigation", description: "Water resource management, sanitation policy, and irrigation development.", sortOrder: 12 },
          { slug: "government-ministries-labour", label: "Labour & Social Protection", description: "Employment policy, occupational safety, and social protection programs.", sortOrder: 13 },
          { slug: "government-ministries-foreign-affairs", label: "Foreign & Diaspora Affairs", description: "Diplomatic missions abroad and diaspora engagement.", sortOrder: 14 },
          { slug: "government-ministries-defence", label: "Defence", description: "Kenya Defence Forces and national defence policy.", sortOrder: 15 },
          { slug: "government-ministries-tourism", label: "Tourism, Wildlife & Culture", description: "Tourism policy, wildlife conservation, and cultural heritage.", sortOrder: 16 },
          { slug: "government-ministries-mining", label: "Mining & Blue Economy", description: "Mining policy administration and blue economy (marine/fisheries resource) development.", sortOrder: 17 },
        ] },
        { slug: "government-constitutional-commissions", label: "Constitutional Commissions & Independent Offices", description: "Bodies established directly under Chapter 15 of the Constitution (2010).", sortOrder: 2, children: [
          { slug: "government-commission-ethics-anti-corruption", label: "Ethics & Anti-Corruption Commission", description: "Anti-corruption investigation and prevention.", sortOrder: 1 },
          { slug: "government-commission-electoral", label: "Independent Electoral & Boundaries Commission", description: "Elections management and boundary delimitation.", sortOrder: 2 },
          { slug: "government-commission-human-rights", label: "Human Rights & Equality Commissions", description: "National human rights and gender/equality oversight bodies.", sortOrder: 3 },
          { slug: "government-commission-public-service", label: "Public Service & Salaries Commissions", description: "Public service management and remuneration oversight.", sortOrder: 4 },
          { slug: "government-commission-auditor-controller", label: "Office of the Auditor-General / Controller of Budget", description: "Public expenditure audit and budget-implementation oversight.", sortOrder: 5 },
        ] },
        { slug: "government-judiciary", label: "Judiciary & Justice Institutions", description: "Courts, tribunals, and the administration of justice.", sortOrder: 3, children: [
          { slug: "government-judiciary-superior-courts", label: "Superior Courts", description: "Supreme Court, Court of Appeal, and High Court.", sortOrder: 1 },
          { slug: "government-judiciary-subordinate-courts", label: "Subordinate Courts & Tribunals", description: "Magistrates' courts, Kadhis' courts, and specialized tribunals.", sortOrder: 2 },
          { slug: "government-judiciary-odpp-legal-aid", label: "Prosecution & Legal Aid Services", description: "Office of the Director of Public Prosecutions and the National Legal Aid Service.", sortOrder: 3 },
        ] },
        { slug: "government-state-corporations", label: "State Corporations & Parastatals", description: "Government-owned commercial and non-commercial state corporations.", sortOrder: 4, children: [
          { slug: "government-state-corporations-commercial", label: "Commercial State Corporations", description: "State corporations operating on a commercial/profit basis.", sortOrder: 1 },
          { slug: "government-state-corporations-regulatory", label: "Regulatory State Corporations", description: "State corporations with a regulatory mandate.", sortOrder: 2 },
          { slug: "government-state-corporations-service-delivery", label: "Service-Delivery State Corporations", description: "State corporations delivering a public service (e.g. utilities, training).", sortOrder: 3 },
        ] },
        { slug: "government-county", label: "County Governments", description: "The 47 devolved county governments and their departments.", sortOrder: 5, children: [
          { slug: "government-county-executive", label: "County Executive Committees", description: "Governor's office and county executive departments.", sortOrder: 1 },
          { slug: "government-county-assembly", label: "County Assemblies", description: "County legislative bodies.", sortOrder: 2 },
          { slug: "government-county-public-service-boards", label: "County Public Service Boards", description: "County-level public service management.", sortOrder: 3 },
        ] },
      ],
    },
  {
    slug: "finance",
    label: "Finance",
    description: "Banking, insurance, capital markets, cooperatives, and digital financial services.",
    sortOrder: 2,
    children: [
      { slug: "finance-banking", label: "Banking", description: "Deposit-taking institutions licensed and supervised by the Central Bank of Kenya.", sortOrder: 1, children: [
        { slug: "finance-banking-commercial", label: "Commercial Banks", description: "CBK-licensed commercial banks.", sortOrder: 1, children: [
          { slug: "finance-banking-commercial-retail", label: "Retail Banking", description: "Personal/individual customer banking services.", sortOrder: 1 },
          { slug: "finance-banking-commercial-corporate", label: "Corporate Banking", description: "Large corporate and institutional banking relationships.", sortOrder: 2 },
          { slug: "finance-banking-commercial-sme", label: "SME Banking", description: "Banking products tailored to small and medium enterprises.", sortOrder: 3 },
          { slug: "finance-banking-commercial-digital", label: "Digital Retail Banking", description: "App/USSD-first retail banking channels.", sortOrder: 4 },
        ] },
        { slug: "finance-banking-investment", label: "Investment Banks", description: "Corporate finance advisory, underwriting, and capital-raising banks.", sortOrder: 2 },
        { slug: "finance-banking-microfinance", label: "Microfinance Banks", description: "CBK-licensed deposit-taking microfinance banks.", sortOrder: 3 },
        { slug: "finance-banking-specialized", label: "Specialized Banks", description: "Development finance and mortgage-focused banks (e.g. agricultural/development banks).", sortOrder: 4 },
        { slug: "finance-banking-representative", label: "Representative Offices & Foreign Bank Branches", description: "Non-deposit-taking representative offices of foreign banks.", sortOrder: 5 },
      ] },
      { slug: "finance-insurance", label: "Insurance", description: "IRA-regulated insurance and reinsurance underwriters and intermediaries.", sortOrder: 2, children: [
        { slug: "finance-insurance-life", label: "Life Insurance", description: "Life assurance and long-term savings/investment insurance products.", sortOrder: 1, children: [
          { slug: "finance-insurance-life-individual", label: "Individual Life Assurance", description: "Whole-life, term, and endowment policies sold to individuals.", sortOrder: 1 },
          { slug: "finance-insurance-life-group", label: "Group Life & Pensions", description: "Employer-sponsored group life and pension-linked life products.", sortOrder: 2 },
        ] },
        { slug: "finance-insurance-general", label: "General Insurance", description: "Motor, property, marine, and other short-term/general insurance classes.", sortOrder: 2, children: [
          { slug: "finance-insurance-general-motor", label: "Motor Insurance", description: "Private and commercial motor vehicle insurance.", sortOrder: 1 },
          { slug: "finance-insurance-general-property", label: "Property & Fire Insurance", description: "Property, fire, and engineering insurance classes.", sortOrder: 2 },
          { slug: "finance-insurance-general-marine", label: "Marine & Aviation Insurance", description: "Marine cargo/hull and aviation insurance classes.", sortOrder: 3 },
        ] },
        { slug: "finance-insurance-health", label: "Health Insurance", description: "Private medical insurance underwriters.", sortOrder: 3 },
        { slug: "finance-insurance-reinsurance", label: "Reinsurance", description: "Reinsurance companies underwriting risk for primary insurers.", sortOrder: 4 },
        { slug: "finance-insurance-intermediaries", label: "Insurance Intermediaries", description: "Insurance brokers and agents.", sortOrder: 5, children: [
          { slug: "finance-insurance-intermediaries-brokers", label: "Insurance Brokers", description: "IRA-licensed insurance broking firms.", sortOrder: 1 },
          { slug: "finance-insurance-intermediaries-agents", label: "Insurance Agents", description: "IRA-licensed individual and corporate insurance agents.", sortOrder: 2 },
        ] },
      ] },
      { slug: "finance-capital-markets", label: "Capital Markets", description: "CMA-regulated securities markets and intermediaries.", sortOrder: 3, children: [
        { slug: "finance-capital-markets-exchanges", label: "Securities Exchanges", description: "Licensed securities and derivatives exchanges.", sortOrder: 1 },
        { slug: "finance-capital-markets-fund-managers", label: "Fund Managers", description: "Licensed collective investment scheme and asset managers.", sortOrder: 2, children: [
          { slug: "finance-capital-markets-fund-managers-unit-trusts", label: "Unit Trusts & Collective Investment Schemes", description: "CMA-licensed unit trust and collective investment scheme managers.", sortOrder: 1 },
          { slug: "finance-capital-markets-fund-managers-pension", label: "Pension Fund Management", description: "RBA-regulated occupational and individual pension scheme managers.", sortOrder: 2 },
        ] },
        { slug: "finance-capital-markets-stockbrokers", label: "Stockbrokers & Dealers", description: "Licensed stockbrokerage and dealing firms.", sortOrder: 3 },
        { slug: "finance-capital-markets-investment-advisers", label: "Investment Advisers", description: "Licensed independent investment advisory firms.", sortOrder: 4 },
      ] },
      { slug: "finance-saccos-cooperatives", label: "SACCOs & Cooperatives", description: "SASRA-regulated savings and credit cooperatives and wider cooperative movement.", sortOrder: 4, children: [
        { slug: "finance-saccos-deposit-taking", label: "Deposit-Taking SACCOs", description: "SASRA-licensed SACCOs offering FOSA deposit accounts.", sortOrder: 1, children: [
          { slug: "finance-saccos-deposit-taking-employer-based", label: "Employer-based Deposit-Taking SACCOs", description: "SACCOs whose common bond is a shared employer (e.g. civil service, teachers).", sortOrder: 1 },
          { slug: "finance-saccos-deposit-taking-community-based", label: "Community-based Deposit-Taking SACCOs", description: "SACCOs whose common bond is a shared geographic community.", sortOrder: 2 },
        ] },
        { slug: "finance-saccos-non-deposit-taking", label: "Non-Deposit-Taking SACCOs", description: "SACCOs offering only back-office (BOSA) savings and credit services.", sortOrder: 2 },
        { slug: "finance-saccos-cooperative-societies", label: "Cooperative Societies", description: "Wider agricultural, housing, and other non-SACCO cooperative societies.", sortOrder: 3 },
      ] },
      { slug: "finance-digital-finance", label: "Digital Finance", description: "Mobile money, fintech, and digital payment/lending providers.", sortOrder: 5, children: [
        { slug: "finance-digital-mobile-money", label: "Mobile Money", description: "Mobile network operator-led mobile money platforms.", sortOrder: 1 },
        { slug: "finance-digital-fintech", label: "Fintech", description: "Technology-first financial product and infrastructure companies.", sortOrder: 2, children: [
          { slug: "finance-digital-fintech-savings-investment", label: "Savings & Investment Apps", description: "Consumer-facing digital savings and investment platforms.", sortOrder: 1 },
          { slug: "finance-digital-fintech-b2b-infrastructure", label: "B2B Financial Infrastructure", description: "API and backend infrastructure providers serving other financial institutions.", sortOrder: 2 },
        ] },
        { slug: "finance-digital-payment-service-providers", label: "Payment Service Providers", description: "CBK-authorized payment service providers and aggregators.", sortOrder: 3, children: [
          { slug: "finance-digital-psp-aggregators", label: "Payment Aggregators", description: "Merchant payment aggregation and gateway providers.", sortOrder: 1 },
          { slug: "finance-digital-psp-remittance", label: "Remittance Service Providers", description: "Cross-border and domestic remittance providers.", sortOrder: 2 },
        ] },
        { slug: "finance-digital-lending", label: "Digital Lending", description: "App-based and digital-only credit providers.", sortOrder: 4, children: [
          { slug: "finance-digital-lending-consumer", label: "Consumer Digital Credit", description: "Short-term app-based personal loans.", sortOrder: 1 },
          { slug: "finance-digital-lending-sme", label: "SME Digital Credit", description: "Digital working-capital and asset-finance credit for small businesses.", sortOrder: 2 },
        ] },
      ] },
    ],
  },
  {
    slug: "healthcare",
    label: "Healthcare",
    description: "Health service delivery, pharmaceuticals, and health financing.",
    sortOrder: 3,
    children: [
      { slug: "healthcare-facilities", label: "Health Facilities", description: "Licensed health service delivery facilities.", sortOrder: 1, children: [
        { slug: "healthcare-facilities-national-referral", label: "National Referral & Teaching Hospitals", description: "Level 6 national referral and teaching hospitals.", sortOrder: 1 },
        { slug: "healthcare-facilities-county-hospitals", label: "County & Sub-county Hospitals", description: "Level 4-5 county-run hospitals.", sortOrder: 2 },
        { slug: "healthcare-facilities-private-hospitals", label: "Private Hospitals & Clinics", description: "Privately owned hospitals, clinics, and medical centres.", sortOrder: 3 },
        { slug: "healthcare-facilities-primary-care", label: "Primary Health Care Facilities", description: "Dispensaries and health centres (Level 2-3).", sortOrder: 4 },
        { slug: "healthcare-facilities-diagnostics", label: "Diagnostic & Laboratory Services", description: "Independent medical laboratories and diagnostic imaging centres.", sortOrder: 5 },
      ] },
      { slug: "healthcare-pharmaceuticals", label: "Pharmaceuticals", description: "Medicine and medical products manufacturing, distribution, and retail.", sortOrder: 2, children: [
        { slug: "healthcare-pharma-manufacturing", label: "Pharmaceutical Manufacturing", description: "PPB-licensed local drug manufacturers.", sortOrder: 1 },
        { slug: "healthcare-pharma-distribution", label: "Pharmaceutical Distribution & Wholesale", description: "Licensed pharmaceutical wholesalers and distributors.", sortOrder: 2 },
        { slug: "healthcare-pharma-retail", label: "Retail Pharmacies", description: "Licensed community/retail pharmacies and chemists.", sortOrder: 3 },
      ] },
      { slug: "healthcare-financing", label: "Health Financing", description: "Health insurance and social health financing bodies.", sortOrder: 3, children: [
        { slug: "healthcare-financing-sha", label: "Social Health Authority & Public Schemes", description: "The Social Health Authority and other public health financing bodies.", sortOrder: 1 },
        { slug: "healthcare-financing-private-medical-insurance", label: "Private Medical Insurance", description: "Private health insurance underwriters (also cross-listed under Finance -> Insurance).", sortOrder: 2 },
      ] },
      { slug: "healthcare-public-health", label: "Public Health & Research", description: "Public health surveillance, disease control, and health research bodies.", sortOrder: 4 },
      { slug: "healthcare-professional-regulators", label: "Health Professional Regulators", description: "Bodies regulating doctors, nurses, clinical officers, and allied health professionals.", sortOrder: 5 },
    ],
  },
  {
    slug: "education",
    label: "Education",
    description: "Basic, tertiary, and higher education institutions and administration.",
    sortOrder: 4,
    children: [
      { slug: "education-basic", label: "Basic Education", description: "Pre-primary, primary, and secondary schools.", sortOrder: 1, children: [
        { slug: "education-basic-public-schools", label: "Public Schools", description: "Government-funded primary and secondary schools.", sortOrder: 1 },
        { slug: "education-basic-private-schools", label: "Private Schools", description: "Privately owned and operated schools.", sortOrder: 2 },
        { slug: "education-basic-international-schools", label: "International Schools", description: "Schools offering international curricula.", sortOrder: 3 },
      ] },
      { slug: "education-tvet", label: "TVET Institutions", description: "Technical, vocational, education and training colleges and polytechnics.", sortOrder: 2 },
      { slug: "education-higher", label: "Higher Education", description: "Universities and other degree-awarding institutions.", sortOrder: 3, children: [
        { slug: "education-higher-public-universities", label: "Public Universities", description: "State-chartered public universities.", sortOrder: 1 },
        { slug: "education-higher-private-universities", label: "Private Universities", description: "CUE-chartered private universities.", sortOrder: 2 },
      ] },
      { slug: "education-regulators-agencies", label: "Education Regulators & Agencies", description: "KUCCPS, TSC, KNEC, CUE, and similar national education agencies.", sortOrder: 4 },
      { slug: "education-edtech", label: "Education Technology & Support Services", description: "Ed-tech platforms, tutoring services, and school management systems.", sortOrder: 5 },
    ],
  },
  {
    slug: "agriculture",
    label: "Agriculture",
    description: "Crop and livestock production, agribusiness, and agricultural cooperatives.",
    sortOrder: 5,
    children: [
      { slug: "agriculture-crop-production", label: "Crop Production", description: "Cultivation of food and cash crops.", sortOrder: 1, children: [
        { slug: "agriculture-crop-cash-crops", label: "Cash Crops", description: "Tea, coffee, sugarcane, and other export/commercial crops.", sortOrder: 1 },
        { slug: "agriculture-crop-horticulture", label: "Horticulture", description: "Fruits, vegetables, and flower production (including floriculture export).", sortOrder: 2 },
        { slug: "agriculture-crop-cereals", label: "Cereals & Staple Crops", description: "Maize, wheat, rice, and other staple food crops.", sortOrder: 3 },
      ] },
      { slug: "agriculture-livestock", label: "Livestock & Dairy", description: "Livestock rearing, dairy, and animal husbandry.", sortOrder: 2, children: [
        { slug: "agriculture-livestock-dairy", label: "Dairy Farming & Processing", description: "Dairy production and milk processing.", sortOrder: 1 },
        { slug: "agriculture-livestock-poultry", label: "Poultry", description: "Poultry farming and egg/meat production.", sortOrder: 2 },
        { slug: "agriculture-livestock-beef-ranching", label: "Beef & Ranching", description: "Cattle rearing and ranching operations.", sortOrder: 3 },
      ] },
      { slug: "agriculture-fisheries-blue-economy", label: "Fisheries & Blue Economy", description: "Marine and freshwater fisheries, aquaculture, and blue economy enterprises.", sortOrder: 3, children: [
        { slug: "agriculture-fisheries-aquaculture", label: "Aquaculture", description: "Fish farming operations.", sortOrder: 1 },
        { slug: "agriculture-fisheries-marine", label: "Marine & Freshwater Fisheries", description: "Wild-catch fishing and related marine resource harvesting.", sortOrder: 2 },
      ] },
      { slug: "agriculture-agribusiness", label: "Agribusiness & Agro-processing", description: "Value-addition, processing, and commercial agriculture enterprises.", sortOrder: 4, children: [
        { slug: "agriculture-agribusiness-processing", label: "Agro-processing", description: "Food and agricultural raw-material processing plants.", sortOrder: 1 },
        { slug: "agriculture-agribusiness-inputs", label: "Agricultural Inputs & Equipment", description: "Seed, fertilizer, agrochemical, and farm-equipment suppliers.", sortOrder: 2 },
        { slug: "agriculture-agribusiness-export-trading", label: "Export & Commodity Trading", description: "Agricultural commodity exporters and traders.", sortOrder: 3 },
      ] },
      { slug: "agriculture-cooperatives-extension", label: "Agricultural Cooperatives & Extension Services", description: "Farmer cooperatives, marketing boards, and extension service providers.", sortOrder: 5 },
      { slug: "agriculture-forestry", label: "Forestry", description: "Forest management, conservation, and timber/forest-product enterprises.", sortOrder: 6 },
    ],
  },
  {
    slug: "construction-real-estate",
    label: "Construction & Real Estate",
    description: "Building, civil works, real estate development, and the built-environment professions.",
    sortOrder: 6,
    children: [
      { slug: "construction-contractors", label: "Building & Civil Contractors", description: "NCA-registered building and civil engineering contractors.", sortOrder: 1 },
      { slug: "construction-materials-suppliers", label: "Building Materials Suppliers", description: "Cement, steel, paint, and other construction material suppliers.", sortOrder: 2 },
      { slug: "construction-real-estate-development", label: "Real Estate Development", description: "Property developers and estate development companies.", sortOrder: 3 },
      { slug: "construction-real-estate-agencies", label: "Real Estate Agencies & Property Management", description: "Property sales, letting, and management agencies.", sortOrder: 4 },
      { slug: "construction-architecture-design", label: "Architecture & Design", description: "Architectural and interior design practices.", sortOrder: 5 },
      { slug: "construction-engineering", label: "Engineering Consultancy", description: "Structural, civil, and building-services engineering consultancies.", sortOrder: 6 },
      { slug: "construction-quantity-surveying", label: "Quantity Surveying & Valuation", description: "Quantity surveying and property valuation practices.", sortOrder: 7 },
    ],
  },
  {
    slug: "technology-ict",
    label: "Technology & ICT",
    description: "Software, IT services, and digital innovation enterprises.",
    sortOrder: 7,
    children: [
      { slug: "technology-software", label: "Software Development", description: "Custom software, SaaS, and application development companies.", sortOrder: 1, children: [
        { slug: "technology-software-enterprise", label: "Enterprise Software", description: "Enterprise-grade business software vendors.", sortOrder: 1 },
        { slug: "technology-software-fintech-adjacent", label: "Fintech-adjacent Software", description: "Software vendors building specifically for financial-sector clients.", sortOrder: 2 },
        { slug: "technology-software-agtech-healthtech", label: "AgTech & HealthTech", description: "Software vendors building for agriculture or health-sector clients.", sortOrder: 3 },
      ] },
      { slug: "technology-it-services", label: "IT Services & Systems Integration", description: "IT consulting, systems integration, and managed IT services.", sortOrder: 2 },
      { slug: "technology-hardware-distribution", label: "Hardware & Equipment Distribution", description: "Computer hardware, networking equipment, and electronics distributors.", sortOrder: 3 },
      { slug: "technology-data-cloud", label: "Data Centres & Cloud Infrastructure", description: "Data centre operators and cloud infrastructure providers.", sortOrder: 4 },
      { slug: "technology-startups-innovation-hubs", label: "Startups & Innovation Hubs", description: "Tech startups, incubators, and innovation hubs.", sortOrder: 5 },
      { slug: "technology-cybersecurity", label: "Cybersecurity", description: "Cybersecurity product and services providers.", sortOrder: 6 },
    ],
  },
  {
    slug: "telecommunications",
    label: "Telecommunications",
    description: "Mobile network operators, internet service providers, and telecom infrastructure.",
    sortOrder: 8,
    children: [
      { slug: "telecom-mobile-network-operators", label: "Mobile Network Operators", description: "CA-licensed mobile network operators.", sortOrder: 1 },
      { slug: "telecom-internet-service-providers", label: "Internet Service Providers", description: "Fixed and wireless internet service providers.", sortOrder: 2 },
      { slug: "telecom-infrastructure", label: "Telecom Infrastructure & Tower Companies", description: "Passive infrastructure and tower/fibre network operators.", sortOrder: 3 },
      { slug: "telecom-postal-courier", label: "Postal & Courier Services", description: "Postal operators and courier/logistics delivery services.", sortOrder: 4 },
    ],
  },
  {
    slug: "manufacturing",
    label: "Manufacturing",
    description: "Industrial production and manufacturing enterprises.",
    sortOrder: 9,
    children: [
      { slug: "manufacturing-fmcg", label: "Fast-Moving Consumer Goods", description: "Consumer packaged goods manufacturing.", sortOrder: 1 },
      { slug: "manufacturing-textiles-apparel", label: "Textiles & Apparel", description: "Textile and garment manufacturing.", sortOrder: 2 },
      { slug: "manufacturing-metals-engineering", label: "Metals & Engineering Works", description: "Metal fabrication and industrial engineering works.", sortOrder: 3 },
      { slug: "manufacturing-chemicals-plastics", label: "Chemicals & Plastics", description: "Chemical and plastics manufacturing.", sortOrder: 4 },
      { slug: "manufacturing-industrial-services", label: "Industrial Services", description: "Contract manufacturing, industrial maintenance, and related services.", sortOrder: 5 },
    ],
  },
  {
    slug: "mining-natural-resources",
    label: "Mining & Natural Resources",
    description: "Extractive industries and natural resource exploitation.",
    sortOrder: 10,
    children: [
      { slug: "mining-metallic-minerals", label: "Metallic Minerals", description: "Gold and other metallic mineral extraction.", sortOrder: 1 },
      { slug: "mining-industrial-minerals", label: "Industrial Minerals & Gemstones", description: "Soda ash, titanium, gemstones, and other industrial mineral extraction.", sortOrder: 2 },
      { slug: "mining-oil-gas", label: "Oil & Gas Exploration", description: "Petroleum exploration and extraction.", sortOrder: 3 },
      { slug: "mining-quarrying", label: "Quarrying & Aggregates", description: "Stone, sand, and aggregate quarrying operations.", sortOrder: 4 },
    ],
  },
  {
    slug: "environment-climate",
    label: "Environment & Climate",
    description: "Environmental management, conservation, and climate services.",
    sortOrder: 11,
    children: [
      { slug: "environment-conservation", label: "Conservation & Wildlife", description: "Wildlife and ecosystem conservation organizations.", sortOrder: 1 },
      { slug: "environment-waste-management", label: "Waste Management & Recycling", description: "Solid waste collection, recycling, and disposal services.", sortOrder: 2 },
      { slug: "environment-climate-services", label: "Climate Services & Carbon Markets", description: "Climate advisory, carbon credit, and environmental consultancy services.", sortOrder: 3 },
      { slug: "environment-impact-assessment", label: "Environmental Impact Assessment", description: "NEMA-licensed EIA/audit firms and experts.", sortOrder: 4 },
    ],
  },
  {
    slug: "water-sanitation",
    label: "Water & Sanitation",
    description: "Water supply, sewerage, and sanitation service provision.",
    sortOrder: 12,
    children: [
      { slug: "water-service-providers", label: "Water Service Providers", description: "County/regional water and sewerage companies.", sortOrder: 1 },
      { slug: "water-irrigation", label: "Irrigation Development", description: "Irrigation scheme development and management bodies.", sortOrder: 2 },
      { slug: "water-sanitation-services", label: "Sanitation & Sewerage Services", description: "Sewerage and on-site sanitation service providers.", sortOrder: 3 },
    ],
  },
  {
    slug: "energy-utilities",
    label: "Energy & Utilities",
    description: "Electricity generation, transmission, distribution, and petroleum supply.",
    sortOrder: 13,
    children: [
      { slug: "energy-generation", label: "Power Generation", description: "Independent power producers and generation utilities.", sortOrder: 1 },
      { slug: "energy-transmission-distribution", label: "Transmission & Distribution", description: "National grid transmission and retail electricity distribution.", sortOrder: 2 },
      { slug: "energy-renewable", label: "Renewable & Off-grid Energy", description: "Solar, wind, and off-grid/mini-grid energy companies.", sortOrder: 3 },
      { slug: "energy-petroleum-supply", label: "Petroleum Supply & Distribution", description: "Fuel importation, storage, and retail distribution.", sortOrder: 4 },
    ],
  },
  {
    slug: "transport-logistics",
    label: "Transport & Logistics",
    description: "Movement of people and goods by road, rail, air, and sea.",
    sortOrder: 14,
    children: [
      { slug: "transport-road", label: "Road Transport", description: "Public service vehicles, haulage, and road freight operators.", sortOrder: 1 },
      { slug: "transport-rail", label: "Rail Transport", description: "Passenger and freight rail operators.", sortOrder: 2 },
      { slug: "transport-aviation", label: "Aviation", description: "Airlines, airport operators, and aviation service providers.", sortOrder: 3 },
      { slug: "transport-maritime-ports", label: "Maritime & Ports", description: "Shipping lines, port operations, and maritime services.", sortOrder: 4 },
      { slug: "transport-automotive", label: "Automotive", description: "Vehicle dealerships, assembly, and after-sales service.", sortOrder: 5 },
      { slug: "transport-logistics-freight", label: "Logistics & Freight Forwarding", description: "Freight forwarding, clearing, and supply-chain logistics providers.", sortOrder: 6 },
    ],
  },
  {
    slug: "tourism-hospitality",
    label: "Tourism & Hospitality",
    description: "Accommodation, hospitality, and tourism services.",
    sortOrder: 15,
    children: [
      { slug: "tourism-hotels-lodges", label: "Hotels & Lodges", description: "Hotel, lodge, and resort accommodation providers.", sortOrder: 1 },
      { slug: "tourism-tour-operators", label: "Tour Operators & Travel Agencies", description: "Tour operation and travel agency services.", sortOrder: 2 },
      { slug: "tourism-conservancies-parks", label: "Conservancies & National Parks Tourism", description: "Wildlife conservancy and park-based tourism enterprises.", sortOrder: 3 },
      { slug: "tourism-restaurants-catering", label: "Restaurants & Catering", description: "Standalone restaurants and catering services.", sortOrder: 4 },
    ],
  },
  {
    slug: "retail-wholesale",
    label: "Retail & Wholesale",
    description: "Consumer goods retail, wholesale trade, and the informal economy.",
    sortOrder: 16,
    children: [
      { slug: "retail-supermarkets", label: "Supermarkets & Retail Chains", description: "Supermarket and multi-branch retail chains.", sortOrder: 1 },
      { slug: "retail-wholesale-trade", label: "Wholesale Trade", description: "Bulk wholesale distribution businesses.", sortOrder: 2 },
      { slug: "retail-ecommerce", label: "E-commerce", description: "Online retail and marketplace platforms.", sortOrder: 3 },
      { slug: "retail-informal-economy", label: "Informal Economy & Micro-enterprise", description: "Jua kali, market traders, and other informal micro-enterprises.", sortOrder: 4 },
    ],
  },
  {
    slug: "food-beverage",
    label: "Food & Beverage",
    description: "Food and beverage production, processing, and distribution (distinct from agriculture's raw production and retail's consumer-facing sale).",
    sortOrder: 17,
    children: [
      { slug: "food-beverage-processing", label: "Food & Beverage Processing", description: "Packaged food and beverage manufacturers.", sortOrder: 1 },
      { slug: "food-beverage-breweries-beverages", label: "Breweries & Beverage Companies", description: "Alcoholic and non-alcoholic beverage producers.", sortOrder: 2 },
      { slug: "food-beverage-distribution", label: "Food Distribution", description: "Food import, export, and bulk distribution businesses.", sortOrder: 3 },
    ],
  },
  {
    slug: "legal-professional-services",
    label: "Legal & Professional Services",
    description: "Legal practice and other advisory professional services.",
    sortOrder: 18,
    children: [
      { slug: "legal-law-firms", label: "Law Firms", description: "Advocates and legal practices.", sortOrder: 1 },
      { slug: "legal-accounting-audit", label: "Accounting & Audit", description: "Audit, accounting, and tax advisory firms.", sortOrder: 2 },
      { slug: "legal-management-consulting", label: "Management Consulting", description: "Strategy and management consulting firms.", sortOrder: 3 },
      { slug: "legal-hr-recruitment", label: "Human Resources & Recruitment", description: "HR consulting and recruitment agencies.", sortOrder: 4 },
      { slug: "legal-marketing-advertising", label: "Marketing & Advertising", description: "Advertising, PR, and marketing agencies.", sortOrder: 5 },
      { slug: "legal-notarial-conveyancing", label: "Notarial & Conveyancing Services", description: "Commissioners for oaths and conveyancing practices.", sortOrder: 6 },
    ],
  },
  {
    slug: "ngos-civil-society",
    label: "NGOs & Civil Society",
    description: "Non-governmental, development, and civic organizations.",
    sortOrder: 19,
    children: [
      { slug: "ngos-development", label: "Development Organizations", description: "Development-focused local and international NGOs.", sortOrder: 1 },
      { slug: "ngos-humanitarian", label: "Humanitarian & Relief Organizations", description: "Emergency relief and humanitarian response organizations.", sortOrder: 2 },
      { slug: "ngos-foundations-philanthropy", label: "Foundations & Philanthropy", description: "Grant-making foundations and philanthropic trusts.", sortOrder: 3 },
      { slug: "ngos-social-services", label: "Social Services Organizations", description: "Community-based and social welfare service organizations.", sortOrder: 4 },
      { slug: "ngos-political-civic", label: "Political & Civic Organizations", description: "Political parties and civic advocacy organizations.", sortOrder: 5 },
    ],
  },
  {
    slug: "media-entertainment",
    label: "Media & Entertainment",
    description: "Broadcast, publishing, entertainment, and the creative economy.",
    sortOrder: 20,
    children: [
      { slug: "media-broadcast", label: "Broadcast Media", description: "Television and radio broadcasters.", sortOrder: 1 },
      { slug: "media-publishing", label: "Publishing", description: "Newspaper, magazine, and book publishers.", sortOrder: 2 },
      { slug: "media-digital-content", label: "Digital Media & Content Creation", description: "Online media outlets and digital content creators.", sortOrder: 3 },
      { slug: "media-creative-economy", label: "Creative Economy", description: "Film, music, fashion, and design enterprises.", sortOrder: 4 },
      { slug: "media-sports", label: "Sports Organizations", description: "Sports federations, clubs, and sports management bodies.", sortOrder: 5 },
      { slug: "media-arts-culture", label: "Arts & Culture", description: "Arts, museums, and cultural heritage organizations.", sortOrder: 6 },
    ],
  },
  {
    slug: "security-safety",
    label: "Security & Safety",
    description: "Private security, safety, and emergency response services.",
    sortOrder: 21,
    children: [
      { slug: "security-private-guarding", label: "Private Security & Guarding", description: "Licensed private security firms.", sortOrder: 1 },
      { slug: "security-fire-emergency", label: "Fire & Emergency Response", description: "Fire and emergency response service providers.", sortOrder: 2 },
      { slug: "security-technology", label: "Security Technology", description: "Surveillance, alarm, and security-technology providers.", sortOrder: 3 },
    ],
  },
  {
    slug: "international-diplomatic",
    label: "International Organizations & Diplomatic Missions",
    description: "Foreign embassies, high commissions, and international/multilateral bodies operating in Kenya.",
    sortOrder: 22,
    children: [
      { slug: "international-embassies", label: "Embassies & High Commissions", description: "Foreign diplomatic missions accredited to Kenya.", sortOrder: 1 },
      { slug: "international-un-agencies", label: "United Nations Agencies", description: "UN bodies with Kenya/regional offices (Nairobi hosts UNEP/UN-Habitat headquarters).", sortOrder: 2 },
      { slug: "international-multilateral-development", label: "Multilateral Development Institutions", description: "Regional and international development finance institutions.", sortOrder: 3 },
    ],
  },
  {
    slug: "regulatory-standards-bodies",
    label: "Regulatory & Standards Bodies",
    description: "Sector regulators and national standards-setting bodies (distinct from the ministries they report to).",
    sortOrder: 23,
    children: [
      { slug: "regulatory-financial-sector", label: "Financial Sector Regulators", description: "CBK, IRA, CMA, SASRA, and RBA.", sortOrder: 1 },
      { slug: "regulatory-standards-quality", label: "Standards & Quality Bodies", description: "Kenya Bureau of Standards and related quality-assurance bodies.", sortOrder: 2 },
      { slug: "regulatory-utilities-infrastructure", label: "Utilities & Infrastructure Regulators", description: "EPRA, WASREB, CA, and other infrastructure/utility regulators.", sortOrder: 3 },
      { slug: "regulatory-professional-licensing", label: "Professional Licensing Boards", description: "Boards licensing engineers, architects, accountants, and other professions.", sortOrder: 4 },
    ],
  },
  {
    slug: "professional-trade-associations",
    label: "Professional & Trade Associations",
    description: "Membership bodies representing professions, industries, and trade interests.",
    sortOrder: 24,
    children: [
      { slug: "associations-professional-bodies", label: "Professional Bodies", description: "Institutes and bodies representing a licensed profession.", sortOrder: 1 },
      { slug: "associations-trade-industry", label: "Trade & Industry Associations", description: "Sector/industry trade associations and chambers of commerce.", sortOrder: 2 },
      { slug: "associations-employer-labour", label: "Employer & Labour Associations", description: "Employer federations and trade unions.", sortOrder: 3 },
    ],
  },
  {
    slug: "research-academic-institutions",
    label: "Research & Academic Institutions",
    description: "Standalone research institutes distinct from degree-granting universities.",
    sortOrder: 25,
    children: [
      { slug: "research-public-institutes", label: "Public Research Institutes", description: "Government-affiliated national research institutes.", sortOrder: 1 },
      { slug: "research-think-tanks", label: "Think Tanks & Policy Research", description: "Independent policy research and think-tank organizations.", sortOrder: 2 },
      { slug: "research-scientific-societies", label: "Scientific & Academic Societies", description: "Scholarly and scientific membership societies.", sortOrder: 3 },
    ],
  },
  {
    slug: "faith-based-organizations",
    label: "Faith-based Organizations",
    description: "Religious institutions and their affiliated organizations.",
    sortOrder: 26,
    children: [
      { slug: "faith-christian", label: "Christian Denominations & Churches", description: "Churches and Christian denominational bodies.", sortOrder: 1 },
      { slug: "faith-islamic", label: "Islamic Organizations", description: "Mosques and Islamic religious/community organizations.", sortOrder: 2 },
      { slug: "faith-other-religious", label: "Other Faith Communities", description: "Hindu, Sikh, and other faith community organizations.", sortOrder: 3 },
      { slug: "faith-interfaith-councils", label: "Interfaith & Ecumenical Councils", description: "Interfaith and ecumenical coordinating bodies.", sortOrder: 4 },
    ],
  },
];

// Government, Healthcare, Agriculture, and Technology need real Level 4
// (Specialization) depth too, per the plan -- attached here (rather than
// inline above) to keep the main tree readable; merged into the flattened
// output the same way as any other child. Each attachment point below is
// deliberately chosen to already sit at level 2 (Sub-industry) so its
// children land at level 3 (Specialization) -- NOT at an already-level-3
// node, which would silently produce a stray level 4/5 instead (a real bug
// caught and fixed here: "government-ministries-finance-treasury-revenue"
// was already level 3 via National Ministries -> Finance & Treasury ->
// Revenue Administration, so Budget/Revenue Administration already ARE
// that branch's real Level-4 specializations and need no further children).
const GOVERNMENT_LEVEL4: Record<string, SectorNode[]> = {
  "government-state-corporations-commercial": [
    { slug: "government-state-corporations-commercial-utilities", label: "Utility & Infrastructure Corporations", description: "State corporations running commercial utility/infrastructure operations (e.g. power, ports, pipeline).", sortOrder: 1 },
    { slug: "government-state-corporations-commercial-financial", label: "Financial State Corporations", description: "State corporations operating in banking, insurance, or development finance.", sortOrder: 2 },
  ],
  "government-state-corporations-regulatory": [
    { slug: "government-state-corporations-regulatory-economic", label: "Economic & Financial Regulators", description: "State corporations regulating a specific economic or financial sector.", sortOrder: 1 },
    { slug: "government-state-corporations-regulatory-standards", label: "Standards & Quality Regulators", description: "State corporations setting and enforcing technical/quality standards.", sortOrder: 2 },
  ],
  "government-state-corporations-service-delivery": [
    { slug: "government-state-corporations-service-training", label: "Training & Research Institutes", description: "State corporations delivering public training or applied research.", sortOrder: 1 },
    { slug: "government-state-corporations-service-infrastructure", label: "Infrastructure Delivery Agencies", description: "State corporations delivering roads, housing, or other public infrastructure.", sortOrder: 2 },
  ],
  "government-ministries-health": [
    { slug: "government-health-curative", label: "Curative & Referral Health Services Policy", description: "Policy oversight of hospital/curative health service delivery.", sortOrder: 1 },
    { slug: "government-health-preventive", label: "Preventive & Promotive Health Policy", description: "Policy oversight of public health, immunization, and disease-prevention programs.", sortOrder: 2 },
  ],
};

const HEALTHCARE_LEVEL4: Record<string, SectorNode[]> = {
  "healthcare-facilities-private-hospitals": [
    { slug: "healthcare-private-hospitals-general", label: "General Private Hospitals", description: "General-purpose private hospitals.", sortOrder: 1 },
    { slug: "healthcare-private-hospitals-specialized", label: "Specialized Private Hospitals & Clinics", description: "Specialty clinics (e.g. cardiac, oncology, fertility, dental).", sortOrder: 2 },
  ],
  "healthcare-pharma-manufacturing": [
    { slug: "healthcare-pharma-manufacturing-generics", label: "Generic Medicine Manufacturing", description: "Local manufacture of generic pharmaceutical products.", sortOrder: 1 },
    { slug: "healthcare-pharma-manufacturing-medical-supplies", label: "Medical Supplies & Consumables Manufacturing", description: "Manufacture of medical consumables and supplies (e.g. PPE, dressings).", sortOrder: 2 },
  ],
};

const AGRICULTURE_LEVEL4: Record<string, SectorNode[]> = {
  "agriculture-crop-cash-crops": [
    { slug: "agriculture-cash-crops-tea", label: "Tea", description: "Tea growing and primary processing.", sortOrder: 1 },
    { slug: "agriculture-cash-crops-coffee", label: "Coffee", description: "Coffee growing and primary processing.", sortOrder: 2 },
    { slug: "agriculture-cash-crops-sugarcane", label: "Sugarcane", description: "Sugarcane growing and milling.", sortOrder: 3 },
  ],
  "agriculture-livestock-dairy": [
    { slug: "agriculture-livestock-dairy-smallholder", label: "Smallholder Dairy Cooperatives", description: "Cooperative-based smallholder dairy collection and bulking.", sortOrder: 1 },
    { slug: "agriculture-livestock-dairy-processing", label: "Commercial Dairy Processing", description: "Large-scale milk processing and packaged dairy products.", sortOrder: 2 },
  ],
};

const TECHNOLOGY_LEVEL4: Record<string, SectorNode[]> = {
  "technology-software-enterprise": [
    { slug: "technology-software-enterprise-erp", label: "ERP & Business Management Software", description: "Enterprise resource planning and business management software vendors.", sortOrder: 1 },
    { slug: "technology-software-enterprise-hr-payroll", label: "HR & Payroll Software", description: "Human resources and payroll management software vendors.", sortOrder: 2 },
  ],
  "technology-software-agtech-healthtech": [
    { slug: "technology-software-agtech", label: "AgTech Software", description: "Software built specifically for agricultural-sector clients (e.g. farm management, market linkage).", sortOrder: 1 },
    { slug: "technology-software-healthtech", label: "HealthTech Software", description: "Software built specifically for health-sector clients (e.g. hospital information systems, telemedicine).", sortOrder: 2 },
  ],
};

const LEVEL4_ATTACHMENTS: Record<string, SectorNode[]>[] = [
  GOVERNMENT_LEVEL4,
  HEALTHCARE_LEVEL4,
  AGRICULTURE_LEVEL4,
  TECHNOLOGY_LEVEL4,
];

interface FlatNode {
  slug: string;
  parentSlug: string | null;
  label: string;
  description: string;
  level: number;
  sortOrder: number;
  isLeaf: boolean;
}

function flatten(nodes: SectorNode[], parentSlug: string | null, level: number, out: FlatNode[]): void {
  for (const node of nodes) {
    let children = node.children ? [...node.children] : [];
    for (const attachment of LEVEL4_ATTACHMENTS) {
      const extra = attachment[node.slug];
      if (extra) children = [...children, ...extra];
    }
    out.push({
      slug: node.slug,
      parentSlug,
      label: node.label,
      description: node.description,
      level,
      sortOrder: node.sortOrder,
      isLeaf: children.length === 0,
    });
    if (children.length > 0) {
      flatten(children, node.slug, level + 1, out);
    }
  }
}

export async function seedOrganizationSectorTaxonomy(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  console.log("[SeedOrganizationSectorTaxonomy] Seeding canonical Sector -> Industry -> Sub-industry -> Specialization taxonomy...");

  const flat: FlatNode[] = [];
  flatten(TAXONOMY, null, 0, flat);

  let created = 0;
  let updated = 0;
  for (const node of flat) {
    const [existing] = await db
      .select({ id: organizationSectorTaxonomy.id })
      .from(organizationSectorTaxonomy)
      .where(eq(organizationSectorTaxonomy.slug, node.slug))
      .limit(1);

    if (!existing) {
      await db.insert(organizationSectorTaxonomy).values({
        slug: node.slug,
        parentSlug: node.parentSlug,
        label: node.label,
        description: node.description,
        level: node.level,
        jurisdiction: "KE",
        isCurated: true,
        isActive: true,
        sortOrder: node.sortOrder,
        isLeaf: node.isLeaf,
      });
      created++;
    } else {
      await db
        .update(organizationSectorTaxonomy)
        .set({
          parentSlug: node.parentSlug,
          label: node.label,
          description: node.description,
          level: node.level,
          isCurated: true,
          sortOrder: node.sortOrder,
          isLeaf: node.isLeaf,
          updatedAt: new Date(),
        })
        .where(eq(organizationSectorTaxonomy.id, existing.id));
      updated++;
    }
  }

  const byLevel = [0, 1, 2, 3].map((l) => flat.filter((n) => n.level === l).length);
  console.log(
    `[SeedOrganizationSectorTaxonomy] Done: ${created} created, ${updated} updated, ${flat.length} total nodes ` +
      `(Sector=${byLevel[0]}, Industry=${byLevel[1]}, Sub-industry=${byLevel[2]}, Specialization=${byLevel[3]}).`
  );
}
