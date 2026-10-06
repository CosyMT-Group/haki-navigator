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
  Globe,
  Mountain,
  Recycle,
  Banknote,
  FlaskConical,
  Shield,
  HeartHandshake,
  HandHelping,
  Trophy,
  Sparkles,
  Handshake,
  ShoppingBag,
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

// The 6 UI section groupings from the MASTER KENYA ORGANIZATION & ECOSYSTEM
// CLASSIFICATION spec -- every ecosystem belongs to exactly one.
export type EcosystemSection =
  | "Public & Governance"
  | "Economy & Enterprise"
  | "Knowledge & Human Systems"
  | "Society & Development"
  | "Culture & Consumer Economy"
  | "Representation & Networks";

export const ECOSYSTEM_SECTIONS: EcosystemSection[] = [
  "Public & Governance",
  "Economy & Enterprise",
  "Knowledge & Human Systems",
  "Society & Development",
  "Culture & Consumer Economy",
  "Representation & Networks",
];

export interface EcosystemDefinition {
  id: string;
  // Real organization_sector_taxonomy slug for this ecosystem's top-level
  // (parentSlug IS NULL) node -- used directly as the URL/query-param key
  // and as the join key into the live taxonomy tree, so this can never
  // silently drift from the database the way a hand-picked key could.
  key: string;
  name: string;
  // Must exactly match the real top-level organization_sector_taxonomy.label
  // for this ecosystem -- this is how BusinessDirectoryExplore.tsx resolves
  // "which real taxonomy node is this ecosystem" (see ecoTopNode there).
  categoryName: string;
  // Short, human-facing label for the gateway grid, compact selectors,
  // and breadcrumbs -- "Government" vs. the canonical `name`/`categoryName`
  // ("Government, Public Administration & Public Institutions"). Taxonomy
  // instruction (2026-10-06): display naming must be a presentation-layer
  // concern, never a reason to rename the real taxonomy. `name`/
  // `categoryName` stay the database's own label verbatim; `displayName`
  // is purely a UI convenience computed from it, never written back.
  displayName: string;
  section: EcosystemSection;
  icon: LucideIcon;
  color: string;
  description: string;
  // Kept for BusinessProfile.tsx's soft subcategory-label lookup and
  // BusinessDirectorySearch.tsx's optional domain-specific filter row --
  // both already degrade gracefully to nothing when empty. Deliberately
  // left empty rather than hand-authoring per-ecosystem example lists or
  // filter options for all 28 ecosystems in one pass -- the real structure
  // and counts always come live from organization_sector_taxonomy /
  // organization_classifications via getTaxonomyChildrenWithCounts, never
  // from this file.
  subcategories: EcosystemSubcategory[];
  domainFilters: DomainFilterField[];
}

