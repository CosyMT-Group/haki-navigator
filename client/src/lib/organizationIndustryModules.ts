/**
 * Universal Organization Profile — Industry Module configuration.
 *
 * This is deliberately a plain configuration object, not a database table.
 * Per the HAKI owner's explicit Phase 9 instruction ("do not build the full
 * industry module database yet — prove the rendering architecture first"),
 * industry specialization is represented through the existing
 * taxonomy/configuration layer (the same pattern already used by
 * `ECOSYSTEMS` in ecosystemIntelligence.ts), not new schema.
 *
 * An organization's industry module is resolved from its own canonical
 * classification (business_profiles.category/subcategory, matched against
 * the same ECOSYSTEMS taxonomy the directory search page already uses via
 * normalizeEcosystemKey/getEcosystem) — never from the organization's name.
 * This is what replaces the previous hardcoded `/kcb|bank/i` and
 * `isFinancialInstitution` regex checks in BusinessProfile.tsx.
 *
 * Keys match ECOSYSTEMS[].key exactly, plus two industries that HAKI's
 * directory taxonomy did not previously classify at all (mining, waste
 * management) — added as new ECOSYSTEMS entries alongside this file so the
 * cross-industry proof (Universal Organization Profile Phase 10) has a real
 * classification path to test against, not just a template gap.
 */
export interface OrganizationIndustryModule {
  /** Label for the "what this organization offers" section. */
  offeringsLabel: string;
  /** Label for the "where you can reach/access this organization" section. */
  locationsLabel: string;
  /** Short description shown under the locations label. */
  locationsDescription: string;
  /** Contextual Ask HAKI preset questions for this industry. */
  askHakiPresets: string[];
}

export const DEFAULT_INDUSTRY_MODULE: OrganizationIndustryModule = {
  offeringsLabel: "Products & services",
  locationsLabel: "Locations & access points",
  locationsDescription: "Offices, service points and digital access",
  askHakiPresets: [
    "What services does this organization provide?",
    "What documents are required?",
    "Where can I find an official office?",
  ],
};

// Keys match ECOSYSTEMS[].key in ecosystemIntelligence.ts exactly (the real
// organization_sector_taxonomy top-level slug for each ecosystem) -- kept in
// sync manually since this stays a plain config object, not schema.
export const INDUSTRY_MODULES: Record<string, OrganizationIndustryModule> = {
  "finance-banking-insurance-capital": {
    offeringsLabel: "Financial products",
    locationsLabel: "Branches & access points",
    locationsDescription: "Branches, ATMs, agents and digital access",
    askHakiPresets: [
      "What documents are needed to open an account?",
      "How do I apply for a loan?",
      "Where is the nearest branch or ATM?",
    ],
  },
  "healthcare-pharmaceuticals-life-sciences": {
    offeringsLabel: "Clinical services",
    locationsLabel: "Facilities & specialties",
    locationsDescription: "Hospitals, clinics and specialist facilities",
    askHakiPresets: [
      "What services and specialties are available?",
      "How do I book an appointment?",
      "Which insurance plans are accepted?",
    ],
  },
  "education-training-research-skills": {
    offeringsLabel: "Programs & faculties",
    locationsLabel: "Campuses",
    locationsDescription: "Campuses and learning centres",
    askHakiPresets: [
      "What programs are offered?",
      "What are the admission requirements?",
      "Where are the campuses located?",
    ],
  },
  "construction-engineering-built-environment": {
    offeringsLabel: "Products & operations",
    locationsLabel: "Depots & project sites",
    locationsDescription: "Depots, yards and active project sites",
    askHakiPresets: [
      "What products or contracting services are offered?",
      "What certifications does this organization hold?",
      "How do I request a quote?",
    ],
  },
  "agriculture-livestock-fisheries-food-systems": {
    offeringsLabel: "Products & agricultural services",
    locationsLabel: "Operations & collection points",
    locationsDescription: "Farms, processing sites and collection points",
    askHakiPresets: [
      "What products or agricultural services are offered?",
      "Which areas does this organization operate in?",
      "How can I engage or supply to this organization?",
    ],
  },
  "mining-minerals-forestry-natural-resources": {
    offeringsLabel: "Products & operations",
    locationsLabel: "Mine sites & operations",
    locationsDescription: "Mine sites, processing facilities and offices",
    askHakiPresets: [
      "What does this organization mine or produce?",
      "Where are its operations located?",
      "What permits and licenses does it hold?",
    ],
  },
  "environment-climate-conservation": {
    offeringsLabel: "Waste & environmental services",
    locationsLabel: "Facilities & service areas",
    locationsDescription: "Collection points, facilities and service coverage areas",
    askHakiPresets: [
      "What waste or environmental services are available?",
      "Which areas are covered?",
      "How do I arrange collection or service?",
    ],
  },
  "manufacturing-industrial-economy": {
    offeringsLabel: "Products",
    locationsLabel: "Plants & facilities",
    locationsDescription: "Manufacturing plants and distribution facilities",
    askHakiPresets: [
      "What products does this organization manufacture?",
      "What quality certifications does it hold?",
      "How do I place a bulk or supplier order?",
    ],
  },
  "technology-ict-digital-economy": {
    offeringsLabel: "Products & solutions",
    locationsLabel: "Offices & coverage",
    locationsDescription: "Offices and service coverage",
    askHakiPresets: [
      "What products or platforms does this organization offer?",
      "How do I get support or report an issue?",
      "Where are its offices located?",
    ],
  },
  "legal-justice-security-emergency-services": {
    offeringsLabel: "Practice areas",
    locationsLabel: "Offices",
    locationsDescription: "Practice offices",
    askHakiPresets: [
      "What practice areas does this firm cover?",
      "How do I book a consultation?",
      "Where are its offices located?",
    ],
  },
  "ngos-civil-society-humanitarian-development": {
    offeringsLabel: "Programs & services",
    locationsLabel: "Program areas & offices",
    locationsDescription: "Program locations and offices",
    askHakiPresets: [
      "What programs or services does this organization run?",
      "Which communities or areas does it serve?",
      "How can I get involved or request support?",
    ],
  },
  "government-public-administration-institutions": {
    offeringsLabel: "Services",
    locationsLabel: "Offices & service centres",
    locationsDescription: "Offices and citizen service centres",
    askHakiPresets: [
      "What services does this office provide?",
      "What documents are required?",
      "Where is the nearest office or service centre?",
    ],
  },
};

/**
 * Resolves an organization's industry module from its own canonical
 * classification (category/subcategory), reusing the same ECOSYSTEMS
 * matching already used by the directory search page. Returns the
 * resolved ecosystem key (or null if unclassified) and the module to
 * render with — never the organization's name.
 */
export function resolveIndustryModule(
  normalizedEcosystemKey: string | null
): OrganizationIndustryModule {
  if (!normalizedEcosystemKey) return DEFAULT_INDUSTRY_MODULE;
  return INDUSTRY_MODULES[normalizedEcosystemKey] ?? DEFAULT_INDUSTRY_MODULE;
}
