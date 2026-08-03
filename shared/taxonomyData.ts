/**
 * taxonomyData.ts
 * Shared canonical taxonomy categories for HAKI Navigator.
 * Serves as the authoritative taxonomy dataset for DB seeding and as an in-memory fallback
 * when database is unseeded or running without DATABASE_URL.
 */

export interface TaxonomyCategoryItem {
  id?: number;
  slug: string;
  parentSlug: string | null;
  jurisdiction: string;
  label: string;
  description: string;
  icon: string;
  colorToken: string;
  sortOrder: number;
  isPinned: boolean;
  isActive: boolean;
  exampleQuery: string | null;
  journeyDomain: string | null;
  synonyms?: string[];
  aliases?: string[];
  searchKeywords?: string[];
}

export const CANONICAL_TAXONOMY_CATEGORIES: TaxonomyCategoryItem[] = [
  // ══════════════════════════════════════════════════════════════════════════
  // TOP-LEVEL CATEGORIES
  // ══════════════════════════════════════════════════════════════════════════
  {
    slug: "identity",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Identity & Personal Documents",
    description: "National IDs, passports, birth certificates, and all personal documents",
    icon: "id-card",
    colorToken: "blue",
    sortOrder: 10,
    isPinned: true,
    isActive: true,
    exampleQuery: "I need help with my identity documents",
    journeyDomain: "government",
  },
  {
    slug: "law-rights",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Law, Rights & Justice",
    description: "Legal aid, courts, rights, disputes, and justice services",
    icon: "scale",
    colorToken: "purple",
    sortOrder: 20,
    isPinned: true,
    isActive: true,
    exampleQuery: "I need legal help or advice about my rights",
    journeyDomain: "legal",
  },
  {
    slug: "health",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Health & Medical",
    description: "Hospitals, SHA, emergency care, maternal health, and medical services",
    icon: "heart",
    colorToken: "rose",
    sortOrder: 30,
    isPinned: true,
    isActive: true,
    exampleQuery: "I need health or medical help",
    journeyDomain: "healthcare",
  },
  {
    slug: "emergencies",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Emergencies",
    description: "Accidents, fire, floods, missing persons, and emergency contacts",
    icon: "siren",
    colorToken: "red",
    sortOrder: 40,
    isPinned: true,
    isActive: true,
    exampleQuery: "This is an emergency",
    journeyDomain: null,
  },
  {
    slug: "business",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Business & Entrepreneurship",
    description: "Register a business, permits, licences, tax, and compliance",
    icon: "briefcase",
    colorToken: "indigo",
    sortOrder: 50,
    isPinned: false,
    isActive: true,
    exampleQuery: "I want to start or register a business",
    journeyDomain: "business",
  },
  {
    slug: "money-tax",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Money, Tax & Finance",
    description: "KRA PIN, tax filing, VAT, PAYE, grants, loans, and financial assistance",
    icon: "banknote",
    colorToken: "emerald",
    sortOrder: 60,
    isPinned: false,
    isActive: true,
    exampleQuery: "I need help with tax, money, or financial matters",
    journeyDomain: "finance",
  },
  {
    slug: "education",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Education & Skills",
    description: "Schools, university admission, scholarships, HELB, TVET, and certifications",
    icon: "graduation-cap",
    colorToken: "amber",
    sortOrder: 70,
    isPinned: false,
    isActive: true,
    exampleQuery: "I need help with education or skills training",
    journeyDomain: "education",
  },
  {
    slug: "employment",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Employment & Labour",
    description: "Job search, labour rights, work permits, NSSF, and workplace complaints",
    icon: "hard-hat",
    colorToken: "teal",
    sortOrder: 80,
    isPinned: false,
    isActive: true,
    exampleQuery: "I need help with employment or labour rights",
    journeyDomain: "employment",
  },
  {
    slug: "land-housing",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Land, Housing & Property",
    description: "Land search, title deeds, rent disputes, building approval, and affordable housing",
    icon: "home",
    colorToken: "orange",
    sortOrder: 90,
    isPinned: false,
    isActive: true,
    exampleQuery: "I need help with land, housing, or property",
    journeyDomain: "housing",
  },
  {
    slug: "transport-travel",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Transport & Travel",
    description: "NTSA, vehicle registration, driving licence, immigration, visas, and border services",
    icon: "car",
    colorToken: "cyan",
    sortOrder: 100,
    isPinned: false,
    isActive: true,
    exampleQuery: "I need help with transport, travel, or immigration",
    journeyDomain: "transport",
  },
  {
    slug: "agriculture",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Agriculture & Environment",
    description: "Farm support, fertilizer, livestock, fisheries, forestry, and climate services",
    icon: "sprout",
    colorToken: "green",
    sortOrder: 110,
    isPinned: false,
    isActive: true,
    exampleQuery: "I need help with farming, agriculture, or environment",
    journeyDomain: "agriculture",
  },
  {
    slug: "family-community",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Family & Community",
    description: "Marriage, adoption, child services, elderly support, disability, and social protection",
    icon: "users",
    colorToken: "pink",
    sortOrder: 120,
    isPinned: false,
    isActive: true,
    exampleQuery: "I need help with family or community services",
    journeyDomain: "social",
  },
  {
    slug: "opportunities",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Opportunities",
    description: "Scholarships, grants, tenders, NGO opportunities, youth and women programmes",
    icon: "gift",
    colorToken: "violet",
    sortOrder: 130,
    isPinned: false,
    isActive: true,
    exampleQuery: "I am looking for opportunities, grants, or funding",
    journeyDomain: "opportunity",
  },
  {
    slug: "find-services",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Find Services Near Me",
    description: "Government offices, Huduma Centres, hospitals, police stations, courts, and more",
    icon: "map-pin",
    colorToken: "sky",
    sortOrder: 140,
    isPinned: false,
    isActive: true,
    exampleQuery: "I want to find a service near me",
    journeyDomain: null,
  },
  {
    slug: "organisations",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Organisations & Contacts",
    description: "Ministries, agencies, counties, regulators, NGOs, and emergency contacts",
    icon: "building-2",
    colorToken: "slate",
    sortOrder: 150,
    isPinned: false,
    isActive: true,
    exampleQuery: "I want to contact a government organisation",
    journeyDomain: null,
  },
  {
    slug: "laws-guides",
    parentSlug: null,
    jurisdiction: "KE",
    label: "Laws, Rights & Guides",
    description: "Your rights, government procedures, citizen guides, regulations, and FAQs",
    icon: "book-open",
    colorToken: "lime",
    sortOrder: 160,
    isPinned: false,
    isActive: true,
    exampleQuery: "I want to understand my rights or read a guide",
    journeyDomain: null,
  },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Identity & Personal Documents
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "identity-first-id", parentSlug: "identity", jurisdiction: "KE", label: "First National ID", description: "First time application for Kenyan National Identity Card", icon: "id-card", colorToken: "blue", sortOrder: 10, isPinned: true, isActive: true, exampleQuery: "I need to get my first national ID", journeyDomain: "government" },
  { slug: "identity-replace-id", parentSlug: "identity", jurisdiction: "KE", label: "Replace Lost ID", description: "Replacement of lost, damaged, or defaced ID card", icon: "refresh-cw", colorToken: "blue", sortOrder: 20, isPinned: true, isActive: true, exampleQuery: "I lost my national ID and need a replacement", journeyDomain: "government" },
  { slug: "identity-passport", parentSlug: "identity", jurisdiction: "KE", label: "Passport", description: "Kenyan e-passport application and renewal", icon: "book", colorToken: "blue", sortOrder: 30, isPinned: true, isActive: true, exampleQuery: "I need to apply for a Kenyan passport", journeyDomain: "government" },
  { slug: "identity-birth-cert", parentSlug: "identity", jurisdiction: "KE", label: "Birth Certificate", description: "Birth registration and certificate issuance", icon: "baby", colorToken: "blue", sortOrder: 40, isPinned: false, isActive: true, exampleQuery: "I need to register a birth or get a birth certificate", journeyDomain: "government" },
  { slug: "identity-death-cert", parentSlug: "identity", jurisdiction: "KE", label: "Death Certificate", description: "Death registration and official certificate", icon: "file-text", colorToken: "blue", sortOrder: 50, isPinned: false, isActive: true, exampleQuery: "I need to register a death or get a death certificate", journeyDomain: "government" },
  { slug: "identity-marriage-cert", parentSlug: "identity", jurisdiction: "KE", label: "Marriage Certificate", description: "Civil, Christian, Muslim, and customary marriage registration", icon: "heart-handshake", colorToken: "blue", sortOrder: 60, isPinned: false, isActive: true, exampleQuery: "I need a marriage certificate", journeyDomain: "government" },
  { slug: "identity-divorce-cert", parentSlug: "identity", jurisdiction: "KE", label: "Divorce Certificate", description: "Divorce decree and legal dissolution records", icon: "file-x", colorToken: "blue", sortOrder: 70, isPinned: false, isActive: true, exampleQuery: "I need a divorce certificate", journeyDomain: "legal" },
  { slug: "identity-driving-lic", parentSlug: "identity", jurisdiction: "KE", label: "Driving Licence", description: "NTSA smart driving licence application and renewal", icon: "car", colorToken: "blue", sortOrder: 80, isPinned: false, isActive: true, exampleQuery: "I need to get or renew a driving licence", journeyDomain: "transport" },
  { slug: "identity-good-conduct", parentSlug: "identity", jurisdiction: "KE", label: "Good Conduct Certificate", description: "Police clearance certificate via DCI", icon: "shield-check", colorToken: "blue", sortOrder: 90, isPinned: true, isActive: true, exampleQuery: "I need a certificate of good conduct", journeyDomain: "government" },
  { slug: "identity-alien-card", parentSlug: "identity", jurisdiction: "KE", label: "Alien Card", description: "Foreign national registration card", icon: "globe", colorToken: "blue", sortOrder: 100, isPinned: false, isActive: true, exampleQuery: "I need an alien card or foreign national ID", journeyDomain: "immigration" },
  { slug: "identity-refugee-docs", parentSlug: "identity", jurisdiction: "KE", label: "Refugee Documents", description: "Refugee ID card and movement pass", icon: "file-check", colorToken: "blue", sortOrder: 110, isPinned: false, isActive: true, exampleQuery: "I need refugee documents", journeyDomain: "immigration" },
  { slug: "identity-voter-reg", parentSlug: "identity", jurisdiction: "KE", label: "Voter Registration", description: "IEBC voter registration and polling station status", icon: "check-square", colorToken: "blue", sortOrder: 120, isPinned: false, isActive: true, exampleQuery: "I want to register as a voter", journeyDomain: "government" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Law, Rights & Justice
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "law-report-crime", parentSlug: "law-rights", jurisdiction: "KE", label: "Report a Crime", description: "Police station reporting, OB number, and emergency police response", icon: "alert-triangle", colorToken: "purple", sortOrder: 10, isPinned: true, isActive: true, exampleQuery: "I want to report a crime", journeyDomain: "legal" },
  { slug: "law-arrest-bail", parentSlug: "law-rights", jurisdiction: "KE", label: "Arrest & Bail Guidance", description: "Constitutional rights upon arrest, cash bail, and bond terms", icon: "shield-alert", colorToken: "purple", sortOrder: 20, isPinned: true, isActive: true, exampleQuery: "I was arrested or someone I know was arrested", journeyDomain: "legal" },
  { slug: "law-court-services", parentSlug: "law-rights", jurisdiction: "KE", label: "Court Services", description: "e-Filing, case status lookup, cause list, and court directions", icon: "gavel", colorToken: "purple", sortOrder: 30, isPinned: false, isActive: true, exampleQuery: "I need to go to court or file a case", journeyDomain: "legal" },
  { slug: "law-legal-aid", parentSlug: "law-rights", jurisdiction: "KE", label: "Legal Aid", description: "National Legal Aid Service (NLAS) and pro bono legal counsel", icon: "scale", colorToken: "purple", sortOrder: 40, isPinned: true, isActive: true, exampleQuery: "I need free legal aid or a lawyer", journeyDomain: "legal" },
  { slug: "law-small-claims", parentSlug: "law-rights", jurisdiction: "KE", label: "Small Claims", description: "Fast-track resolution for monetary claims under KES 1,000,000", icon: "coins", colorToken: "purple", sortOrder: 50, isPinned: false, isActive: true, exampleQuery: "I want to file a small claims case", journeyDomain: "legal" },
  { slug: "law-consumer-rights", parentSlug: "law-rights", jurisdiction: "KE", label: "Consumer Rights", description: "Complaints against unfair trade practices and defective goods", icon: "shopping-bag", colorToken: "purple", sortOrder: 60, isPinned: false, isActive: true, exampleQuery: "I have a consumer rights complaint", journeyDomain: "legal" },
  { slug: "law-land-disputes", parentSlug: "law-rights", jurisdiction: "KE", label: "Land Disputes", description: "Environment and Land Court (ELC) and local land tribunal guidance", icon: "map", colorToken: "purple", sortOrder: 70, isPinned: false, isActive: true, exampleQuery: "I have a land dispute", journeyDomain: "housing" },
  { slug: "law-employment-disputes", parentSlug: "law-rights", jurisdiction: "KE", label: "Employment Disputes", description: "Unfair dismissal, unpaid wages, and Labour Court (ELRC)", icon: "briefcase", colorToken: "purple", sortOrder: 80, isPinned: false, isActive: true, exampleQuery: "I have an employment dispute", journeyDomain: "employment" },
  { slug: "law-family-law", parentSlug: "law-rights", jurisdiction: "KE", label: "Family Law", description: "Child custody, maintenance orders, divorce, and succession", icon: "users", colorToken: "purple", sortOrder: 90, isPinned: false, isActive: true, exampleQuery: "I need help with family law matters", journeyDomain: "legal" },
  { slug: "law-domestic-violence", parentSlug: "law-rights", jurisdiction: "KE", label: "Domestic Violence & GBV", description: "Protection orders, emergency rescue, and GBV helpline 1195", icon: "shield-alert", colorToken: "purple", sortOrder: 100, isPinned: true, isActive: true, exampleQuery: "I am experiencing domestic violence", journeyDomain: "legal" },
  { slug: "law-child-protection", parentSlug: "law-rights", jurisdiction: "KE", label: "Child Protection", description: "Child rescue, Childline 116, and children's court guidance", icon: "baby", colorToken: "purple", sortOrder: 110, isPinned: false, isActive: true, exampleQuery: "I need to report child abuse or get child protection help", journeyDomain: "legal" },
  { slug: "law-human-rights", parentSlug: "law-rights", jurisdiction: "KE", label: "Human Rights", description: "Reporting police misconduct (IPOA) and KNCHR human rights violations", icon: "heart-handshake", colorToken: "purple", sortOrder: 120, isPinned: false, isActive: true, exampleQuery: "My human rights have been violated", journeyDomain: "legal" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Health & Medical
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "health-find-hospital", parentSlug: "health", jurisdiction: "KE", label: "Find a Hospital", description: "Level 2 to Level 6 public and accredited health facilities", icon: "hospital", colorToken: "rose", sortOrder: 10, isPinned: true, isActive: true, exampleQuery: "I need to find a hospital near me", journeyDomain: "healthcare" },
  { slug: "health-emergency-care", parentSlug: "health", jurisdiction: "KE", label: "Emergency Care", description: "Urgent casualty response, trauma units, and intensive care", icon: "siren", colorToken: "rose", sortOrder: 20, isPinned: true, isActive: true, exampleQuery: "I need emergency medical care", journeyDomain: "healthcare" },
  { slug: "health-ambulance", parentSlug: "health", jurisdiction: "KE", label: "Ambulance", description: "Red Cross, St. John, and county emergency dispatch hotlines", icon: "truck", colorToken: "rose", sortOrder: 30, isPinned: true, isActive: true, exampleQuery: "I need an ambulance", journeyDomain: "healthcare" },
  { slug: "health-sha-register", parentSlug: "health", jurisdiction: "KE", label: "SHA Registration", description: "Social Health Authority (SHA) registration and household onboarding", icon: "clipboard-check", colorToken: "rose", sortOrder: 40, isPinned: true, isActive: true, exampleQuery: "I want to register for SHA health insurance", journeyDomain: "healthcare" },
  { slug: "health-sha-claims", parentSlug: "health", jurisdiction: "KE", label: "SHA Claims", description: "Pre-authorization, benefit package check, and facility claims", icon: "file-check", colorToken: "rose", sortOrder: 50, isPinned: false, isActive: true, exampleQuery: "I want to make a SHA health insurance claim", journeyDomain: "healthcare" },
  { slug: "health-maternal", parentSlug: "health", jurisdiction: "KE", label: "Maternal Health", description: "Linda Mama, antenatal clinic visits, and free delivery services", icon: "baby", colorToken: "rose", sortOrder: 60, isPinned: false, isActive: true, exampleQuery: "I need maternal health services", journeyDomain: "healthcare" },
  { slug: "health-mental", parentSlug: "health", jurisdiction: "KE", label: "Mental Health", description: "Tele-counseling, suicide crisis hotlines, and psychiatric care", icon: "brain", colorToken: "rose", sortOrder: 70, isPinned: true, isActive: true, exampleQuery: "I need mental health support", journeyDomain: "healthcare" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Emergencies
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "emergency-accident", parentSlug: "emergencies", jurisdiction: "KE", label: "Accident", description: "Road traffic accidents, transport emergencies, and casualty dispatch", icon: "car", colorToken: "red", sortOrder: 10, isPinned: true, isActive: true, exampleQuery: "There has been an accident", journeyDomain: "transport" },
  { slug: "emergency-fire", parentSlug: "emergencies", jurisdiction: "KE", label: "Fire", description: "Building fires, structural explosions, and fire brigade dispatch", icon: "flame", colorToken: "red", sortOrder: 20, isPinned: true, isActive: true, exampleQuery: "There is a fire emergency", journeyDomain: null },
  { slug: "emergency-flood", parentSlug: "emergencies", jurisdiction: "KE", label: "Flood", description: "Flash flood submergence, water rescue, and disaster relief", icon: "waves", colorToken: "red", sortOrder: 30, isPinned: true, isActive: true, exampleQuery: "There is a flood emergency", journeyDomain: null },
  { slug: "emergency-missing-child", parentSlug: "emergencies", jurisdiction: "KE", label: "Missing Child", description: "Urgent child search alert and police coordination", icon: "baby", colorToken: "red", sortOrder: 40, isPinned: true, isActive: true, exampleQuery: "A child is missing", journeyDomain: "social" },
  { slug: "emergency-missing-person", parentSlug: "emergencies", jurisdiction: "KE", label: "Missing Person", description: "Adult missing person alert and police OB reporting", icon: "user", colorToken: "red", sortOrder: 50, isPinned: false, isActive: true, exampleQuery: "A person is missing", journeyDomain: "social" },
  { slug: "emergency-poisoning", parentSlug: "emergencies", jurisdiction: "KE", label: "Poisoning", description: "Toxic chemical ingestion, food poisoning, and poison hotline", icon: "skull", colorToken: "red", sortOrder: 60, isPinned: true, isActive: true, exampleQuery: "Someone has been poisoned", journeyDomain: "healthcare" },
  { slug: "emergency-breakdown", parentSlug: "emergencies", jurisdiction: "KE", label: "Road Breakdown", description: "Highway towing, vehicle mechanical fault, and AA assistance", icon: "wrench", colorToken: "red", sortOrder: 70, isPinned: false, isActive: true, exampleQuery: "My vehicle has broken down on the road", journeyDomain: "transport" },
  { slug: "emergency-security", parentSlug: "emergencies", jurisdiction: "KE", label: "Security Emergency", description: "Active burglary, robbery in progress, or immediate threat to life", icon: "shield-alert", colorToken: "red", sortOrder: 80, isPinned: true, isActive: true, exampleQuery: "There is a security emergency", journeyDomain: "legal" },
  { slug: "emergency-contacts", parentSlug: "emergencies", jurisdiction: "KE", label: "Emergency Contacts", description: "National toll-free emergency numbers (999, 112, 911, 1195)", icon: "phone", colorToken: "red", sortOrder: 100, isPinned: true, isActive: true, exampleQuery: "I need emergency contact numbers", journeyDomain: null },
  { slug: "emergency-first-aid", parentSlug: "emergencies", jurisdiction: "KE", label: "First Aid Guides", description: "Step-by-step CPR, choking, bleeding, and burn management protocols", icon: "heart-pulse", colorToken: "red", sortOrder: 110, isPinned: true, isActive: true, exampleQuery: "I need first aid guidance", journeyDomain: "healthcare" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Business & Entrepreneurship
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "biz-register", parentSlug: "business", jurisdiction: "KE", label: "Register a Business", description: "eCitizen business registration service (BRS)", icon: "building-2", colorToken: "indigo", sortOrder: 10, isPinned: false, isActive: true, exampleQuery: "I want to register a business", journeyDomain: "business" },
  { slug: "biz-name-search", parentSlug: "business", jurisdiction: "KE", label: "Business Name Search", description: "Check availability and reserve a business name on BRS", icon: "search", colorToken: "indigo", sortOrder: 20, isPinned: false, isActive: true, exampleQuery: "I want to search for a business name", journeyDomain: "business" },
  { slug: "biz-sole-proprietorship", parentSlug: "business", jurisdiction: "KE", label: "Sole Proprietorship", description: "Business name registration for individual entrepreneurs", icon: "user", colorToken: "indigo", sortOrder: 30, isPinned: false, isActive: true, exampleQuery: "I want to register as a sole proprietor", journeyDomain: "business" },
  { slug: "biz-company-reg", parentSlug: "business", jurisdiction: "KE", label: "Company Registration", description: "Private limited company incorporation (CR1, CR2, CR8 forms)", icon: "landmark", colorToken: "indigo", sortOrder: 40, isPinned: false, isActive: true, exampleQuery: "I want to register a company", journeyDomain: "business" },
  { slug: "biz-permits", parentSlug: "business", jurisdiction: "KE", label: "Business Permits", description: "Single Business Permit (SBP) from county government", icon: "file-check", colorToken: "indigo", sortOrder: 50, isPinned: false, isActive: true, exampleQuery: "I need a business permit or licence", journeyDomain: "business" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Money, Tax & Finance
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "tax-kra-pin", parentSlug: "money-tax", jurisdiction: "KE", label: "KRA PIN", description: "Individual and non-individual KRA PIN registration on iTax", icon: "hash", colorToken: "emerald", sortOrder: 10, isPinned: true, isActive: true, exampleQuery: "I need to get a KRA PIN", journeyDomain: "finance" },
  { slug: "tax-filing", parentSlug: "money-tax", jurisdiction: "KE", label: "Tax Filing", description: "Annual income tax returns filing and nil return submissions", icon: "file-text", colorToken: "emerald", sortOrder: 20, isPinned: true, isActive: true, exampleQuery: "I need to file my taxes", journeyDomain: "finance" },
  { slug: "tax-vat", parentSlug: "money-tax", jurisdiction: "KE", label: "VAT", description: "Value Added Tax registration and monthly returns", icon: "percent", colorToken: "emerald", sortOrder: 30, isPinned: false, isActive: true, exampleQuery: "I need help with VAT registration or filing", journeyDomain: "finance" },
  { slug: "tax-loans", parentSlug: "money-tax", jurisdiction: "KE", label: "Hustler Fund & Government Loans", description: "Hustler Fund, Youth Enterprise Development Fund, WEF loans", icon: "banknote", colorToken: "emerald", sortOrder: 80, isPinned: false, isActive: true, exampleQuery: "I need a government or bank loan", journeyDomain: "finance" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Education & Skills
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "edu-school-search", parentSlug: "education", jurisdiction: "KE", label: "School Search", description: "Primary, junior secondary, and senior secondary school directory", icon: "school", colorToken: "amber", sortOrder: 10, isPinned: false, isActive: true, exampleQuery: "I need to find a school", journeyDomain: "education" },
  { slug: "edu-university", parentSlug: "education", jurisdiction: "KE", label: "KUCCPS University Placement", description: "KUCCPS course selection, university placement, and revisions", icon: "graduation-cap", colorToken: "amber", sortOrder: 20, isPinned: false, isActive: true, exampleQuery: "I want to apply to university", journeyDomain: "education" },
  { slug: "edu-helb", parentSlug: "education", jurisdiction: "KE", label: "HELB Loan & Bursary", description: "Higher Education Loans Board undergraduate and TVET loan applications", icon: "book-open", colorToken: "amber", sortOrder: 40, isPinned: true, isActive: true, exampleQuery: "I want to apply for a HELB student loan", journeyDomain: "education" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Employment & Labour
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "emp-job-search", parentSlug: "employment", jurisdiction: "KE", label: "Job Search", description: "Public Service Commission (PSC) and county public service job portals", icon: "search", colorToken: "teal", sortOrder: 10, isPinned: false, isActive: true, exampleQuery: "I am looking for a job", journeyDomain: "employment" },
  { slug: "emp-labour-rights", parentSlug: "employment", jurisdiction: "KE", label: "Labour Rights", description: "Minimum wage regulations, working hours, leave entitlements", icon: "scale", colorToken: "teal", sortOrder: 20, isPinned: false, isActive: true, exampleQuery: "I need to know my labour rights", journeyDomain: "employment" },
  { slug: "emp-nssf", parentSlug: "employment", jurisdiction: "KE", label: "NSSF Contributions", description: "National Social Security Fund member registration and statement check", icon: "shield", colorToken: "teal", sortOrder: 40, isPinned: false, isActive: true, exampleQuery: "I need help with NSSF registration or contributions", journeyDomain: "employment" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Land, Housing & Property
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "land-search", parentSlug: "land-housing", jurisdiction: "KE", label: "Land Search", description: "ArdhiSasa official land search and parcel ownership verification", icon: "map", colorToken: "orange", sortOrder: 10, isPinned: true, isActive: true, exampleQuery: "I want to search for land", journeyDomain: "housing" },
  { slug: "land-title-deeds", parentSlug: "land-housing", jurisdiction: "KE", label: "Title Deeds", description: "Title registration, transfer of ownership, and replacement of lost deeds", icon: "file-check", colorToken: "orange", sortOrder: 20, isPinned: true, isActive: true, exampleQuery: "I need to get or verify a title deed", journeyDomain: "housing" },
  { slug: "land-rent-disputes", parentSlug: "land-housing", jurisdiction: "KE", label: "Rent & Eviction Disputes", description: "Rent Restriction Tribunal (RRT) and tenant protection from unlawful eviction", icon: "alert-triangle", colorToken: "orange", sortOrder: 30, isPinned: true, isActive: true, exampleQuery: "I have a rent or tenancy dispute", journeyDomain: "housing" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Transport & Travel
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "transport-ntsa", parentSlug: "transport-travel", jurisdiction: "KE", label: "NTSA Services", description: "Vehicle inspection, logbook transfer, and NTSA TIMS portal", icon: "car", colorToken: "cyan", sortOrder: 10, isPinned: false, isActive: true, exampleQuery: "I need NTSA services", journeyDomain: "transport" },
  { slug: "transport-visas", parentSlug: "transport-travel", jurisdiction: "KE", label: "eTA & Visas", description: "Kenyan Electronic Travel Authorization (eTA) for visitors", icon: "stamp", colorToken: "cyan", sortOrder: 90, isPinned: false, isActive: true, exampleQuery: "I need a visa", journeyDomain: "immigration" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Find Services Near Me
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "find-gov-offices", parentSlug: "find-services", jurisdiction: "KE", label: "Government Offices", description: "Locate county headquarters, sub-county offices, and chief camps", icon: "landmark", colorToken: "sky", sortOrder: 10, isPinned: false, isActive: true, exampleQuery: "I need to find a government office near me", journeyDomain: null },
  { slug: "find-huduma", parentSlug: "find-services", jurisdiction: "KE", label: "Huduma Centres", description: "Locate all 52 Huduma Centres across 47 Kenyan counties", icon: "building-2", colorToken: "sky", sortOrder: 20, isPinned: true, isActive: true, exampleQuery: "I need to find a Huduma Centre near me", journeyDomain: null },
  { slug: "find-hospitals", parentSlug: "find-services", jurisdiction: "KE", label: "Hospitals & Clinics", description: "Locate public health facilities, health centers, and dispensaries", icon: "hospital", colorToken: "sky", sortOrder: 30, isPinned: true, isActive: true, exampleQuery: "I need to find a hospital near me", journeyDomain: "healthcare" },
  { slug: "find-police", parentSlug: "find-services", jurisdiction: "KE", label: "Police Stations", description: "Locate local police stations, AP posts, and traffic bases", icon: "shield", colorToken: "sky", sortOrder: 40, isPinned: true, isActive: true, exampleQuery: "I need to find a police station near me", journeyDomain: null },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Organisations & Contacts
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "org-ministries", parentSlug: "organisations", jurisdiction: "KE", label: "Ministries", description: "Directory of national government ministries and state departments", icon: "landmark", colorToken: "slate", sortOrder: 10, isPinned: false, isActive: true, exampleQuery: "I need to contact a government ministry", journeyDomain: null },
  { slug: "org-agencies", parentSlug: "organisations", jurisdiction: "KE", label: "Government Agencies", description: "Directory of state corporations, parastatals, and SAGAs", icon: "building-2", colorToken: "slate", sortOrder: 20, isPinned: false, isActive: true, exampleQuery: "I need to contact a government agency", journeyDomain: null },
  { slug: "org-emergency-contacts", parentSlug: "organisations", jurisdiction: "KE", label: "Emergency Contacts Directory", description: "Toll-free crisis helplines, disaster management, and hotlines", icon: "phone", colorToken: "slate", sortOrder: 80, isPinned: true, isActive: true, exampleQuery: "I need emergency contact numbers", journeyDomain: null },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Laws, Rights & Guides
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "guide-your-rights", parentSlug: "laws-guides", jurisdiction: "KE", label: "Bill of Rights", description: "Chapter Four of the Constitution of Kenya 2010 explained", icon: "scale", colorToken: "lime", sortOrder: 10, isPinned: true, isActive: true, exampleQuery: "I want to know my rights", journeyDomain: "legal" },
  { slug: "guide-procedures", parentSlug: "laws-guides", jurisdiction: "KE", label: "Government Procedures", description: "Step-by-step guides for official Kenya government applications", icon: "list-checks", colorToken: "lime", sortOrder: 20, isPinned: false, isActive: true, exampleQuery: "I want to understand a government procedure", journeyDomain: "government" },
  { slug: "guide-faqs", parentSlug: "laws-guides", jurisdiction: "KE", label: "Frequently Asked Questions", description: "Answers to common citizen questions regarding public services", icon: "help-circle", colorToken: "lime", sortOrder: 50, isPinned: false, isActive: true, exampleQuery: "I have a frequently asked question", journeyDomain: null },
];