// The 28 ecosystems, verbatim from the user's "MASTER KENYA ORGANIZATION &
// ECOSYSTEM CLASSIFICATION" spec, in spec order. `key`/`categoryName` match
// server/seeds/apply_master_28_ecosystem_taxonomy.ts exactly -- keep both
// files in sync if an ecosystem's slug or label ever changes there.
export const ECOSYSTEMS: EcosystemDefinition[] = [
  {
    id: "government", key: "government-public-administration-institutions",
    name: "Government, Public Administration & Public Institutions",
    categoryName: "Government, Public Administration & Public Institutions",
    displayName: "Government",
    section: "Public & Governance", icon: Landmark,
    color: "bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900 dark:hover:bg-indigo-950/70",
    description: "Ministries, state departments, counties, commissions and public authorities.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "finance", key: "finance-banking-insurance-capital",
    name: "Finance, Banking, Insurance & Capital",
    categoryName: "Finance, Banking, Insurance & Capital",
    displayName: "Finance",
    section: "Economy & Enterprise", icon: Banknote,
    color: "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900 dark:hover:bg-emerald-950/70",
    description: "Banks, SACCOs, insurance, capital markets, fintech and payments.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "agriculture", key: "agriculture-livestock-fisheries-food-systems",
    name: "Agriculture, Livestock, Fisheries & Food Systems",
    categoryName: "Agriculture, Livestock, Fisheries & Food Systems",
    displayName: "Agriculture",
    section: "Economy & Enterprise", icon: Leaf,
    color: "bg-green-50 text-green-600 border-green-100 hover:bg-green-100 dark:bg-green-950/40 dark:text-green-400 dark:border-green-900 dark:hover:bg-green-950/70",
    description: "Crop, livestock and fisheries production through to food processing and trade.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "manufacturing", key: "manufacturing-industrial-economy",
    name: "Manufacturing & Industrial Economy",
    categoryName: "Manufacturing & Industrial Economy",
    displayName: "Manufacturing",
    section: "Economy & Enterprise", icon: Factory,
    color: "bg-sky-50 text-sky-600 border-sky-100 hover:bg-sky-100 dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-900 dark:hover:bg-sky-950/70",
    description: "Industrial processing, chemicals, textiles, electronics and consumer goods manufacturing.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "trade", key: "trade-commerce-retail-distribution",
    name: "Trade, Commerce, Retail & Distribution",
    categoryName: "Trade, Commerce, Retail & Distribution",
    displayName: "Trade & Commerce",
    section: "Economy & Enterprise", icon: ShoppingCart,
    color: "bg-pink-50 text-pink-600 border-pink-100 hover:bg-pink-100 dark:bg-pink-950/40 dark:text-pink-400 dark:border-pink-900 dark:hover:bg-pink-950/70",
    description: "Wholesale, retail, e-commerce, import/export and commodity trading.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "technology", key: "technology-ict-digital-economy",
    name: "Technology, ICT & Digital Economy",
    categoryName: "Technology, ICT & Digital Economy",
    displayName: "Technology",
    section: "Economy & Enterprise", icon: Cpu,
    color: "bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-100 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900 dark:hover:bg-purple-950/70",
    description: "Telecoms, software, IT services, fintech/agritech/healthtech and digital platforms.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "energy", key: "energy-petroleum-water-utilities",
    name: "Energy, Petroleum, Water & Utilities",
    categoryName: "Energy, Petroleum, Water & Utilities",
    displayName: "Energy & Utilities",
    section: "Economy & Enterprise", icon: Zap,
    color: "bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900 dark:hover:bg-amber-950/70",
    description: "Electricity generation and distribution, petroleum, water supply and waste utilities.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "construction", key: "construction-engineering-built-environment",
    name: "Construction, Engineering & Built Environment",
    categoryName: "Construction, Engineering & Built Environment",
    displayName: "Construction & Engineering",
    section: "Economy & Enterprise", icon: HardHat,
    color: "bg-orange-50 text-orange-600 border-orange-100 hover:bg-orange-100 dark:bg-orange-950/40 dark:text-orange-400 dark:border-orange-900 dark:hover:bg-orange-950/70",
    description: "Contractors, civil/structural engineering, architecture and infrastructure development.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "real-estate", key: "land-housing-real-estate-property",
    name: "Land, Housing, Real Estate & Property",
    categoryName: "Land, Housing, Real Estate & Property",
    displayName: "Real Estate & Property",
    section: "Economy & Enterprise", icon: HomeIcon,
    color: "bg-cyan-50 text-cyan-600 border-cyan-100 hover:bg-cyan-100 dark:bg-cyan-950/40 dark:text-cyan-400 dark:border-cyan-900 dark:hover:bg-cyan-950/70",
    description: "Land administration, property development, real estate agencies and housing.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "transport", key: "transport-logistics-mobility",
    name: "Transport, Logistics & Mobility",
    categoryName: "Transport, Logistics & Mobility",
    displayName: "Transport & Logistics",
    section: "Economy & Enterprise", icon: Truck,
    color: "bg-teal-50 text-teal-600 border-teal-100 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-400 dark:border-teal-900 dark:hover:bg-teal-950/70",
    description: "Road, rail, aviation and maritime transport, freight, logistics and last-mile delivery.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "healthcare", key: "healthcare-pharmaceuticals-life-sciences",
    name: "Healthcare, Pharmaceuticals & Life Sciences",
    categoryName: "Healthcare, Pharmaceuticals & Life Sciences",
    displayName: "Healthcare & Life Sciences",
    section: "Knowledge & Human Systems", icon: HeartPulse,
    color: "bg-rose-50 text-rose-600 border-rose-100 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900 dark:hover:bg-rose-950/70",
    description: "Hospitals, clinics, pharmaceuticals, diagnostics and health insurance.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "education", key: "education-training-research-skills",
    name: "Education, Training, Research & Skills",
    categoryName: "Education, Training, Research & Skills",
    displayName: "Education",
    section: "Knowledge & Human Systems", icon: GraduationCap,
    color: "bg-yellow-50 text-yellow-700 border-yellow-100 hover:bg-yellow-100 dark:bg-yellow-950/40 dark:text-yellow-400 dark:border-yellow-900 dark:hover:bg-yellow-950/70",
    description: "Schools, universities, TVET, vocational training and research institutions.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "tourism", key: "tourism-hospitality-travel-culture-heritage",
    name: "Tourism, Hospitality, Travel, Culture & Heritage",
    categoryName: "Tourism, Hospitality, Travel, Culture & Heritage",
    displayName: "Tourism & Hospitality",
    section: "Culture & Consumer Economy", icon: Bed,
    color: "bg-fuchsia-50 text-fuchsia-600 border-fuchsia-100 hover:bg-fuchsia-100 dark:bg-fuchsia-950/40 dark:text-fuchsia-400 dark:border-fuchsia-900 dark:hover:bg-fuchsia-950/70",
    description: "Hotels, tour operators, attractions, heritage sites and events.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "media", key: "media-communications-creative-economy",
    name: "Media, Communications & Creative Economy",
    categoryName: "Media, Communications & Creative Economy",
    displayName: "Media & Creative",
    section: "Culture & Consumer Economy", icon: Radio,
    color: "bg-violet-50 text-violet-600 border-violet-100 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-900 dark:hover:bg-violet-950/70",
    description: "TV, radio, publishing, advertising, film, music and design.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "professional-services", key: "professional-business-corporate-services",
    name: "Professional, Business & Corporate Services",
    categoryName: "Professional, Business & Corporate Services",
    displayName: "Professional Services",
    section: "Economy & Enterprise", icon: Briefcase,
    color: "bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900 dark:hover:bg-blue-950/70",
    description: "Accounting, consulting, HR, marketing, procurement and corporate advisory.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "science", key: "science-innovation-research-knowledge-economy",
    name: "Science, Innovation, Research & Knowledge Economy",
    categoryName: "Science, Innovation, Research & Knowledge Economy",
    displayName: "Science & Innovation",
    section: "Knowledge & Human Systems", icon: FlaskConical,
    color: "bg-lime-50 text-lime-700 border-lime-100 hover:bg-lime-100 dark:bg-lime-950/40 dark:text-lime-400 dark:border-lime-900 dark:hover:bg-lime-950/70",
    description: "Research institutions, innovation hubs, incubators and technology transfer.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "mining", key: "mining-minerals-forestry-natural-resources",
    name: "Mining, Minerals, Forestry & Natural Resources",
    categoryName: "Mining, Minerals, Forestry & Natural Resources",
    displayName: "Natural Resources",
    section: "Economy & Enterprise", icon: Mountain,
    color: "bg-stone-50 text-stone-600 border-stone-100 hover:bg-stone-100 dark:bg-stone-950/40 dark:text-stone-400 dark:border-stone-900 dark:hover:bg-stone-950/70",
    description: "Mining, mineral processing, quarrying, forestry and resource exploration.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "environment", key: "environment-climate-conservation",
    name: "Environment, Climate & Conservation",
    categoryName: "Environment, Climate & Conservation",
    displayName: "Environment & Climate",
    section: "Society & Development", icon: Recycle,
    color: "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900 dark:hover:bg-emerald-950/70",
    description: "Conservation, wildlife, climate action, carbon markets and environmental consulting.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "legal-security", key: "legal-justice-security-emergency-services",
    name: "Legal, Justice, Security & Emergency Services",
    categoryName: "Legal, Justice, Security & Emergency Services",
    displayName: "Legal & Security",
    section: "Public & Governance", icon: Scale,
    color: "bg-slate-50 text-slate-600 border-slate-100 hover:bg-slate-100 dark:bg-slate-900/40 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-900/70",
    description: "Courts, legal services, police, private security, fire and emergency response.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "defence", key: "defence-strategic-security",
    name: "Defence & Strategic Security",
    categoryName: "Defence & Strategic Security",
    displayName: "Defence & Security",
    section: "Public & Governance", icon: Shield,
    color: "bg-zinc-50 text-zinc-700 border-zinc-100 hover:bg-zinc-100 dark:bg-zinc-900/40 dark:text-zinc-300 dark:border-zinc-800 dark:hover:bg-zinc-900/70",
    description: "Military, defence research, border and maritime security institutions.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "labour", key: "labour-employment-workforce",
    name: "Labour, Employment & Workforce",
    categoryName: "Labour, Employment & Workforce",
    displayName: "Labour & Employment",
    section: "Society & Development", icon: Users,
    color: "bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900 dark:hover:bg-amber-950/70",
    description: "Trade unions, employer associations, recruitment and workforce development.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "ngos", key: "ngos-civil-society-humanitarian-development",
    name: "NGOs, Civil Society, Humanitarian & Development",
    categoryName: "NGOs, Civil Society, Humanitarian & Development",
    displayName: "NGOs & Civil Society",
    section: "Society & Development", icon: HeartHandshake,
    color: "bg-violet-50 text-violet-700 border-violet-100 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900 dark:hover:bg-violet-950/70",
    description: "NGOs, foundations, community-based organizations and humanitarian agencies.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "social-protection", key: "social-protection-community-human-development",
    name: "Social Protection, Community & Human Development",
    categoryName: "Social Protection, Community & Human Development",
    displayName: "Social Development",
    section: "Society & Development", icon: HandHelping,
    color: "bg-rose-50 text-rose-700 border-rose-100 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900 dark:hover:bg-rose-950/70",
    description: "Social protection, disability and child services, and community development.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "sports", key: "sports-recreation-wellness",
    name: "Sports, Recreation & Wellness",
    categoryName: "Sports, Recreation & Wellness",
    displayName: "Sports & Recreation",
    section: "Culture & Consumer Economy", icon: Trophy,
    color: "bg-orange-50 text-orange-700 border-orange-100 hover:bg-orange-100 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-900 dark:hover:bg-orange-950/70",
    description: "Sports federations, clubs, fitness facilities and sports management.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "religious", key: "religious-faith-ecosystem",
    name: "Religious & Faith Ecosystem",
    categoryName: "Religious & Faith Ecosystem",
    displayName: "Faith",
    section: "Society & Development", icon: Sparkles,
    color: "bg-indigo-50 text-indigo-700 border-indigo-100 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900 dark:hover:bg-indigo-950/70",
    description: "Churches, mosques, temples and faith-based organizations.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "business-associations", key: "business-associations-chambers-professional-bodies",
    name: "Business Associations, Chambers & Professional Bodies",
    categoryName: "Business Associations, Chambers & Professional Bodies",
    displayName: "Associations",
    section: "Representation & Networks", icon: Handshake,
    color: "bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900 dark:hover:bg-blue-950/70",
    description: "Chambers of commerce, sector/industry associations and professional bodies.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "international", key: "international-diplomatic-multilateral-ecosystem",
    name: "International, Diplomatic & Multilateral Ecosystem",
    categoryName: "International, Diplomatic & Multilateral Ecosystem",
    displayName: "International & Diplomatic",
    section: "Representation & Networks", icon: Globe,
    color: "bg-teal-50 text-teal-700 border-teal-100 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-900 dark:hover:bg-teal-950/70",
    description: "Embassies, high commissions, UN agencies and multilateral institutions.",
    subcategories: [], domainFilters: [],
  },
  {
    id: "consumer-services", key: "consumer-personal-everyday-services",
    name: "Consumer, Personal & Everyday Services",
    categoryName: "Consumer, Personal & Everyday Services",
    displayName: "Consumer Services",
    section: "Culture & Consumer Economy", icon: ShoppingBag,
    color: "bg-pink-50 text-pink-700 border-pink-100 hover:bg-pink-100 dark:bg-pink-950/40 dark:text-pink-300 dark:border-pink-900 dark:hover:bg-pink-950/70",
    description: "Beauty, personal care, cleaning, repairs and other everyday consumer services.",
    subcategories: [], domainFilters: [],
  },
];

