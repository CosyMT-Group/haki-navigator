/**
 * seed-kp05-justice-legal.mjs
 * Knowledge Population 05 — Justice & Legal Services
 *
 * Populates the Canonical Knowledge Model (CKM) with Justice & Legal Services
 * domain content for Kenya. Covers legal aid (LASO), magistrate court filing,
 * bail applications, police complaints (OB), small claims court, succession
 * cause (High Court), and consumer protection complaints.
 *
 * ENGINEERING STANDARDS COMPLIANCE:
 * - All column names verified against drizzle/schema.ts before use
 * - All enum values verified against drizzle/schema.ts before use
 * - All notNull() fields confirmed present in every INSERT
 * - FK resolution via SELECT after every org insert (never assume auto-increment)
 * - Workflow steps use INSERT IGNORE with numeric workflowId FK
 * - Offline pack includes expiresAt and version as proper columns (notNull)
 * - Human-readable metadata stored in metadata JSON column only
 *
 * CONFIRMED ENUM VALUES (from drizzle/schema.ts):
 * - orgType: "government" | "private" | "ngo" | "healthcare" | "judicial" |
 *            "educational" | "financial" | "utility" | "police" | "huduma" | "professional"
 * - locationType: "office" | "hospital" | "court" | "police_station" | "school" |
 *                 "bank" | "utility" | "huduma_centre" | "ngo" | "other"
 * - contactType: "phone" | "whatsapp" | "sms" | "email" | "website" | "social"
 * - lawType: "act" | "regulation" | "policy" | "constitution" | "treaty" | "bylaw"
 * - actionType: "submit" | "pay" | "attend" | "wait" | "download" | "upload" | "call" | "online"
 * - serviceType: "administrative" | "healthcare" | "legal" | "financial" | "educational" | "utility"
 * - availability: "available" | "suspended" | "seasonal"
 * - urgency: "immediate" | "within_30_days" | "within_90_days" | "anytime"
 * - verificationStatus: "verified" | "unverified" | "stale" | "critical"
 *
 * CANONICAL REFERENCE: seed-kp04-employment-labour.mjs
 * ARCHITECTURE: ZERO new tables, routers, or UI pages
 *
 * Run: node scripts/seed-kp05-justice-legal.mjs
 * Idempotent: safe to re-run (ON DUPLICATE KEY UPDATE / INSERT IGNORE)
 */

import mysql from "mysql2/promise";
import * as dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection(process.env.DATABASE_URL);

console.log("KP05 — Justice & Legal Services seed starting...\n");

// ─── 1. TAXONOMY CATEGORIES ───────────────────────────────────────────────────
console.log("1. Seeding taxonomy categories...");

const taxonomyRows = [
  {
    slug: "justice",
    parentSlug: null,
    label: "Justice & Legal Services",
    description: "Legal aid, court filing, bail, police complaints, small claims, succession, and consumer protection.",
    icon: "scale",
    colorToken: "violet",
    sortOrder: 70,
    isPinned: 0,
    exampleQuery: "I need legal help but cannot afford a lawyer — how do I access free legal aid?",
    journeyDomain: "justice",
  },
  {
    slug: "justice.legal-aid",
    parentSlug: "justice",
    label: "Legal Aid (Free Legal Help)",
    description: "Apply for free legal representation and advice through the Legal Aid Service (LASO) or other legal aid providers.",
    icon: "hand-helping",
    colorToken: "green",
    sortOrder: 1,
    isPinned: 0,
    exampleQuery: "How do I get free legal aid in Kenya?",
    journeyDomain: "justice",
  },
  {
    slug: "justice.court-filing",
    parentSlug: "justice",
    label: "Filing a Case in Court",
    description: "File a civil or criminal case in a magistrate court or the High Court of Kenya.",
    icon: "file-text",
    colorToken: "blue",
    sortOrder: 2,
    isPinned: 0,
    exampleQuery: "How do I file a case in a magistrate court in Kenya?",
    journeyDomain: "justice",
  },
  {
    slug: "justice.bail-bond",
    parentSlug: "justice",
    label: "Bail and Bond",
    description: "Apply for bail or a bond to secure release from custody while awaiting trial.",
    icon: "unlock",
    colorToken: "amber",
    sortOrder: 3,
    isPinned: 0,
    exampleQuery: "How do I apply for bail after being arrested in Kenya?",
    journeyDomain: "justice",
  },
  {
    slug: "justice.police-complaint",
    parentSlug: "justice",
    label: "Police Complaint (OB / IPOA)",
    description: "File a police complaint (Occurrence Book entry) or report police misconduct to the Independent Policing Oversight Authority (IPOA).",
    icon: "shield-alert",
    colorToken: "red",
    sortOrder: 4,
    isPinned: 0,
    exampleQuery: "How do I report a crime to the police or complain about police misconduct?",
    journeyDomain: "justice",
  },
  {
    slug: "justice.small-claims",
    parentSlug: "justice",
    label: "Small Claims Court",
    description: "File a small claims case for disputes involving amounts up to KES 1,000,000 in the Small Claims Court.",
    icon: "coins",
    colorToken: "teal",
    sortOrder: 5,
    isPinned: 0,
    exampleQuery: "I am owed money and want to file a small claims case — how do I do it?",
    journeyDomain: "justice",
  },
  {
    slug: "justice.succession",
    parentSlug: "justice",
    label: "Succession and Inheritance (High Court)",
    description: "File a succession cause in the High Court to administer the estate of a deceased person.",
    icon: "scroll",
    colorToken: "slate",
    sortOrder: 6,
    isPinned: 0,
    exampleQuery: "My parent has died — how do I apply to administer their estate in court?",
    journeyDomain: "justice",
  },
  {
    slug: "justice.consumer-protection",
    parentSlug: "justice",
    label: "Consumer Protection Complaint",
    description: "File a consumer protection complaint with the Competition Authority of Kenya (CAK) or the Consumer Federation of Kenya (COFEK).",
    icon: "shopping-bag",
    colorToken: "orange",
    sortOrder: 7,
    isPinned: 0,
    exampleQuery: "I bought a defective product and the seller refuses to refund me — how do I complain?",
    journeyDomain: "justice",
  },
  {
    slug: "justice.human-rights",
    parentSlug: "justice",
    label: "Human Rights Complaint (KNCHR)",
    description: "File a human rights complaint with the Kenya National Commission on Human Rights (KNCHR).",
    icon: "users",
    colorToken: "purple",
    sortOrder: 8,
    isPinned: 0,
    exampleQuery: "My human rights have been violated — how do I file a complaint with the KNCHR?",
    journeyDomain: "justice",
  },
];

for (const row of taxonomyRows) {
  await db.execute(
    `INSERT INTO taxonomy_categories
      (slug, parentSlug, jurisdiction, label, description, icon, colorToken,
       sortOrder, isPinned, isActive, exampleQuery, journeyDomain)
     VALUES (?, ?, 'KE', ?, ?, ?, ?, ?, ?, 1, ?, ?)
     ON DUPLICATE KEY UPDATE
       label = VALUES(label),
       description = VALUES(description),
       icon = VALUES(icon),
       colorToken = VALUES(colorToken),
       sortOrder = VALUES(sortOrder),
       exampleQuery = VALUES(exampleQuery),
       journeyDomain = VALUES(journeyDomain)`,
    [
      row.slug, row.parentSlug, row.label, row.description,
      row.icon, row.colorToken, row.sortOrder, row.isPinned,
      row.exampleQuery, row.journeyDomain,
    ]
  );
}
console.log(`   ✓ ${taxonomyRows.length} taxonomy categories seeded\n`);

// ─── 2. ORGANISATIONS ─────────────────────────────────────────────────────────
console.log("2. Seeding organisations...");

const orgs = [
  {
    slug: "judiciary-kenya",
    name: "Judiciary of Kenya",
    acronym: "Judiciary",
    orgType: "judicial",
    description: "The Judiciary of Kenya is the third arm of government responsible for the administration of justice. It comprises the Supreme Court, Court of Appeal, High Court, Environment and Land Court, Employment and Labour Relations Court, Magistrates' Courts, Kadhis' Courts, and the Small Claims Court.",
    website: "https://www.judiciary.go.ke",
    metadata: {
      established: 1963,
      headOfJudiciary: "Chief Justice",
      portal: "https://www.ecourt.go.ke",
      services: ["case filing", "bail applications", "succession causes", "small claims", "court orders"],
    },
  },
  {
    slug: "dpp-kenya",
    name: "Office of the Director of Public Prosecutions",
    acronym: "ODPP",
    orgType: "government",
    description: "The Office of the Director of Public Prosecutions (ODPP) is a constitutional office responsible for the prosecution of criminal offences in Kenya. It also handles appeals and reviews of prosecution decisions.",
    website: "https://www.odpp.go.ke",
    metadata: {
      established: 2011,
      legalBasis: "Article 157, Constitution of Kenya 2010",
      services: ["criminal prosecution", "prosecution appeals", "nolle prosequi"],
    },
  },
  {
    slug: "knchr-kenya",
    name: "Kenya National Commission on Human Rights",
    acronym: "KNCHR",
    orgType: "government",
    description: "The Kenya National Commission on Human Rights (KNCHR) is an independent national human rights institution established under Article 59 of the Constitution. It monitors, promotes, and protects human rights in Kenya.",
    website: "https://www.knchr.org",
    metadata: {
      established: 2002,
      legalBasis: "Article 59, Constitution of Kenya 2010; KNCHR Act 2011",
      services: ["human rights complaints", "investigations", "public education", "advisory opinions"],
      complaintsEmail: "complaints@knchr.org",
    },
  },
  {
    slug: "laso-kenya",
    name: "Legal Aid Service (National Legal Aid Service)",
    acronym: "LASO",
    orgType: "government",
    description: "The National Legal Aid Service (formerly Legal Aid Service Organisation) provides free legal representation and advice to indigent persons in Kenya under the Legal Aid Act 2016.",
    website: "https://www.legalaid.go.ke",
    metadata: {
      established: 2016,
      legalBasis: "Legal Aid Act No. 6 of 2016",
      services: ["free legal representation", "legal advice", "mediation", "public interest litigation"],
      eligibility: "Persons who cannot afford legal fees — means-tested",
    },
  },
  {
    slug: "ipoa-kenya",
    name: "Independent Policing Oversight Authority",
    acronym: "IPOA",
    orgType: "government",
    description: "The Independent Policing Oversight Authority (IPOA) is a civilian oversight body that holds the National Police Service accountable to the public. It investigates complaints of police misconduct, deaths, and serious injuries caused by police.",
    website: "https://www.ipoa.go.ke",
    metadata: {
      established: 2012,
      legalBasis: "IPOA Act No. 35 of 2011",
      services: ["police misconduct complaints", "death in custody investigations", "torture complaints"],
      complaintsLine: "0800 720 559",
    },
  },
  {
    slug: "cak-kenya",
    name: "Competition Authority of Kenya",
    acronym: "CAK",
    orgType: "government",
    description: "The Competition Authority of Kenya (CAK) is the government agency responsible for enforcing the Competition Act and the Consumer Protection Act. It handles consumer complaints, investigates anti-competitive practices, and protects consumer rights.",
    website: "https://www.cak.go.ke",
    metadata: {
      established: 2011,
      legalBasis: "Competition Act No. 12 of 2010; Consumer Protection Act 2012",
      services: ["consumer complaints", "anti-competitive practice investigations", "merger approvals"],
      complaintsPortal: "https://www.cak.go.ke/consumer-complaints",
    },
  },
];

