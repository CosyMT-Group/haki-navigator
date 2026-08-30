import {
  Landmark,
  Building2,
  HeartPulse,
  GraduationCap,
  HardHat,
  Leaf,
  Factory,
  Cpu,
  Briefcase,
  ShoppingCart,
  Bed,
  Scale,
  Users,
  Truck,
  Zap,
  Home as HomeIcon,
  Radio,
  Palette,
  Globe,
  Mountain,
  Recycle,
  LucideIcon
} from "lucide-react";

export interface EcosystemSubcategory {
  id: string;
  name: string;
  description: string;
  badge?: string;
  examples: string[];
}

export interface DomainFilterField {
  id: string;
  label: string;
  type: "select" | "checkbox" | "multiselect";
  options: { label: string; value: string }[];
}

export interface EcosystemDefinition {
  id: string;
  key: string; // Used in query params (e.g. "government", "healthcare", "finance")
  name: string;
  categoryName: string; // Maps to DB business_profiles category column
  icon: LucideIcon;
  color: string;
  bgLight: string;
  badgeText: string;
  description: string;
  subcategories: EcosystemSubcategory[];
  domainFilters: DomainFilterField[];
  featuredCollections: {
    title: string;
    subcategory: string;
    count: string;
    badge: string;
  }[];
  purposeShortcuts: {
    label: string;
    subcategory: string;
    icon: LucideIcon;
  }[];
}