/**
 * Normalizes an arbitrary key/free-text category string to a real ecosystem
 * key. Tries an exact key/slug/label match first (the reliable path for any
 * new code passing a real taxonomy slug or label), then falls back to
 * keyword heuristics for legacy free-text business_profiles.category/
 * subcategory/industry values that predate the taxonomy.
 */
export function normalizeEcosystemKey(keyOrCategory?: string): string | null {
  if (!keyOrCategory || keyOrCategory === "All") return null;
  const q = keyOrCategory.toLowerCase().trim();

  const direct = ECOSYSTEMS.find(
    (e) => e.key === q || e.categoryName.toLowerCase() === q || e.name.toLowerCase() === q
  );
  if (direct) return direct.key;

  if (q.includes("govt") || q.includes("government") || q.includes("public administration")) return "government-public-administration-institutions";
  if (q.includes("bank") || q.includes("sacco") || q.includes("insur") || q.includes("financ") || q.includes("capital")) return "finance-banking-insurance-capital";
  if (q.includes("agri") || q.includes("farm") || q.includes("livestock") || q.includes("fisher")) return "agriculture-livestock-fisheries-food-systems";
  if (q.includes("manufact") || q.includes("factory") || q.includes("industrial")) return "manufacturing-industrial-economy";
  if (q.includes("retail") || q.includes("wholesale") || q.includes("trade") || q.includes("commerce") || q.includes("e-commerce")) return "trade-commerce-retail-distribution";
  if (q.includes("tech") || q.includes("software") || q.includes("digital") || q.includes("ict") || q.includes("telecom")) return "technology-ict-digital-economy";
  if (q.includes("energy") || q.includes("petroleum") || q.includes("water") || q.includes("utilit") || q.includes("electric")) return "energy-petroleum-water-utilities";
  if (q.includes("construct") || q.includes("engineering") || q.includes("contractor")) return "construction-engineering-built-environment";
  if (q.includes("real estate") || q.includes("housing") || q.includes("land") || q.includes("property")) return "land-housing-real-estate-property";
  if (q.includes("transport") || q.includes("logistic") || q.includes("freight") || q.includes("mobility") || q.includes("courier")) return "transport-logistics-mobility";
  if (q.includes("health") || q.includes("hospital") || q.includes("clinic") || q.includes("pharma")) return "healthcare-pharmaceuticals-life-sciences";
  if (q.includes("edu") || q.includes("univer") || q.includes("school") || q.includes("tvet") || q.includes("training")) return "education-training-research-skills";
  if (q.includes("tourism") || q.includes("hotel") || q.includes("hospitality") || q.includes("travel") || q.includes("heritage")) return "tourism-hospitality-travel-culture-heritage";
  if (q.includes("media") || q.includes("broadcast") || q.includes("publish") || q.includes("advertis") || q.includes("creative")) return "media-communications-creative-economy";
  if (q.includes("legal") && (q.includes("professional") || q.includes("business") || q.includes("corporate"))) return "professional-business-corporate-services";
  if (q.includes("consult") || q.includes("accounting") || q.includes("audit") || q.includes("hr ") || q.includes("human resource")) return "professional-business-corporate-services";
  if (q.includes("research") || q.includes("innovation") || q.includes("incubat") || q.includes("science")) return "science-innovation-research-knowledge-economy";
  if (q.includes("mining") || q.includes("mineral") || q.includes("quarry") || q.includes("forestry")) return "mining-minerals-forestry-natural-resources";
  if (q.includes("environment") || q.includes("climate") || q.includes("conservation") || q.includes("waste") || q.includes("recycl")) return "environment-climate-conservation";
  if (q.includes("defence") || q.includes("defense") || q.includes("military")) return "defence-strategic-security";
  if (q.includes("legal") || q.includes("law") || q.includes("advocate") || q.includes("judic") || q.includes("polic") || q.includes("security")) return "legal-justice-security-emergency-services";
  if (q.includes("labour") || q.includes("labor") || q.includes("employ") || q.includes("workforce") || q.includes("union")) return "labour-employment-workforce";
  if (q.includes("ngo") || q.includes("foundation") || q.includes("humanitarian") || q.includes("civil society")) return "ngos-civil-society-humanitarian-development";
  if (q.includes("social protection") || q.includes("disability") || q.includes("child protection") || q.includes("community development")) return "social-protection-community-human-development";
  if (q.includes("sport") || q.includes("recreation") || q.includes("fitness") || q.includes("gym")) return "sports-recreation-wellness";
  if (q.includes("church") || q.includes("mosque") || q.includes("temple") || q.includes("faith") || q.includes("religio")) return "religious-faith-ecosystem";
  if (q.includes("chamber") || q.includes("association") || q.includes("professional bod")) return "business-associations-chambers-professional-bodies";
  if (q.includes("embassy") || q.includes("diplomat") || q.includes("high commission") || q.includes("multilateral") || q.includes("international")) return "international-diplomatic-multilateral-ecosystem";
  if (q.includes("beauty") || q.includes("personal care") || q.includes("consumer service")) return "consumer-personal-everyday-services";

  return null;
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
      label: eco.displayName,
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
