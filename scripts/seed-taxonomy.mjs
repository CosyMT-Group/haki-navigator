/**
 * seed-taxonomy.mjs
 * Seeds the taxonomy_categories table with the full hierarchical navigation
 * structure from the Global Menu & Discovery Architecture specification.
 *
 * Run: node scripts/seed-taxonomy.mjs
 *
 * All hardcoded domain/category arrays in the frontend are driven by this data.
 * To add a new category, add a row here and re-run — no code changes needed.
 */
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

// ─── Colour tokens (maps to Tailwind colour names) ────────────────────────────
// The frontend maps these to Tailwind classes dynamically.
// Format: { bg, text, border } using Tailwind colour names.
const COLOR = {
  blue:    "blue",
  purple:  "purple",
  rose:    "rose",
  red:     "red",
  indigo:  "indigo",
  emerald: "emerald",
  amber:   "amber",
  teal:    "teal",
  orange:  "orange",
  cyan:    "cyan",
  green:   "green",
  pink:    "pink",
  lime:    "lime",
  sky:     "sky",
  violet:  "violet",
  slate:   "slate",
};

// ─── Full taxonomy definition ─────────────────────────────────────────────────
// Each entry: { slug, parentSlug, label, description, icon, colorToken,
//               sortOrder, isPinned, exampleQuery, journeyDomain }
//
// Top-level categories have parentSlug = null.
// Children reference their parent's slug.
// journeyDomain maps to journey_templates.domain for AI routing.