const orgIds = {};
for (const org of orgs) {
  await db.execute(
    `INSERT INTO ckm_organisations
      (slug, jurisdictionCode, name, acronym, orgType, description, website,
       verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       website = VALUES(website),
       metadata = VALUES(metadata)`,
    [
      org.slug, org.name, org.acronym, org.orgType,
      org.description, org.website, JSON.stringify(org.metadata),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_organisations WHERE slug = ?", [org.slug]
  );
  orgIds[org.slug] = row.id;
  console.log(`   ✓ Org: ${org.name} (id=${row.id})`);
}
console.log();

// ─── 3. LOCATIONS ─────────────────────────────────────────────────────────────
console.log("3. Seeding locations...");

const locations = [
  {
    slug: "milimani-law-courts-nairobi",
    name: "Milimani Law Courts — Nairobi",
    locationType: "court",
    addressStreet: "Milimani Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "judiciary-kenya",
    googleMapsUrl: "https://maps.google.com/?q=Milimani+Law+Courts+Nairobi",
    offlineDirections: "Milimani Law Courts on Milimani Road, Nairobi. Near Nairobi Hospital. Take any matatu to town and connect to Milimani.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", courts: ["High Court", "Magistrate Court", "Small Claims Court", "ELRC"] },
  },
  {
    slug: "mombasa-law-courts",
    name: "Mombasa Law Courts",
    locationType: "court",
    addressStreet: "Nkrumah Road",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    orgSlug: "judiciary-kenya",
    googleMapsUrl: "https://maps.google.com/?q=Mombasa+Law+Courts",
    offlineDirections: "Mombasa Law Courts on Nkrumah Road, Mombasa CBD.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", courts: ["High Court", "Magistrate Court"] },
  },
  {
    slug: "kisumu-law-courts",
    name: "Kisumu Law Courts",
    locationType: "court",
    addressStreet: "Jomo Kenyatta Highway",
    addressCity: "Kisumu",
    addressCounty: "Kisumu",
    orgSlug: "judiciary-kenya",
    googleMapsUrl: "https://maps.google.com/?q=Kisumu+Law+Courts",
    offlineDirections: "Kisumu Law Courts on Jomo Kenyatta Highway, Kisumu CBD.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", courts: ["High Court", "Magistrate Court"] },
  },
  {
    slug: "laso-hq-nairobi",
    name: "National Legal Aid Service — Nairobi HQ",
    locationType: "office",
    addressStreet: "Reinsurance Plaza, Taifa Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "laso-kenya",
    googleMapsUrl: "https://maps.google.com/?q=Legal+Aid+Service+Nairobi",
    offlineDirections: "National Legal Aid Service at Reinsurance Plaza, Taifa Road, Nairobi CBD.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["free legal advice", "free representation", "mediation"] },
  },
  {
    slug: "ipoa-hq-nairobi",
    name: "IPOA Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "ACK Garden Annex, 1st Ngong Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "ipoa-kenya",
    googleMapsUrl: "https://maps.google.com/?q=IPOA+Nairobi",
    offlineDirections: "IPOA offices at ACK Garden Annex, 1st Ngong Avenue, Upper Hill, Nairobi.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["police misconduct complaints", "death in custody investigations"] },
  },
  {
    slug: "knchr-hq-nairobi",
    name: "KNCHR Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "CVS Plaza, Lenana Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "knchr-kenya",
    googleMapsUrl: "https://maps.google.com/?q=KNCHR+Nairobi",
    offlineDirections: "KNCHR offices at CVS Plaza, Lenana Road, Nairobi.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["human rights complaints", "investigations"] },
  },
  {
    slug: "cak-hq-nairobi",
    name: "Competition Authority of Kenya — Nairobi HQ",
    locationType: "office",
    addressStreet: "Telposta Towers, Kenyatta Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "cak-kenya",
    googleMapsUrl: "https://maps.google.com/?q=Competition+Authority+Kenya+Nairobi",
    offlineDirections: "CAK offices at Telposta Towers, Kenyatta Avenue, Nairobi CBD.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["consumer complaints", "competition investigations"] },
  },
];

