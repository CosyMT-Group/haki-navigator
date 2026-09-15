import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../db";
import { organizationSectorTaxonomy } from "../../drizzle/schema";
import { eq, isNull, and } from "drizzle-orm";

/**
 * MASTER KENYA ORGANIZATION & ECOSYSTEM CLASSIFICATION -- Ecosystem layer.
 *
 * Adds a new top layer (28 ecosystems, verbatim from the user's spec) ABOVE
 * the existing, real, already-populated organization_sector_taxonomy tree,
 * by reparenting the 27 real existing top-level sector nodes underneath the
 * correct ecosystem instead of replacing/renaming/deleting them.
 *
 * Why reparent instead of a new ecosystems/organization_ecosystems table
 * pair: organization_sector_taxonomy is already a generic parentSlug tree
 * that every count/browse/search/cascade endpoint (countBySector,
 * getTaxonomyTree, getTaxonomyChildren[WithCounts], browseOrganizations,
 * RegisterOrganization's TaxonomyCascadeSelect) walks recursively without
 * caring what a "level" means -- inserting 28 new root nodes and pointing
 * the 27 existing roots' parentSlug at them makes every one of those
 * endpoints ecosystem-aware for free, with zero risk to the ~4,250 existing
 * organization_classifications rows (which key off taxonomyNodeId, never
 * parentSlug, so reparenting a node's PARENT never touches which
 * organizations are classified under it or any other org's record/ID).
 * A sibling table was considered (see the abandoned apply_master_24_
 * taxonomy.ts / consolidate_legacy_top_level_taxonomy.ts drafts already in
 * this scripts folder from an earlier, superseded pass at this same
 * problem) but rejected: it only had 24 of the 28 ecosystems, used a
 * zero-threshold token-overlap heuristic that silently orphaned or
 * misclassified several real nodes (NGOs, Consumer Services, Faith-based,
 * Regulatory Bodies all had zero token overlap with any of its 24 labels),
 * and mutated the tree in place (renaming/deactivating real nodes) rather
 * than layering above it. Left untouched, not deleted -- may still be
 * useful reference, but is not run by this script and nothing here depends
 * on it.
 *
 * Multi-ecosystem membership (the spec's "Classification Law": an
 * organization may have a primary AND secondary ecosystem) is NOT
 * fabricated here for any organization -- the existing organization_
 * classifications table already supports exactly this (org <-> taxonomy
 * node, many-to-many, isPrimary flag) and secondary ecosystem tags should
 * only ever be added where there's real signal for that specific
 * organization, never guessed in bulk. This script only builds the shared
 * taxonomy structure every org's classification points into.
 *
 * Idempotent: every insert is a slug-keyed upsert, every reparent is a
 * plain parentSlug UPDATE guarded by IS DISTINCT FROM. Safe to re-run.
 */