export const ECOSYSTEMS: EcosystemDefinition[] = [
  {
    id: "govt",
    key: "government",
    name: "Government & Public Institutions",
    categoryName: "Government & Public Administration",
    icon: Landmark,
    color: "bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100",
    bgLight: "bg-indigo-50/50 border-indigo-100",
    badgeText: "100% State Verified",
    description: "Ministries, State Departments, Parastatals, Commissions, Authorities, County Governments, Judiciary & Parliament.",
    subcategories: [
      {
        id: "executive",
        name: "Executive",
        description: "Presidency, Cabinet Secretariat & Executive Offices",
        badge: "Constitutional",
        examples: ["Executive Office of the President", "Office of the Deputy President", "Cabinet Secretariat"]
      },
      {
        id: "ministries",
        name: "Ministries",
        description: "National Government Cabinet Portfolios & Policy Ministries",
        badge: "National Policy",
        examples: ["Ministry of Health", "Ministry of Education", "Ministry of Interior & National Administration", "Ministry of Lands, Public Works & Housing", "Ministry of Roads & Transport", "Ministry of Finance & National Treasury"]
      },
      {
        id: "state_departments",
        name: "State Departments",
        description: "Principal Secretary Technical Execution Arms",
        badge: "Technical Arms",
        examples: ["State Department for Medical Services", "State Department for Basic Education", "State Department for Immigration"]
      },
      {
        id: "parastatals",
        name: "State Corporations (Parastatals)",
        description: "Public Commercial Entities, Authorities & Agencies",
        badge: "State-Owned",
        examples: ["Kenya Revenue Authority (KRA)", "National Social Security Fund (NSSF)", "Kenya Airports Authority (KAA)", "Kenya Ports Authority (KPA)", "National Construction Authority (NCA)"]
      },
      {
        id: "commissions",
        name: "Constitutional Commissions",
        description: "Independent Chapter 15 Constitutional Bodies",
        badge: "Independent",
        examples: ["Independent Electoral and Boundaries Commission (IEBC)", "Judicial Service Commission (JSC)", "Salaries and Remuneration Commission (SRC)", "Ethics and Anti-Corruption Commission (EACC)"]
      },
      {
        id: "independent_offices",
        name: "Independent Offices",
        description: "National Accountability & Oversight Offices",
        badge: "Oversight",
        examples: ["Office of the Auditor-General (OAG)", "Office of the Controller of Budget (COB)"]
      },
      {
        id: "regulators",
        name: "Regulatory Authorities",
        description: "Sector-Specific Licensing & Compliance Authorities",
        badge: "Statutory",
        examples: ["Communications Authority of Kenya (CA)", "Energy and Petroleum Regulatory Authority (EPRA)", "Central Bank of Kenya (CBK)", "Pharmacy and Poisons Board (PPB)"]
      },
      {
        id: "counties",
        name: "County Governments",
        description: "47 Devolved Regional Governments & Assembly Units",
        badge: "Devolved",
        examples: ["Nairobi City County Government", "Kiambu County Government", "Mombasa County Government", "Nakuru County Government"]
      },
      {
        id: "parliament",
        name: "Parliament",
        description: "Bicameral Legislative Houses & Committees",
        badge: "Legislative",
        examples: ["National Assembly of Kenya", "Senate of Kenya", "Parliamentary Service Commission (PSC)"]
      },
      {
        id: "judiciary",
        name: "Judiciary",
        description: "Courts of Law, Tribunals & Judicial Officers",
        badge: "Judicial",
        examples: ["Supreme Court of Kenya", "Court of Appeal", "High Court of Kenya", "Environment and Land Court", "Employment and Labour Relations Court"]
      },
      {
        id: "security",
        name: "Security Agencies",
        description: "National Defense, Policing & Intelligence Services",
        badge: "National Security",
        examples: ["National Police Service (NPS)", "Directorate of Criminal Investigations (DCI)", "National Intelligence Service (NIS)", "Kenya Defence Forces (KDF)"]
      },
      {
        id: "diplomatic",
        name: "Diplomatic Missions",
        description: "High Commissions, Embassies & Diplomatic Consulates",
        badge: "Foreign Affairs",
        examples: ["Ministry of Foreign Affairs Protocol", "Kenya High Commissions", "Kenya Embassies Abroad"]
      }
    ],
    domainFilters: [
      {
        id: "govtType",
        label: "Government Governance Arm",
        type: "select",
        options: [
          { label: "All Arms", value: "All" },
          { label: "National Ministry", value: "National Ministry" },
          { label: "State Department", value: "State Department" },
          { label: "State Corporation (Parastatal)", value: "State Corporation" },
          { label: "Constitutional Commission", value: "Constitutional Commission" },
          { label: "County Government", value: "County Government" },
          { label: "Regulatory Authority", value: "Regulatory Authority" }
        ]
      },
      {
        id: "digitalServices",
        label: "Digital Service Integration",
        type: "select",
        options: [
          { label: "All Portals", value: "All" },
          { label: "eCitizen Integrated", value: "eCitizen Integrated" },
          { label: "Direct Portal Available", value: "Direct Portal Available" },
          { label: "Physical Counter Only", value: "Physical Counter Only" }
        ]
      },
      {
        id: "publicParticipation",
        label: "Public Participation Status",
        type: "checkbox",
        options: [
          { label: "Open Consultations Active", value: "consultations_open" },
          { label: "Citizen Service Charter Published", value: "charter_published" },
          { label: "Annual Performance Reports Public", value: "reports_public" }
        ]
      },
      {
        id: "mandate",
        label: "Primary Function",
        type: "select",
        options: [
          { label: "All Functions", value: "All" },
          { label: "Policy Formulation", value: "Policy Formulation" },
          { label: "Service Delivery & Licensing", value: "Service Delivery" },
          { label: "Enforcement & Regulation", value: "Enforcement" },
          { label: "Adjudication & Oversight", value: "Oversight" }
        ]
      }
    ],
    featuredCollections: [
      { title: "National Ministries", subcategory: "Ministries", count: "22 Portfolios", badge: "Cabinet Office" },
      { title: "County Governments", subcategory: "County Governments", count: "47 Regional Administrations", badge: "Devolved Units" },
      { title: "State Corporations & Parastatals", subcategory: "State Corporations (Parastatals)", count: "240 Entities", badge: "Commercial & Statutory" },
      { title: "Regulatory Authorities", subcategory: "Regulatory Authorities", count: "65 Regulators", badge: "Licensing Boards" }
    ],
    purposeShortcuts: [
      { label: "Find a Ministry", subcategory: "Ministries", icon: Landmark },
      { label: "Find a County Office", subcategory: "County Governments", icon: Landmark },
      { label: "Find a Regulatory Authority", subcategory: "Regulatory Authorities", icon: Scale },
      { label: "Find a Parastatal", subcategory: "State Corporations (Parastatals)", icon: Building2 }
    ]
  },
  {
    id: "health",
    key: "healthcare",
    name: "Healthcare",
    categoryName: "Healthcare & Social Services",
    icon: HeartPulse,
    color: "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100",
    bgLight: "bg-rose-50/50 border-rose-100",
    badgeText: "96% KMPDC Registered",
    description: "Hospitals, Clinics, Pharmacies, Medical Laboratories, Diagnostic Imaging & Specialist Centres.",
    subcategories: [
      {
        id: "hospitals",
        name: "Hospitals",
        description: "Level 4 to Level 6 Referral Hospitals & Medical Centres",
        badge: "KMPDC Licensed",
        examples: ["AAR Hospital", "Aga Khan University Hospital", "Kenyatta National Hospital", "Nairobi Hospital", "MP Shah Hospital", "Gertrude's Children's Hospital", "Mater Hospital"]
      },
      {
        id: "clinics",
        name: "Clinics",
        description: "Level 2-3 Primary Outpatient Clinics & Health Centres",
        badge: "Outpatient",
        examples: ["Bliss Healthcare", "Equity Afia Clinics", "Meridian Medical Centre", "AAR Healthcare Outpatient"]
      },
      {
        id: "pharmacies",
        name: "Pharmacies",
        description: "Licensed Community & Retail Chemist Pharmacies",
        badge: "PPB Registered",
        examples: ["Goodlife Pharmacy", "Haltons Pharmacy", "Mimosa Pharmacy", "Portal Pharmacy"]
      },
      {
        id: "labs",
        name: "Medical Laboratories",
        description: "Clinical Pathology & Diagnostic Testing Labs",
        badge: "KMLTTB Certified",
        examples: ["PathCare Kenya", "Lancet Kenya (Cerba Lancet)", "Nairobi X-Ray & Diagnostic Labs"]
      },
      {
        id: "imaging",
        name: "Imaging Centres",
        description: "MRI, CT-Scan, Ultrasound & X-Ray Radiography",
        badge: "Radiology",
        examples: ["Plaza Imaging & Diagnostic Centre", "Metropolitan Diagnostic Imaging", "ScanLab Kenya"]
      },
      {
        id: "specialists",
        name: "Specialist Centres",
        description: "Oncology, Dialysis, Dental, Eye & Cardiac Care",
        badge: "Specialized",
        examples: ["Texas Cancer Centre", "Faraja Cancer Support", "Nairobi Eye Specialist Centre"]
      },
      {
        id: "ambulance",
        name: "Ambulance Services",
        description: "Emergency Medical Responders & Air Ambulance Evacuation",
        badge: "24/7 Emergency",
        examples: ["E-Plus Emergency Medical Services", "St. John Ambulance Kenya", "AMREF Flying Doctors"]
      },
      {
        id: "health_insurers",
        name: "Health Insurance Providers",
        description: "Public SHA/NHIF & Private Health Insurance Underwriters",
        badge: "SHA / IRA",
        examples: ["Social Health Authority (SHA/NHIF)", "Jubilee Health Insurance", "APA Health", "CIC Health"]
      }
    ],
    domainFilters: [
      {
        id: "facilityOwnership",
        label: "Ownership & Administration",
        type: "select",
        options: [
          { label: "All Ownership Types", value: "All" },
          { label: "Public Government Facility", value: "Public" },
          { label: "Private Commercial Facility", value: "Private" },
          { label: "Faith-Based Organization (FBO)", value: "Faith-Based" },
          { label: "NGO / Non-Profit", value: "NGO" }
        ]
      },
      {
        id: "facilityLevel",
        label: "KMPDC Facility Level",
        type: "select",
        options: [
          { label: "All Facility Levels", value: "All" },
          { label: "Level 6 — National Referral Hospital", value: "Level 6" },
          { label: "Level 5 — County Referral Hospital", value: "Level 5" },
          { label: "Level 4 — Primary Hospital", value: "Level 4" },
          { label: "Level 3 — Health Centre", value: "Level 3" },
          { label: "Level 2 — Dispensary / Clinic", value: "Level 2" }
        ]
      },
      {
        id: "insuranceAcceptance",
        label: "Insurance Accreditation",
        type: "select",
        options: [
          { label: "All Insurance Plans", value: "All" },
          { label: "NHIF / SHIF Accepted", value: "NHIF Accepted" },
          { label: "Private Insurance Approved", value: "Private Cover" },
          { label: "Cash & Mobile Money Only", value: "Cash Only" }
        ]
      },
      {
        id: "specializedCapabilities",
        label: "Clinical Capabilities",
        type: "checkbox",
        options: [
          { label: "24/7 Emergency Care", value: "emergency_247" },
          { label: "ICU & HDU Beds Available", value: "icu_hdu" },
          { label: "Maternity & Pediatrics Unit", value: "maternity" },
          { label: "Oncology & Dialysis", value: "oncology_dialysis" },
          { label: "In-House Ambulance", value: "ambulance" }
        ]
      }
    ],
    featuredCollections: [
      { title: "National Referral Hospitals", subcategory: "Hospitals", count: "18 Level 6 Hospitals", badge: "KMPDC Level 6" },
      { title: "24-Hour Emergency Centres", subcategory: "Hospitals", count: "140 Facilities", badge: "24/7 Emergency" },
      { title: "Accredited Diagnostic Labs", subcategory: "Medical Laboratories", count: "120 Labs", badge: "KMLTTB Certified" },
      { title: "NHIF / SHIF Hospitals", subcategory: "Hospitals", count: "850 Accredited", badge: "SHIF Synced" }
    ],
    purposeShortcuts: [
      { label: "Find a Hospital", subcategory: "Hospitals", icon: HeartPulse },
      { label: "Find a Pharmacy", subcategory: "Pharmacies", icon: HeartPulse },
      { label: "Find a Lab", subcategory: "Medical Laboratories", icon: HeartPulse },
      { label: "Find an Ambulance", subcategory: "Ambulance Services", icon: HeartPulse }
    ]
  },
  {
    id: "fin",
    key: "finance",
    name: "Financial Services",
    categoryName: "Financial Services",
    icon: Building2,
    color: "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100",
    bgLight: "bg-emerald-50/50 border-emerald-100",
    badgeText: "98% CBK Licensed",
    description: "Commercial Banks, SACCOs, Insurers, Microfinance Institutions, FinTechs & Investment Firms.",
    subcategories: [
      {
        id: "commercial_banks",
        name: "Commercial Banks",
        description: "Tier 1-3 Commercial Banking Institutions",
        badge: "CBK Licensed",
        examples: ["KCB Bank Kenya", "Equity Bank Kenya", "Co-operative Bank of Kenya", "NCBA Bank", "Absa Bank Kenya", "Standard Chartered Bank"]
      },
      {
        id: "saccos",
        name: "SACCOs",
        description: "Deposit-Taking Savings & Credit Cooperatives",
        badge: "SASRA Regulated",
        examples: ["Stima SACCO", "Mwalimu National SACCO", "Harambee SACCO", "Kenya Police SACCO", "Unaitas SACCO"]
      },
      {
        id: "insurance",
        name: "Insurance Companies",
        description: "Life, General & Reinsurance Underwriters",
        badge: "IRA Licensed",
        examples: ["Jubilee Insurance", "Britam Kenya", "CIC Insurance Group", "APA Insurance", "UAP Old Mutual"]
      },
      {
        id: "investments",
        name: "Investment Firms",
        description: "Fund Managers, Stockbrokers & Private Equity",
        badge: "CMA Regulated",
        examples: ["Cytonn Investments", "Genghis Capital", "Nabo Capital", "Standard Investment Bank"]
      },
      {
        id: "microfinance",
        name: "Microfinance Institutions",
        description: "Deposit-Taking & Credit Microfinance Banks",
        badge: "CBK Regulated",
        examples: ["Kenya Women Microfinance Bank (KWFT)", "Faulu Microfinance Bank", "Rafiki Microfinance Bank"]
      },
      {
        id: "fintech",
        name: "FinTech",
        description: "Mobile Money, Digital Lenders, Payment Gateways",
        badge: "ODPC & CBK",
        examples: ["M-PESA (Safaricom)", "Flutterwave Kenya", "Cellulant", "Tala Kenya", "Branch International", "Chipper Cash"]
      }
    ],
    domainFilters: [
      {
        id: "bankTier",
        label: "Institution Licensing Category",
        type: "select",
        options: [
          { label: "All Licensing Categories", value: "All" },
          { label: "Tier 1 Commercial Bank", value: "Tier 1 Bank" },
          { label: "Tier 2 Commercial Bank", value: "Tier 2 Bank" },
          { label: "SASRA Regulated Deposit SACCO", value: "Deposit SACCO" },
          { label: "CBK Regulated FinTech / PSP", value: "CBK FinTech" },
          { label: "IRA Licensed Insurer", value: "IRA Insurer" }
        ]
      },
      {
        id: "bankingServices",
        label: "Specialized Financial Services",
        type: "checkbox",
        options: [
          { label: "SWIFT & Foreign Exchange", value: "swift_fx" },
          { label: "SME & Commercial Loans", value: "sme_loans" },
          { label: "Islamic Banking (Halal)", value: "islamic_banking" },
          { label: "Mobile Banking (*247# / App)", value: "mobile_app" },
          { label: "Agent Banking Network", value: "agent_network" }
        ]
      },
      {
        id: "coverageType",
        label: "Branch Network Presence",
        type: "select",
        options: [
          { label: "All Network Sizes", value: "All" },
          { label: "Nationwide (100+ Branches)", value: "Nationwide" },
          { label: "Regional County Hubs", value: "Regional" },
          { label: "100% Digital / Mobile Only", value: "Digital Only" }
        ]
      }
    ],
    featuredCollections: [
      { title: "Kenya's Largest Banks", subcategory: "Commercial Banks", count: "42 Licensed Banks", badge: "CBK Approved" },
      { title: "Top Regulated SACCOs", subcategory: "SACCOs", count: "185 SACCOs", badge: "SASRA Regulated" },
      { title: "Licensed Insurance Companies", subcategory: "Insurance Companies", count: "55 Insurers", badge: "IRA Regulated" },
      { title: "CBK Licensed FinTechs", subcategory: "FinTech", count: "210 Platforms", badge: "Digital Payments" }
    ],
    purposeShortcuts: [
      { label: "Find a Bank", subcategory: "Commercial Banks", icon: Building2 },
      { label: "Find a SACCO", subcategory: "SACCOs", icon: Building2 },
      { label: "Find an Insurer", subcategory: "Insurance Companies", icon: Building2 },
      { label: "Find a FinTech", subcategory: "FinTech", icon: Building2 }
    ]
  },
  {
    id: "edu",
    key: "education",
    name: "Education & Research",
    categoryName: "Education & Training",
    icon: GraduationCap,
    color: "bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100",
    bgLight: "bg-amber-50/50 border-amber-100",
    badgeText: "95% CUE Accredited",
    description: "Universities, TVETs, Secondary Schools, Research Institutes & Examination Councils.",
    subcategories: [
      {
        id: "universities",
        name: "Universities",
        description: "Public Chartered & Private Accredited Universities",
        badge: "CUE Accredited",
        examples: ["University of Nairobi", "Kenyatta University", "Strathmore University", "JKUAT", "USIU Africa", "Moi University"]
      },
      {
        id: "tvets",
        name: "TVET Institutes",
        description: "Technical Polytechnics & Vocational Training Colleges",
        badge: "TVETA Licensed",
        examples: ["Kenya Technical Trainers College (KTTC)", "Nairobi Technical Training Institute", "Kabete National Polytechnic"]
      },
      {
        id: "secondary",
        name: "Secondary Schools",
        description: "National, Extra-County & Private Senior Schools",
        badge: "Ministry Approved",
        examples: ["Alliance High School", "Kenya High School", "Starehe Boys' Centre", "Pangani Girls"]
      },
      {
        id: "research",
        name: "Research Institutes",
        description: "National Scientific, Medical & Agricultural Research",
        badge: "NACOSTI Registered",
        examples: ["KEMRI (Medical Research)", "KALRO (Agricultural Research)", "KEFRI (Forestry)"]
      }
    ],
    domainFilters: [
      {
        id: "accreditationStatus",
        label: "Accreditation Authority",
        type: "select",
        options: [
          { label: "All Regulators", value: "All" },
          { label: "CUE Accredited University", value: "CUE" },
          { label: "TVETA Registered Institute", value: "TVETA" },
          { label: "Ministry of Education Registered", value: "MOE" }
        ]
      }
    ],
    featuredCollections: [
      { title: "Public Universities", subcategory: "Universities", count: "35 Universities", badge: "CUE Chartered" },
      { title: "National TVET Polytechnics", subcategory: "TVET Institutes", count: "24 National Hubs", badge: "TVETA Certified" }
    ],
    purposeShortcuts: [
      { label: "Find a University", subcategory: "Universities", icon: GraduationCap },
      { label: "Find a TVET", subcategory: "TVET Institutes", icon: GraduationCap }
    ]
  },
  {
    id: "construct",
    key: "construction",
    name: "Construction & Infrastructure",
    categoryName: "Construction & Built Environment",
    icon: HardHat,
    color: "bg-orange-50 text-orange-600 border-orange-100 hover:bg-orange-100",
    bgLight: "bg-orange-50/50 border-orange-100",
    badgeText: "92% NCA Registered",
    description: "Civil Contractors, Architects, Engineers, Building Suppliers & Developers.",
    subcategories: [
      {
        id: "civil_contractors",
        name: "Civil & Roads Contractors",
        description: "Roads, Bridges, Dams & Heavy Infrastructure Builders",
        badge: "NCA 1-3",
        examples: ["China Road and Bridge Corporation (CRBC)", "Seyani Brothers", "Intech Construction"]
      },
      {
        id: "building_contractors",
        name: "Building Contractors",
        description: "Commercial & Residential Building Construction",
        badge: "NCA Registered",
        examples: ["Laxmanbhai Construction", "Epco Builders", "Hayer One"]
      },
      {
        id: "architects",
        name: "Architectural & Engineering Firms",
        description: "BORAQS Registered Architects & EBK Professional Engineers",
        badge: "BORAQS / EBK",
        examples: ["Symbion Kenya", "Beglin Woods Architects", "Howard Humphreys Kenya"]
      },
      {
        id: "building_materials",
        name: "Building Material Suppliers",
        description: "Cement, Steel, Paints, Hardware & Equipment Fleet",
        badge: "KEBS Quality",
        examples: ["Bamburi Cement", "Devki Steel Mills", "Crown Paints Kenya", "Tononoka Steel"]
      }
    ],
    domainFilters: [
      {
        id: "ncaCategory",
        label: "NCA Contractor Grade",
        type: "select",
        options: [
          { label: "All NCA Grades", value: "All" },
          { label: "NCA 1 (Unlimited Contract Value)", value: "NCA 1" },
          { label: "NCA 2–3 (Large Infrastructure)", value: "NCA 2-3" },
          { label: "NCA 4–6 (Medium Construction)", value: "NCA 4-6" }
        ]
      }
    ],
    featuredCollections: [
      { title: "NCA 1 Major Contractors", subcategory: "Civil & Roads Contractors", count: "120 Firms", badge: "NCA 1 Certified" },
      { title: "ISO Certified Material Plants", subcategory: "Building Material Suppliers", count: "85 Plants", badge: "KEBS Mark" }
    ],
    purposeShortcuts: [
      { label: "Find a Contractor", subcategory: "Civil & Roads Contractors", icon: HardHat },
      { label: "Find a Material Supplier", subcategory: "Building Material Suppliers", icon: HardHat }
    ]
  },
  {
    id: "agri",
    key: "agriculture",
    name: "Agriculture & Food Systems",
    categoryName: "Agriculture, Food & Natural Resources",
    icon: Leaf,
    color: "bg-green-50 text-green-600 border-green-100 hover:bg-green-100",
    bgLight: "bg-green-50/50 border-green-100",
    badgeText: "89% AFA Synced",
    description: "Agricultural Cooperatives, Seed & Fertilizer Suppliers, AgriTech & Exporters.",
    subcategories: [
      {
        id: "agri_coops",
        name: "Agricultural Cooperatives",
        description: "Dairy, Coffee, Tea & Produce Farmers Cooperatives",
        badge: "Cooperative Board",
        examples: ["Kenya Planters Co-operative Union (KPCU)", "New KCC", "Githunguri Dairy Farmers"]
      },
      {
        id: "agritech",
        name: "AgriTech & Inputs",
        description: "Digital Farm Management, Seeds, Fertilizers & Solar Irrigation",
        badge: "Tech & Inputs",
        examples: ["Apollo Agriculture", "Twiga Foods", "Digifarm", "SunCulture Irrigation"]
      },
      {
        id: "exporters",
        name: "Produce Exporters",
        description: "Horticulture, Tea, Coffee & Avocado Licensed Exporters",
        badge: "AFA Licensed",
        examples: ["Kakuzi PLC", "Sasini PLC", "Vegpro Kenya", "AAA Growers"]
      }
    ],
    domainFilters: [
      {
        id: "exportStatus",
        label: "Export Licensing",
        type: "select",
        options: [
          { label: "All Farmers & Suppliers", value: "All" },
          { label: "AFA Export Licensed", value: "AFA Licensed" },
          { label: "GlobalGAP Certified", value: "GlobalGAP" }
        ]
      }
    ],
    featuredCollections: [
      { title: "Licensed Produce Exporters", subcategory: "Produce Exporters", count: "1,100 Exporters", badge: "AFA Approved" }
    ],
    purposeShortcuts: [
      { label: "Find an AgriTech", subcategory: "AgriTech & Inputs", icon: Leaf }
    ]
  },
  {
    id: "mfg",
    key: "manufacturing",
    name: "Manufacturing & Industry",
    categoryName: "Manufacturing & Industrial",
    icon: Factory,
    color: "bg-sky-50 text-sky-600 border-sky-100 hover:bg-sky-100",
    bgLight: "bg-sky-50/50 border-sky-100",
    badgeText: "94% KEBS Certified",
    description: "Food Processing, Chemicals, Pharmaceuticals, Metals, Packaging & Textiles.",
    subcategories: [
      {
        id: "food_mfg",
        name: "Food & Beverage Manufacturers",
        description: "Dairy, Grain Milling, Beverages & Edible Oils Processing Plants",
        badge: "KEBS Quality",
        examples: ["East African Breweries (EABL)", "Bidco Africa", "Brookside Dairy", "Unga Group"]
      },
      {
        id: "pharma_mfg",
        name: "Chemical & Pharmaceutical Plants",
        description: "Human Medicines, Agrochemicals & Industrial Chemicals",
        badge: "PPB & KEBS",
        examples: ["Dawa Limited", "Cosmos Limited", "Twiga Chemical Industries"]
      },
      {
        id: "metal_mfg",
        name: "Metal & Industrial Fabricators",
        description: "Steel Roofing, Rebars, Structural Steel & Machinery",
        badge: "ISO Certified",
        examples: ["Mabati Rolling Mills (MRM)", "Devki Steel", "Tononoka Steel"]
      }
    ],
    domainFilters: [
      {
        id: "kebsMark",
        label: "Quality Standard",
        type: "select",
        options: [
          { label: "All Manufacturers", value: "All" },
          { label: "KEBS Diamond Mark of Quality", value: "KEBS Diamond" },
          { label: "ISO 9001 / 14001 Certified", value: "ISO Certified" }
        ]
      }
    ],
    featuredCollections: [
      { title: "ISO Certified Manufacturers", subcategory: "Food & Beverage Manufacturers", count: "120 Plants", badge: "ISO Compliant" }
    ],
    purposeShortcuts: [
      { label: "Find a Manufacturer", subcategory: "Food & Beverage Manufacturers", icon: Factory }
    ]
  },
  {
    id: "tech",
    key: "technology",
    name: "Technology & Innovation",
    categoryName: "Technology & Digital",
    icon: Cpu,
    color: "bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-100",
    bgLight: "bg-purple-50/50 border-purple-100",
    badgeText: "91% ODPC Compliant",
    description: "Software, Cloud Computing, Telecoms, AI Startups & Tech Infrastructure.",
    subcategories: [
      {
        id: "telecoms",
        name: "Telecommunications",
        description: "Mobile Network Operators, Fiber ISPs & Data Carriers",
        badge: "CA Licensed",
        examples: ["Safaricom PLC", "Airtel Kenya", "Telkom Kenya", "Jamii Telecommunications (Faiba)"]
      },
      {
        id: "software",
        name: "Software & AI Firms",
        description: "Enterprise Software, Mobile Apps & AI Platforms",
        badge: "ODPC Compliant",
        examples: ["Craft Silicon", "Angani Cloud", "Ona Kenya", "Moringa Tech"]
      },
      {
        id: "data_centers",
        name: "Cloud & Data Centers",
        description: "Tier III Data Centers, Managed Cloud & Cybersecurity",
        badge: "ISO 27001",
        examples: ["Liquid Intelligent Technologies", "Africa Data Centres", "iColo Data Centers"]
      }
    ],
    domainFilters: [],
    featuredCollections: [
      { title: "CA Licensed Telecoms", subcategory: "Telecommunications", count: "45 Operators", badge: "CA Approved" }
    ],
    purposeShortcuts: [
      { label: "Find a Tech Provider", subcategory: "Software & AI Firms", icon: Cpu }
    ]
  },
  {
    id: "legal",
    key: "legal",
    name: "Legal Services",
    categoryName: "Legal, Professional & Business Services",
    icon: Scale,
    color: "bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100",
    bgLight: "bg-blue-50/50 border-blue-100",
    badgeText: "99% LSK Active Roll",
    description: "Advocates, Law Firms, Public Notaries, Legal Aid & Arbitration Centers.",
    subcategories: [
      {
        id: "law_firms",
        name: "Law Firms",
        description: "Corporate, Commercial, Civil & Criminal Law Practice",
        badge: "LSK Registered",
        examples: ["Anjarwalla & Khanna (ALN)", "Kaplan & Stratton Advocates", "Hamilton Harrison & Mathews (Dentons)"]
      },
      {
        id: "arbitration",
        name: "Arbitration & ADR Centers",
        description: "Commercial Mediation & Dispute Resolution Hubs",
        badge: "NCIA Certified",
        examples: ["Nairobi Centre for International Arbitration (NCIA)", "Chartered Institute of Arbitrators Kenya"]
      },
      {
        id: "legal_aid",
        name: "Legal Aid Organizations",
        description: "Pro Bono & Community Legal Defense",
        badge: "Pro Bono",
        examples: ["Kituo Cha Sheria", "FIDA Kenya", "Legal Resources Centre"]
      }
    ],
    domainFilters: [
      {
        id: "lskStatus",
        label: "LSK Membership Roll",
        type: "select",
        options: [
          { label: "All Law Practice", value: "All" },
          { label: "LSK Active Practicing Roll", value: "LSK Active" },
          { label: "Senior Counsel Led Firm", value: "Senior Counsel" }
        ]
      }
    ],
    featuredCollections: [
      { title: "Top Corporate Law Firms", subcategory: "Law Firms", count: "120 Firms", badge: "LSK Certified" }
    ],
    purposeShortcuts: [
      { label: "Find a Law Firm", subcategory: "Law Firms", icon: Scale }
    ]
  },
  {
    id: "mining",
    key: "mining",
    name: "Natural Resources & Mining",
    categoryName: "Manufacturing & Industrial",
    icon: Mountain,
    color: "bg-stone-50 text-stone-600 border-stone-100 hover:bg-stone-100",
    bgLight: "bg-stone-50/50 border-stone-100",
    badgeText: "Ministry of Mining Regulated",
    description: "Mineral Extraction, Quarrying, Processing & Exploration Companies.",
    subcategories: [
      {
        id: "mineral_extraction",
        name: "Mineral Extraction",
        description: "Metallic & Non-Metallic Mineral Mining Operations",
        badge: "Mining License",
        examples: ["Base Titanium Limited", "Kenya Fluorspar Company Limited", "Cortec Mining Kenya"]
      },
      {
        id: "quarrying",
        name: "Quarrying & Aggregates",
        description: "Stone, Sand & Construction Aggregate Quarries",
        badge: "NEMA Permitted",
        examples: []
      },
      {
        id: "salt_mining",
        name: "Salt & Industrial Minerals",
        description: "Salt Extraction & Industrial Mineral Processing",
        badge: "Mining License",
        examples: ["Krystalline Salt Limited (Kensalt)"]
      },
      {
        id: "oil_gas_exploration",
        name: "Oil & Gas Exploration",
        description: "Petroleum Exploration & Production Operators",
        badge: "Ministry of Petroleum",
        examples: ["Tullow Oil Kenya"]
      }
    ],
    domainFilters: [
      {
        id: "miningPermit",
        label: "Mining Licensing Category",
        type: "select",
        options: [
          { label: "All Licensing Categories", value: "All" },
          { label: "Prospecting License", value: "Prospecting" },
          { label: "Mining License", value: "Mining License" },
          { label: "Exploration License", value: "Exploration" }
        ]
      },
      {
        id: "mineralType",
        label: "Mineral / Resource Type",
        type: "select",
        options: [
          { label: "All Resource Types", value: "All" },
          { label: "Metallic Minerals", value: "Metallic" },
          { label: "Industrial Minerals & Salt", value: "Industrial Minerals" },
          { label: "Construction Aggregates", value: "Aggregates" },
          { label: "Oil & Gas", value: "Oil & Gas" }
        ]
      }
    ],
    featuredCollections: [
      { title: "Licensed Mineral Extraction Operators", subcategory: "Mineral Extraction", count: "Active Operators", badge: "Mining License" }
    ],
    purposeShortcuts: [
      { label: "Find a Mining Operator", subcategory: "Mineral Extraction", icon: Mountain },
      { label: "Find a Quarry", subcategory: "Quarrying & Aggregates", icon: Mountain }
    ]
  },
  {
    id: "environment",
    key: "environment",
    name: "Environment & Waste Management",
    categoryName: "Manufacturing & Industrial",
    icon: Recycle,
    color: "bg-lime-50 text-lime-600 border-lime-100 hover:bg-lime-100",
    bgLight: "bg-lime-50/50 border-lime-100",
    badgeText: "NEMA Licensed",
    description: "Waste Collection, Recycling, Sanitation & Environmental Services.",
    subcategories: [
      {
        id: "waste_management",
        name: "Waste Management",
        description: "Waste Collection, Sorting & Disposal Services",
        badge: "NEMA Licensed",
        examples: ["Mr. Green Africa", "Taka Taka Solutions"]
      },
      {
        id: "recycling",
        name: "Recycling & Sanitation",
        description: "Recycling Plants & Sanitation Service Providers",
        badge: "NEMA Licensed",
        examples: ["Sanergy (Fresh Life)"]
      },
      {
        id: "ewaste",
        name: "E-Waste Management",
        description: "Electronic & Electrical Waste Collection and Recycling",
        badge: "NEMA Licensed",
        examples: ["WEEE Centre"]
      },
      {
        id: "waste_to_value",
        name: "Waste-to-Value & Sanitation Innovation",
        description: "Waste-to-Energy, Waste-to-Fuel & Sanitation Innovation Services",
        badge: "Environmental Innovation",
        examples: ["Sanivation"]
      }
    ],
    domainFilters: [
      {
        id: "wasteService",
        label: "Service Type",
        type: "select",
        options: [
          { label: "All Services", value: "All" },
          { label: "Collection & Disposal", value: "Collection" },
          { label: "Recycling", value: "Recycling" },
          { label: "Sanitation", value: "Sanitation" },
          { label: "E-Waste", value: "E-Waste" },
          { label: "Waste-to-Value", value: "Waste-to-Value" }
        ]
      },
      {
        id: "coverageArea",
        label: "Service Coverage",
        type: "select",
        options: [
          { label: "All Coverage Areas", value: "All" },
          { label: "Nairobi & Metro Area", value: "Nairobi Metro" },
          { label: "County-Wide", value: "County-Wide" },
          { label: "Nationwide", value: "Nationwide" }
        ]
      }
    ],
    featuredCollections: [
      { title: "NEMA Licensed Recycling Operators", subcategory: "Recycling & Sanitation", count: "Active Operators", badge: "NEMA Licensed" }
    ],
    purposeShortcuts: [
      { label: "Find a Waste Service", subcategory: "Waste Management", icon: Recycle },
      { label: "Find a Recycler", subcategory: "Recycling & Sanitation", icon: Recycle }
    ]
  },
  {
    id: "ngo",
    key: "ngos",
    name: "NGOs & Development Partners",
    categoryName: "Non-Governmental, Civil Society & Development",
    icon: Users,
    color: "bg-cyan-50 text-cyan-600 border-cyan-100 hover:bg-cyan-100",
    bgLight: "bg-cyan-50/50 border-cyan-100",
    badgeText: "95% Board Registered",
    description: "International NGOs, Foundations, CBOs & Humanitarian Agencies.",
    subcategories: [
      {
        id: "intl_ngos",
        name: "International NGOs",
        description: "Global Humanitarian, Relief & Development Organizations",
        badge: "Board Registered",
        examples: ["World Vision Kenya", "Red Cross Society Kenya", "AMREF Health Africa", "Oxfam Kenya"]
      },
      {
        id: "foundations",
        name: "Foundations & Trusts",
        description: "Corporate & Philanthropic Grant-Making Foundations",
        badge: "Philanthropic",
        examples: ["Safaricom Foundation", "Chandaria Foundation", "MasterCard Foundation Kenya"]
      }
    ],
    domainFilters: [],
    // The "1,200 Entities" figure this used to carry was a fabricated,
    // hardcoded claim -- the real NGOs category has 62 organizations,
    // confirmed live. Removed rather than corrected to a number that will
    // itself go stale; the real, live count is already shown on the
    // Explore page via getSectorTaxonomy.
    featuredCollections: [],
    purposeShortcuts: [
      { label: "Find an NGO", subcategory: "International NGOs", icon: Users }
    ]
  },
  // These two ecosystems were missing entirely -- the home directory grid
  // had "Hospitality" and "Retail" tiles whose keys ("hospitality",
  // "retail") matched no entry here, so getEcosystem() silently fell back
  // to Government's data for both (confirmed live: getEcosystem(undefined)
  // returns null, and BusinessDirectoryExplore.tsx's `getEcosystem(ecoParam)
  // || getEcosystem("government")` masked that with the wrong sector's
  // content instead of an honest empty/not-found state). Real data exists
  // for both under different category names than the tile labels assumed:
  // hospitality-type businesses (hotels, restaurants, tour operators) are
  // filed under "Tourism" (80 real organizations, confirmed live -- no
  // "Hospitality" category exists at all), and retail businesses under
  // "Consumer & Retail" (134 real organizations, confirmed live).
  // Subcategory examples are deliberately left empty rather than invented --
  // unlike some existing entries above, no specific real companies in
  // these sectors were independently verified here.
  {
    id: "tourism",
    key: "hospitality",
    name: "Tourism & Hospitality",
    categoryName: "Other Commercial & Consumer Services",
    icon: Bed,
    color: "bg-cyan-50 text-cyan-600 border-cyan-100 hover:bg-cyan-100",
    bgLight: "bg-cyan-50/50 border-cyan-100",
    badgeText: "Tourism Regulatory Authority",
    description: "Hotels, Accommodation, Tour Operators, Travel Agencies & Hospitality Services.",
    subcategories: [
      { id: "hotels_accommodation", name: "Hotels & Accommodation", description: "Hotels, Lodges, Resorts & Guest Houses", examples: [] },
      { id: "tour_operators", name: "Tour Operators & Travel Agencies", description: "Safari Operators, Travel Agencies & Booking Services", examples: [] },
      { id: "restaurants_catering", name: "Restaurants & Catering", description: "Restaurants, Catering Services & Food & Beverage Establishments", examples: [] },
    ],
    domainFilters: [],
    featuredCollections: [],
    purposeShortcuts: [
      { label: "Find Accommodation", subcategory: "Hotels & Accommodation", icon: Bed },
      { label: "Find a Tour Operator", subcategory: "Tour Operators & Travel Agencies", icon: Globe },
    ]
  },
  {
    id: "retail",
    key: "retail",
    name: "Consumer & Retail",
    categoryName: "Other Commercial & Consumer Services",
    icon: ShoppingCart,
    color: "bg-teal-50 text-teal-600 border-teal-100 hover:bg-teal-100",
    bgLight: "bg-teal-50/50 border-teal-100",
    badgeText: "Consumer & Retail",
    description: "Supermarkets, Fashion, Electronics, Pharmacies & General Merchandise Retailers.",
    subcategories: [
      { id: "supermarkets_grocery", name: "Supermarkets & Grocery", description: "Supermarkets, Grocery Stores & Daily Essentials Retailers", examples: [] },
      { id: "fashion_apparel", name: "Fashion & Apparel", description: "Clothing, Footwear & Fashion Accessory Retailers", examples: [] },
      { id: "electronics_appliances", name: "Electronics & Appliances", description: "Consumer Electronics, Appliances & Technology Retailers", examples: [] },
      { id: "general_merchandise", name: "General Merchandise", description: "General Stores, Pharmacies & Other Retail Outlets", examples: [] },
    ],
    domainFilters: [],
    featuredCollections: [],
    purposeShortcuts: [
      { label: "Find a Retailer", subcategory: "General Merchandise", icon: ShoppingCart },
    ]
  },
  {
    id: "transport",
    key: "transport",
    name: "Transport, Logistics & Mobility",
    categoryName: "Transport, Logistics & Mobility",
    icon: Truck,
    color: "bg-lime-50 text-lime-600 border-lime-100 hover:bg-lime-100",
    bgLight: "bg-lime-50/50 border-lime-100",
    badgeText: "Transport & Logistics",
    description: "Transport companies, logistics and freight operators, courier services, airlines, ports, warehousing, public transport, and mobility companies.",
    // Kept intentionally sparse -- no organizations are classified under this
    // sector yet (a real, honest gap, not a placeholder to hide), so this
    // avoids the same "hand-authored content nobody's data ever matched"
    // problem this file's other sectors were fixed for elsewhere in the app.
    subcategories: [
      { id: "freight_logistics", name: "Freight & Logistics", description: "Freight forwarding, logistics, and warehousing operators", examples: [] },
      { id: "courier_delivery", name: "Courier & Delivery", description: "Courier, parcel, and last-mile delivery companies", examples: [] },
      { id: "public_transport", name: "Public & Passenger Transport", description: "Bus, matatu, rail, and other public transport operators", examples: [] },
      { id: "aviation_maritime", name: "Aviation, Maritime & Ports", description: "Airlines, shipping lines, and port operators", examples: [] },
    ],
    domainFilters: [],
    featuredCollections: [],
    purposeShortcuts: [
      { label: "Find a Logistics Provider", subcategory: "Freight & Logistics", icon: Truck },
    ]
  }
];