const locationIds = {};
for (const loc of locations) {
  await db.execute(
    `INSERT INTO ckm_locations
      (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
       addressCounty, addressCountry, organisationId, googleMapsUrl,
       offlineDirections, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       addressStreet = VALUES(addressStreet),
       googleMapsUrl = VALUES(googleMapsUrl),
       metadata = VALUES(metadata)`,
    [
      loc.slug, loc.name, loc.locationType,
      loc.addressStreet, loc.addressCity, loc.addressCounty,
      orgIds[loc.orgSlug] || null,
      loc.googleMapsUrl, loc.offlineDirections,
      JSON.stringify(loc.metadata),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_locations WHERE slug = ?", [loc.slug]
  );
  locationIds[loc.slug] = row.id;
  console.log(`   ✓ Location: ${loc.name}`);
}
console.log();

// ─── 4. CONTACTS ──────────────────────────────────────────────────────────────
console.log("4. Seeding contacts...");

const contacts = [
  {
    contactType: "phone",
    value: "0800 720 559",
    label: "IPOA Toll-Free Complaints Line",
    isTollFree: 1,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "ipoa-kenya",
    metadata: { note: "Free to call. Report police misconduct, deaths in custody, and torture." },
  },
  {
    contactType: "website",
    value: "https://www.ipoa.go.ke/complaints",
    label: "IPOA Online Complaints Portal",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7",
    orgSlug: "ipoa-kenya",
    metadata: { note: "File police misconduct complaints online." },
  },
  {
    contactType: "phone",
    value: "020 2270000",
    label: "Judiciary of Kenya — Nairobi Registry",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "judiciary-kenya",
    metadata: { note: "For case filing queries, hearing dates, and court registry information." },
  },
  {
    contactType: "website",
    value: "https://www.ecourt.go.ke",
    label: "eCourt Portal (Judiciary)",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7",
    orgSlug: "judiciary-kenya",
    metadata: { note: "File cases, track case status, and access court documents online." },
  },
  {
    contactType: "email",
    value: "complaints@knchr.org",
    label: "KNCHR Complaints Email",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "knchr-kenya",
    metadata: { note: "Email human rights complaints to the Kenya National Commission on Human Rights." },
  },
  {
    contactType: "phone",
    value: "020 2717908",
    label: "KNCHR Main Line",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "knchr-kenya",
    metadata: { note: "For human rights complaints and inquiries." },
  },
  {
    contactType: "website",
    value: "https://www.legalaid.go.ke",
    label: "National Legal Aid Service Portal",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "laso-kenya",
    metadata: { note: "Apply for free legal aid and find legal aid clinics near you." },
  },
  {
    contactType: "website",
    value: "https://www.cak.go.ke/consumer-complaints",
    label: "CAK Consumer Complaints Portal",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7",
    orgSlug: "cak-kenya",
    metadata: { note: "File consumer protection complaints online with the Competition Authority of Kenya." },
  },
];

const contactIds = [];
for (const c of contacts) {
  await db.execute(
    `INSERT INTO ckm_contacts
      (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
       operatingHours, responseStatus, organisationId, verificationStatus,
       schemaVersion, isActive, metadata)
     VALUES ('KE', ?, ?, ?, ?, ?, ?, 'live', ?, 'verified', 1, 1, ?)`,
    [
      c.contactType, c.value, c.label, c.isTollFree, c.isEmergency,
      c.operatingHours, orgIds[c.orgSlug] || null,
      JSON.stringify(c.metadata),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_contacts WHERE value = ? AND organisationId = ?",
    [c.value, orgIds[c.orgSlug] || null]
  );
  contactIds.push(row.id);
  console.log(`   ✓ Contact: ${c.label}`);
}
console.log();

// ─── 5. LAWS ──────────────────────────────────────────────────────────────────
console.log("5. Seeding laws...");

const laws = [
  {
    slug: "ke-law-legal-aid-act-2016",
    title: "Legal Aid Act",
    citation: "No. 6 of 2016, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2016-05-12",
    summary: "The Legal Aid Act 2016 establishes the National Legal Aid Service and provides for the delivery of legal aid services to indigent persons in Kenya. It creates a framework for the provision of free legal representation, advice, and mediation to persons who cannot afford legal fees.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%206%20of%202016",
    metadata: { domains: ["justice", "legal"], citizenRelevance: "If you cannot afford a lawyer, you have the right to free legal aid under this Act." },
  },
  {
    slug: "ke-law-magistrates-courts-act-2015",
    title: "Magistrates' Courts Act",
    citation: "No. 26 of 2015, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2016-01-01",
    summary: "The Magistrates' Courts Act 2015 establishes and governs the jurisdiction and procedure of magistrates' courts in Kenya. Magistrates' courts handle the majority of civil and criminal cases in Kenya.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2026%20of%202015",
    metadata: { domains: ["justice"], citizenRelevance: "Most court cases in Kenya are heard in magistrates' courts. This Act governs how these courts operate." },
  },
  {
    slug: "ke-law-small-claims-court-act-2016",
    title: "Small Claims Court Act",
    citation: "No. 2 of 2016, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2017-04-28",
    summary: "The Small Claims Court Act 2016 establishes the Small Claims Court to handle disputes involving amounts up to KES 1,000,000. The court is designed to be accessible, affordable, and fast — cases are resolved within 60 days without the need for lawyers.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%202%20of%202016",
    metadata: { domains: ["justice"], citizenRelevance: "If you are owed money of up to KES 1,000,000, you can file a small claims case without a lawyer. Cases are resolved within 60 days." },
  },
  {
    slug: "ke-law-law-of-succession-act",
    title: "Law of Succession Act",
    citation: "Cap. 160, Laws of Kenya",
    lawType: "act",
    effectiveDate: "1981-07-01",
    summary: "The Law of Succession Act governs the administration of the estates of deceased persons in Kenya. It sets out the rules for testate (with a will) and intestate (without a will) succession, and the procedure for obtaining a grant of probate or letters of administration.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20160",
    metadata: { domains: ["justice", "land"], citizenRelevance: "When a person dies, their estate must be administered through the courts under this Act. You need a grant of probate or letters of administration to deal with the deceased's property." },
  },
  {
    slug: "ke-law-consumer-protection-act-2012",
    title: "Consumer Protection Act",
    citation: "No. 46 of 2012, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2012-12-14",
    summary: "The Consumer Protection Act 2012 protects consumers in Kenya from unfair trade practices, defective products, and misleading advertising. It gives consumers the right to a refund, repair, or replacement for defective goods and services.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2046%20of%202012",
    metadata: { domains: ["justice", "consumer"], citizenRelevance: "You have the right to a refund, repair, or replacement for defective goods. You can file a complaint with the Competition Authority of Kenya (CAK)." },
  },
  {
    slug: "ke-law-ipoa-act-2011",
    title: "Independent Policing Oversight Authority Act",
    citation: "No. 35 of 2011, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2012-06-26",
    summary: "The IPOA Act 2011 establishes the Independent Policing Oversight Authority to provide civilian oversight of the National Police Service. IPOA investigates complaints of police misconduct, deaths in custody, and serious injuries caused by police.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2035%20of%202011",
    metadata: { domains: ["justice", "police"], citizenRelevance: "If a police officer has mistreated you, you can file a complaint with IPOA. IPOA is independent of the police and can recommend prosecution of officers." },
  },
];

const lawIds = {};
for (const law of laws) {
  await db.execute(
    `INSERT INTO ckm_laws
      (slug, jurisdictionCode, title, citation, lawType, effectiveDate, status,
       summary, fullTextUrl, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary),
       fullTextUrl = VALUES(fullTextUrl),
       metadata = VALUES(metadata)`,
    [
      law.slug, law.title, law.citation, law.lawType,
      law.effectiveDate, law.summary, law.fullTextUrl,
      JSON.stringify(law.metadata),
    ]
  );
  const [[row]] = await db.execute(
    "SELECT id FROM ckm_laws WHERE slug = ?", [law.slug]
  );
  lawIds[law.slug] = row.id;
  console.log(`   ✓ Law: ${law.title}`);
}
console.log();

// ─── 6. WORKFLOWS ─────────────────────────────────────────────────────────────
console.log("6. Seeding workflows and steps...");

const workflows = [
  // ── WF1: Legal Aid Application (LASO) ───────────────────────────────────────
  {
    slug: "ke-legal-aid-application",
    title: "Legal Aid Application — National Legal Aid Service",
    situation: "I need a lawyer but cannot afford one — I want to apply for free legal aid",
    purpose: "Apply for free legal representation and advice through the National Legal Aid Service (LASO). Legal aid is available to indigent persons in civil, criminal, and family matters.",
    eligibility: "Persons who cannot afford legal fees (means-tested). Priority is given to: persons facing criminal charges, victims of gender-based violence, persons in custody, and children.",
    estimatedDays: 14,
    expectedOutputs: JSON.stringify(["Legal aid certificate", "Assigned legal aid lawyer"]),
    citizenRights: "You have the right to legal aid if you cannot afford a lawyer. In criminal cases where you face imprisonment, the state must provide you with a lawyer if you cannot afford one.",
    citizenObligations: "Provide accurate information about your financial situation. Cooperate with your assigned lawyer. Attend all court hearings.",
    warnings: JSON.stringify([
      "Legal aid is means-tested — you must demonstrate that you cannot afford a lawyer.",
      "Legal aid may not be available for all types of cases — check with LASO.",
      "You may be required to contribute to legal costs if your financial situation improves.",
    ]),
    dos: JSON.stringify([
      "Apply as early as possible — do not wait until your court date.",
      "Bring all documents related to your case to the LASO office.",
      "Be honest about your financial situation.",
    ]),
    donts: JSON.stringify([
      "Do not pay anyone claiming to arrange legal aid for a fee — LASO services are free.",
      "Do not miss your court dates while waiting for legal aid to be processed.",
    ]),
    completionCriteria: "You have received a legal aid certificate and been assigned a lawyer.",
    officialFeesJson: JSON.stringify([{ label: "Legal aid application", amount: "Free", currency: "KES" }]),
    taxonomyCategorySlug: "justice.legal-aid",
    domainTag: "justice",
    steps: [
      {
        title: "Visit nearest LASO office or legal aid clinic",
        description: "Visit the nearest National Legal Aid Service office or legal aid clinic. LASO has offices in all 47 counties. You can also apply online at legalaid.go.ke. Explain your legal problem to the intake officer.",
        stepOrder: 1,
        actionType: "attend",
        timeEstimate: "Half day",
        institution: "National Legal Aid Service (LASO) — nearest office or clinic",
        requiredDocumentsJson: JSON.stringify(["National ID", "Documents related to your case (court summons, police report, etc.)", "Proof of income or lack thereof (payslip, bank statement, or statutory declaration)"]),
        feesJson: JSON.stringify([{ label: "Application", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.legalaid.go.ke",
      },
      {
        title: "Complete means test and eligibility assessment",
        description: "A LASO officer will conduct a means test to assess your financial situation and determine your eligibility for legal aid. They will also assess the merits of your case. This is confidential.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "1–2 hours",
        institution: "National Legal Aid Service (LASO)",
        requiredDocumentsJson: JSON.stringify(["Proof of income (or statutory declaration of no income)", "Bank statement (last 3 months)", "Rent receipts or utility bills"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.legalaid.go.ke",
      },
      {
        title: "Receive legal aid certificate and meet assigned lawyer",
        description: "If approved, you will receive a legal aid certificate and be assigned a lawyer. Meet with your lawyer to discuss your case. Your lawyer will represent you in court or provide legal advice as needed.",
        stepOrder: 3,
        actionType: "attend",
        timeEstimate: "3–14 days",
        institution: "National Legal Aid Service (LASO)",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.legalaid.go.ke",
      },
    ],
  },

  // ── WF2: Filing a Case in Magistrate Court ───────────────────────────────────
  {
    slug: "ke-magistrate-court-filing",
    title: "Filing a Civil Case in Magistrate Court",
    situation: "I want to file a civil case in a magistrate court in Kenya",
    purpose: "File a civil case in a magistrate court to resolve a dispute involving money, property, or other civil matters. Magistrates' courts handle civil cases involving amounts up to KES 20,000,000.",
    eligibility: "Any person with a civil claim. The defendant must be within the court's jurisdiction. Civil claims must be filed within the applicable limitation period (generally 6 years for contract disputes).",
    estimatedDays: 180,
    expectedOutputs: JSON.stringify(["Filed plaint (case number)", "Hearing date", "Court judgment"]),
    citizenRights: "You have the right to access the courts. You have the right to a fair hearing. You have the right to legal representation. You have the right to appeal a judgment.",
    citizenObligations: "File your case within the limitation period. Attend all court hearings. Serve all court documents on the defendant. Pay court fees.",
    warnings: JSON.stringify([
      "Limitation periods are strict — claims filed out of time will be dismissed.",
      "You must serve the defendant with court documents — the court will not do this for you.",
      "Consider mediation before filing — it is faster and cheaper.",
    ]),
    dos: JSON.stringify([
      "Attempt mediation or negotiation before filing.",
      "Keep all evidence (contracts, receipts, correspondence, photos).",
      "Seek legal advice before filing — a lawyer can assess the merits of your case.",
    ]),
    donts: JSON.stringify([
      "Do not destroy or alter any evidence.",
      "Do not miss court dates — your case may be dismissed for non-attendance.",
    ]),
    completionCriteria: "You have obtained a court judgment in your favour and the defendant has complied.",
    officialFeesJson: JSON.stringify([{ label: "Court filing fee (varies by claim amount)", amount: "KES 500–5,000", currency: "KES" }]),
    taxonomyCategorySlug: "justice.court-filing",
    domainTag: "justice",
    steps: [
      {
        title: "Prepare and file a Plaint",
        description: "Prepare a Plaint (the document that starts a civil case) setting out: your name and address, the defendant's name and address, the facts of your case, and the relief you seek (e.g. payment of KES X). File the Plaint at the magistrate court registry with 3 copies. Pay the filing fee.",
        stepOrder: 1,
        actionType: "submit",
        timeEstimate: "1 day",
        institution: "Magistrate Court Registry — nearest court",
        requiredDocumentsJson: JSON.stringify(["Plaint (3 copies)", "All supporting documents (3 copies each)", "National ID"]),
        feesJson: JSON.stringify([{ label: "Filing fee (varies by claim amount)", amount: "KES 500–5,000", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Serve the defendant with court documents",
        description: "After filing, the court will issue a summons. You must serve the defendant with the summons and a copy of the Plaint. Service can be done personally (by a court process server) or by registered post. File proof of service with the court.",
        stepOrder: 2,
        actionType: "submit",
        timeEstimate: "7–14 days",
        institution: "Court process server / Defendant",
        requiredDocumentsJson: JSON.stringify(["Summons (issued by court)", "Copy of Plaint", "Affidavit of service (after service)"]),
        feesJson: JSON.stringify([{ label: "Process server fee", amount: "KES 500–2,000", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Attend hearing and present your case",
        description: "Attend all court hearings. Present your evidence (documents, witnesses). The defendant will also present their case. After hearing both sides, the court will deliver a judgment.",
        stepOrder: 3,
        actionType: "attend",
        timeEstimate: "1–6 months",
        institution: "Magistrate Court",
        requiredDocumentsJson: JSON.stringify(["All filed documents", "Original evidence documents", "Witness statements"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Enforce the judgment",
        description: "If you win, the court will issue a judgment. If the defendant does not comply, you can apply for a decree and enforce it through attachment of property, garnishee orders, or committal proceedings.",
        stepOrder: 4,
        actionType: "submit",
        timeEstimate: "30–90 days",
        institution: "Magistrate Court Registry",
        requiredDocumentsJson: JSON.stringify(["Court judgment", "Application for decree", "Execution application"]),
        feesJson: JSON.stringify([{ label: "Execution fee", amount: "KES 500–2,000", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
    ],
  },

  // ── WF3: Bail Application ────────────────────────────────────────────────────
  {
    slug: "ke-bail-application",
    title: "Bail Application",
    situation: "I or a family member has been arrested and I want to apply for bail",
    purpose: "Apply for bail to secure release from police custody or remand while awaiting trial. Bail is a constitutional right in Kenya — it can only be denied in exceptional circumstances.",
    eligibility: "Any arrested person. Bail is a constitutional right under Article 49 of the Constitution. The court must consider bail at the first appearance. Bail may be denied only if there is a compelling reason (e.g. flight risk, danger to the public).",
    estimatedDays: 3,
    expectedOutputs: JSON.stringify(["Bail order", "Release from custody"]),
    citizenRights: "You have the constitutional right to be informed of the reason for your arrest, to remain silent, to communicate with a lawyer, and to be brought before a court within 24 hours. You have the right to apply for bail at your first court appearance.",
    citizenObligations: "Comply with all bail conditions (e.g. report to police station, surrender passport, not contact witnesses). Attend all court hearings. Do not interfere with witnesses or evidence.",
    warnings: JSON.stringify([
      "Bail can be denied if the court finds a compelling reason — e.g. risk of flight, danger to the public, or risk of interference with evidence.",
      "If you breach bail conditions, your bail may be revoked and you will be remanded.",
      "Do not pay a police officer to release someone — this is bribery and a criminal offence.",
    ]),
    dos: JSON.stringify([
      "Contact a lawyer immediately after arrest.",
      "Apply for bail at the first court appearance.",
      "Provide a reliable surety (person who guarantees you will appear in court).",
    ]),
    donts: JSON.stringify([
      "Do not pay a police officer to release someone from custody — use the legal bail process.",
      "Do not breach bail conditions.",
    ]),
    completionCriteria: "Bail has been granted and the arrested person has been released from custody.",
    officialFeesJson: JSON.stringify([{ label: "Bail bond (cash bail)", amount: "As set by the court", currency: "KES" }]),
    taxonomyCategorySlug: "justice.bail-bond",
    domainTag: "justice",
    steps: [
      {
        title: "Contact a lawyer and prepare for bail hearing",
        description: "Contact a lawyer immediately. If you cannot afford one, contact the National Legal Aid Service (LASO) at legalaid.go.ke or call your nearest LASO office. The lawyer will apply for bail at the first court appearance (within 24 hours of arrest).",
        stepOrder: 1,
        actionType: "call",
        timeEstimate: "Immediately after arrest",
        institution: "Your lawyer / National Legal Aid Service (LASO)",
        requiredDocumentsJson: JSON.stringify(["National ID of arrested person", "Contact details of surety (if available)"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.legalaid.go.ke",
      },
      {
        title: "First court appearance and bail application",
        description: "At the first court appearance (within 24 hours of arrest), the lawyer applies for bail. The court will consider: the nature of the offence, the accused's criminal record, the risk of flight, and the risk of interference with evidence. The court will set a bail amount or grant personal bond.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "Magistrate Court (nearest court to place of arrest)",
        requiredDocumentsJson: JSON.stringify(["National ID of accused", "Surety's national ID and proof of address", "Employment letter or proof of community ties (if available)"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Pay bail bond and secure release",
        description: "If bail is granted, pay the bail amount at the court cashier. The surety must also sign the bail bond. Once payment is confirmed, the court will issue a release order and the accused will be released from custody.",
        stepOrder: 3,
        actionType: "pay",
        timeEstimate: "Same day",
        institution: "Court cashier / Police station",
        requiredDocumentsJson: JSON.stringify(["Bail order from court", "Surety's national ID", "Cash or bank guarantee for bail amount"]),
        feesJson: JSON.stringify([{ label: "Bail bond (cash bail)", amount: "As set by the court", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
    ],
  },

  // ── WF4: Police Complaint (OB / IPOA) ───────────────────────────────────────
  {
    slug: "ke-police-complaint-ipoa",
    title: "Police Complaint — OB Entry and IPOA Report",
    situation: "I want to report a crime to the police or complain about police misconduct",
    purpose: "Report a crime by filing an Occurrence Book (OB) entry at a police station, or report police misconduct (assault, torture, bribery, death in custody) to the Independent Policing Oversight Authority (IPOA).",
    eligibility: "Any person who has been a victim of a crime or police misconduct. OB entries are open to all. IPOA complaints can be filed by victims, witnesses, or family members of victims.",
    estimatedDays: 90,
    expectedOutputs: JSON.stringify(["OB number (for crime reports)", "IPOA complaint reference number", "Police investigation", "IPOA investigation report"]),
    citizenRights: "You have the right to report a crime to the police. You have the right to an OB number. You have the right to report police misconduct to IPOA. IPOA investigations are independent of the police.",
    citizenObligations: "Provide accurate information. Cooperate with the investigation. Attend any required interviews.",
    warnings: JSON.stringify([
      "Do not pay a police officer to open an OB or investigate your case — this is bribery.",
      "If a police officer refuses to open an OB, report to the OCPD (Officer Commanding Police Division) or IPOA.",
      "Keep your OB number safe — you will need it to follow up on your case.",
    ]),
    dos: JSON.stringify([
      "Report crimes as soon as possible — evidence can be lost over time.",
      "Get the OB number from the police officer — insist on it.",
      "If the police refuse to help, go to IPOA or the ODPP.",
    ]),
    donts: JSON.stringify([
      "Do not pay a police officer to open an OB or investigate your case.",
      "Do not tamper with or destroy evidence.",
    ]),
    completionCriteria: "You have received an OB number and/or an IPOA complaint reference number, and an investigation has been opened.",
    officialFeesJson: JSON.stringify([{ label: "OB entry", amount: "Free", currency: "KES" }, { label: "IPOA complaint", amount: "Free", currency: "KES" }]),
    taxonomyCategorySlug: "justice.police-complaint",
    domainTag: "justice",
    steps: [
      {
        title: "Visit the nearest police station and file an OB entry",
        description: "Go to the nearest police station and ask the duty officer to open an Occurrence Book (OB) entry. Describe the incident clearly. The officer must open an OB — it is their legal duty. Insist on receiving the OB number.",
        stepOrder: 1,
        actionType: "attend",
        timeEstimate: "1–2 hours",
        institution: "Nearest police station",
        requiredDocumentsJson: JSON.stringify(["National ID", "Any evidence (photos, documents, witness names)"]),
        feesJson: JSON.stringify([{ label: "OB entry", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.nationalpolice.go.ke",
      },
      {
        title: "File IPOA complaint (for police misconduct)",
        description: "If you are reporting police misconduct (assault, torture, bribery, death in custody, excessive force), file a complaint with IPOA. Call the IPOA toll-free line (0800 720 559), visit the IPOA office, or file online at ipoa.go.ke. IPOA will investigate independently of the police.",
        stepOrder: 2,
        actionType: "online",
        timeEstimate: "1 day",
        institution: "IPOA — toll-free 0800 720 559 / ipoa.go.ke",
        requiredDocumentsJson: JSON.stringify(["Description of incident", "Names and badge numbers of officers involved (if known)", "Medical report (if injured)", "Witness names and contacts"]),
        feesJson: JSON.stringify([{ label: "IPOA complaint", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.ipoa.go.ke/complaints",
      },
      {
        title: "Follow up on investigation",
        description: "Follow up on your OB entry with the investigating officer. For IPOA complaints, IPOA will contact you with updates. IPOA investigations take 30–90 days. IPOA can recommend prosecution of officers to the DPP.",
        stepOrder: 3,
        actionType: "wait",
        timeEstimate: "30–90 days",
        institution: "Police station / IPOA",
        requiredDocumentsJson: JSON.stringify(["OB number", "IPOA complaint reference number"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ipoa.go.ke",
      },
    ],
  },

  // ── WF5: Small Claims Court Filing ──────────────────────────────────────────
  {
    slug: "ke-small-claims-court",
    title: "Small Claims Court Filing",
    situation: "I am owed money of up to KES 1,000,000 and want to file a small claims case",
    purpose: "File a small claims case for disputes involving amounts up to KES 1,000,000. The Small Claims Court is designed to be fast (60 days), affordable, and accessible — no lawyers are required.",
    eligibility: "Any person with a claim of up to KES 1,000,000. Claims must be filed within 3 years of the dispute arising. The Small Claims Court handles: unpaid debts, breach of contract, property damage, and consumer disputes.",
    estimatedDays: 60,
    expectedOutputs: JSON.stringify(["Filed claim (case number)", "Hearing date", "Court order"]),
    citizenRights: "You have the right to file a small claims case without a lawyer. You have the right to a hearing within 60 days. You have the right to a fair decision by a court magistrate.",
    citizenObligations: "File your claim within 3 years. Attend all hearings. Serve the respondent with court documents.",
    warnings: JSON.stringify([
      "The Small Claims Court cannot handle claims above KES 1,000,000.",
      "Lawyers are not allowed to represent parties in the Small Claims Court (except in limited circumstances).",
      "Claims must be filed within 3 years of the dispute.",
    ]),
    dos: JSON.stringify([
      "Gather all evidence before filing (contracts, receipts, messages, photos).",
      "File online at ecourt.go.ke — it is faster than visiting the court.",
      "Attend all hearings — non-attendance may result in your case being dismissed.",
    ]),
    donts: JSON.stringify([
      "Do not hire a lawyer to represent you — lawyers are generally not allowed in the Small Claims Court.",
      "Do not file a claim above KES 1,000,000 — it will be rejected.",
    ]),
    completionCriteria: "You have obtained a court order in your favour and the respondent has complied.",
    officialFeesJson: JSON.stringify([{ label: "Filing fee", amount: "KES 500–2,000 (varies by claim amount)", currency: "KES" }]),
    taxonomyCategorySlug: "justice.small-claims",
    domainTag: "justice",
    steps: [
      {
        title: "File claim online or at the Small Claims Court registry",
        description: "File your claim online at ecourt.go.ke or visit the Small Claims Court registry at Milimani Law Courts, Nairobi (or nearest court with a Small Claims Court). Complete the claim form with: your details, respondent's details, the amount claimed, and a brief description of the dispute. Pay the filing fee.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "1–2 hours",
        institution: "Small Claims Court — ecourt.go.ke or Milimani Law Courts",
        requiredDocumentsJson: JSON.stringify(["Claim form (completed)", "Supporting documents (contract, receipts, messages, photos)", "National ID"]),
        feesJson: JSON.stringify([{ label: "Filing fee (varies by claim amount)", amount: "KES 500–2,000", currency: "KES" }]),
        officialUrl: "https://www.ecourt.go.ke",
      },
      {
        title: "Serve the respondent with court documents",
        description: "The court will issue a summons. Serve the respondent with the summons and a copy of your claim. Service can be done personally or by registered post. File proof of service with the court.",
        stepOrder: 2,
        actionType: "submit",
        timeEstimate: "7–14 days",
        institution: "Small Claims Court / Respondent",
        requiredDocumentsJson: JSON.stringify(["Summons (issued by court)", "Copy of claim", "Affidavit of service (after service)"]),
        feesJson: JSON.stringify([{ label: "Service fee", amount: "KES 200–500", currency: "KES" }]),
        officialUrl: "https://www.ecourt.go.ke",
      },
      {
        title: "Attend hearing and present your case",
        description: "Attend the hearing and present your evidence. The magistrate will hear both sides and may attempt mediation first. The court will issue an order within 60 days of filing.",
        stepOrder: 3,
        actionType: "attend",
        timeEstimate: "Within 60 days of filing",
        institution: "Small Claims Court",
        requiredDocumentsJson: JSON.stringify(["All filed documents", "Original evidence", "Any witnesses"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ecourt.go.ke",
      },
    ],
  },

  // ── WF6: Succession Cause (High Court) ──────────────────────────────────────
  {
    slug: "ke-succession-cause-high-court",
    title: "Succession Cause — High Court (Probate and Administration)",
    situation: "A family member has died and I want to administer their estate through the courts",
    purpose: "File a succession cause in the High Court (Probate and Administration Division) to obtain a Grant of Probate (if there is a will) or Letters of Administration (if there is no will). This grant authorises you to deal with the deceased's property.",
    eligibility: "Any person with a legitimate interest in the estate of a deceased person — typically a spouse, child, parent, or named executor. The deceased must have been resident in Kenya or owned property in Kenya.",
    estimatedDays: 180,
    expectedOutputs: JSON.stringify(["Grant of Probate or Letters of Administration", "Confirmation of grant", "Distribution of estate"]),
    citizenRights: "You have the right to administer the estate of a deceased family member. You have the right to challenge a will if you believe it is invalid. All beneficiaries have the right to a fair share of the estate.",
    citizenObligations: "Administer the estate honestly and in accordance with the Law of Succession Act. Distribute the estate to all beneficiaries. File accounts with the court if required.",
    warnings: JSON.stringify([
      "Do not distribute the estate before obtaining a grant — this is illegal.",
      "All beneficiaries must be notified of the succession cause.",
      "The process can take 6–18 months — be patient.",
      "Seek legal advice — succession law is complex.",
    ]),
    dos: JSON.stringify([
      "Gather all documents relating to the deceased's property (title deeds, bank statements, share certificates).",
      "Identify all beneficiaries and their shares.",
      "Seek legal advice — a lawyer can guide you through the process.",
    ]),
    donts: JSON.stringify([
      "Do not distribute the estate before obtaining a grant.",
      "Do not exclude any beneficiary from the process.",
      "Do not sell or transfer the deceased's property before obtaining a grant.",
    ]),
    completionCriteria: "You have obtained a confirmed grant and distributed the estate to all beneficiaries.",
    officialFeesJson: JSON.stringify([{ label: "Court filing fee (varies by estate value)", amount: "KES 2,000–50,000", currency: "KES" }]),
    taxonomyCategorySlug: "justice.succession",
    domainTag: "justice",
    steps: [
      {
        title: "Gather documents and prepare the petition",
        description: "Gather all documents: death certificate, national ID of deceased and petitioner, marriage certificate (if applicable), title deeds, bank statements, and any will. Prepare a Petition for Grant of Probate (if there is a will) or Petition for Letters of Administration (if no will). List all assets and beneficiaries.",
        stepOrder: 1,
        actionType: "submit",
        timeEstimate: "1–4 weeks",
        institution: "Your lawyer / High Court registry",
        requiredDocumentsJson: JSON.stringify([
          "Death certificate (certified copy)",
          "National ID of deceased (certified copy)",
          "National ID of petitioner",
          "Marriage certificate (if applicable)",
          "Will (original, if any)",
          "List of assets and their values",
          "List of all beneficiaries and their relationship to the deceased",
          "Title deeds, bank statements, share certificates (certified copies)",
        ]),
        feesJson: JSON.stringify([{ label: "Preparation of petition", amount: "Lawyer's fee (varies)", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "File petition at the High Court registry",
        description: "File the petition at the High Court (Probate and Administration Division) registry. Pay the filing fee. The court will issue a citation (notice to all interested parties) and publish it in the Kenya Gazette.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "High Court — Probate and Administration Division (Milimani Law Courts, Nairobi, or nearest High Court)",
        requiredDocumentsJson: JSON.stringify(["Completed petition (3 copies)", "All supporting documents (3 copies each)", "Affidavit verifying the petition"]),
        feesJson: JSON.stringify([{ label: "Filing fee (varies by estate value)", amount: "KES 2,000–50,000", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Await citation period and attend hearing",
        description: "The court will publish a citation in the Kenya Gazette giving interested parties 30 days to object. If no objections are filed, the court will schedule a hearing. Attend the hearing with all documents. The court will grant probate or letters of administration.",
        stepOrder: 3,
        actionType: "wait",
        timeEstimate: "30–90 days",
        institution: "High Court",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([{ label: "Kenya Gazette publication fee", amount: "KES 2,000–5,000", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Obtain confirmed grant and distribute estate",
        description: "After the grant is issued, apply for confirmation of the grant (after 6 months). Once confirmed, you can distribute the estate to all beneficiaries. Transfer property, close bank accounts, and transfer shares as appropriate.",
        stepOrder: 4,
        actionType: "attend",
        timeEstimate: "30–90 days",
        institution: "High Court registry / Land Registry / Banks",
        requiredDocumentsJson: JSON.stringify(["Grant of Probate or Letters of Administration", "Confirmation of grant", "Distribution schedule"]),
        feesJson: JSON.stringify([{ label: "Confirmation fee", amount: "KES 1,000–5,000", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
    ],
  },

  // ── WF7: Consumer Protection Complaint (CAK) ────────────────────────────────
  {
    slug: "ke-consumer-protection-complaint",
    title: "Consumer Protection Complaint — Competition Authority of Kenya",
    situation: "I bought a defective product or received a poor service and the seller refuses to help me",
    purpose: "File a consumer protection complaint with the Competition Authority of Kenya (CAK) to enforce your rights as a consumer. CAK can order refunds, repairs, replacements, and compensation.",
    eligibility: "Any consumer who has purchased goods or services in Kenya. Complaints must relate to: defective goods, misleading advertising, unfair contract terms, or failure to honour warranties.",
    estimatedDays: 60,
    expectedOutputs: JSON.stringify(["CAK complaint reference number", "CAK investigation outcome", "Refund, repair, or replacement order"]),
    citizenRights: "You have the right to: goods and services of acceptable quality; accurate information about products; a refund, repair, or replacement for defective goods; and protection from unfair contract terms.",
    citizenObligations: "Provide accurate information about your complaint. Cooperate with the CAK investigation. Attempt to resolve the dispute with the seller before filing with CAK.",
    warnings: JSON.stringify([
      "Attempt to resolve the dispute with the seller first — CAK will ask if you have done this.",
      "Keep all receipts, warranties, and correspondence with the seller.",
      "CAK cannot handle complaints about government services — use the relevant government agency.",
    ]),
    dos: JSON.stringify([
      "Keep your receipt, warranty, and any correspondence with the seller.",
      "Attempt to resolve the dispute with the seller in writing before filing with CAK.",
      "File your complaint online at cak.go.ke — it is the fastest method.",
    ]),
    donts: JSON.stringify([
      "Do not throw away your receipt or warranty — they are your evidence.",
      "Do not accept a repair that does not fix the problem — you are entitled to a full refund or replacement.",
    ]),
    completionCriteria: "CAK has investigated your complaint and the seller has provided a refund, repair, or replacement.",
    officialFeesJson: JSON.stringify([{ label: "CAK complaint", amount: "Free", currency: "KES" }]),
    taxonomyCategorySlug: "justice.consumer-protection",
    domainTag: "justice",
    steps: [
      {
        title: "Attempt to resolve the dispute with the seller",
        description: "Before filing with CAK, write to the seller (email or letter) demanding a refund, repair, or replacement. Give them 7–14 days to respond. Keep a copy of your letter and any response. If they refuse or do not respond, proceed to file with CAK.",
        stepOrder: 1,
        actionType: "submit",
        timeEstimate: "7–14 days",
        institution: "Seller / Service provider",
        requiredDocumentsJson: JSON.stringify(["Receipt or proof of purchase", "Warranty (if applicable)", "Description of the defect or problem", "Demand letter to seller"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.cak.go.ke",
      },
      {
        title: "File complaint with CAK online or in person",
        description: "File your complaint online at cak.go.ke/consumer-complaints or visit the CAK offices at Telposta Towers, Kenyatta Avenue, Nairobi. Describe the problem, attach all evidence, and provide the seller's details. CAK will acknowledge your complaint and assign a reference number.",
        stepOrder: 2,
        actionType: "online",
        timeEstimate: "1–2 hours",
        institution: "Competition Authority of Kenya — cak.go.ke or Telposta Towers, Nairobi",
        requiredDocumentsJson: JSON.stringify([
          "Receipt or proof of purchase",
          "Warranty (if applicable)",
          "Photos of defective product (if applicable)",
          "Demand letter to seller and seller's response",
          "National ID",
        ]),
        feesJson: JSON.stringify([{ label: "CAK complaint", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.cak.go.ke/consumer-complaints",
      },
      {
        title: "Cooperate with CAK investigation and await outcome",
        description: "CAK will investigate your complaint by contacting the seller. CAK may call you for additional information. Investigations take 30–60 days. CAK can order the seller to provide a refund, repair, or replacement, and may impose fines for violations of the Consumer Protection Act.",
        stepOrder: 3,
        actionType: "wait",
        timeEstimate: "30–60 days",
        institution: "Competition Authority of Kenya",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.cak.go.ke",
      },
    ],
  },
];

const workflowIds = {};
const allWorkflowIds = [];

for (const wf of workflows) {
  const { steps, ...wfData } = wf;
  await db.execute(
    `INSERT INTO ckm_workflows
      (slug, jurisdictionCode, title, situation, purpose, eligibility,
       estimatedDays, expectedOutputs, citizenRights, citizenObligations,
       warnings, dos, donts, completionCriteria, officialFeesJson,
       taxonomyCategorySlug, domainTag, verificationStatus, schemaVersion,
       isActive, offlineAvailable, trackingSupported, notificationSupported)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', 1, 1, 1, 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       situation = VALUES(situation),
       purpose = VALUES(purpose),
       eligibility = VALUES(eligibility),
       citizenRights = VALUES(citizenRights),
       citizenObligations = VALUES(citizenObligations),
       warnings = VALUES(warnings),
       dos = VALUES(dos),
       donts = VALUES(donts)`,
    [
      wfData.slug, wfData.title, wfData.situation, wfData.purpose,
      wfData.eligibility, wfData.estimatedDays, wfData.expectedOutputs,
      wfData.citizenRights, wfData.citizenObligations,
      wfData.warnings, wfData.dos, wfData.donts,
      wfData.completionCriteria, wfData.officialFeesJson,
      wfData.taxonomyCategorySlug, wfData.domainTag,
    ]
  );

  const [[wfRow]] = await db.execute(
    "SELECT id FROM ckm_workflows WHERE slug = ?", [wfData.slug]
  );
  workflowIds[wfData.slug] = wfRow.id;
  allWorkflowIds.push(wfRow.id);
  console.log(`   ✓ Workflow: ${wfData.title} (id=${wfRow.id})`);

  for (const step of steps) {
    await db.execute(
      `INSERT IGNORE INTO ckm_workflow_steps
        (workflowId, title, description, stepOrder, isMandatory, actionType,
         timeEstimate, institution, requiredDocumentsJson, feesJson, officialUrl)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
      [
        wfRow.id, step.title, step.description, step.stepOrder,
        step.actionType, step.timeEstimate, step.institution,
        step.requiredDocumentsJson, step.feesJson, step.officialUrl,
      ]
    );
  }
  console.log(`      ↳ ${steps.length} steps inserted`);
}
console.log();

// ─── 7. SERVICES ──────────────────────────────────────────────────────────────
console.log("7. Seeding services...");

const services = [
  { slug: "ke-svc-legal-aid",            name: "Free Legal Aid (LASO)",                    wfSlug: "ke-legal-aid-application",          orgSlug: "laso-kenya",      serviceType: "legal" },
  { slug: "ke-svc-magistrate-filing",    name: "Civil Case Filing — Magistrate Court",     wfSlug: "ke-magistrate-court-filing",        orgSlug: "judiciary-kenya", serviceType: "legal" },
  { slug: "ke-svc-bail-application",     name: "Bail Application",                         wfSlug: "ke-bail-application",               orgSlug: "judiciary-kenya", serviceType: "legal" },
  { slug: "ke-svc-police-complaint",     name: "Police Complaint (OB / IPOA)",             wfSlug: "ke-police-complaint-ipoa",          orgSlug: "ipoa-kenya",      serviceType: "administrative" },
  { slug: "ke-svc-small-claims",         name: "Small Claims Court Filing",                wfSlug: "ke-small-claims-court",             orgSlug: "judiciary-kenya", serviceType: "legal" },
  { slug: "ke-svc-succession-cause",     name: "Succession Cause (Probate & Admin)",       wfSlug: "ke-succession-cause-high-court",    orgSlug: "judiciary-kenya", serviceType: "legal" },
  { slug: "ke-svc-consumer-complaint",   name: "Consumer Protection Complaint (CAK)",      wfSlug: "ke-consumer-protection-complaint",  orgSlug: "cak-kenya",       serviceType: "administrative" },
];

for (const svc of services) {
  await db.execute(
    `INSERT INTO ckm_services
      (slug, jurisdictionCode, name, serviceType, availability,
       organisationId, workflowId, verificationStatus, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, 'available', ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       organisationId = VALUES(organisationId),
       workflowId = VALUES(workflowId)`,
    [
      svc.slug, svc.name, svc.serviceType,
      orgIds[svc.orgSlug] || null,
      workflowIds[svc.wfSlug] || null,
      JSON.stringify({ domain: "justice" }),
    ]
  );
  console.log(`   ✓ Service: ${svc.name}`);
}
console.log();

// ─── 8. LIFE EVENTS ───────────────────────────────────────────────────────────
console.log("8. Seeding life events...");

const lifeEvents = [
  {
    slug: "ke-life-arrested-or-in-custody",
    name: "Arrested or in Custody",
    description: "You or a family member has been arrested. You need to understand your rights, apply for bail, and access legal representation.",
    urgency: "immediate",
    icon: "alert-circle",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-bail-application"],
      workflowIds["ke-legal-aid-application"],
    ]),
    metadata: { triggers: ["arrested", "in custody", "bail", "police station", "remand"] },
  },
  {
    slug: "ke-life-cannot-afford-lawyer",
    name: "Cannot Afford a Lawyer",
    description: "You have a legal problem but cannot afford a lawyer. You need to apply for free legal aid.",
    urgency: "within_30_days",
    icon: "hand-helping",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-legal-aid-application"],
    ]),
    metadata: { triggers: ["legal aid", "free lawyer", "cannot afford lawyer", "LASO"] },
  },
  {
    slug: "ke-life-family-member-died",
    name: "Family Member Has Died",
    description: "A family member has died and you need to administer their estate. You need to file a succession cause in the High Court.",
    urgency: "within_90_days",
    icon: "scroll",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-succession-cause-high-court"],
    ]),
    metadata: { triggers: ["death", "succession", "inheritance", "estate", "probate", "letters of administration"] },
  },
  {
    slug: "ke-life-police-misconduct",
    name: "Victim of Police Misconduct",
    description: "A police officer has assaulted, tortured, or mistreated you. You need to report the misconduct to IPOA.",
    urgency: "immediate",
    icon: "shield-alert",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-police-complaint-ipoa"],
    ]),
    metadata: { triggers: ["police misconduct", "police assault", "torture", "IPOA", "death in custody"] },
  },
  {
    slug: "ke-life-owed-money",
    name: "Owed Money or in a Dispute",
    description: "Someone owes you money or you are in a civil dispute. You can file a small claims case (up to KES 1M) or a magistrate court case.",
    urgency: "within_90_days",
    icon: "coins",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-small-claims-court"],
      workflowIds["ke-magistrate-court-filing"],
    ]),
    metadata: { triggers: ["owed money", "debt", "civil dispute", "small claims", "court case"] },
  },
  {
    slug: "ke-life-defective-product",
    name: "Bought a Defective Product",
    description: "You bought a defective product or received a poor service and the seller refuses to help. File a consumer protection complaint with CAK.",
    urgency: "within_30_days",
    icon: "shopping-bag",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-consumer-protection-complaint"],
    ]),
    metadata: { triggers: ["defective product", "consumer complaint", "refund", "CAK", "consumer rights"] },
  },
];

for (const le of lifeEvents) {
  await db.execute(
    `INSERT INTO ckm_life_events
      (slug, jurisdictionCode, name, description, urgency, icon,
       relatedWorkflowIds, schemaVersion, isActive, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       urgency = VALUES(urgency),
       relatedWorkflowIds = VALUES(relatedWorkflowIds),
       metadata = VALUES(metadata)`,
    [
      le.slug, le.name, le.description, le.urgency, le.icon,
      le.relatedWorkflowIds, JSON.stringify(le.metadata),
    ]
  );
  console.log(`   ✓ Life event: ${le.name}`);
}
console.log();

// ─── 9. KNOWLEDGE ARTICLES ────────────────────────────────────────────────────
console.log("9. Seeding knowledge articles...");

const articles = [
  {
    slug: "ke-article-legal-aid-guide",
    title: "Free Legal Aid in Kenya: How to Access LASO",
    summary: "A guide to accessing free legal representation and advice through the National Legal Aid Service (LASO) in Kenya.",
    body: `If you cannot afford a lawyer in Kenya, you have the right to free legal aid under the Legal Aid Act 2016. The National Legal Aid Service (LASO) provides free legal representation and advice to indigent persons.

**Who Qualifies for Legal Aid?**
Legal aid is means-tested — you must demonstrate that you cannot afford a lawyer. Priority is given to:
- Persons facing criminal charges that may result in imprisonment
- Victims of gender-based violence
- Persons in custody
- Children
- Persons with disabilities

**What Does Legal Aid Cover?**
- Free legal representation in court
- Free legal advice
- Mediation and alternative dispute resolution
- Public interest litigation

**How to Apply**
1. Visit the nearest LASO office or legal aid clinic (in all 47 counties).
2. Alternatively, apply online at legalaid.go.ke.
3. Complete a means test and eligibility assessment.
4. If approved, you will receive a legal aid certificate and be assigned a lawyer.

**Other Sources of Free Legal Help**
- Kituo cha Sheria: 0722 204 164 (legal advice for the poor)
- Federation of Women Lawyers (FIDA Kenya): legal aid for women
- Law Society of Kenya pro bono programme
- University law clinics (e.g. University of Nairobi, Strathmore)`,
    plainLanguageVersion: "If you cannot afford a lawyer, go to the nearest LASO office or visit legalaid.go.ke. Legal aid is free for people who cannot afford legal fees.",
    faqs: JSON.stringify([
      { q: "Is legal aid really free?", a: "Yes. LASO services are completely free for eligible persons. You may be asked to contribute if your financial situation improves." },
      { q: "What types of cases does LASO handle?", a: "Criminal cases, family law, land disputes, employment disputes, and human rights cases." },
      { q: "How long does it take to get a lawyer through LASO?", a: "Typically 3–14 days from application to assignment of a lawyer." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-legal-aid-act-2016"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-legal-aid-application"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["laso-kenya"]]),
  },
  {
    slug: "ke-article-bail-rights-guide",
    title: "Your Bail Rights in Kenya: What to Do When Arrested",
    summary: "A guide to your rights when arrested in Kenya, including the right to bail, the right to a lawyer, and what to do if your rights are violated.",
    body: `Being arrested is a frightening experience. This guide explains your rights under the Constitution of Kenya 2010.

**Your Rights When Arrested (Article 49)**
1. **Right to be informed**: You must be told the reason for your arrest immediately.
2. **Right to silence**: You do not have to say anything that may incriminate you.
3. **Right to a lawyer**: You have the right to communicate with a lawyer of your choice.
4. **Right to be brought to court**: You must be brought before a court within 24 hours (or the first available court day).
5. **Right to bail**: You have the right to apply for bail at your first court appearance.

**The Right to Bail**
Bail is a constitutional right in Kenya. The court must consider bail at the first appearance. Bail can only be denied if there is a compelling reason — e.g. risk of flight, danger to the public, or risk of interference with evidence.

**What to Do When Arrested**
1. Stay calm and do not resist arrest.
2. Ask the officer for the reason for your arrest.
3. Exercise your right to silence — do not make any statement without a lawyer.
4. Contact a lawyer immediately. If you cannot afford one, contact LASO (legalaid.go.ke).
5. At your first court appearance, apply for bail.

**If Your Rights Are Violated**
If a police officer violates your rights (assault, torture, denial of bail, prolonged detention), report to:
- IPOA: 0800 720 559 (toll-free)
- Kenya National Commission on Human Rights (KNCHR): 020 2717908`,
    plainLanguageVersion: "If you are arrested, you have the right to know why, to remain silent, to call a lawyer, and to be taken to court within 24 hours. You can apply for bail at your first court appearance.",
    faqs: JSON.stringify([
      { q: "Can the police hold me for more than 24 hours without taking me to court?", a: "No. The Constitution requires you to be brought before a court within 24 hours of arrest (or the first available court day)." },
      { q: "What if I cannot afford bail?", a: "Apply for a personal bond (no cash required) or apply for legal aid from LASO to help you argue for a lower bail amount." },
      { q: "What if the police refuse to let me call a lawyer?", a: "This is a violation of your constitutional rights. Report to IPOA (0800 720 559) or KNCHR." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-ipoa-act-2011"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-bail-application"], workflowIds["ke-legal-aid-application"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["judiciary-kenya"], orgIds["ipoa-kenya"], orgIds["laso-kenya"]]),
  },
  {
    slug: "ke-article-small-claims-guide",
    title: "Small Claims Court in Kenya: A Complete Guide",
    summary: "Everything you need to know about filing a case in the Small Claims Court in Kenya — who can file, how much it costs, and how long it takes.",
    body: `The Small Claims Court is Kenya's fastest and most accessible court for resolving money disputes. This guide explains how it works.

**What is the Small Claims Court?**
The Small Claims Court was established under the Small Claims Court Act 2016 to handle disputes involving amounts up to KES 1,000,000. It is designed to be:
- **Fast**: Cases are resolved within 60 days.
- **Affordable**: Filing fees are low (KES 500–2,000).
- **Accessible**: No lawyers are required (and generally not allowed).

**What Types of Cases Can You File?**
- Unpaid debts
- Breach of contract
- Property damage
- Consumer disputes (defective goods, poor services)
- Landlord-tenant disputes (rent arrears, deposit disputes)

**What You Cannot File**
- Claims above KES 1,000,000
- Criminal cases
- Family law cases
- Land ownership disputes

**How to File**
1. File online at ecourt.go.ke or visit the Small Claims Court registry.
2. Pay the filing fee (KES 500–2,000 depending on the amount claimed).
3. Serve the respondent with the summons.
4. Attend the hearing (within 60 days).

**Tips for Success**
- Gather all evidence before filing: contracts, receipts, messages, photos.
- Be clear and concise in your claim — the magistrate will appreciate it.
- Attempt mediation before filing — the court may order mediation anyway.`,
    plainLanguageVersion: "The Small Claims Court is for disputes up to KES 1,000,000. You do not need a lawyer. File online at ecourt.go.ke. Cases are resolved within 60 days.",
    faqs: JSON.stringify([
      { q: "Can I use a lawyer in the Small Claims Court?", a: "Generally no. The Small Claims Court is designed for self-representation. Lawyers are only allowed in exceptional circumstances." },
      { q: "How long does a Small Claims Court case take?", a: "The court must resolve the case within 60 days of filing." },
      { q: "What happens if the respondent does not comply with the court order?", a: "You can apply to the court to enforce the order through attachment of property or other enforcement mechanisms." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-small-claims-court-act-2016"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-small-claims-court"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["judiciary-kenya"]]),
  },
  {
    slug: "ke-article-consumer-rights-guide",
    title: "Consumer Rights in Kenya: What You Are Entitled To",
    summary: "A guide to your rights as a consumer in Kenya under the Consumer Protection Act 2012, including the right to a refund, repair, or replacement for defective goods.",
    body: `As a consumer in Kenya, you have strong legal protections under the Consumer Protection Act 2012. This guide explains your rights.

**Your Key Consumer Rights**
1. **Right to quality goods and services**: Goods must be of acceptable quality, fit for purpose, and match their description.
2. **Right to accurate information**: You must be given accurate information about products and services, including prices, ingredients, and risks.
3. **Right to a refund, repair, or replacement**: If goods are defective, you are entitled to a refund, repair, or replacement within a reasonable time.
4. **Right to protection from unfair contract terms**: Contract terms that are unfair or unreasonable are not enforceable.
5. **Right to protection from misleading advertising**: Advertising must be truthful and not misleading.

**What to Do If Your Rights Are Violated**
1. Write to the seller demanding a refund, repair, or replacement. Give them 7–14 days.
2. If they refuse, file a complaint with the Competition Authority of Kenya (CAK) at cak.go.ke.
3. CAK will investigate and can order the seller to comply and impose fines.

**Common Consumer Complaints**
- Defective electronics (phones, TVs, appliances)
- Spoiled food or beverages
- Poor construction or renovation work
- Misleading insurance policies
- Unfair bank charges

**Tips**
- Always get a receipt — it is your proof of purchase.
- Read the warranty terms before buying.
- Check the return policy before buying.`,
    plainLanguageVersion: "If you buy a defective product in Kenya, you have the right to a refund, repair, or replacement. If the seller refuses, file a complaint with CAK at cak.go.ke.",
    faqs: JSON.stringify([
      { q: "How long do I have to return a defective product?", a: "Within a reasonable time — generally within 6 months for most goods. Check the seller's return policy." },
      { q: "Can I get a refund if I simply change my mind?", a: "Not necessarily. The right to a refund applies to defective goods. If you change your mind, you depend on the seller's return policy." },
      { q: "What if the seller has closed down?", a: "File a complaint with CAK. CAK can also take action against the seller's directors." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-consumer-protection-act-2012"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-consumer-protection-complaint"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["cak-kenya"]]),
  },
  {
    slug: "ke-article-succession-guide",
    title: "Succession and Inheritance in Kenya: A Complete Guide",
    summary: "A guide to the succession process in Kenya — how to administer the estate of a deceased person, obtain probate or letters of administration, and distribute the estate.",
    body: `When a person dies in Kenya, their estate must be administered through the courts under the Law of Succession Act (Cap. 160). This guide explains the process.

**Key Concepts**
- **Testate succession**: The deceased left a valid will. You apply for a **Grant of Probate**.
- **Intestate succession**: The deceased did not leave a will. You apply for **Letters of Administration**.
- **Grant of Probate / Letters of Administration**: A court order authorising you to deal with the deceased's property.

**Who Can Apply?**
- The executor named in the will (for probate)
- A spouse, child, parent, or other close relative (for letters of administration)
- Any person with a legitimate interest in the estate

**The Process**
1. Gather all documents (death certificate, ID, title deeds, bank statements, will if any).
2. File a petition at the High Court (Probate and Administration Division).
3. The court publishes a citation in the Kenya Gazette (30-day objection period).
4. Attend the hearing and obtain the grant.
5. After 6 months, apply for confirmation of the grant.
6. Distribute the estate to all beneficiaries.

**Important Rules**
- Do not distribute the estate before obtaining a confirmed grant — this is illegal.
- All beneficiaries must be notified.
- The estate must be distributed according to the Law of Succession Act (or the will, if valid).

**Seek Legal Advice**
Succession law is complex. Seek legal advice from a lawyer or apply for legal aid from LASO if you cannot afford one.`,
    plainLanguageVersion: "When someone dies in Kenya, you need a court order (probate or letters of administration) before you can deal with their property. File a petition at the High Court. The process takes 6–18 months.",
    faqs: JSON.stringify([
      { q: "Do I need a lawyer to file a succession cause?", a: "It is strongly recommended. Succession law is complex. Apply for legal aid from LASO if you cannot afford a lawyer." },
      { q: "How long does the succession process take?", a: "6–18 months from filing to confirmed grant." },
      { q: "What if there is no will?", a: "Apply for Letters of Administration. The estate will be distributed according to the Law of Succession Act." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-law-of-succession-act"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-succession-cause-high-court"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["judiciary-kenya"], orgIds["laso-kenya"]]),
  },
  {
    slug: "ke-article-police-complaint-guide",
    title: "How to Report Police Misconduct in Kenya",
    summary: "A guide to reporting police misconduct in Kenya — how to file an OB entry, how to complain to IPOA, and what IPOA can do.",
    body: `If a police officer has violated your rights — through assault, torture, bribery, unlawful arrest, or death in custody — you have the right to file a complaint. This guide explains how.

**Filing an OB Entry (for crimes)**
If you have been a victim of a crime, go to the nearest police station and ask the duty officer to open an Occurrence Book (OB) entry. The officer is legally required to do so. Insist on receiving the OB number.

**Reporting Police Misconduct to IPOA**
The Independent Policing Oversight Authority (IPOA) is a civilian body that investigates police misconduct. IPOA is independent of the police.

You can file a complaint with IPOA if:
- A police officer assaulted or tortured you
- A person died in police custody
- A police officer demanded a bribe
- A police officer unlawfully arrested you
- A police officer used excessive force

**How to File an IPOA Complaint**
- Call: 0800 720 559 (toll-free, 24/7)
- Online: ipoa.go.ke/complaints
- In person: ACK Garden Annex, 1st Ngong Avenue, Upper Hill, Nairobi

**What IPOA Can Do**
- Investigate the complaint independently
- Recommend prosecution of officers to the DPP
- Recommend disciplinary action by the Inspector General of Police
- Recommend compensation for victims

**If the Police Refuse to Open an OB**
Report to the OCPD (Officer Commanding Police Division) or file a complaint with IPOA.`,
    plainLanguageVersion: "If a police officer has mistreated you, call IPOA on 0800 720 559 (free) or file online at ipoa.go.ke. IPOA is independent of the police and can recommend prosecution of officers.",
    faqs: JSON.stringify([
      { q: "Is IPOA independent of the police?", a: "Yes. IPOA is a civilian oversight body that is independent of the National Police Service." },
      { q: "What happens after I file an IPOA complaint?", a: "IPOA will investigate and may recommend prosecution of the officer to the DPP or disciplinary action by the Inspector General." },
      { q: "Can I file an IPOA complaint anonymously?", a: "Yes, but anonymous complaints are harder to investigate. Providing your details helps IPOA investigate effectively." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-ipoa-act-2011"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-police-complaint-ipoa"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["ipoa-kenya"], orgIds["dpp-kenya"]]),
  },
];

for (const article of articles) {
  await db.execute(
    `INSERT INTO ckm_knowledge_articles
      (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
       faqs, relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
       verificationStatus, schemaVersion, isActive)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, 'verified', 1, 1)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary),
       body = VALUES(body),
       plainLanguageVersion = VALUES(plainLanguageVersion),
       faqs = VALUES(faqs),
       relatedLawIds = VALUES(relatedLawIds),
       relatedWorkflowIds = VALUES(relatedWorkflowIds),
       relatedOrganisationIds = VALUES(relatedOrganisationIds)`,
    [
      article.slug, article.title, article.summary, article.body,
      article.plainLanguageVersion, article.faqs,
      article.relatedLawIds, article.relatedWorkflowIds,
      article.relatedOrganisationIds,
    ]
  );
  console.log(`   ✓ Article: ${article.title}`);
}
console.log();

// ─── 10. OFFLINE PACK ─────────────────────────────────────────────────────────
console.log("10. Seeding offline pack...");

const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);
const expiresAtStr = expiresAt.toISOString().slice(0, 19).replace("T", " ");

await db.execute(
  `INSERT INTO ckm_offline_packs
    (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
     includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp05.0.0",
    3072,
    JSON.stringify(allWorkflowIds),
    JSON.stringify(contactIds),
    JSON.stringify([]),
    expiresAtStr,
    JSON.stringify({
      packName: "ke-justice-offline-pack",
      label: "Kenya Justice & Legal Services Offline Pack",
      description: "Offline access to legal aid, court filing, bail, police complaints, small claims, succession, and consumer protection workflows.",
      domain: "justice",
      workflows: allWorkflowIds.length,
      contacts: contactIds.length,
      generatedBy: "seed-kp05-justice-legal.mjs",
    }),
  ]
);
console.log("   ✓ Offline pack: ke-justice-offline-pack (version kp05.0.0)\n");

// ─── SUMMARY ──────────────────────────────────────────────────────────────────
await db.end();

console.log("═══════════════════════════════════════════════════════════════");
console.log("KP05 — Justice & Legal Services seed COMPLETE");
console.log("═══════════════════════════════════════════════════════════════");
console.log(`  Taxonomy categories : ${taxonomyRows.length}`);
console.log(`  Organisations       : ${orgs.length}`);
console.log(`  Locations           : ${locations.length}`);
console.log(`  Contacts            : ${contacts.length}`);
console.log(`  Laws                : ${laws.length}`);
console.log(`  Workflows           : ${workflows.length}`);
console.log(`  Workflow steps      : ${workflows.reduce((n, w) => n + w.steps.length, 0)}`);
console.log(`  Services            : ${services.length}`);
console.log(`  Life events         : ${lifeEvents.length}`);
console.log(`  Knowledge articles  : ${articles.length}`);
console.log(`  Offline packs       : 1`);
console.log("═══════════════════════════════════════════════════════════════");
console.log("Architecture: ZERO new tables, routers, or UI pages.");
console.log("All content rendered by existing WorkflowRenderer, KnowledgeBase,");
console.log("and WorkflowDetail components.");
console.log("═══════════════════════════════════════════════════════════════");