const TAXONOMY = [

  // ══════════════════════════════════════════════════════════════════════════
  // TOP-LEVEL CATEGORIES (ordered by frequency of use)
  // ══════════════════════════════════════════════════════════════════════════

  {
    slug: "identity",
    parentSlug: null,
    label: "Identity & Personal Documents",
    description: "National IDs, passports, birth certificates, and all personal documents",
    icon: "id-card",
    colorToken: COLOR.blue,
    sortOrder: 10,
    isPinned: true,
    exampleQuery: "I need help with my identity documents",
    journeyDomain: "government",
  },
  {
    slug: "law-rights",
    parentSlug: null,
    label: "Law, Rights & Justice",
    description: "Legal aid, courts, rights, disputes, and justice services",
    icon: "scale",
    colorToken: COLOR.purple,
    sortOrder: 20,
    isPinned: true,
    exampleQuery: "I need legal help or advice about my rights",
    journeyDomain: "legal",
  },
  {
    slug: "health",
    parentSlug: null,
    label: "Health & Medical",
    description: "Hospitals, SHA, emergency care, maternal health, and medical services",
    icon: "heart",
    colorToken: COLOR.rose,
    sortOrder: 30,
    isPinned: true,
    exampleQuery: "I need health or medical help",
    journeyDomain: "healthcare",
  },
  {
    slug: "emergencies",
    parentSlug: null,
    label: "Emergencies",
    description: "Accidents, fire, floods, missing persons, and emergency contacts",
    icon: "siren",
    colorToken: COLOR.red,
    sortOrder: 40,
    isPinned: true,
    exampleQuery: "This is an emergency",
    journeyDomain: null,
  },
  {
    slug: "business",
    parentSlug: null,
    label: "Business & Entrepreneurship",
    description: "Register a business, permits, licences, tax, and compliance",
    icon: "briefcase",
    colorToken: COLOR.indigo,
    sortOrder: 50,
    isPinned: false,
    exampleQuery: "I want to start or register a business",
    journeyDomain: "business",
  },
  {
    slug: "money-tax",
    parentSlug: null,
    label: "Money, Tax & Finance",
    description: "KRA PIN, tax filing, VAT, PAYE, grants, loans, and financial assistance",
    icon: "banknote",
    colorToken: COLOR.emerald,
    sortOrder: 60,
    isPinned: false,
    exampleQuery: "I need help with tax, money, or financial matters",
    journeyDomain: "finance",
  },
  {
    slug: "education",
    parentSlug: null,
    label: "Education & Skills",
    description: "Schools, university admission, scholarships, HELB, TVET, and certifications",
    icon: "graduation-cap",
    colorToken: COLOR.amber,
    sortOrder: 70,
    isPinned: false,
    exampleQuery: "I need help with education or skills training",
    journeyDomain: "education",
  },
  {
    slug: "employment",
    parentSlug: null,
    label: "Employment & Labour",
    description: "Job search, labour rights, work permits, NSSF, and workplace complaints",
    icon: "hard-hat",
    colorToken: COLOR.teal,
    sortOrder: 80,
    isPinned: false,
    exampleQuery: "I need help with employment or labour rights",
    journeyDomain: "employment",
  },
  {
    slug: "land-housing",
    parentSlug: null,
    label: "Land, Housing & Property",
    description: "Land search, title deeds, rent disputes, building approval, and affordable housing",
    icon: "home",
    colorToken: COLOR.orange,
    sortOrder: 90,
    isPinned: false,
    exampleQuery: "I need help with land, housing, or property",
    journeyDomain: "housing",
  },
  {
    slug: "transport-travel",
    parentSlug: null,
    label: "Transport & Travel",
    description: "NTSA, vehicle registration, driving licence, immigration, visas, and border services",
    icon: "car",
    colorToken: COLOR.cyan,
    sortOrder: 100,
    isPinned: false,
    exampleQuery: "I need help with transport, travel, or immigration",
    journeyDomain: "transport",
  },
  {
    slug: "agriculture",
    parentSlug: null,
    label: "Agriculture & Environment",
    description: "Farm support, fertilizer, livestock, fisheries, forestry, and climate services",
    icon: "sprout",
    colorToken: COLOR.green,
    sortOrder: 110,
    isPinned: false,
    exampleQuery: "I need help with farming, agriculture, or environment",
    journeyDomain: "agriculture",
  },
  {
    slug: "family-community",
    parentSlug: null,
    label: "Family & Community",
    description: "Marriage, adoption, child services, elderly support, disability, and social protection",
    icon: "users",
    colorToken: COLOR.pink,
    sortOrder: 120,
    isPinned: false,
    exampleQuery: "I need help with family or community services",
    journeyDomain: "social",
  },
  {
    slug: "opportunities",
    parentSlug: null,
    label: "Opportunities",
    description: "Scholarships, grants, tenders, NGO opportunities, youth and women programmes",
    icon: "gift",
    colorToken: COLOR.violet,
    sortOrder: 130,
    isPinned: false,
    exampleQuery: "I am looking for opportunities, grants, or funding",
    journeyDomain: "opportunity",
  },
  {
    slug: "find-services",
    parentSlug: null,
    label: "Find Services Near Me",
    description: "Government offices, Huduma Centres, hospitals, police stations, courts, and more",
    icon: "map-pin",
    colorToken: COLOR.sky,
    sortOrder: 140,
    isPinned: false,
    exampleQuery: "I want to find a service near me",
    journeyDomain: null,
  },
  {
    slug: "organisations",
    parentSlug: null,
    label: "Organisations & Contacts",
    description: "Ministries, agencies, counties, regulators, NGOs, and emergency contacts",
    icon: "building-2",
    colorToken: COLOR.slate,
    sortOrder: 150,
    isPinned: false,
    exampleQuery: "I want to contact a government organisation",
    journeyDomain: null,
  },
  {
    slug: "laws-guides",
    parentSlug: null,
    label: "Laws, Rights & Guides",
    description: "Your rights, government procedures, citizen guides, regulations, and FAQs",
    icon: "book-open",
    colorToken: COLOR.lime,
    sortOrder: 160,
    isPinned: false,
    exampleQuery: "I want to understand my rights or read a guide",
    journeyDomain: null,
  },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Identity & Personal Documents
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "identity-first-id",      parentSlug: "identity",    label: "First National ID",         icon: "id-card",        colorToken: COLOR.blue,   sortOrder: 10, exampleQuery: "I need to get my first national ID", journeyDomain: "government" },
  { slug: "identity-replace-id",    parentSlug: "identity",    label: "Replace Lost ID",            icon: "refresh-cw",     colorToken: COLOR.blue,   sortOrder: 20, exampleQuery: "I lost my national ID and need a replacement", journeyDomain: "government" },
  { slug: "identity-passport",      parentSlug: "identity",    label: "Passport",                   icon: "book",           colorToken: COLOR.blue,   sortOrder: 30, exampleQuery: "I need to apply for a Kenyan passport", journeyDomain: "government" },
  { slug: "identity-birth-cert",    parentSlug: "identity",    label: "Birth Certificate",          icon: "baby",           colorToken: COLOR.blue,   sortOrder: 40, exampleQuery: "I need to register a birth or get a birth certificate", journeyDomain: "government" },
  { slug: "identity-death-cert",    parentSlug: "identity",    label: "Death Certificate",          icon: "file-text",      colorToken: COLOR.blue,   sortOrder: 50, exampleQuery: "I need to register a death or get a death certificate", journeyDomain: "government" },
  { slug: "identity-marriage-cert", parentSlug: "identity",    label: "Marriage Certificate",       icon: "heart-handshake",colorToken: COLOR.blue,   sortOrder: 60, exampleQuery: "I need a marriage certificate", journeyDomain: "government" },
  { slug: "identity-divorce-cert",  parentSlug: "identity",    label: "Divorce Certificate",        icon: "file-x",         colorToken: COLOR.blue,   sortOrder: 70, exampleQuery: "I need a divorce certificate", journeyDomain: "legal" },
  { slug: "identity-driving-lic",   parentSlug: "identity",    label: "Driving Licence",            icon: "car",            colorToken: COLOR.blue,   sortOrder: 80, exampleQuery: "I need to get or renew a driving licence", journeyDomain: "transport" },
  { slug: "identity-good-conduct",  parentSlug: "identity",    label: "Good Conduct Certificate",   icon: "shield-check",   colorToken: COLOR.blue,   sortOrder: 90, exampleQuery: "I need a certificate of good conduct", journeyDomain: "government" },
  { slug: "identity-alien-card",    parentSlug: "identity",    label: "Alien Card",                 icon: "globe",          colorToken: COLOR.blue,   sortOrder: 100, exampleQuery: "I need an alien card or foreign national ID", journeyDomain: "immigration" },
  { slug: "identity-refugee-docs",  parentSlug: "identity",    label: "Refugee Documents",          icon: "file-check",     colorToken: COLOR.blue,   sortOrder: 110, exampleQuery: "I need refugee documents", journeyDomain: "immigration" },
  { slug: "identity-voter-reg",     parentSlug: "identity",    label: "Voter Registration",         icon: "check-square",   colorToken: COLOR.blue,   sortOrder: 120, exampleQuery: "I want to register as a voter", journeyDomain: "government" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Law, Rights & Justice
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "law-report-crime",       parentSlug: "law-rights",  label: "Report a Crime",             icon: "alert-triangle",  colorToken: COLOR.purple, sortOrder: 10, exampleQuery: "I want to report a crime", journeyDomain: "legal" },
  { slug: "law-arrest-bail",        parentSlug: "law-rights",  label: "Arrest & Bail Guidance",     icon: "handcuffs",       colorToken: COLOR.purple, sortOrder: 20, exampleQuery: "I was arrested or someone I know was arrested", journeyDomain: "legal" },
  { slug: "law-court-services",     parentSlug: "law-rights",  label: "Court Services",             icon: "gavel",           colorToken: COLOR.purple, sortOrder: 30, exampleQuery: "I need to go to court or file a case", journeyDomain: "legal" },
  { slug: "law-legal-aid",          parentSlug: "law-rights",  label: "Legal Aid",                  icon: "scale",           colorToken: COLOR.purple, sortOrder: 40, exampleQuery: "I need free legal aid or a lawyer", journeyDomain: "legal" },
  { slug: "law-small-claims",       parentSlug: "law-rights",  label: "Small Claims",               icon: "coins",           colorToken: COLOR.purple, sortOrder: 50, exampleQuery: "I want to file a small claims case", journeyDomain: "legal" },
  { slug: "law-consumer-rights",    parentSlug: "law-rights",  label: "Consumer Rights",            icon: "shopping-bag",    colorToken: COLOR.purple, sortOrder: 60, exampleQuery: "I have a consumer rights complaint", journeyDomain: "legal" },
  { slug: "law-land-disputes",      parentSlug: "law-rights",  label: "Land Disputes",              icon: "map",             colorToken: COLOR.purple, sortOrder: 70, exampleQuery: "I have a land dispute", journeyDomain: "housing" },
  { slug: "law-employment-disputes",parentSlug: "law-rights",  label: "Employment Disputes",        icon: "briefcase",       colorToken: COLOR.purple, sortOrder: 80, exampleQuery: "I have an employment dispute", journeyDomain: "employment" },
  { slug: "law-family-law",         parentSlug: "law-rights",  label: "Family Law",                 icon: "users",           colorToken: COLOR.purple, sortOrder: 90, exampleQuery: "I need help with family law matters", journeyDomain: "legal" },
  { slug: "law-domestic-violence",  parentSlug: "law-rights",  label: "Domestic Violence",          icon: "shield-alert",    colorToken: COLOR.purple, sortOrder: 100, exampleQuery: "I am experiencing domestic violence", journeyDomain: "legal" },
  { slug: "law-child-protection",   parentSlug: "law-rights",  label: "Child Protection",           icon: "baby",            colorToken: COLOR.purple, sortOrder: 110, exampleQuery: "I need to report child abuse or get child protection help", journeyDomain: "legal" },
  { slug: "law-human-rights",       parentSlug: "law-rights",  label: "Human Rights",               icon: "heart-handshake", colorToken: COLOR.purple, sortOrder: 120, exampleQuery: "My human rights have been violated", journeyDomain: "legal" },
  { slug: "law-appeals",            parentSlug: "law-rights",  label: "Appeal Processes",           icon: "arrow-up-circle", colorToken: COLOR.purple, sortOrder: 130, exampleQuery: "I want to appeal a decision", journeyDomain: "legal" },
  { slug: "law-corruption",         parentSlug: "law-rights",  label: "Report Corruption",          icon: "flag",            colorToken: COLOR.purple, sortOrder: 140, exampleQuery: "I want to report corruption", journeyDomain: "legal" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Health & Medical
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "health-find-hospital",   parentSlug: "health",      label: "Find a Hospital",            icon: "hospital",        colorToken: COLOR.rose,   sortOrder: 10, exampleQuery: "I need to find a hospital near me", journeyDomain: "healthcare" },
  { slug: "health-emergency-care",  parentSlug: "health",      label: "Emergency Care",             icon: "siren",           colorToken: COLOR.rose,   sortOrder: 20, exampleQuery: "I need emergency medical care", journeyDomain: "healthcare" },
  { slug: "health-ambulance",       parentSlug: "health",      label: "Ambulance",                  icon: "truck",           colorToken: COLOR.rose,   sortOrder: 30, exampleQuery: "I need an ambulance", journeyDomain: "healthcare" },
  { slug: "health-sha-register",    parentSlug: "health",      label: "SHA Registration",           icon: "clipboard-check", colorToken: COLOR.rose,   sortOrder: 40, exampleQuery: "I want to register for SHA health insurance", journeyDomain: "healthcare" },
  { slug: "health-sha-claims",      parentSlug: "health",      label: "SHA Claims",                 icon: "file-check",      colorToken: COLOR.rose,   sortOrder: 50, exampleQuery: "I want to make a SHA health insurance claim", journeyDomain: "healthcare" },
  { slug: "health-maternal",        parentSlug: "health",      label: "Maternal Health",            icon: "baby",            colorToken: COLOR.rose,   sortOrder: 60, exampleQuery: "I need maternal health services", journeyDomain: "healthcare" },
  { slug: "health-mental",          parentSlug: "health",      label: "Mental Health",              icon: "brain",           colorToken: COLOR.rose,   sortOrder: 70, exampleQuery: "I need mental health support", journeyDomain: "healthcare" },
  { slug: "health-disability",      parentSlug: "health",      label: "Disability Services",        icon: "accessibility",   colorToken: COLOR.rose,   sortOrder: 80, exampleQuery: "I need disability services or support", journeyDomain: "healthcare" },
  { slug: "health-vaccination",     parentSlug: "health",      label: "Vaccination",                icon: "syringe",         colorToken: COLOR.rose,   sortOrder: 90, exampleQuery: "I need vaccination services", journeyDomain: "healthcare" },
  { slug: "health-blood-donation",  parentSlug: "health",      label: "Blood Donation",             icon: "droplets",        colorToken: COLOR.rose,   sortOrder: 100, exampleQuery: "I want to donate blood", journeyDomain: "healthcare" },
  { slug: "health-pharmacy",        parentSlug: "health",      label: "Pharmacy Finder",            icon: "pill",            colorToken: COLOR.rose,   sortOrder: 110, exampleQuery: "I need to find a pharmacy", journeyDomain: "healthcare" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Emergencies
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "emergency-accident",     parentSlug: "emergencies", label: "Accident",                   icon: "car-crash",       colorToken: COLOR.red,    sortOrder: 10, exampleQuery: "There has been an accident", journeyDomain: null },
  { slug: "emergency-fire",         parentSlug: "emergencies", label: "Fire",                       icon: "flame",           colorToken: COLOR.red,    sortOrder: 20, exampleQuery: "There is a fire emergency", journeyDomain: null },
  { slug: "emergency-flood",        parentSlug: "emergencies", label: "Flood",                      icon: "waves",           colorToken: COLOR.red,    sortOrder: 30, exampleQuery: "There is a flood emergency", journeyDomain: null },
  { slug: "emergency-missing-child",parentSlug: "emergencies", label: "Missing Child",              icon: "search",          colorToken: COLOR.red,    sortOrder: 40, exampleQuery: "A child is missing", journeyDomain: null },
  { slug: "emergency-missing-person",parentSlug:"emergencies", label: "Missing Person",             icon: "user-search",     colorToken: COLOR.red,    sortOrder: 50, exampleQuery: "A person is missing", journeyDomain: null },
  { slug: "emergency-poisoning",    parentSlug: "emergencies", label: "Poisoning",                  icon: "skull",           colorToken: COLOR.red,    sortOrder: 60, exampleQuery: "Someone has been poisoned", journeyDomain: null },
  { slug: "emergency-breakdown",    parentSlug: "emergencies", label: "Road Breakdown",             icon: "wrench",          colorToken: COLOR.red,    sortOrder: 70, exampleQuery: "My vehicle has broken down on the road", journeyDomain: null },
  { slug: "emergency-security",     parentSlug: "emergencies", label: "Security Emergency",         icon: "shield-alert",    colorToken: COLOR.red,    sortOrder: 80, exampleQuery: "There is a security emergency", journeyDomain: null },
  { slug: "emergency-disaster",     parentSlug: "emergencies", label: "Disaster Response",          icon: "alert-octagon",   colorToken: COLOR.red,    sortOrder: 90, exampleQuery: "There is a disaster or major emergency", journeyDomain: null },
  { slug: "emergency-contacts",     parentSlug: "emergencies", label: "Emergency Contacts",         icon: "phone",           colorToken: COLOR.red,    sortOrder: 100, exampleQuery: "I need emergency contact numbers", journeyDomain: null },
  { slug: "emergency-first-aid",    parentSlug: "emergencies", label: "First Aid Guides",           icon: "heart-pulse",     colorToken: COLOR.red,    sortOrder: 110, exampleQuery: "I need first aid guidance", journeyDomain: null },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Business & Entrepreneurship
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "biz-register",           parentSlug: "business",    label: "Register a Business",        icon: "building-2",      colorToken: COLOR.indigo, sortOrder: 10, exampleQuery: "I want to register a business", journeyDomain: "business" },
  { slug: "biz-name-search",        parentSlug: "business",    label: "Business Name Search",       icon: "search",          colorToken: COLOR.indigo, sortOrder: 20, exampleQuery: "I want to search for a business name", journeyDomain: "business" },
  { slug: "biz-sole-proprietorship",parentSlug: "business",    label: "Sole Proprietorship",        icon: "user",            colorToken: COLOR.indigo, sortOrder: 30, exampleQuery: "I want to register as a sole proprietor", journeyDomain: "business" },
  { slug: "biz-company-reg",        parentSlug: "business",    label: "Company Registration",       icon: "landmark",        colorToken: COLOR.indigo, sortOrder: 40, exampleQuery: "I want to register a company", journeyDomain: "business" },
  { slug: "biz-permits",            parentSlug: "business",    label: "Business Permits",           icon: "file-check",      colorToken: COLOR.indigo, sortOrder: 50, exampleQuery: "I need a business permit or licence", journeyDomain: "business" },
  { slug: "biz-tax-reg",            parentSlug: "business",    label: "Tax Registration",           icon: "receipt",         colorToken: COLOR.indigo, sortOrder: 60, exampleQuery: "I need to register for business tax", journeyDomain: "finance" },
  { slug: "biz-licences",           parentSlug: "business",    label: "Licences",                   icon: "award",           colorToken: COLOR.indigo, sortOrder: 70, exampleQuery: "I need a business licence", journeyDomain: "business" },
  { slug: "biz-import-export",      parentSlug: "business",    label: "Import & Export",            icon: "package",         colorToken: COLOR.indigo, sortOrder: 80, exampleQuery: "I need help with import or export", journeyDomain: "business" },
  { slug: "biz-procurement",        parentSlug: "business",    label: "Procurement",                icon: "shopping-cart",   colorToken: COLOR.indigo, sortOrder: 90, exampleQuery: "I want to participate in government procurement", journeyDomain: "business" },
  { slug: "biz-ip",                 parentSlug: "business",    label: "Intellectual Property",      icon: "lightbulb",       colorToken: COLOR.indigo, sortOrder: 100, exampleQuery: "I need to protect my intellectual property", journeyDomain: "business" },
  { slug: "biz-compliance",         parentSlug: "business",    label: "Compliance",                 icon: "check-circle-2",  colorToken: COLOR.indigo, sortOrder: 110, exampleQuery: "I need help with business compliance", journeyDomain: "business" },
  { slug: "biz-closure",            parentSlug: "business",    label: "Business Closure",           icon: "x-circle",        colorToken: COLOR.indigo, sortOrder: 120, exampleQuery: "I want to close my business", journeyDomain: "business" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Money, Tax & Finance
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "tax-kra-pin",            parentSlug: "money-tax",   label: "KRA PIN",                    icon: "hash",            colorToken: COLOR.emerald, sortOrder: 10, exampleQuery: "I need to get a KRA PIN", journeyDomain: "finance" },
  { slug: "tax-filing",             parentSlug: "money-tax",   label: "Tax Filing",                 icon: "file-text",       colorToken: COLOR.emerald, sortOrder: 20, exampleQuery: "I need to file my taxes", journeyDomain: "finance" },
  { slug: "tax-vat",                parentSlug: "money-tax",   label: "VAT",                        icon: "percent",         colorToken: COLOR.emerald, sortOrder: 30, exampleQuery: "I need help with VAT registration or filing", journeyDomain: "finance" },
  { slug: "tax-paye",               parentSlug: "money-tax",   label: "PAYE",                       icon: "wallet",          colorToken: COLOR.emerald, sortOrder: 40, exampleQuery: "I need help with PAYE", journeyDomain: "finance" },
  { slug: "tax-sha-contributions",  parentSlug: "money-tax",   label: "SHA Contributions",          icon: "heart",           colorToken: COLOR.emerald, sortOrder: 50, exampleQuery: "I need help with SHA health contributions", journeyDomain: "healthcare" },
  { slug: "tax-grants",             parentSlug: "money-tax",   label: "Grants",                     icon: "gift",            colorToken: COLOR.emerald, sortOrder: 60, exampleQuery: "I am looking for grants or government funding", journeyDomain: "opportunity" },
  { slug: "tax-gov-funding",        parentSlug: "money-tax",   label: "Government Funding",         icon: "landmark",        colorToken: COLOR.emerald, sortOrder: 70, exampleQuery: "I want to access government funding", journeyDomain: "opportunity" },
  { slug: "tax-loans",              parentSlug: "money-tax",   label: "Loans",                      icon: "banknote",        colorToken: COLOR.emerald, sortOrder: 80, exampleQuery: "I need a government or bank loan", journeyDomain: "finance" },
  { slug: "tax-financial-assist",   parentSlug: "money-tax",   label: "Financial Assistance",       icon: "hand-coins",      colorToken: COLOR.emerald, sortOrder: 90, exampleQuery: "I need financial assistance", journeyDomain: "finance" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Education & Skills
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "edu-school-search",      parentSlug: "education",   label: "School Search",              icon: "school",          colorToken: COLOR.amber, sortOrder: 10, exampleQuery: "I need to find a school", journeyDomain: "education" },
  { slug: "edu-university",         parentSlug: "education",   label: "University Admission",       icon: "graduation-cap",  colorToken: COLOR.amber, sortOrder: 20, exampleQuery: "I want to apply to university", journeyDomain: "education" },
  { slug: "edu-scholarships",       parentSlug: "education",   label: "Scholarships",               icon: "award",           colorToken: COLOR.amber, sortOrder: 30, exampleQuery: "I am looking for scholarships", journeyDomain: "education" },
  { slug: "edu-helb",               parentSlug: "education",   label: "HELB",                       icon: "book-open",       colorToken: COLOR.amber, sortOrder: 40, exampleQuery: "I want to apply for a HELB student loan", journeyDomain: "education" },
  { slug: "edu-tvet",               parentSlug: "education",   label: "TVET",                       icon: "wrench",          colorToken: COLOR.amber, sortOrder: 50, exampleQuery: "I want to enrol in TVET training", journeyDomain: "education" },
  { slug: "edu-professional-cert",  parentSlug: "education",   label: "Professional Certification", icon: "badge-check",     colorToken: COLOR.amber, sortOrder: 60, exampleQuery: "I need a professional certification", journeyDomain: "education" },
  { slug: "edu-student-services",   parentSlug: "education",   label: "Student Services",           icon: "users",           colorToken: COLOR.amber, sortOrder: 70, exampleQuery: "I need student services or support", journeyDomain: "education" },
  { slug: "edu-adult-education",    parentSlug: "education",   label: "Adult Education",            icon: "book",            colorToken: COLOR.amber, sortOrder: 80, exampleQuery: "I want to access adult education", journeyDomain: "education" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Employment & Labour
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "emp-job-search",         parentSlug: "employment",  label: "Job Search",                 icon: "search",          colorToken: COLOR.teal, sortOrder: 10, exampleQuery: "I am looking for a job", journeyDomain: "employment" },
  { slug: "emp-labour-rights",      parentSlug: "employment",  label: "Labour Rights",              icon: "scale",           colorToken: COLOR.teal, sortOrder: 20, exampleQuery: "I need to know my labour rights", journeyDomain: "employment" },
  { slug: "emp-work-permit",        parentSlug: "employment",  label: "Work Permit",                icon: "file-check",      colorToken: COLOR.teal, sortOrder: 30, exampleQuery: "I need a work permit", journeyDomain: "immigration" },
  { slug: "emp-nssf",               parentSlug: "employment",  label: "NSSF",                       icon: "shield",          colorToken: COLOR.teal, sortOrder: 40, exampleQuery: "I need help with NSSF registration or contributions", journeyDomain: "employment" },
  { slug: "emp-contracts",          parentSlug: "employment",  label: "Employment Contracts",       icon: "file-signature",  colorToken: COLOR.teal, sortOrder: 50, exampleQuery: "I need help understanding my employment contract", journeyDomain: "employment" },
  { slug: "emp-complaints",         parentSlug: "employment",  label: "Workplace Complaints",       icon: "alert-circle",    colorToken: COLOR.teal, sortOrder: 60, exampleQuery: "I want to file a workplace complaint", journeyDomain: "employment" },
  { slug: "emp-career-services",    parentSlug: "employment",  label: "Career Services",            icon: "trending-up",     colorToken: COLOR.teal, sortOrder: 70, exampleQuery: "I need career guidance or services", journeyDomain: "employment" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Land, Housing & Property
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "land-search",            parentSlug: "land-housing",label: "Land Search",                icon: "map",             colorToken: COLOR.orange, sortOrder: 10, exampleQuery: "I want to search for land", journeyDomain: "housing" },
  { slug: "land-title-deeds",       parentSlug: "land-housing",label: "Title Deeds",                icon: "file-check",      colorToken: COLOR.orange, sortOrder: 20, exampleQuery: "I need to get or verify a title deed", journeyDomain: "housing" },
  { slug: "land-rent-disputes",     parentSlug: "land-housing",label: "Rent Disputes",              icon: "alert-triangle",  colorToken: COLOR.orange, sortOrder: 30, exampleQuery: "I have a rent or tenancy dispute", journeyDomain: "housing" },
  { slug: "land-building-approval", parentSlug: "land-housing",label: "Building Approval",          icon: "building",        colorToken: COLOR.orange, sortOrder: 40, exampleQuery: "I need building approval or planning permission", journeyDomain: "housing" },
  { slug: "land-property-rates",    parentSlug: "land-housing",label: "Property Rates",             icon: "receipt",         colorToken: COLOR.orange, sortOrder: 50, exampleQuery: "I need to pay property rates", journeyDomain: "housing" },
  { slug: "land-affordable-housing",parentSlug: "land-housing",label: "Affordable Housing",         icon: "home",            colorToken: COLOR.orange, sortOrder: 60, exampleQuery: "I want to apply for affordable housing", journeyDomain: "housing" },
  { slug: "land-survey",            parentSlug: "land-housing",label: "Survey Services",            icon: "compass",         colorToken: COLOR.orange, sortOrder: 70, exampleQuery: "I need land survey services", journeyDomain: "housing" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Transport & Travel
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "transport-ntsa",         parentSlug: "transport-travel", label: "NTSA Services",         icon: "car",             colorToken: COLOR.cyan, sortOrder: 10, exampleQuery: "I need NTSA services", journeyDomain: "transport" },
  { slug: "transport-vehicle-reg",  parentSlug: "transport-travel", label: "Vehicle Registration",  icon: "file-check",      colorToken: COLOR.cyan, sortOrder: 20, exampleQuery: "I need to register my vehicle", journeyDomain: "transport" },
  { slug: "transport-driving-lic",  parentSlug: "transport-travel", label: "Driving Licence",       icon: "id-card",         colorToken: COLOR.cyan, sortOrder: 30, exampleQuery: "I need a driving licence", journeyDomain: "transport" },
  { slug: "transport-psv",          parentSlug: "transport-travel", label: "PSV Services",          icon: "bus",             colorToken: COLOR.cyan, sortOrder: 40, exampleQuery: "I need PSV services or licence", journeyDomain: "transport" },
  { slug: "transport-road-safety",  parentSlug: "transport-travel", label: "Road Safety",           icon: "alert-triangle",  colorToken: COLOR.cyan, sortOrder: 50, exampleQuery: "I need road safety information", journeyDomain: "transport" },
  { slug: "transport-local-travel", parentSlug: "transport-travel", label: "Local Travel",          icon: "map-pin",         colorToken: COLOR.cyan, sortOrder: 60, exampleQuery: "I need help with local travel", journeyDomain: "transport" },
  { slug: "transport-intl-travel",  parentSlug: "transport-travel", label: "International Travel",  icon: "plane",           colorToken: COLOR.cyan, sortOrder: 70, exampleQuery: "I am planning international travel", journeyDomain: "immigration" },
  { slug: "transport-immigration",  parentSlug: "transport-travel", label: "Immigration",           icon: "globe",           colorToken: COLOR.cyan, sortOrder: 80, exampleQuery: "I need immigration services", journeyDomain: "immigration" },
  { slug: "transport-visas",        parentSlug: "transport-travel", label: "Visas",                 icon: "stamp",           colorToken: COLOR.cyan, sortOrder: 90, exampleQuery: "I need a visa", journeyDomain: "immigration" },
  { slug: "transport-border",       parentSlug: "transport-travel", label: "Border Services",       icon: "flag",            colorToken: COLOR.cyan, sortOrder: 100, exampleQuery: "I need border crossing services", journeyDomain: "immigration" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Agriculture & Environment
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "agri-farm-support",      parentSlug: "agriculture", label: "Farm Support",               icon: "sprout",          colorToken: COLOR.green, sortOrder: 10, exampleQuery: "I need farm support or agricultural assistance", journeyDomain: "agriculture" },
  { slug: "agri-fertilizer",        parentSlug: "agriculture", label: "Fertilizer Programmes",      icon: "leaf",            colorToken: COLOR.green, sortOrder: 20, exampleQuery: "I want to access the fertilizer subsidy programme", journeyDomain: "agriculture" },
  { slug: "agri-livestock",         parentSlug: "agriculture", label: "Livestock",                  icon: "beef",            colorToken: COLOR.green, sortOrder: 30, exampleQuery: "I need livestock services or support", journeyDomain: "agriculture" },
  { slug: "agri-fisheries",         parentSlug: "agriculture", label: "Fisheries",                  icon: "fish",            colorToken: COLOR.green, sortOrder: 40, exampleQuery: "I need fisheries services or support", journeyDomain: "agriculture" },
  { slug: "agri-forestry",          parentSlug: "agriculture", label: "Forestry",                   icon: "trees",           colorToken: COLOR.green, sortOrder: 50, exampleQuery: "I need forestry services", journeyDomain: "agriculture" },
  { slug: "agri-climate",           parentSlug: "agriculture", label: "Climate Services",           icon: "cloud",           colorToken: COLOR.green, sortOrder: 60, exampleQuery: "I need climate or weather services for farming", journeyDomain: "agriculture" },
  { slug: "agri-water",             parentSlug: "agriculture", label: "Water Resources",            icon: "droplets",        colorToken: COLOR.green, sortOrder: 70, exampleQuery: "I need water resources or irrigation support", journeyDomain: "agriculture" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Family & Community
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "family-marriage",        parentSlug: "family-community", label: "Marriage",              icon: "heart-handshake", colorToken: COLOR.pink, sortOrder: 10, exampleQuery: "I need help with marriage registration", journeyDomain: "legal" },
  { slug: "family-adoption",        parentSlug: "family-community", label: "Adoption",              icon: "baby",            colorToken: COLOR.pink, sortOrder: 20, exampleQuery: "I want to adopt a child", journeyDomain: "legal" },
  { slug: "family-child-services",  parentSlug: "family-community", label: "Child Services",        icon: "users",           colorToken: COLOR.pink, sortOrder: 30, exampleQuery: "I need child welfare services", journeyDomain: "social" },
  { slug: "family-elderly",         parentSlug: "family-community", label: "Elderly Support",       icon: "user-check",      colorToken: COLOR.pink, sortOrder: 40, exampleQuery: "I need elderly care or support services", journeyDomain: "social" },
  { slug: "family-disability",      parentSlug: "family-community", label: "Persons with Disabilities", icon: "accessibility", colorToken: COLOR.pink, sortOrder: 50, exampleQuery: "I need disability support services", journeyDomain: "social" },
  { slug: "family-social-protection",parentSlug:"family-community", label: "Social Protection",     icon: "shield",          colorToken: COLOR.pink, sortOrder: 60, exampleQuery: "I need social protection or welfare support", journeyDomain: "social" },
  { slug: "family-community-svc",   parentSlug: "family-community", label: "Community Services",    icon: "building-2",      colorToken: COLOR.pink, sortOrder: 70, exampleQuery: "I need community services", journeyDomain: "social" },
  { slug: "family-religious",       parentSlug: "family-community", label: "Religious Services",    icon: "church",          colorToken: COLOR.pink, sortOrder: 80, exampleQuery: "I need religious services or support", journeyDomain: "social" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Opportunities
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "opp-scholarships",       parentSlug: "opportunities", label: "Scholarships",             icon: "graduation-cap",  colorToken: COLOR.violet, sortOrder: 10, exampleQuery: "I am looking for scholarships", journeyDomain: "opportunity" },
  { slug: "opp-grants",             parentSlug: "opportunities", label: "Grants",                   icon: "gift",            colorToken: COLOR.violet, sortOrder: 20, exampleQuery: "I am looking for grants", journeyDomain: "opportunity" },
  { slug: "opp-tenders",            parentSlug: "opportunities", label: "Government Tenders",       icon: "briefcase",       colorToken: COLOR.violet, sortOrder: 30, exampleQuery: "I want to bid for government tenders", journeyDomain: "opportunity" },
  { slug: "opp-ngo",                parentSlug: "opportunities", label: "NGO Opportunities",        icon: "heart-handshake", colorToken: COLOR.violet, sortOrder: 40, exampleQuery: "I am looking for NGO opportunities", journeyDomain: "opportunity" },
  { slug: "opp-competitions",       parentSlug: "opportunities", label: "Competitions",             icon: "trophy",          colorToken: COLOR.violet, sortOrder: 50, exampleQuery: "I am looking for competitions", journeyDomain: "opportunity" },
  { slug: "opp-innovation",         parentSlug: "opportunities", label: "Innovation Programmes",    icon: "lightbulb",       colorToken: COLOR.violet, sortOrder: 60, exampleQuery: "I am looking for innovation programmes", journeyDomain: "opportunity" },
  { slug: "opp-youth",              parentSlug: "opportunities", label: "Youth Programmes",         icon: "users",           colorToken: COLOR.violet, sortOrder: 70, exampleQuery: "I am looking for youth programmes", journeyDomain: "opportunity" },
  { slug: "opp-women",              parentSlug: "opportunities", label: "Women Empowerment",        icon: "star",            colorToken: COLOR.violet, sortOrder: 80, exampleQuery: "I am looking for women empowerment programmes", journeyDomain: "opportunity" },
  { slug: "opp-funding",            parentSlug: "opportunities", label: "Funding",                  icon: "banknote",        colorToken: COLOR.violet, sortOrder: 90, exampleQuery: "I am looking for funding", journeyDomain: "opportunity" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Find Services Near Me
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "find-gov-offices",       parentSlug: "find-services", label: "Government Offices",       icon: "landmark",        colorToken: COLOR.sky, sortOrder: 10, exampleQuery: "I need to find a government office near me", journeyDomain: null },
  { slug: "find-huduma",            parentSlug: "find-services", label: "Huduma Centres",           icon: "building-2",      colorToken: COLOR.sky, sortOrder: 20, exampleQuery: "I need to find a Huduma Centre near me", journeyDomain: null },
  { slug: "find-hospitals",         parentSlug: "find-services", label: "Hospitals",                icon: "hospital",        colorToken: COLOR.sky, sortOrder: 30, exampleQuery: "I need to find a hospital near me", journeyDomain: "healthcare" },
  { slug: "find-police",            parentSlug: "find-services", label: "Police Stations",          icon: "shield",          colorToken: COLOR.sky, sortOrder: 40, exampleQuery: "I need to find a police station near me", journeyDomain: null },
  { slug: "find-fire",              parentSlug: "find-services", label: "Fire Stations",            icon: "flame",           colorToken: COLOR.sky, sortOrder: 50, exampleQuery: "I need to find a fire station near me", journeyDomain: null },
  { slug: "find-courts",            parentSlug: "find-services", label: "Courts",                   icon: "gavel",           colorToken: COLOR.sky, sortOrder: 60, exampleQuery: "I need to find a court near me", journeyDomain: "legal" },
  { slug: "find-schools",           parentSlug: "find-services", label: "Schools",                  icon: "school",          colorToken: COLOR.sky, sortOrder: 70, exampleQuery: "I need to find a school near me", journeyDomain: "education" },
  { slug: "find-lawyers",           parentSlug: "find-services", label: "Lawyers",                  icon: "scale",           colorToken: COLOR.sky, sortOrder: 80, exampleQuery: "I need to find a lawyer near me", journeyDomain: "legal" },
  { slug: "find-pharmacies",        parentSlug: "find-services", label: "Pharmacies",               icon: "pill",            colorToken: COLOR.sky, sortOrder: 90, exampleQuery: "I need to find a pharmacy near me", journeyDomain: "healthcare" },
  { slug: "find-banks",             parentSlug: "find-services", label: "Banks",                    icon: "landmark",        colorToken: COLOR.sky, sortOrder: 100, exampleQuery: "I need to find a bank near me", journeyDomain: "finance" },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Organisations & Contacts
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "org-ministries",         parentSlug: "organisations", label: "Ministries",               icon: "landmark",        colorToken: COLOR.slate, sortOrder: 10, exampleQuery: "I need to contact a government ministry", journeyDomain: null },
  { slug: "org-agencies",           parentSlug: "organisations", label: "Government Agencies",      icon: "building-2",      colorToken: COLOR.slate, sortOrder: 20, exampleQuery: "I need to contact a government agency", journeyDomain: null },
  { slug: "org-counties",           parentSlug: "organisations", label: "Counties",                 icon: "map-pin",         colorToken: COLOR.slate, sortOrder: 30, exampleQuery: "I need to contact my county government", journeyDomain: null },
  { slug: "org-regulators",         parentSlug: "organisations", label: "Regulators",               icon: "shield-check",    colorToken: COLOR.slate, sortOrder: 40, exampleQuery: "I need to contact a regulator", journeyDomain: null },
  { slug: "org-ngos",               parentSlug: "organisations", label: "NGOs",                     icon: "heart-handshake", colorToken: COLOR.slate, sortOrder: 50, exampleQuery: "I need to contact an NGO", journeyDomain: null },
  { slug: "org-professional-bodies",parentSlug: "organisations", label: "Professional Bodies",      icon: "award",           colorToken: COLOR.slate, sortOrder: 60, exampleQuery: "I need to contact a professional body", journeyDomain: null },
  { slug: "org-utilities",          parentSlug: "organisations", label: "Utilities",                icon: "zap",             colorToken: COLOR.slate, sortOrder: 70, exampleQuery: "I need to contact a utility company", journeyDomain: null },
  { slug: "org-emergency-contacts", parentSlug: "organisations", label: "Emergency Contacts",       icon: "phone",           colorToken: COLOR.slate, sortOrder: 80, exampleQuery: "I need emergency contact numbers", journeyDomain: null },

  // ══════════════════════════════════════════════════════════════════════════
  // CHILDREN: Laws, Rights & Guides
  // ══════════════════════════════════════════════════════════════════════════
  { slug: "guide-your-rights",      parentSlug: "laws-guides",  label: "Your Rights",               icon: "scale",           colorToken: COLOR.lime, sortOrder: 10, exampleQuery: "I want to know my rights", journeyDomain: "legal" },
  { slug: "guide-procedures",       parentSlug: "laws-guides",  label: "Government Procedures",     icon: "list-checks",     colorToken: COLOR.lime, sortOrder: 20, exampleQuery: "I want to understand a government procedure", journeyDomain: "government" },
  { slug: "guide-citizen-guides",   parentSlug: "laws-guides",  label: "Citizen Guides",            icon: "book-open",       colorToken: COLOR.lime, sortOrder: 30, exampleQuery: "I want to read a citizen guide", journeyDomain: null },
  { slug: "guide-regulations",      parentSlug: "laws-guides",  label: "Regulations",               icon: "file-text",       colorToken: COLOR.lime, sortOrder: 40, exampleQuery: "I want to read a regulation", journeyDomain: null },
  { slug: "guide-faqs",             parentSlug: "laws-guides",  label: "Frequently Asked Questions",icon: "help-circle",     colorToken: COLOR.lime, sortOrder: 50, exampleQuery: "I have a frequently asked question", journeyDomain: null },
  { slug: "guide-plain-language",   parentSlug: "laws-guides",  label: "Plain Language Explanations",icon: "message-circle", colorToken: COLOR.lime, sortOrder: 60, exampleQuery: "I want a plain language explanation", journeyDomain: null },
];

