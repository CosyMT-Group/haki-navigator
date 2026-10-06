import { 
  Landmark, 
  HeartPulse, 
  GraduationCap, 
  Building2, 
  Leaf, 
  HardHat, 
  Users, 
  Factory, 
  Cpu, 
  ShoppingCart, 
  Scale, 
  Truck,
  Bed,
  SlidersHorizontal
} from "lucide-react";

export interface CategoryFilterOption {
  value: string;
  label: string;
}

export interface CategoryFilterConfig {
  id: string;
  label: string;
  placeholder: string;
  options: (string | CategoryFilterOption)[];
}

export interface CategoryFilterDefinition {
  categoryKey: string;
  categoryName: string;
  description: string;
  filters: CategoryFilterConfig[];
}

// Keys match ECOSYSTEMS[].key in ecosystemIntelligence.ts (the real
// organization_sector_taxonomy top-level slug) exactly -- only 12 of the 28
// real ecosystems have a hand-authored domain filter set so far (carried
// over from the earlier 12-sector system). The other 16 (Defence, Labour,
// Sports, Religious, Land/Real Estate, etc.) deliberately have none yet
// rather than guessed/fabricated regulatory terminology -- see
// getCategoryFilterDefinition's fallback below, which returns a genuine
// empty filter set for them instead of silently borrowing an unrelated
// ecosystem's specific filters.
export const CATEGORY_FILTER_REGISTRY: Record<string, CategoryFilterDefinition> = {
  "government-public-administration-institutions": {
    categoryKey: "government-public-administration-institutions",
    categoryName: "Government, Public Administration & Public Institutions",
    description: "Ministries, state corporations, county governments & constitutional agencies",
    filters: [
      {
        id: "levelOfGov",
        label: "Level of Government",
        placeholder: "All Levels",
        options: ["National Government", "County Government", "Sub-County / Local", "Constitutional / Independent", "Regional / EAC"]
      },
      {
        id: "agencyType",
        label: "Agency Type",
        placeholder: "All Agency Types",
        options: ["Cabinet Ministry", "State Department", "State Corporation (Parastatal)", "County Executive", "County Assembly", "Constitutional Commission", "Independent Office", "Regulatory Authority"]
      },
      {
        id: "ministry",
        label: "Parent Ministry",
        placeholder: "All Ministries",
        options: ["Ministry of Health", "Ministry of Education", "National Treasury & Planning", "Ministry of Interior & National Admin", "Ministry of Roads & Transport", "Ministry of Agriculture", "Ministry of Lands & Housing", "Ministry of Energy & Petroleum"]
      },
      {
        id: "serviceCategory",
        label: "Public Service Category",
        placeholder: "All Services",
        options: ["Revenue & Taxation (iTax/KRA)", "Public Health & Sanitation", "Education & TVET (NEMIS)", "Security, Police & Justice", "Contractor & Land Licensing", "Trade & Business Registration", "Social Protection & Pensions", "Immigration & Civil Status"]
      },
      {
        id: "county",
        label: "County Jurisdiction",
        placeholder: "All Counties",
        options: ["Nairobi", "Kiambu", "Mombasa", "Nakuru", "Kisumu", "Uasin Gishu (Eldoret)", "Machakos", "Kajiado", "Kilifi", "Nyeri", "Meru", "Kakamega"]
      },
      {
        id: "regulator",
        label: "Regulatory Authority",
        placeholder: "All Regulators",
        options: ["KRA", "NCA", "NEMA", "KEBS", "CBK", "CA Kenya", "EPRA", "KMPDC", "PPB"]
      }
    ]
  },

  "agriculture-livestock-fisheries-food-systems": {
    categoryKey: "agriculture-livestock-fisheries-food-systems",
    categoryName: "Agriculture, Livestock, Fisheries & Food Systems",
    description: "Value chains, farming systems, commodities & agro-processors",
    filters: [
      {
        id: "valueChain",
        label: "Value Chain",
        placeholder: "All Value Chains",
        options: ["Crop Production", "Livestock & Dairy", "Horticulture & Floriculture", "Fisheries & Aquaculture", "Forestry & Agroforestry", "Agro-Inputs & Machinery", "Post-Harvest & Storage"]
      },
      {
        id: "farmingType",
        label: "Farming System",
        placeholder: "All Farming Types",
        options: ["Commercial Farming", "Smallholder Cooperative", "Organic Farming", "Hydroponics & Greenhouse", "Irrigation Agriculture", "Pastoralism & Ranching"]
      },
      {
        id: "commodity",
        label: "Primary Commodity",
        placeholder: "All Commodities",
        options: ["Tea", "Coffee", "Maize & Grains", "Fresh Horticulture & Cut Flowers", "Milk & Dairy", "Poultry & Eggs", "Beef & Meat", "Avocado & Macadamia", "Sugarcane"]
      },
      {
        id: "orgType",
        label: "Organization Type",
        placeholder: "All Agribusiness Types",
        options: ["Producer Cooperative / SACCO", "Agro-Processor & Exporter", "Input Manufacturer / Seed Company", "Agricultural Research Institute", "Agritech & Cold Chain Provider"]
      },
      {
        id: "county",
        label: "Agricultural Region",
        placeholder: "All Counties",
        options: ["Nakuru", "Uasin Gishu", "Kiambu", "Nyeri", "Meru", "Kericho", "Trans Nzoia", "Murang'a", "Nandi", "Nyandarua"]
      },
      {
        id: "certification",
        label: "Certification Standard",
        placeholder: "All Certifications",
        options: ["GLOBALG.A.P", "KEBS Certified", "Organic Certified", "Fairtrade Certified", "Rainforest Alliance", "HACCP / ISO 22000"]
      }
    ]
  },

  "healthcare-pharmaceuticals-life-sciences": {
    categoryKey: "healthcare-pharmaceuticals-life-sciences",
    categoryName: "Healthcare, Pharmaceuticals & Life Sciences",
    description: "Hospitals, medical centers, pharmacies & diagnostic labs",
    filters: [
      {
        id: "facilityType",
        label: "Facility Type",
        placeholder: "All Facility Types",
        options: ["Level 6 Tertiary Hospital", "Level 5 Regional Hospital", "Level 4 District Hospital", "Medical & Dental Center", "Community Health Center", "Retail Pharmacy Chain", "Diagnostic Laboratory & Imaging"]
      },
      {
        id: "ownership",
        label: "Ownership Model",
        placeholder: "All Ownership Models",
        options: ["Public / Government (MOH/County)", "Private Commercial", "Faith-Based / Mission (KCCB/CHAK)", "Non-Profit / NGO Clinic"]
      },
      {
        id: "specialty",
        label: "Medical Specialty",
        placeholder: "All Specialties",
        options: ["24/7 Emergency & Trauma", "Pediatrics & Child Health", "Cardiology & Heart Care", "Oncology & Cancer Center", "Maternity & Obstetrics", "Renal & Dialysis", "Orthopedics", "Ophthalmology / Eye Care"]
      },
      {
        id: "county",
        label: "County Location",
        placeholder: "All Counties",
        options: ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu (Eldoret)", "Kiambu", "Machakos", "Meru", "Nyeri", "Kakamega"]
      },
      {
        id: "accreditation",
        label: "Accreditation & License",
        placeholder: "All Accreditations",
        options: ["SHA / NHIF Accredited", "KMPDC Registered", "Pharmacy & Poisons Board (PPB)", "Joint Commission / ISO Certified", "SafeCare Certified"]
      },
      {
        id: "serviceAvailability",
        label: "Service Options",
        placeholder: "All Service Modes",
        options: ["24 Hours Open", "Inpatient Admissions", "Telemedicine & Home Care", "ICU / HDU Available", "Ambulance Response (E-Plus/AAR)"]
      }
    ]
  },

  "education-training-research-skills": {
    categoryKey: "education-training-research-skills",
    categoryName: "Education, Training, Research & Skills",
    description: "Universities, TVET colleges, schools & academic boards",
    filters: [
      {
        id: "institutionType",
        label: "Institution Type",
        placeholder: "All Institution Types",
        options: ["Chartered Public University", "Private University", "TVET / Technical College", "National / Extra-County Secondary", "International School", "Primary & Junior Secondary", "Special Needs School"]
      },
      {
        id: "curriculum",
        label: "Curriculum System",
        placeholder: "All Curricula",
        options: ["Competency-Based Curriculum (CBC)", "8-4-4 Legacy System", "IGCSE / British Curriculum", "International Baccalaureate (IB)", "American Curriculum", "TVETA Competency Certificate"]
      },
      {
        id: "ownership",
        label: "Ownership",
        placeholder: "All Ownership",
        options: ["Public / State (Government)", "Private Boarding & Day", "Religious / Faith-Based Mission", "Community / Trust Funded"]
      },
      {
        id: "level",
        label: "Education Level",
        placeholder: "All Levels",
        options: ["Early Years & Primary", "Junior & Senior Secondary", "Higher Education / Undergraduate", "Postgraduate & Research", "Vocational & Skills Training"]
      },
      {
        id: "county",
        label: "County Location",
        placeholder: "All Counties",
        options: ["Nairobi", "Kiambu", "Uasin Gishu (Eldoret)", "Machakos", "Nakuru", "Kisumu", "Nyeri", "Mombasa", "Meru", "Kakamega"]
      },
      {
        id: "accreditation",
        label: "Accreditation Body",
        placeholder: "All Regulators",
        options: ["CUE Accredited (Universities)", "TVETA Registered", "KNEC Examination Center", "Ministry of Education Registered"]
      }
    ]
  },

  "finance-banking-insurance-capital": {
    categoryKey: "finance-banking-insurance-capital",
    categoryName: "Finance, Banking, Insurance & Capital",
    description: "Banks, SACCOs, microfinance, insurance & fintechs",
    filters: [
      {
        id: "institutionType",
        label: "Institution Type",
        placeholder: "All Financial Types",
        options: ["Tier 1 Commercial Bank", "Tier 2 Commercial Bank", "Deposit-Taking SACCO (DT-SACCO)", "Microfinance Bank (MFB)", "Insurance & Reinsurance Company", "Asset Management & Investment Bank", "Fintech & Payment Service Provider"]
      },
      {
        id: "regulator",
        label: "Primary Regulator",
        placeholder: "All Regulators",
        options: ["Central Bank of Kenya (CBK)", "SASRA (SACCO Regulator)", "Insurance Regulatory Authority (IRA)", "Capital Markets Authority (CMA)", "NSSF / Retirement Benefits Authority (RBA)"]
      },
      {
        id: "servicesOffered",
        label: "Core Services",
        placeholder: "All Financial Services",
        options: ["Personal & Retail Banking", "SME & Commercial Loans", "Mortgages & Housing Finance", "Trade Finance & FX", "Agricultural & Farmer Credit", "Life & Health Insurance", "Mobile Banking & Remittances"]
      },
      {
        id: "customerSegment",
        label: "Customer Focus",
        placeholder: "All Segments",
        options: ["Retail Individuals & Youth", "SMEs & Local Enterprises", "Corporate & Institutional", "Farmers & Agri Cooperatives", "High Net Worth & Private Wealth"]
      },
      {
        id: "county",
        label: "Branch Network Region",
        placeholder: "All Counties",
        options: ["Nairobi", "Mombasa", "Nakuru", "Eldoret", "Kisumu", "Thika / Kiambu", "Machakos", "Nyeri", "Meru", "Kisii"]
      },
      {
        id: "licensingStatus",
        label: "Licensing Tier",
        placeholder: "All Statuses",
        options: ["CBK Fully Licensed", "SASRA Licensed DT-SACCO", "IRA Regulated Insurer", "NSE Listed Entity"]
      }
    ]
  },

  "construction-engineering-built-environment": {
    categoryKey: "construction-engineering-built-environment",
    categoryName: "Construction, Engineering & Built Environment",
    description: "Contractors, architects, material suppliers & civil engineering",
    filters: [
      {
        id: "industrySubcategory",
        label: "Subcategory",
        placeholder: "All Construction Subcategories",
        options: ["General Building Contractor", "Civil Engineering & Roads", "Building Material Supplier / Manufacturer", "Architectural & Interior Design", "Quantity Surveying & Engineering", "Real Estate Developer"]
      },
      {
        id: "ncaCategory",
        label: "NCA Registration Tier",
        placeholder: "All NCA Tiers",
        options: ["NCA 1 (Unlimited Value)", "NCA 2 (Up to KSh 500M)", "NCA 3 (Up to KSh 300M)", "NCA 4 (Up to KSh 150M)", "NCA 5 – 8 (Sub-Contractor & Specialist)"]
      },
      {
        id: "propertyType",
        label: "Project Scope",
        placeholder: "All Project Types",
        options: ["Commercial High-Rise", "Residential Housing & Apartments", "Industrial & Warehouse Parks", "Public Roads & Infrastructure", "Water & Energy Projects"]
      },
      {
        id: "services",
        label: "Specialized Services",
        placeholder: "All Services",
        options: ["Concrete & Cement Supply", "Paints & Decorative Coatings", "Structural Steelworks", "Plumbing & Electrical Works", "Project Management"]
      },
      {
        id: "county",
        label: "County Base",
        placeholder: "All Counties",
        options: ["Nairobi", "Kiambu", "Mombasa", "Machakos", "Nakuru", "Uasin Gishu", "Kajiado", "Kisumu", "Kilifi"]
      },
      {
        id: "accreditation",
        label: "Professional Accreditation",
        placeholder: "All Professional Bodies",
        options: ["NCA Registered Contractor", "BORAQS Architect / QS", "EBK Registered Engineer", "NEMA Licensed Expert"]
      }
    ]
  },

  "ngos-civil-society-humanitarian-development": {
    categoryKey: "ngos-civil-society-humanitarian-development",
    categoryName: "NGOs, Civil Society, Humanitarian & Development",
    description: "Humanitarian organizations, trusts, CBOs & foundations",
    filters: [
      {
        id: "orgType",
        label: "Organization Type",
        placeholder: "All NGO Types",
        options: ["International NGO (INGO)", "National NGO", "Community-Based Organization (CBO)", "Faith-Based Relief Body", "Corporate Philanthropic Foundation", "Humanitarian Red Cross Society"]
      },
      {
        id: "focusArea",
        label: "Primary Focus Area",
        placeholder: "All Focus Areas",
        options: ["Humanitarian & Emergency Relief", "Public Health & Maternal Care", "Environment & Climate Action", "Human Rights & Legal Aid", "Youth & Women Empowerment", "Poverty Alleviation & Food Security", "Education & Child Welfare"]
      },
      {
        id: "reach",
        label: "Geographic Reach",
        placeholder: "All Reach Levels",
        options: ["Nationwide Kenya", "East Africa Regional", "Arid & Semi-Arid Counties (ASAL)", "County-Specific", "Urban Informal Settlements"]
      },
      {
        id: "county",
        label: "Headquarters / Base",
        placeholder: "All Counties",
        options: ["Nairobi", "Garissa", "Turkana (Lodwar)", "Kisumu", "Mombasa", "Kilifi", "Marsabit", "Wajir", "Nakuru"]
      },
      {
        id: "status",
        label: "Registration Status",
        placeholder: "All Statuses",
        options: ["NGO Co-ordination Board Registered", "Public Benefit Organization (PBO)", "Trust / Society Registered", "UN Partner Accredited"]
      }
    ]
  },

  "manufacturing-industrial-economy": {
    categoryKey: "manufacturing-industrial-economy",
    categoryName: "Manufacturing & Industrial Economy",
    description: "Factories, chemical processing, packaging & industrial goods",
    filters: [
      {
        id: "productCategory",
        label: "Product Category",
        placeholder: "All Product Lines",
        options: ["Paints, Resins & Coatings", "Building Materials & Cement", "Food & Beverage Processing", "Plastics, Packaging & Paper", "Chemicals & Pharmaceuticals", "Textiles & Garments (EPZ)", "Steel, Metals & Fabrication"]
      },
      {
        id: "certification",
        label: "Quality Mark",
        placeholder: "All Certifications",
        options: ["KEBS Diamond Mark of Quality", "ISO 9001 Quality System", "ISO 22000 Food Safety", "Halal Certified", "NEMA Environmental Audit Pass"]
      },
      {
        id: "exportStatus",
        label: "Market Scope",
        placeholder: "All Market Scopes",
        options: ["Domestic Kenya Market", "EAC Regional Exporter", "COMESA Exporter", "EPZ Global Exporter"]
      },
      {
        id: "county",
        label: "Factory Location",
        placeholder: "All Counties",
        options: ["Nairobi (Industrial Area)", "Mombasa", "Machakos (Athi River / Syokimau)", "Kiambu (Thika / Ruiru)", "Nakuru", "Kisumu", "Uasin Gishu"]
      },
      {
        id: "membership",
        label: "Industry Association",
        placeholder: "All Associations",
        options: ["Kenya Association of Manufacturers (KAM)", "EPZA Member", "Kenya National Chamber of Commerce (KNCCI)"]
      }
    ]
  },

  "technology-ict-digital-economy": {
    categoryKey: "technology-ict-digital-economy",
    categoryName: "Technology, ICT & Digital Economy",
    description: "Software engineering, mobile networks, cloud & GovTech",
    filters: [
      {
        id: "specialization",
        label: "Domain Focus",
        placeholder: "All Tech Domains",
        options: ["Mobile Network & Telecoms", "Enterprise Software & Cloud", "Cybersecurity & Data Protection", "Fintech & Digital Payments", "Hardware, IoT & Infrastructure", "GovTech & eCitizen Integration"]
      },
      {
        id: "targetMarket",
        label: "Target Market",
        placeholder: "All Target Markets",
        options: ["B2B Enterprise", "Consumer & Retail Mobile Users", "Government & Public Sector", "SME Business Suite"]
      },
      {
        id: "county",
        label: "Tech Hub Base",
        placeholder: "All Tech Hubs",
        options: ["Nairobi (Silicon Savannah)", "Kiambu", "Mombasa", "Eldoret", "Kisumu", "Konza Technopolis"]
      },
      {
        id: "certification",
        label: "Compliance & Security",
        placeholder: "All Security Badges",
        options: ["Data Protection Commissioner Registered", "ISO 27001 Information Security", "CA Kenya Licensed", "PCI-DSS Payment Compliance"]
      }
    ]
  },

  "trade-commerce-retail-distribution": {
    categoryKey: "trade-commerce-retail-distribution",
    categoryName: "Trade, Commerce, Retail & Distribution",
    description: "Supermarkets, distributors, consumer brands & e-commerce",
    filters: [
      {
        id: "format",
        label: "Retail Format",
        placeholder: "All Formats",
        options: ["Hypermarket & Supermarket Chain", "Wholesale & FMCG Distributor", "Specialized Hardware & Paints", "E-Commerce & Online Marketplace", "Boutique & Specialty Store"]
      },
      {
        id: "productLine",
        label: "Product Line",
        placeholder: "All Product Lines",
        options: ["Fast-Moving Consumer Goods (FMCG)", "Electronics & Appliances", "Building & Home Improvement", "Apparel & Fashion", "Fresh Produce & Groceries"]
      },
      {
        id: "county",
        label: "County Coverage",
        placeholder: "All Counties",
        options: ["Nairobi", "Mombasa", "Nakuru", "Kiambu", "Kisumu", "Eldoret", "Machakos", "Nyeri"]
      }
    ]
  },

  // "legal-justice-security-emergency-services" deliberately has NO entry
  // here (falls through to the honest empty filter set below). Real bug
  // found live (taxonomy/navigation audit, 2026-10-06): this used to carry
  // a hand-authored set ("Practice Specialty", "Professional Membership" —
  // Law Society of Kenya, ICPAK) that describes law firms and audit
  // practices only. The real ecosystem (confirmed against
  // organization_sector_taxonomy) is far broader -- Courts, Judiciary,
  // Police, Corrections, Prosecution, Private Security, Fire Services,
  // Ambulance, Disaster Response -- so a user viewing the WHOLE ecosystem
  // saw filters that only made sense for one narrow slice of it. Removed
  // rather than replaced with a guessed broader set: the correct
  // ecosystem-wide filter is the real, already-working, database-derived
  // Subcategory dropdown (BusinessDirectorySearch.tsx's
  // realSubcategoryOptions, sourced from this exact taxonomy). Re-adding a
  // hand-authored set here is only correct for a court/police/fire-specific
  // REFINEMENT beyond that real subcategory, and should be authored from
  // actual data dimensions for those specific sub-categories, not guessed.

  "transport-logistics-mobility": {
    categoryKey: "transport-logistics-mobility",
    categoryName: "Transport, Logistics & Mobility",
    description: "Courier, haulage, public transport, shipping & warehousing",
    filters: [
      {
        id: "serviceType",
        label: "Transport Service",
        placeholder: "All Transport Services",
        options: ["Freight & Heavy Haulage", "Public Transport / Matatu SACCO", "Courier & Express Delivery", "Air Freight & Charter", "Maritime & Port Clearance", "Cold Chain Logistics"]
      },
      {
        id: "coverage",
        label: "Route Coverage",
        placeholder: "All Route Scopes",
        options: ["Domestic Kenya Nationwide", "East Africa Cross-Border (Northern Corridor)", "International Global Logistics"]
      },
      {
        id: "county",
        label: "Hub Location",
        placeholder: "All Logistics Hubs",
        options: ["Mombasa (Port)", "Nairobi (JKIA / ICD)", "Nakuru", "Eldoret", "Kisumu", "Naivasha (Dry Port)", "Busia", "Namanga"]
      }
    ]
  }
};