/**
 * Normalizes input key/slug to match ecosystem key
 */
export function normalizeEcosystemKey(keyOrCategory?: string): string | null {
  if (!keyOrCategory || keyOrCategory === "All") return null;
  const q = keyOrCategory.toLowerCase().trim();

  if (q.includes("govt") || q.includes("government")) return "government";
  if (q.includes("health") || q.includes("hospital") || q.includes("clinic") || q.includes("pharmacy")) return "healthcare";
  if (q.includes("finan") || q.includes("bank") || q.includes("sacco") || q.includes("insur")) return "finance";
  if (q.includes("edu") || q.includes("univer") || q.includes("school")) return "education";
  if (q.includes("construct") || q.includes("build") || q.includes("contract")) return "construction";
  if (q.includes("agri") || q.includes("farm")) return "agriculture";
  if (q.includes("manufact") || q.includes("factory") || q.includes("plant")) return "manufacturing";
  if (q.includes("tech") || q.includes("software")) return "technology";
  if (q.includes("legal") || q.includes("law") || q.includes("advocate")) return "legal";
  if (q.includes("ngo") || q.includes("foundation")) return "ngos";
  if (q.includes("mining") || q.includes("mineral") || q.includes("quarry") || q.includes("quarrying")) return "mining";
  if (q.includes("waste") || q.includes("recycl") || q.includes("sanitation") || q.includes("environment")) return "environment";
  if (q.includes("transport") || q.includes("logistic") || q.includes("freight") || q.includes("mobility") || q.includes("courier")) return "transport";

  const direct = ECOSYSTEMS.find(e => e.key === q || e.categoryName.toLowerCase() === q);
  return direct ? direct.key : null;
}

/**
 * Returns complete Ecosystem definition
 */
export function getEcosystem(keyOrCategory?: string): EcosystemDefinition | null {
  const normalizedKey = normalizeEcosystemKey(keyOrCategory);
  if (!normalizedKey) return null;
  return ECOSYSTEMS.find(e => e.key === normalizedKey) || null;
}

/**
 * Returns breadcrumb items based on current phase and context
 */
export function buildEcosystemBreadcrumbs(params: {
  ecosystemKey?: string;
  subcategory?: string;
  orgName?: string;
}): { label: string; href?: string }[] {
  const items: any[] = [
    { label: "Home", href: "/" },
    { label: "Organization Intelligence", href: "/directory" }
  ];

  const eco = getEcosystem(params.ecosystemKey);
  if (eco) {
    items.push({
      label: eco.name,
      href: `/directory/explore?ecosystem=${eco.key}`
    });

    if (params.subcategory) {
      items.push({
        label: params.subcategory,
        href: `/directory/search?ecosystem=${eco.key}&subcategory=${encodeURIComponent(params.subcategory)}`
      });
    }

    if (params.orgName) {
      items.push({
        label: params.orgName
      });
    }
  }

  return items;
}