// ─── DB insertion ─────────────────────────────────────────────────────────────
const conn = await mysql.createConnection(process.env.DATABASE_URL);

console.log(`Seeding ${TAXONOMY.length} taxonomy categories...`);

for (const row of TAXONOMY) {
  await conn.execute(
    `INSERT INTO taxonomy_categories
      (slug, parentSlug, jurisdiction, label, description, icon, colorToken,
       sortOrder, isPinned, exampleQuery, journeyDomain)
     VALUES (?, ?, 'KE', ?, NULL, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       label        = VALUES(label),
       parentSlug   = VALUES(parentSlug),
       icon         = VALUES(icon),
       colorToken   = VALUES(colorToken),
       sortOrder    = VALUES(sortOrder),
       isPinned     = VALUES(isPinned),
       exampleQuery = VALUES(exampleQuery),
       journeyDomain= VALUES(journeyDomain),
       isActive     = TRUE,
       updatedAt    = NOW()`,
    [
      row.slug,
      row.parentSlug ?? null,
      row.label,
      row.icon,
      row.colorToken,
      row.sortOrder,
      row.isPinned ? 1 : 0,
      row.exampleQuery ?? null,
      row.journeyDomain ?? null,
    ]
  );
}

await conn.end();
console.log("✓ Taxonomy seed complete.");