// Returned for any real ecosystem that doesn't have a hand-authored
// domain filter set yet (16 of the 28) -- an honest "nothing extra here",
// never another ecosystem's specific filters borrowed via fuzzy matching
// (the previous version's substring fallback, e.g. `includes("estate")`,
// silently applied Construction's NCA/contractor filters to the Land,
// Housing, Real Estate & Property ecosystem -- a real cross-contamination
// bug, not just a staleness gap).
function emptyCategoryFilterDefinition(categoryKey: string, categoryName: string): CategoryFilterDefinition {
  return { categoryKey, categoryName, description: "", filters: [] };
}

/**
 * Returns the category filter definition for a real ecosystem key (matches
 * ECOSYSTEMS[].key exactly). Falls back to an empty (not borrowed) filter
 * set for the 16 ecosystems with no authored domain filters yet, and for
 * "no sector selected" -- the real result set in that state isn't scoped to
 * any one ecosystem, so the filter bar must not imply one either (it used
 * to silently borrow Government's filter set here, which looked like an
 * active Government scope on an actually-unfiltered "All" view).
 */
export function getCategoryFilterDefinition(categoryKeyOrName: string): CategoryFilterDefinition {
  if (!categoryKeyOrName || categoryKeyOrName === "All") {
    return emptyCategoryFilterDefinition("all", "All Sectors");
  }

  if (CATEGORY_FILTER_REGISTRY[categoryKeyOrName]) {
    return CATEGORY_FILTER_REGISTRY[categoryKeyOrName];
  }

  return emptyCategoryFilterDefinition(categoryKeyOrName, categoryKeyOrName);
}