function slugify(s: string): string {
  return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

interface EcosystemDef {
  slug: string;
  label: string;
  sortOrder: number;
  subsectors: string[];
}

// Verbatim from the user's "MASTER KENYA ORGANIZATION & ECOSYSTEM
// CLASSIFICATION" spec, sections 2 and 3. Sub-sector slugs are namespaced
// per-ecosystem (`${ecosystemSlug}--${slugify(name)}`) because several
// names legitimately repeat across ecosystems (e.g. "Digital Media" appears
// under both Technology and Media; "Legal"/"Research Institutions" appear
// under more than one list) and organization_sector_taxonomy.slug is
// globally unique.
const ECOSYSTEMS: EcosystemDef[] = [
  {
    slug: "government-public-administration-institutions",
    label: "Government, Public Administration & Public Institutions",
    sortOrder: 1,
    subsectors: ["National Government", "County Governments", "Ministries & Departments", "State Departments", "State Corporations", "Regulatory Authorities", "Commissions", "Independent Offices", "Constitutional Institutions", "Public Authorities", "Government Funds & Agencies", "Local/County Authorities", "Public Service Institutions"],
  },
  {
    slug: "finance-banking-insurance-capital",
    label: "Finance, Banking, Insurance & Capital",
    sortOrder: 2,
    subsectors: ["Commercial Banking", "Microfinance", "SACCOs & Cooperative Finance", "Insurance", "Pension & Retirement", "Investment Management", "Asset Management", "Private Equity", "Venture Capital", "Capital Markets", "Stockbroking", "Development Finance", "Credit & Lending", "Fintech", "Payments", "Foreign Exchange", "Credit Reference", "Financial Technology Infrastructure"],
  },
  {
    slug: "agriculture-livestock-fisheries-food-systems",
    label: "Agriculture, Livestock, Fisheries & Food Systems",
    sortOrder: 3,
    subsectors: ["Crop Production", "Horticulture", "Cereals & Grains", "Livestock", "Dairy", "Poultry", "Fisheries & Aquaculture", "Apiculture", "Agricultural Inputs", "Seeds", "Fertilizer", "Agrochemicals", "Farm Machinery", "Irrigation", "Agricultural Services", "Aggregation", "Storage", "Cold Chain", "Food Processing", "Food Manufacturing", "Food Distribution", "Agricultural Trade", "Agricultural Export", "Agricultural Research", "Agricultural Extension", "Agricultural Finance", "Agricultural Insurance"],
  },
  {
    slug: "manufacturing-industrial-economy",
    label: "Manufacturing & Industrial Economy",
    sortOrder: 4,
    subsectors: ["Food & Beverage Manufacturing", "Textile & Apparel", "Leather", "Chemicals", "Pharmaceuticals", "Plastics & Rubber", "Paper & Packaging", "Metal & Steel", "Machinery", "Automotive", "Electronics", "Furniture", "Building Materials", "Industrial Equipment", "Consumer Goods", "Industrial Processing", "Special Economic Zones", "Export Processing Zones"],
  },
  {
    slug: "trade-commerce-retail-distribution",
    label: "Trade, Commerce, Retail & Distribution",
    sortOrder: 5,
    subsectors: ["Wholesale", "Retail", "E-commerce", "Import", "Export", "Distributors", "Dealers", "Merchants", "Marketplaces", "Informal Commerce", "Consumer Markets", "Commodity Trading", "International Trade", "Trade Facilitation"],
  },
  {
    slug: "technology-ict-digital-economy",
    label: "Technology, ICT & Digital Economy",
    sortOrder: 6,
    subsectors: ["Telecommunications", "Software", "IT Services", "Cloud Computing", "Artificial Intelligence", "Data & Analytics", "Cybersecurity", "Digital Platforms", "Fintech", "E-commerce Technology", "AgriTech", "HealthTech", "EdTech", "GovTech", "PropTech", "Enterprise Technology", "Hardware", "Electronics", "Digital Media", "Internet Infrastructure"],
  },
  {
    slug: "energy-petroleum-water-utilities",
    label: "Energy, Petroleum, Water & Utilities",
    sortOrder: 7,
    subsectors: ["Electricity Generation", "Electricity Transmission", "Electricity Distribution", "Solar", "Wind", "Geothermal", "Hydro", "Bioenergy", "Petroleum", "Natural Gas", "Fuel Distribution", "Water Supply", "Water Infrastructure", "Sewerage", "Wastewater", "Waste Management", "Utility Services"],
  },
  {
    slug: "construction-engineering-built-environment",
    label: "Construction, Engineering & Built Environment",
    sortOrder: 8,
    subsectors: ["Construction", "Civil Engineering", "Structural Engineering", "Electrical Engineering", "Mechanical Engineering", "Architecture", "Quantity Surveying", "Contractors", "Building Materials", "Infrastructure Development", "Roads", "Bridges", "Urban Development", "Project Management", "Construction Technology"],
  },
  {
    slug: "land-housing-real-estate-property",
    label: "Land, Housing, Real Estate & Property",
    sortOrder: 9,
    subsectors: ["Land Administration", "Land Surveying", "Real Estate", "Property Development", "Property Management", "Residential Housing", "Commercial Property", "Industrial Property", "Affordable Housing", "Valuation", "Estate Agencies", "Property Finance", "Housing Associations", "Urban Planning"],
  },
  {
    slug: "transport-logistics-mobility",
    label: "Transport, Logistics & Mobility",
    sortOrder: 10,
    subsectors: ["Road Transport", "Rail", "Aviation", "Maritime", "Ports", "Shipping", "Freight", "Logistics", "Warehousing", "Courier", "Last-Mile Delivery", "Public Transport", "Matatu Sector", "Ride-Hailing", "Vehicle Services", "Mobility Technology", "Supply Chain Management"],
  },
  {
    slug: "healthcare-pharmaceuticals-life-sciences",
    label: "Healthcare, Pharmaceuticals & Life Sciences",
    sortOrder: 11,
    subsectors: ["Hospitals", "Clinics", "Primary Healthcare", "Specialized Healthcare", "Public Health", "Pharmaceuticals", "Medical Devices", "Medical Laboratories", "Diagnostics", "Health Insurance", "Health Technology", "Mental Health Services", "Rehabilitation", "Medical Research", "Health Professional Bodies"],
  },
  {
    slug: "education-training-research-skills",
    label: "Education, Training, Research & Skills",
    sortOrder: 12,
    subsectors: ["Early Childhood", "Primary Education", "Secondary Education", "Universities", "TVET", "Vocational Training", "Professional Training", "Adult Education", "Online Learning", "Educational Technology", "Research Institutions", "Think Tanks", "Libraries", "Examination & Assessment", "Skills Development"],
  },
  {
    slug: "tourism-hospitality-travel-culture-heritage",
    label: "Tourism, Hospitality, Travel, Culture & Heritage",
    sortOrder: 13,
    subsectors: ["Hotels", "Restaurants", "Catering", "Travel Agencies", "Tour Operators", "Tourism Attractions", "National Parks & Reserves", "Events", "Conferences", "Cultural Institutions", "Museums", "Heritage", "Arts & Crafts", "Entertainment", "Destination Management"],
  },
  {
    slug: "media-communications-creative-economy",
    label: "Media, Communications & Creative Economy",
    sortOrder: 14,
    subsectors: ["Television", "Radio", "Newspapers", "Digital Media", "Publishing", "Journalism", "Advertising", "Public Relations", "Film", "Music", "Photography", "Design", "Fashion", "Content Creation", "Entertainment", "Creative Technology"],
  },
  {
    slug: "professional-business-corporate-services",
    label: "Professional, Business & Corporate Services",
    sortOrder: 15,
    subsectors: ["Legal", "Accounting", "Auditing", "Tax", "Consulting", "Management Consulting", "Human Resources", "Recruitment", "Marketing", "Advertising", "Public Relations", "Corporate Advisory", "Engineering Services", "Architecture", "Procurement", "Business Process Outsourcing", "Corporate Services"],
  },
  {
    slug: "science-innovation-research-knowledge-economy",
    label: "Science, Innovation, Research & Knowledge Economy",
    sortOrder: 16,
    subsectors: ["Scientific Research", "Agricultural Research", "Medical Research", "Industrial Research", "Universities & Research Centres", "Innovation Hubs", "Incubators", "Accelerators", "Technology Transfer", "Biotechnology", "Research Commercialization", "Intellectual Property", "Innovation Finance"],
  },
  {
    slug: "mining-minerals-forestry-natural-resources",
    label: "Mining, Minerals, Forestry & Natural Resources",
    sortOrder: 17,
    subsectors: ["Mining", "Mineral Processing", "Quarrying", "Gemstones", "Metals", "Rare Minerals", "Petroleum Resources", "Forestry", "Timber", "Non-Timber Forest Products", "Natural Resource Management", "Geology", "Resource Exploration"],
  },
  {
    slug: "environment-climate-conservation",
    label: "Environment, Climate & Conservation",
    sortOrder: 18,
    subsectors: ["Environmental Management", "Conservation", "Wildlife", "Climate Action", "Climate Finance", "Carbon Markets", "Forestry Conservation", "Biodiversity", "Environmental Consulting", "Waste & Recycling", "Renewable-Energy Environment Services", "Natural Resource Conservation"],
  },
  {
    slug: "legal-justice-security-emergency-services",
    label: "Legal, Justice, Security & Emergency Services",
    sortOrder: 19,
    subsectors: ["Courts", "Judiciary", "Legal Services", "Police", "Corrections", "Prisons", "Prosecution", "Alternative Dispute Resolution", "Private Security", "Fire Services", "Ambulance", "Disaster Response", "Emergency Services", "Justice Institutions"],
  },
  {
    slug: "defence-strategic-security",
    label: "Defence & Strategic Security",
    sortOrder: 20,
    subsectors: ["Defence", "Military", "Defence Research", "Defence Industry", "Strategic Security", "Border Security", "Maritime Security", "National Security Institutions", "Security Technology"],
  },
  {
    slug: "labour-employment-workforce",
    label: "Labour, Employment & Workforce",
    sortOrder: 21,
    subsectors: ["Employers", "Employees", "Trade Unions", "Employer Associations", "Recruitment", "Employment Agencies", "Labour Institutions", "Occupational Safety", "Workforce Development", "Industrial Relations", "Workplace Services", "Skills Matching"],
  },
  {
    slug: "ngos-civil-society-humanitarian-development",
    label: "NGOs, Civil Society, Humanitarian & Development",
    sortOrder: 22,
    subsectors: ["NGOs", "Foundations", "Community-Based Organizations", "Faith-Based Development Organizations", "Humanitarian Organizations", "Development Organizations", "International NGOs", "Advocacy Organizations", "Think Tanks", "Social Enterprises", "Community Development"],
  },
  {
    slug: "social-protection-community-human-development",
    label: "Social Protection, Community & Human Development",
    sortOrder: 23,
    subsectors: ["Social Protection", "Poverty Reduction", "Disability Services", "Child Protection", "Youth Development", "Women Development", "Elderly Services", "Community Development", "Social Services", "Rehabilitation", "Humanitarian Support"],
  },
  {
    slug: "sports-recreation-wellness",
    label: "Sports, Recreation & Wellness",
    sortOrder: 24,
    subsectors: ["Sports Federations", "Professional Sports", "Sports Clubs", "Athletics", "Football", "Rugby", "Cricket", "Fitness", "Gyms", "Recreation", "Sports Facilities", "Sports Management", "Sports Tourism", "Sports Media"],
  },
  {
    slug: "religious-faith-ecosystem",
    label: "Religious & Faith Ecosystem",
    sortOrder: 25,
    subsectors: ["Churches", "Mosques", "Temples", "Faith Organizations", "Religious Associations", "Faith-Based Schools", "Faith-Based Healthcare", "Faith-Based Development", "Religious Charities"],
  },
  {
    slug: "business-associations-chambers-professional-bodies",
    label: "Business Associations, Chambers & Professional Bodies",
    sortOrder: 26,
    subsectors: ["Chambers of Commerce", "Business Associations", "Employer Organizations", "Sector Associations", "Industry Associations", "Professional Associations", "Commodity Associations", "Export Associations", "SME Associations", "Trade Associations"],
  },
  {
    slug: "international-diplomatic-multilateral-ecosystem",
    label: "International, Diplomatic & Multilateral Ecosystem",
    sortOrder: 27,
    subsectors: ["Embassies", "High Commissions", "Consulates", "United Nations Agencies", "Multilateral Institutions", "International Development Agencies", "Foreign Chambers", "International NGOs", "Bilateral Development Agencies", "Regional Organizations", "Continental Organizations", "International Trade Institutions"],
  },
  {
    slug: "consumer-personal-everyday-services",
    label: "Consumer, Personal & Everyday Services",
    sortOrder: 28,
    subsectors: ["Beauty", "Personal Care", "Cleaning", "Repairs", "Laundry", "Domestic Services", "Automotive Services", "Funeral Services", "Wedding Services", "Pet Services", "Personal Wellness", "Household Services", "Other Consumer Services"],
  },
];

// Real, existing, currently-active top-level sector slugs (verified live
// against the dev DB 2026-09-15) mapped to the ecosystem they belong under.
// Every one of the 27 real legacy top-level nodes appears exactly once --
// none dropped, none duplicated. A handful are genuine judgment calls where
// the legacy label bundles concepts that the 28-ecosystem spec splits into
// two (e.g. "Construction & Real Estate" spans the spec's Ecosystem 8 AND
// Ecosystem 9); these are mapped to the closer/dominant ecosystem and
// flagged below for a future per-organization review pass rather than
// guessed apart node-by-node. Six ecosystems (Land/Housing/Real Estate,
// Defence, Labour, Social Protection, Sports, and Business Associations'
// sibling slot) currently have zero matching legacy node and are seeded
// with only the fresh spec sub-sector list -- an honest zero, not a fabricated
// count, awaiting real future classification.
const LEGACY_REPARENT_MAP: Record<string, string> = {
  "government-public-administration": "government-public-administration-institutions",
  "regulatory-standards-bodies": "government-public-administration-institutions",
  "finance": "finance-banking-insurance-capital",
  "agriculture": "agriculture-livestock-fisheries-food-systems",
  "food-beverage": "agriculture-livestock-fisheries-food-systems",
  "manufacturing": "manufacturing-industrial-economy",
  "retail-wholesale": "trade-commerce-retail-distribution",
  "technology-ict": "technology-ict-digital-economy",
  "telecommunications": "technology-ict-digital-economy",
  "energy-utilities": "energy-petroleum-water-utilities",
  "water-sanitation": "energy-petroleum-water-utilities",
  // JUDGMENT CALL, flagged for review: bundles Construction (Ecosystem 8)
  // and Real Estate (Ecosystem 9). Mapped to Construction (dominant word in
  // the legacy label); the ~7 organizations here should be individually
  // reviewed to identify any that are actually real-estate/property firms
  // belonging under Ecosystem 9 instead.
  "construction-real-estate": "construction-engineering-built-environment",
  "transport-logistics": "transport-logistics-mobility",
  "healthcare": "healthcare-pharmaceuticals-life-sciences",
  "education": "education-training-research-skills",
  "tourism-hospitality": "tourism-hospitality-travel-culture-heritage",
  "media-entertainment": "media-communications-creative-economy",
  // JUDGMENT CALL, flagged for review: bundles Legal (Ecosystem 19) and
  // Professional Services (Ecosystem 15). Mapped to Legal; the 1
  // organization here should be reviewed individually.
  "legal-professional-services": "legal-justice-security-emergency-services",
  "security-safety": "legal-justice-security-emergency-services",
  "professional-trade-associations": "business-associations-chambers-professional-bodies",
  // JUDGMENT CALL, flagged for review: could equally sit under Ecosystem 12
  // (Education, Training, Research & Skills). Mapped to Ecosystem 16 because
  // "Research" is the dominant word; only 1 organization affected.
  "research-academic-institutions": "science-innovation-research-knowledge-economy",
  "mining-natural-resources": "mining-minerals-forestry-natural-resources",
  "environment-climate": "environment-climate-conservation",
  "ngos-civil-society": "ngos-civil-society-humanitarian-development",
  "faith-based-organizations": "religious-faith-ecosystem",
  "international-diplomatic": "international-diplomatic-multilateral-ecosystem",
  "other-commercial-consumer-services": "consumer-personal-everyday-services",
};

export async function applyMaster28EcosystemTaxonomy(overrideDb?: any) {
  const db = overrideDb ?? (await getDb());
  if (!db) throw new Error("DB unavailable");

  const stats = { ecosystemsInserted: 0, ecosystemsUpdated: 0, subsectorsInserted: 0, subsectorsSkipped: 0, reparented: 0, reparentMissing: [] as string[] };

  // 1. Upsert the 28 ecosystem root nodes.
  for (const eco of ECOSYSTEMS) {
    const [existing] = await db.select({ id: organizationSectorTaxonomy.id }).from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, eco.slug)).limit(1);
    if (existing) {
      await db.update(organizationSectorTaxonomy).set({ label: eco.label, parentSlug: null, sortOrder: eco.sortOrder, isActive: true, isLeaf: false, updatedAt: new Date() }).where(eq(organizationSectorTaxonomy.id, existing.id));
      stats.ecosystemsUpdated++;
    } else {
      await db.insert(organizationSectorTaxonomy).values({
        slug: eco.slug, parentSlug: null, label: eco.label, jurisdiction: "KE", isCurated: true,
        level: 0, description: null, isActive: true, sortOrder: eco.sortOrder, isLeaf: false,
        metadata: { kind: "ecosystem", specSection: "MASTER KENYA ORGANIZATION & ECOSYSTEM CLASSIFICATION" },
      });
      stats.ecosystemsInserted++;
    }
  }

  // 2. Upsert each ecosystem's spec sub-sector list as direct children.
  for (const eco of ECOSYSTEMS) {
    for (let i = 0; i < eco.subsectors.length; i++) {
      const name = eco.subsectors[i]!;
      const slug = `${eco.slug}--${slugify(name)}`;
      const [existing] = await db.select({ id: organizationSectorTaxonomy.id }).from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, slug)).limit(1);
      if (existing) {
        stats.subsectorsSkipped++;
        continue;
      }
      await db.insert(organizationSectorTaxonomy).values({
        slug, parentSlug: eco.slug, label: name, jurisdiction: "KE", isCurated: true,
        level: 1, description: null, isActive: true, sortOrder: i, isLeaf: true,
        metadata: { kind: "sub-sector", ecosystemSlug: eco.slug },
      });
      stats.subsectorsInserted++;
    }
  }

  // 3. Reparent the 27 real, existing, already-populated legacy top-level
  // sector nodes under their correct ecosystem. This changes ONLY
  // parentSlug -- label, slug, id, description, isActive, and every
  // descendant node / organization_classifications row under it are
  // completely untouched, so no organization loses its classification and
  // no organization ID is affected.
  for (const [legacySlug, ecosystemSlug] of Object.entries(LEGACY_REPARENT_MAP)) {
    const [existing] = await db.select({ id: organizationSectorTaxonomy.id, parentSlug: organizationSectorTaxonomy.parentSlug })
      .from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, legacySlug)).limit(1);
    if (!existing) {
      stats.reparentMissing.push(legacySlug);
      continue;
    }
    if (existing.parentSlug !== ecosystemSlug) {
      await db.update(organizationSectorTaxonomy).set({ parentSlug: ecosystemSlug, updatedAt: new Date() }).where(eq(organizationSectorTaxonomy.id, existing.id));
      stats.reparented++;
    }
  }

  console.log("Master 28-ecosystem taxonomy applied:", JSON.stringify(stats, null, 2));
  return stats;
}

if ((import.meta as any).main) {
  applyMaster28EcosystemTaxonomy()
    .then(() => process.exit(0))
    .catch((err) => { console.error("FAILED:", err); process.exit(1); });
}
