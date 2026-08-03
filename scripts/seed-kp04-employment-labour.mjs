/**
 * seed-kp04-employment-labour.mjs
 * Knowledge Population 04 — Employment & Labour
 *
 * Populates the Canonical Knowledge Model (CKM) with Employment & Labour domain
 * content for Kenya. Covers NSSF, NHIF/SHA, work permits, redundancy rights,
 * labour disputes (ELRC), internship registration, and NEA job placement.
 *
 * ENGINEERING STANDARDS COMPLIANCE:
 * - All column names verified against drizzle/schema.ts before use
 * - All enum values verified against drizzle/schema.ts before use
 * - All notNull() fields confirmed present in every INSERT
 * - FK resolution via SELECT after every org insert (never assume auto-increment)
 * - Workflow steps use INSERT IGNORE with numeric workflowId FK
 * - Offline pack includes expiresAt as a proper column (notNull)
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
 * CANONICAL REFERENCE: seed-kp03-education-skills.mjs
 * ARCHITECTURE: ZERO new tables, routers, or UI pages
 *
 * Run: node scripts/seed-kp04-employment-labour.mjs
 * Idempotent: safe to re-run (ON DUPLICATE KEY UPDATE / INSERT IGNORE)
 */

import mysql from "mysql2/promise";
import * as dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection(process.env.DATABASE_URL);

console.log("KP04 — Employment & Labour seed starting...\n");

// ─── 1. TAXONOMY CATEGORIES ───────────────────────────────────────────────────
console.log("1. Seeding taxonomy categories...");

const taxonomyRows = [
  {
    slug: "employment",
    parentSlug: null,
    label: "Employment & Labour",
    description: "NSSF, NHIF/SHA, work permits, redundancy rights, labour disputes, internships, and job placement.",
    icon: "briefcase",
    colorToken: "slate",
    sortOrder: 60,
    isPinned: 0,
    exampleQuery: "I want to register for NSSF and understand my employment rights",
    journeyDomain: "employment",
  },
  {
    slug: "employment.nssf",
    parentSlug: "employment",
    label: "NSSF Registration & Contributions",
    description: "Register for the National Social Security Fund, make contributions, and claim benefits.",
    icon: "shield",
    colorToken: "blue",
    sortOrder: 1,
    isPinned: 0,
    exampleQuery: "How do I register for NSSF as an employee or self-employed person?",
    journeyDomain: "employment",
  },
  {
    slug: "employment.nhif",
    parentSlug: "employment",
    label: "NHIF / SHA Registration",
    description: "Register for the National Hospital Insurance Fund (now Social Health Authority) and access health cover.",
    icon: "heart-pulse",
    colorToken: "red",
    sortOrder: 2,
    isPinned: 0,
    exampleQuery: "How do I register for NHIF or SHA health insurance?",
    journeyDomain: "employment",
  },
  {
    slug: "employment.work-permit",
    parentSlug: "employment",
    label: "Work Permit (Foreign Nationals)",
    description: "Apply for a Class G work permit to work in Kenya as a foreign national.",
    icon: "stamp",
    colorToken: "amber",
    sortOrder: 3,
    isPinned: 0,
    exampleQuery: "I am a foreigner and want to work in Kenya — how do I get a work permit?",
    journeyDomain: "employment",
  },
  {
    slug: "employment.redundancy",
    parentSlug: "employment",
    label: "Redundancy & Termination Rights",
    description: "Understand your rights when facing redundancy or unfair dismissal, and how to claim terminal benefits.",
    icon: "alert-triangle",
    colorToken: "orange",
    sortOrder: 4,
    isPinned: 0,
    exampleQuery: "I have been made redundant — what are my rights and how do I claim my benefits?",
    journeyDomain: "employment",
  },
  {
    slug: "employment.labour-dispute",
    parentSlug: "employment",
    label: "Labour Dispute (ELRC)",
    description: "File a labour dispute at the Employment and Labour Relations Court (ELRC) or the Ministry of Labour.",
    icon: "gavel",
    colorToken: "purple",
    sortOrder: 5,
    isPinned: 0,
    exampleQuery: "My employer has not paid my salary — how do I file a labour complaint?",
    journeyDomain: "employment",
  },
  {
    slug: "employment.internship",
    parentSlug: "employment",
    label: "Internship & Attachment",
    description: "Register an internship or industrial attachment agreement with the Ministry of Labour.",
    icon: "user-check",
    colorToken: "teal",
    sortOrder: 6,
    isPinned: 0,
    exampleQuery: "How do I register my internship agreement with the Ministry of Labour?",
    journeyDomain: "employment",
  },
  {
    slug: "employment.job-placement",
    parentSlug: "employment",
    label: "NEA Job Placement",
    description: "Register with the National Employment Authority (NEA) for job placement and career guidance services.",
    icon: "search",
    colorToken: "green",
    sortOrder: 7,
    isPinned: 0,
    exampleQuery: "How do I register with the National Employment Authority to find a job?",
    journeyDomain: "employment",
  },
  {
    slug: "employment.self-employment",
    parentSlug: "employment",
    label: "Self-Employment & Casual Workers",
    description: "Register as a self-employed person for NSSF and SHA, and understand your rights as a casual worker.",
    icon: "user-cog",
    colorToken: "indigo",
    sortOrder: 8,
    isPinned: 0,
    exampleQuery: "I am self-employed — how do I register for NSSF and health insurance?",
    journeyDomain: "employment",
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
    slug: "nssf-kenya",
    name: "National Social Security Fund",
    acronym: "NSSF",
    orgType: "government",
    description: "The National Social Security Fund (NSSF) is a statutory body established to provide social security protection to Kenyan workers. It collects contributions from employees and employers and pays retirement, invalidity, and survivors' benefits.",
    website: "https://www.nssf.or.ke",
    metadata: {
      established: 1965,
      parentMinistry: "Ministry of Labour and Social Protection",
      portal: "https://www.nssf.or.ke",
      services: ["employee registration", "employer registration", "contributions", "retirement benefits", "invalidity benefits"],
      mpesaPaybill: "625625",
    },
  },
  {
    slug: "sha-kenya",
    name: "Social Health Authority",
    acronym: "SHA",
    orgType: "government",
    description: "The Social Health Authority (SHA), formerly the National Hospital Insurance Fund (NHIF), is the government agency responsible for providing universal health coverage to all Kenyans under the Social Health Insurance Act 2023.",
    website: "https://www.sha.go.ke",
    metadata: {
      established: 2023,
      formerlyKnownAs: "National Hospital Insurance Fund (NHIF)",
      parentMinistry: "Ministry of Health",
      portal: "https://www.sha.go.ke",
      services: ["health insurance registration", "hospital selection", "claims", "maternity cover"],
      mpesaPaybill: "300067",
    },
  },
  {
    slug: "mol-kenya",
    name: "Ministry of Labour and Social Protection",
    acronym: "MoL",
    orgType: "government",
    description: "The Ministry of Labour and Social Protection is responsible for labour policy, employment services, work permits, labour dispute resolution, and social protection programmes in Kenya.",
    website: "https://www.labour.go.ke",
    metadata: {
      parentMinistry: "Cabinet Secretary, Ministry of Labour",
      services: ["work permits", "labour disputes", "internship registration", "employment policy"],
      portal: "https://www.ecitizen.go.ke",
    },
  },
  {
    slug: "nea-kenya",
    name: "National Employment Authority",
    acronym: "NEA",
    orgType: "government",
    description: "The National Employment Authority (NEA) is a statutory body under the Ministry of Labour responsible for job placement, career guidance, labour market information, and regulation of private employment agencies in Kenya.",
    website: "https://www.nea.go.ke",
    metadata: {
      established: 2016,
      parentMinistry: "Ministry of Labour and Social Protection",
      services: ["job placement", "career guidance", "labour market information", "private employment agency regulation"],
    },
  },
  {
    slug: "elrc-kenya",
    name: "Employment and Labour Relations Court",
    acronym: "ELRC",
    orgType: "judicial",
    description: "The Employment and Labour Relations Court (ELRC) is a specialised court established under Article 162(2) of the Constitution of Kenya to handle employment and labour disputes. It has jurisdiction over all matters relating to employment, labour relations, and trade unions.",
    website: "https://www.elrc.go.ke",
    metadata: {
      established: 2011,
      parentBody: "Judiciary of Kenya",
      jurisdiction: "Employment disputes, labour relations, trade union matters",
      registries: ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Nyeri", "Eldoret", "Kisii", "Malindi"],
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
    slug: "nssf-hq-nairobi",
    name: "NSSF Headquarters — Bishop Road",
    locationType: "office",
    addressStreet: "NSSF Building, Bishop Road, Upper Hill",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "nssf-kenya",
    googleMapsUrl: "https://maps.google.com/?q=NSSF+Building+Nairobi",
    offlineDirections: "NSSF Building on Bishop Road, Upper Hill, Nairobi. Take any matatu to Kencom and connect to Upper Hill.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["employee registration", "employer registration", "contributions", "benefits claims"] },
  },
  {
    slug: "sha-hq-nairobi",
    name: "Social Health Authority Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Upperhill Medical Centre, Hospital Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "sha-kenya",
    googleMapsUrl: "https://maps.google.com/?q=SHA+Nairobi",
    offlineDirections: "SHA (formerly NHIF) offices at Upperhill Medical Centre, Hospital Road, Nairobi.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["health insurance registration", "hospital selection", "claims"] },
  },
  {
    slug: "mol-hq-nairobi",
    name: "Ministry of Labour — Nairobi HQ",
    locationType: "office",
    addressStreet: "Social Security House, Bishops Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "mol-kenya",
    googleMapsUrl: "https://maps.google.com/?q=Ministry+of+Labour+Nairobi",
    offlineDirections: "Social Security House on Bishops Road, Upper Hill, Nairobi.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["work permits", "labour disputes", "internship registration"] },
  },
  {
    slug: "nea-hq-nairobi",
    name: "National Employment Authority — Nairobi",
    locationType: "office",
    addressStreet: "Social Security House, Bishops Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "nea-kenya",
    googleMapsUrl: "https://maps.google.com/?q=NEA+Nairobi",
    offlineDirections: "National Employment Authority at Social Security House, Bishops Road, Upper Hill, Nairobi.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["job placement", "career guidance", "labour market information"] },
  },
  {
    slug: "elrc-nairobi",
    name: "Employment and Labour Relations Court — Nairobi",
    locationType: "court",
    addressStreet: "Milimani Law Courts, Milimani Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "elrc-kenya",
    googleMapsUrl: "https://maps.google.com/?q=Milimani+Law+Courts+Nairobi",
    offlineDirections: "Milimani Law Courts on Milimani Road, Nairobi. Near Nairobi Hospital.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["labour dispute filing", "case tracking", "mediation"] },
  },
  {
    slug: "elrc-mombasa",
    name: "Employment and Labour Relations Court — Mombasa",
    locationType: "court",
    addressStreet: "Mombasa Law Courts, Nkrumah Road",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    orgSlug: "elrc-kenya",
    googleMapsUrl: "https://maps.google.com/?q=Mombasa+Law+Courts",
    offlineDirections: "Mombasa Law Courts on Nkrumah Road, Mombasa CBD.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["labour dispute filing"] },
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
    value: "0800 724 253",
    label: "NSSF Toll-Free Helpline",
    isTollFree: 1,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "nssf-kenya",
    metadata: { note: "Free to call from any network. For registration, contribution queries, and benefits claims." },
  },
  {
    contactType: "website",
    value: "https://www.nssf.or.ke",
    label: "NSSF Self-Service Portal",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7",
    orgSlug: "nssf-kenya",
    metadata: { note: "Register, check contributions, and file claims online." },
  },
  {
    contactType: "phone",
    value: "0800 720 601",
    label: "SHA (formerly NHIF) Toll-Free Helpline",
    isTollFree: 1,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "sha-kenya",
    metadata: { note: "Free to call. For SHA registration, hospital selection, and claims." },
  },
  {
    contactType: "website",
    value: "https://www.sha.go.ke",
    label: "SHA Self-Service Portal",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7",
    orgSlug: "sha-kenya",
    metadata: { note: "Register for SHA health cover, select a hospital, and manage your account." },
  },
  {
    contactType: "phone",
    value: "020 2729800",
    label: "Ministry of Labour Main Line",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "mol-kenya",
    metadata: { note: "For work permit queries, labour dispute referrals, and internship registration." },
  },
  {
    contactType: "website",
    value: "https://www.ecitizen.go.ke",
    label: "eCitizen Portal (Work Permits)",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7",
    orgSlug: "mol-kenya",
    metadata: { note: "Apply for work permits and other Ministry of Labour services online." },
  },
  {
    contactType: "phone",
    value: "020 2221869",
    label: "NEA Main Line",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "nea-kenya",
    metadata: { note: "For job placement, career guidance, and private employment agency queries." },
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
    slug: "ke-law-employment-act-2007",
    title: "Employment Act",
    citation: "No. 11 of 2007, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2007-06-27",
    summary: "The Employment Act 2007 is the principal legislation governing employment relationships in Kenya. It sets out the rights and obligations of employers and employees, including minimum terms of employment, termination procedures, redundancy pay, maternity leave, and protection against unfair dismissal.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2011%20of%202007",
    metadata: { domains: ["employment"], citizenRelevance: "Governs your rights as an employee — minimum wage, leave, termination, redundancy, and protection from unfair dismissal." },
  },
  {
    slug: "ke-law-labour-relations-act-2007",
    title: "Labour Relations Act",
    citation: "No. 14 of 2007, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2007-06-27",
    summary: "The Labour Relations Act 2007 governs trade unions, employers' organisations, collective bargaining, and labour disputes in Kenya. It establishes the Employment and Labour Relations Court (ELRC) as the specialised court for employment disputes.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2014%20of%202007",
    metadata: { domains: ["employment", "labour"], citizenRelevance: "Governs your right to join a trade union, engage in collective bargaining, and take a dispute to the ELRC." },
  },
  {
    slug: "ke-law-work-injury-benefits-act-2007",
    title: "Work Injury Benefits Act",
    citation: "No. 13 of 2007, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2007-06-27",
    summary: "The Work Injury Benefits Act 2007 provides for compensation of employees for work-related injuries and diseases. It requires employers to insure their employees against work injuries and establishes a compensation scheme administered by the Director of Occupational Safety and Health Services.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2013%20of%202007",
    metadata: { domains: ["employment", "health"], citizenRelevance: "If you are injured at work, you are entitled to compensation. Your employer must have insurance to cover work injuries." },
  },
  {
    slug: "ke-law-nssf-act-2013",
    title: "National Social Security Fund Act",
    citation: "No. 45 of 2013, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2014-02-10",
    summary: "The NSSF Act 2013 establishes the National Social Security Fund as a mandatory savings scheme for all workers in Kenya. It sets contribution rates, benefit entitlements (retirement, invalidity, survivors), and governance structures.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2045%20of%202013",
    metadata: { domains: ["employment", "social protection"], citizenRelevance: "Governs your mandatory NSSF contributions and your right to retirement, invalidity, and survivors' benefits." },
  },
  {
    slug: "ke-law-occupational-safety-health-act-2007",
    title: "Occupational Safety and Health Act",
    citation: "No. 15 of 2007, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2007-06-27",
    summary: "The Occupational Safety and Health Act 2007 provides for the safety, health, and welfare of workers in Kenya. It requires employers to maintain safe working conditions, conduct risk assessments, and report workplace accidents.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2015%20of%202007",
    metadata: { domains: ["employment", "health"], citizenRelevance: "Your employer is legally required to provide a safe working environment. You have the right to refuse unsafe work." },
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
  // ── WF1: NSSF Registration (Employee) ───────────────────────────────────────
  {
    slug: "ke-nssf-employee-registration",
    title: "NSSF Registration — Employee",
    situation: "I have started a new job and need to register for NSSF",
    purpose: "Register as an employee with the National Social Security Fund (NSSF) to access retirement, invalidity, and survivors' benefits. NSSF registration is mandatory for all employees in Kenya.",
    eligibility: "Any employee in Kenya, including domestic workers, casual workers, and part-time employees. Self-employed persons may also register voluntarily.",
    estimatedDays: 3,
    expectedOutputs: JSON.stringify(["NSSF membership card", "NSSF member number"]),
    citizenRights: "You have the right to NSSF registration from your first day of employment. Your employer is legally required to register you and remit contributions on your behalf. You have the right to access your contribution statement at any time.",
    citizenObligations: "Provide accurate personal information during registration. Notify NSSF of any change of employer or personal details. Contribute to NSSF throughout your working life.",
    warnings: JSON.stringify([
      "Your employer is legally required to register you with NSSF within 30 days of employment.",
      "If your employer fails to register you or remit contributions, report to the NSSF offices.",
      "Keep your NSSF member number safe — you will need it throughout your career.",
    ]),
    dos: JSON.stringify([
      "Register online at nssf.or.ke or visit any NSSF office.",
      "Ensure your employer is also registered with NSSF.",
      "Check your contribution statement regularly on the NSSF portal.",
    ]),
    donts: JSON.stringify([
      "Do not allow your employer to deduct NSSF contributions without remitting them to NSSF.",
      "Do not register multiple times — you should have only one NSSF member number.",
    ]),
    completionCriteria: "You have received your NSSF member number and your first contribution has been remitted.",
    officialFeesJson: JSON.stringify([{ label: "Registration fee", amount: "Free", currency: "KES" }]),
    taxonomyCategorySlug: "employment.nssf",
    domainTag: "employment",
    steps: [
      {
        title: "Complete NSSF registration form (Form NSSF/1)",
        description: "Obtain Form NSSF/1 from any NSSF office or download it from nssf.or.ke. Complete the form with your personal details (name, national ID, date of birth, employer details). Alternatively, register online at nssf.or.ke.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "20 minutes",
        institution: "NSSF Portal (nssf.or.ke) or any NSSF office",
        requiredDocumentsJson: JSON.stringify(["National ID (original and copy)", "Passport photo (2)", "Employer's NSSF registration number"]),
        feesJson: JSON.stringify([{ label: "Registration", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.nssf.or.ke",
      },
      {
        title: "Submit form and receive NSSF member number",
        description: "Submit the completed form at any NSSF office or submit online. You will receive an NSSF member number immediately. Your membership card will be issued within 2–3 working days.",
        stepOrder: 2,
        actionType: "submit",
        timeEstimate: "1 day",
        institution: "NSSF Office or online portal",
        requiredDocumentsJson: JSON.stringify(["Completed Form NSSF/1", "National ID copy", "Passport photo"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.nssf.or.ke",
      },
      {
        title: "Employer registers and begins remitting contributions",
        description: "Your employer must register with NSSF (if not already registered) and begin remitting monthly contributions on your behalf. The employer contribution is 6% of gross salary (minimum KES 200); the employee contribution is 6% (minimum KES 200). Contributions are due by the 9th of each month.",
        stepOrder: 3,
        actionType: "wait",
        timeEstimate: "First payroll cycle",
        institution: "Your employer / NSSF",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([{ label: "Monthly contribution (employee)", amount: "6% of gross salary (min KES 200)", currency: "KES" }]),
        officialUrl: "https://www.nssf.or.ke",
      },
    ],
  },

  // ── WF2: SHA (formerly NHIF) Registration ───────────────────────────────────
  {
    slug: "ke-sha-registration",
    title: "SHA (Social Health Authority) Registration",
    situation: "I need to register for health insurance under the Social Health Authority (formerly NHIF)",
    purpose: "Register for health cover under the Social Health Authority (SHA), formerly the National Hospital Insurance Fund (NHIF). SHA provides universal health coverage to all Kenyans under the Social Health Insurance Act 2023.",
    eligibility: "All Kenyan citizens and residents. Employees are registered through their employers. Self-employed, informal sector workers, and unemployed persons can register individually.",
    estimatedDays: 3,
    expectedOutputs: JSON.stringify(["SHA membership card", "SHA member number", "Selected hospital confirmation"]),
    citizenRights: "Every Kenyan has the right to SHA health cover. Your employer is legally required to register you and remit contributions. You have the right to select your preferred hospital.",
    citizenObligations: "Pay monthly contributions (employees: 2.75% of gross salary; self-employed: flat rate). Notify SHA of any change of employer or personal details. Use SHA-accredited facilities.",
    warnings: JSON.stringify([
      "SHA replaced NHIF in 2023 — existing NHIF members were automatically migrated.",
      "Contributions must be up to date to access benefits — arrears disqualify you from cover.",
      "Only use SHA-accredited hospitals and clinics.",
    ]),
    dos: JSON.stringify([
      "Register online at sha.go.ke or via the SHA app.",
      "Select your preferred hospital after registration.",
      "Keep your SHA card with you when visiting a hospital.",
    ]),
    donts: JSON.stringify([
      "Do not visit a non-accredited facility and expect SHA to cover the bill.",
      "Do not allow contributions to lapse — you will lose cover.",
    ]),
    completionCriteria: "You have received your SHA member number, selected a hospital, and your first contribution has been remitted.",
    officialFeesJson: JSON.stringify([{ label: "Monthly contribution (employee)", amount: "2.75% of gross salary", currency: "KES" }, { label: "Monthly contribution (self-employed/informal)", amount: "KES 500 per month (flat rate)", currency: "KES" }]),
    taxonomyCategorySlug: "employment.nhif",
    domainTag: "employment",
    steps: [
      {
        title: "Register on the SHA portal or app",
        description: "Visit sha.go.ke or download the SHA app. Create an account using your national ID number and a valid phone number. Complete the registration form with your personal and employment details.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "20 minutes",
        institution: "SHA Portal (sha.go.ke) or SHA mobile app",
        requiredDocumentsJson: JSON.stringify(["National ID", "Valid phone number", "KRA PIN (for employed persons)", "Employer details (for employed persons)"]),
        feesJson: JSON.stringify([{ label: "Registration", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.sha.go.ke",
      },
      {
        title: "Select your preferred hospital",
        description: "After registration, select your preferred primary care facility (hospital or clinic) from the list of SHA-accredited facilities. You can change your hospital once per year.",
        stepOrder: 2,
        actionType: "online",
        timeEstimate: "10 minutes",
        institution: "SHA Portal (sha.go.ke)",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.sha.go.ke",
      },
      {
        title: "Pay first contribution and activate cover",
        description: "Pay your first monthly contribution via M-Pesa Paybill 300067 (account number = your national ID). For employed persons, your employer will deduct and remit contributions from your salary. Cover is activated after the first payment.",
        stepOrder: 3,
        actionType: "pay",
        timeEstimate: "5 minutes",
        institution: "M-Pesa Paybill 300067 / Your employer",
        requiredDocumentsJson: JSON.stringify(["M-Pesa registered SIM card", "National ID number (as account reference)"]),
        feesJson: JSON.stringify([{ label: "Monthly contribution (self-employed)", amount: "KES 500", currency: "KES" }, { label: "Monthly contribution (employed)", amount: "2.75% of gross salary", currency: "KES" }]),
        officialUrl: "https://www.sha.go.ke",
      },
      {
        title: "Receive SHA card and begin using cover",
        description: "Download your digital SHA card from the portal or app. Present your SHA card or national ID at any SHA-accredited facility to access cover. Physical cards can be collected from SHA offices.",
        stepOrder: 4,
        actionType: "download",
        timeEstimate: "Immediate (digital) / 2–3 days (physical)",
        institution: "SHA Portal / SHA offices",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.sha.go.ke",
      },
    ],
  },

  // ── WF3: Work Permit Application (Class G) ──────────────────────────────────
  {
    slug: "ke-work-permit-class-g",
    title: "Work Permit Application — Class G",
    situation: "I am a foreign national and have been offered a job in Kenya — I need a work permit",
    purpose: "Apply for a Class G work permit to work as an employee in Kenya. Class G permits are issued to foreign nationals employed by companies or organisations in Kenya. The permit is valid for up to 2 years and is renewable.",
    eligibility: "Foreign national with a confirmed job offer from a Kenyan employer. The employer must demonstrate that no qualified Kenyan citizen is available for the position. Applicant must have relevant qualifications and experience.",
    estimatedDays: 60,
    expectedOutputs: JSON.stringify(["Class G work permit", "Alien card (if staying more than 3 months)"]),
    citizenRights: "You have the right to a fair and transparent work permit process. You have the right to appeal a rejected application. You have the right to work legally in Kenya once the permit is issued.",
    citizenObligations: "Work only for the employer named on the permit. Notify the Department of Immigration of any change of employer. Renew the permit before it expires. Comply with all conditions of the permit.",
    warnings: JSON.stringify([
      "Working without a valid work permit is a criminal offence in Kenya.",
      "Your employer must apply for the permit — you cannot apply independently.",
      "The process takes 30–60 days — do not start work before the permit is issued.",
      "Work permits are employer-specific — if you change jobs, you need a new permit.",
    ]),
    dos: JSON.stringify([
      "Apply through eCitizen (ecitizen.go.ke) — the process is fully online.",
      "Ensure your employer has a valid business registration and tax compliance certificate.",
      "Keep certified copies of all your academic and professional certificates.",
    ]),
    donts: JSON.stringify([
      "Do not work before the permit is issued.",
      "Do not use agents who claim to expedite the process for a fee.",
      "Do not overstay your visa while waiting for the permit.",
    ]),
    completionCriteria: "You have received your Class G work permit and have begun legal employment in Kenya.",
    officialFeesJson: JSON.stringify([{ label: "Work permit fee (Class G)", amount: "USD 2,000 (approx. KES 260,000)", currency: "USD" }]),
    taxonomyCategorySlug: "employment.work-permit",
    domainTag: "employment",
    steps: [
      {
        title: "Employer creates eCitizen account and initiates application",
        description: "The employer (not the applicant) logs in to eCitizen (ecitizen.go.ke) and navigates to the Department of Immigration services. The employer initiates a Class G work permit application and fills in the company and position details.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "1 hour",
        institution: "eCitizen Portal (ecitizen.go.ke) — Department of Immigration",
        requiredDocumentsJson: JSON.stringify(["Employer's eCitizen account", "Company Certificate of Incorporation", "KRA PIN certificate", "Tax Compliance Certificate", "CR12 (list of directors)", "Audited accounts (latest year)"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ecitizen.go.ke",
      },
      {
        title: "Applicant uploads personal documents",
        description: "The applicant uploads all required personal documents on the eCitizen portal. Documents must be certified copies. Academic certificates must be certified by the issuing institution or a notary public.",
        stepOrder: 2,
        actionType: "upload",
        timeEstimate: "2–3 hours",
        institution: "eCitizen Portal (ecitizen.go.ke)",
        requiredDocumentsJson: JSON.stringify([
          "Valid passport (minimum 6 months validity)",
          "Passport-size photos (4)",
          "Academic and professional certificates (certified copies)",
          "Curriculum Vitae (CV)",
          "Offer letter from Kenyan employer",
          "Police clearance certificate from country of origin",
          "Medical certificate (HIV test result)",
        ]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ecitizen.go.ke",
      },
      {
        title: "Pay work permit fee",
        description: "Pay the work permit fee of USD 2,000 (approximately KES 260,000) via the eCitizen payment gateway. Payment can be made by credit/debit card, M-Pesa, or bank transfer.",
        stepOrder: 3,
        actionType: "pay",
        timeEstimate: "30 minutes",
        institution: "eCitizen Payment Gateway",
        requiredDocumentsJson: JSON.stringify(["eCitizen application reference number"]),
        feesJson: JSON.stringify([{ label: "Class G work permit fee", amount: "USD 2,000 (approx. KES 260,000)", currency: "USD" }]),
        officialUrl: "https://www.ecitizen.go.ke",
      },
      {
        title: "Await processing and approval",
        description: "The Department of Immigration will review the application. Processing takes 30–60 days. You can track the status on the eCitizen portal. The Department may request additional information during processing.",
        stepOrder: 4,
        actionType: "wait",
        timeEstimate: "30–60 days",
        institution: "Department of Immigration",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ecitizen.go.ke",
      },
      {
        title: "Collect work permit",
        description: "Once approved, collect the work permit from the Department of Immigration offices in Nairobi (Nyayo House) or the nearest immigration office. Present your passport and eCitizen application reference.",
        stepOrder: 5,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "Department of Immigration — Nyayo House, Nairobi",
        requiredDocumentsJson: JSON.stringify(["Valid passport", "eCitizen application reference number", "Payment receipt"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ecitizen.go.ke",
      },
    ],
  },

  // ── WF4: Redundancy / Termination Rights ────────────────────────────────────
  {
    slug: "ke-redundancy-termination-rights",
    title: "Redundancy and Termination Rights",
    situation: "I have been made redundant or unfairly dismissed and want to claim my terminal benefits",
    purpose: "Understand your rights when facing redundancy or unfair dismissal in Kenya, and claim your terminal benefits (notice pay, severance pay, leave pay, and any other entitlements) under the Employment Act 2007.",
    eligibility: "Any employee who has been made redundant or dismissed. Redundancy pay applies to employees who have worked for at least one year. Unfair dismissal claims must be filed within 3 years of dismissal.",
    estimatedDays: 90,
    expectedOutputs: JSON.stringify(["Terminal benefits payment", "Certificate of service", "ELRC judgment (if dispute filed)"]),
    citizenRights: "You have the right to: 1 month's notice or pay in lieu; severance pay of 15 days' pay per year of service; accrued leave pay; a certificate of service; and protection from unfair dismissal.",
    citizenObligations: "Cooperate with the redundancy process. Accept your terminal benefits under protest if you dispute the amount (to preserve your right to claim the balance). File any dispute within 3 years.",
    warnings: JSON.stringify([
      "Do not sign any document waiving your rights without legal advice.",
      "Accepting terminal benefits does not waive your right to challenge an unfair dismissal.",
      "The 3-year limitation period for ELRC claims is strict — do not delay.",
    ]),
    dos: JSON.stringify([
      "Request a written notice of redundancy from your employer.",
      "Calculate your entitlements: notice pay + severance (15 days x years of service) + leave pay.",
      "If your employer refuses to pay, file a complaint with the Ministry of Labour or the ELRC.",
    ]),
    donts: JSON.stringify([
      "Do not sign a document waiving your rights without reading it carefully.",
      "Do not accept a settlement that is less than your legal entitlement without legal advice.",
    ]),
    completionCriteria: "You have received all your terminal benefits or obtained an ELRC judgment in your favour.",
    officialFeesJson: JSON.stringify([{ label: "ELRC filing fee", amount: "KES 2,000–10,000 (varies by claim amount)", currency: "KES" }]),
    taxonomyCategorySlug: "employment.redundancy",
    domainTag: "employment",
    steps: [
      {
        title: "Receive and review redundancy notice",
        description: "Your employer must give you at least 1 month's written notice of redundancy (or pay in lieu). The notice must state the reason for redundancy and the effective date. Review the notice carefully and calculate your entitlements.",
        stepOrder: 1,
        actionType: "wait",
        timeEstimate: "1 month (notice period)",
        institution: "Your employer",
        requiredDocumentsJson: JSON.stringify(["Written redundancy notice from employer", "Employment contract", "Payslips (last 3 months)"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.labour.go.ke",
      },
      {
        title: "Calculate and demand your terminal benefits",
        description: "Calculate your entitlements: (1) Notice pay = 1 month's gross salary (if not given notice); (2) Severance pay = 15 days' basic pay x years of service; (3) Accrued leave pay = (unused leave days / 365) x annual salary; (4) Any other contractual benefits. Write to your employer demanding payment within 7 days.",
        stepOrder: 2,
        actionType: "submit",
        timeEstimate: "1–2 days",
        institution: "Your employer HR department",
        requiredDocumentsJson: JSON.stringify(["Written demand letter", "Calculation of entitlements", "Employment contract", "Payslips"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.labour.go.ke",
      },
      {
        title: "File complaint with Ministry of Labour (if employer refuses)",
        description: "If your employer refuses to pay or disputes the amount, file a complaint with the nearest Ministry of Labour office. A Labour Officer will mediate between you and your employer. This is free and faster than going to court.",
        stepOrder: 3,
        actionType: "attend",
        timeEstimate: "1–4 weeks",
        institution: "Ministry of Labour — nearest district labour office",
        requiredDocumentsJson: JSON.stringify(["Completed complaint form", "Redundancy notice", "Employment contract", "Payslips", "Demand letter and employer's response"]),
        feesJson: JSON.stringify([{ label: "Ministry of Labour complaint", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.labour.go.ke",
      },
      {
        title: "File claim at ELRC (if Ministry of Labour mediation fails)",
        description: "If mediation fails, file a claim at the Employment and Labour Relations Court (ELRC). File a Statement of Claim at the ELRC registry. Pay the filing fee. The court will set a hearing date.",
        stepOrder: 4,
        actionType: "attend",
        timeEstimate: "3–12 months",
        institution: "Employment and Labour Relations Court — Milimani Law Courts, Nairobi",
        requiredDocumentsJson: JSON.stringify([
          "Statement of Claim (ELRC Form 1)",
          "All employment documents",
          "Ministry of Labour complaint record",
          "Witness statements (if any)",
        ]),
        feesJson: JSON.stringify([{ label: "ELRC filing fee (varies by claim)", amount: "KES 2,000–10,000", currency: "KES" }]),
        officialUrl: "https://www.elrc.go.ke",
      },
    ],
  },

  // ── WF5: Labour Dispute Filing (ELRC) ───────────────────────────────────────
  {
    slug: "ke-labour-dispute-elrc",
    title: "Labour Dispute Filing — Employment and Labour Relations Court",
    situation: "My employer has not paid my salary, has dismissed me unfairly, or has violated my employment rights",
    purpose: "File a labour dispute at the Employment and Labour Relations Court (ELRC) or the Ministry of Labour to enforce your employment rights, recover unpaid wages, or challenge an unfair dismissal.",
    eligibility: "Any employee or former employee whose employment rights have been violated. Claims must be filed within 3 years of the violation. Trade unions may also file on behalf of members.",
    estimatedDays: 180,
    expectedOutputs: JSON.stringify(["ELRC judgment", "Payment of owed wages or compensation", "Reinstatement order (if applicable)"]),
    citizenRights: "You have the right to access the ELRC to enforce your employment rights. You have the right to legal representation. You have the right to a fair hearing within a reasonable time.",
    citizenObligations: "File your claim within 3 years of the violation. Attend all court hearings. Provide accurate information in your claim.",
    warnings: JSON.stringify([
      "The 3-year limitation period is strict — claims filed after 3 years will be dismissed.",
      "Always try Ministry of Labour mediation first — it is faster and free.",
      "Keep all employment documents — they are your evidence.",
    ]),
    dos: JSON.stringify([
      "Attempt Ministry of Labour mediation before going to court.",
      "Keep copies of all employment documents (contract, payslips, correspondence).",
      "Seek legal advice from a lawyer or legal aid organisation before filing.",
    ]),
    donts: JSON.stringify([
      "Do not delay — the 3-year limitation period runs from the date of the violation.",
      "Do not destroy or alter any employment documents.",
    ]),
    completionCriteria: "You have received an ELRC judgment and your employer has complied with the order.",
    officialFeesJson: JSON.stringify([{ label: "ELRC filing fee", amount: "KES 2,000–10,000 (varies by claim amount)", currency: "KES" }]),
    taxonomyCategorySlug: "employment.labour-dispute",
    domainTag: "employment",
    steps: [
      {
        title: "Attempt Ministry of Labour mediation",
        description: "Before filing at the ELRC, visit your nearest Ministry of Labour district office and file a complaint. A Labour Officer will invite both parties to a conciliation meeting. This is free and faster than court. If mediation succeeds, you will receive a signed settlement agreement.",
        stepOrder: 1,
        actionType: "attend",
        timeEstimate: "1–4 weeks",
        institution: "Ministry of Labour — nearest district labour office",
        requiredDocumentsJson: JSON.stringify(["Employment contract", "Payslips", "Termination letter (if dismissed)", "Any correspondence with employer"]),
        feesJson: JSON.stringify([{ label: "Ministry of Labour complaint", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.labour.go.ke",
      },
      {
        title: "Obtain a Certificate of Conciliation Failure",
        description: "If Ministry of Labour mediation fails, request a Certificate of Conciliation Failure from the Labour Officer. This certificate is required before filing at the ELRC.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "1–2 days",
        institution: "Ministry of Labour district office",
        requiredDocumentsJson: JSON.stringify(["Ministry of Labour complaint reference number"]),
        feesJson: JSON.stringify([{ label: "Certificate of Conciliation Failure", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.labour.go.ke",
      },
      {
        title: "Prepare and file Statement of Claim at ELRC",
        description: "Prepare a Statement of Claim (ELRC Form 1) setting out the facts of your case, the relief you seek, and the legal basis for your claim. File the claim at the ELRC registry with all supporting documents. Pay the filing fee.",
        stepOrder: 3,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "ELRC Registry — Milimani Law Courts, Nairobi (or nearest ELRC registry)",
        requiredDocumentsJson: JSON.stringify([
          "Statement of Claim (ELRC Form 1) — 3 copies",
          "Certificate of Conciliation Failure",
          "Employment contract",
          "Payslips",
          "Termination letter (if dismissed)",
          "All supporting documents — 3 copies each",
        ]),
        feesJson: JSON.stringify([{ label: "ELRC filing fee", amount: "KES 2,000–10,000 (varies by claim)", currency: "KES" }]),
        officialUrl: "https://www.elrc.go.ke",
      },
      {
        title: "Attend hearing and await judgment",
        description: "The ELRC will set a hearing date and serve the respondent (your employer). Attend all hearings. The court may order mediation before the hearing. If the case proceeds to full hearing, both parties will present evidence and arguments. The court will then deliver a judgment.",
        stepOrder: 4,
        actionType: "attend",
        timeEstimate: "3–12 months",
        institution: "Employment and Labour Relations Court",
        requiredDocumentsJson: JSON.stringify(["All filed documents", "Witness statements", "Any additional evidence"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.elrc.go.ke",
      },
    ],
  },

  // ── WF6: Internship / Industrial Attachment Registration ────────────────────
  {
    slug: "ke-internship-registration",
    title: "Internship and Industrial Attachment Registration",
    situation: "I am a student or recent graduate doing an internship and want to register the agreement with the Ministry of Labour",
    purpose: "Register an internship or industrial attachment agreement with the Ministry of Labour to protect your rights as an intern. Registered interns are entitled to a stipend, safe working conditions, and a certificate of completion.",
    eligibility: "Any student or recent graduate undertaking an internship or industrial attachment in Kenya. Both the intern and the employer must sign the internship agreement.",
    estimatedDays: 14,
    expectedOutputs: JSON.stringify(["Registered internship agreement", "Ministry of Labour registration certificate"]),
    citizenRights: "You have the right to a written internship agreement. You have the right to a stipend (minimum KES 10,000 per month under government guidelines). You have the right to safe working conditions and a certificate of completion.",
    citizenObligations: "Attend work regularly. Comply with the employer's workplace rules. Complete the agreed tasks and objectives.",
    warnings: JSON.stringify([
      "Unregistered internships have no legal protection — always register your agreement.",
      "An employer cannot use an internship to replace a permanent employee.",
      "If your employer refuses to pay your stipend, report to the Ministry of Labour.",
    ]),
    dos: JSON.stringify([
      "Ensure your internship agreement is in writing and signed by both parties.",
      "Register the agreement with the Ministry of Labour.",
      "Keep a copy of the registered agreement.",
    ]),
    donts: JSON.stringify([
      "Do not start an internship without a written agreement.",
      "Do not accept unpaid internships for more than 3 months.",
    ]),
    completionCriteria: "Your internship agreement has been registered with the Ministry of Labour and you have received a registration certificate.",
    officialFeesJson: JSON.stringify([{ label: "Registration fee", amount: "Free", currency: "KES" }]),
    taxonomyCategorySlug: "employment.internship",
    domainTag: "employment",
    steps: [
      {
        title: "Prepare and sign internship agreement",
        description: "Prepare a written internship agreement with your employer. The agreement must include: names of both parties, duration of internship, duties and responsibilities, stipend amount and payment schedule, working hours, and termination conditions. Both parties must sign.",
        stepOrder: 1,
        actionType: "submit",
        timeEstimate: "1–2 days",
        institution: "Your employer / institution",
        requiredDocumentsJson: JSON.stringify(["Draft internship agreement", "National ID or student ID", "Employer's business registration certificate"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.labour.go.ke",
      },
      {
        title: "Submit agreement to Ministry of Labour for registration",
        description: "Visit the nearest Ministry of Labour district office with the signed internship agreement and supporting documents. The Labour Officer will review and register the agreement. You will receive a registration certificate.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "Ministry of Labour — nearest district labour office",
        requiredDocumentsJson: JSON.stringify([
          "Signed internship agreement (2 copies)",
          "National ID or student ID",
          "Letter from institution (for students on industrial attachment)",
          "Employer's business registration certificate",
        ]),
        feesJson: JSON.stringify([{ label: "Registration", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.labour.go.ke",
      },
      {
        title: "Receive registration certificate and begin internship",
        description: "Once registered, the Ministry of Labour will issue a registration certificate. Keep a copy of the certificate. You may now begin your internship with full legal protection.",
        stepOrder: 3,
        actionType: "download",
        timeEstimate: "1 day",
        institution: "Ministry of Labour district office",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.labour.go.ke",
      },
    ],
  },

  // ── WF7: NEA Job Placement Registration ─────────────────────────────────────
  {
    slug: "ke-nea-job-placement",
    title: "NEA Job Placement Registration",
    situation: "I am looking for a job and want to register with the National Employment Authority",
    purpose: "Register with the National Employment Authority (NEA) to access job placement services, career guidance, and labour market information. NEA connects job seekers with employers across Kenya.",
    eligibility: "Any Kenyan citizen or resident who is unemployed or seeking employment. No minimum qualification required.",
    estimatedDays: 7,
    expectedOutputs: JSON.stringify(["NEA registration certificate", "Job referral letters", "Career guidance report"]),
    citizenRights: "You have the right to free job placement services from NEA. You have the right to career guidance and labour market information. You have the right to be referred to suitable job opportunities.",
    citizenObligations: "Provide accurate information during registration. Attend scheduled interviews and career guidance sessions. Notify NEA when you secure employment.",
    warnings: JSON.stringify([
      "NEA services are free — do not pay any agent claiming to offer NEA placement for a fee.",
      "NEA cannot guarantee employment — it provides referrals and guidance.",
      "Update your NEA profile regularly to improve your chances of placement.",
    ]),
    dos: JSON.stringify([
      "Register at any NEA office or online at nea.go.ke.",
      "Bring your academic certificates and CV for assessment.",
      "Attend all scheduled career guidance sessions.",
    ]),
    donts: JSON.stringify([
      "Do not pay anyone for NEA placement services — they are free.",
      "Do not provide false information about your qualifications.",
    ]),
    completionCriteria: "You have registered with NEA, received career guidance, and been referred to at least one job opportunity.",
    officialFeesJson: JSON.stringify([{ label: "Registration fee", amount: "Free", currency: "KES" }]),
    taxonomyCategorySlug: "employment.job-placement",
    domainTag: "employment",
    steps: [
      {
        title: "Visit NEA office or register online",
        description: "Visit the nearest NEA office or register online at nea.go.ke. Complete the registration form with your personal details, educational qualifications, work experience, and job preferences.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "30–45 minutes",
        institution: "NEA Portal (nea.go.ke) or nearest NEA office",
        requiredDocumentsJson: JSON.stringify(["National ID", "Academic and professional certificates", "Curriculum Vitae (CV)", "Passport photo (2)"]),
        feesJson: JSON.stringify([{ label: "Registration", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.nea.go.ke",
      },
      {
        title: "Attend career assessment and guidance session",
        description: "NEA will conduct a career assessment to evaluate your skills, qualifications, and job preferences. You will receive career guidance and advice on job search strategies. This may be done in person or online.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "Half day",
        institution: "NEA office",
        requiredDocumentsJson: JSON.stringify(["NEA registration certificate", "Academic certificates", "CV"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.nea.go.ke",
      },
      {
        title: "Receive job referrals and apply",
        description: "NEA will refer you to suitable job opportunities based on your profile. You will receive referral letters to present to prospective employers. Follow up on all referrals and attend all interviews.",
        stepOrder: 3,
        actionType: "attend",
        timeEstimate: "Ongoing",
        institution: "NEA / Prospective employers",
        requiredDocumentsJson: JSON.stringify(["NEA referral letter", "CV", "Academic certificates", "National ID"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.nea.go.ke",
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
  { slug: "ke-svc-nssf-registration",    name: "NSSF Employee Registration",              wfSlug: "ke-nssf-employee-registration",    orgSlug: "nssf-kenya",  serviceType: "financial" },
  { slug: "ke-svc-sha-registration",     name: "SHA Health Insurance Registration",        wfSlug: "ke-sha-registration",              orgSlug: "sha-kenya",   serviceType: "healthcare" },
  { slug: "ke-svc-work-permit-class-g",  name: "Class G Work Permit Application",          wfSlug: "ke-work-permit-class-g",           orgSlug: "mol-kenya",   serviceType: "administrative" },
  { slug: "ke-svc-redundancy-rights",    name: "Redundancy and Termination Rights",        wfSlug: "ke-redundancy-termination-rights", orgSlug: "mol-kenya",   serviceType: "legal" },
  { slug: "ke-svc-labour-dispute-elrc",  name: "Labour Dispute Filing (ELRC)",             wfSlug: "ke-labour-dispute-elrc",           orgSlug: "elrc-kenya",  serviceType: "legal" },
  { slug: "ke-svc-internship-reg",       name: "Internship Agreement Registration",        wfSlug: "ke-internship-registration",       orgSlug: "mol-kenya",   serviceType: "administrative" },
  { slug: "ke-svc-nea-job-placement",    name: "NEA Job Placement Registration",           wfSlug: "ke-nea-job-placement",             orgSlug: "nea-kenya",   serviceType: "administrative" },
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
      JSON.stringify({ domain: "employment" }),
    ]
  );
  console.log(`   ✓ Service: ${svc.name}`);
}
console.log();

// ─── 8. LIFE EVENTS ───────────────────────────────────────────────────────────
console.log("8. Seeding life events...");

const lifeEvents = [
  {
    slug: "ke-life-starting-new-job",
    name: "Starting a New Job",
    description: "You have started a new job in Kenya. You need to register for NSSF and SHA, ensure your employer registers you, and understand your employment rights.",
    urgency: "within_30_days",
    icon: "briefcase",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-nssf-employee-registration"],
      workflowIds["ke-sha-registration"],
    ]),
    metadata: { triggers: ["new job", "employment", "NSSF", "SHA", "work permit"] },
  },
  {
    slug: "ke-life-facing-redundancy",
    name: "Facing Redundancy or Dismissal",
    description: "You have been made redundant or dismissed from your job. You need to understand your rights and claim your terminal benefits.",
    urgency: "immediate",
    icon: "alert-triangle",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-redundancy-termination-rights"],
      workflowIds["ke-labour-dispute-elrc"],
    ]),
    metadata: { triggers: ["redundancy", "dismissal", "termination", "unfair dismissal", "terminal benefits"] },
  },
  {
    slug: "ke-life-employer-not-paying",
    name: "Employer Not Paying Salary or Benefits",
    description: "Your employer has withheld your salary, failed to pay benefits, or violated your employment rights. You need to file a labour dispute.",
    urgency: "immediate",
    icon: "alert-circle",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-labour-dispute-elrc"],
      workflowIds["ke-redundancy-termination-rights"],
    ]),
    metadata: { triggers: ["unpaid salary", "withheld wages", "labour dispute", "ELRC"] },
  },
  {
    slug: "ke-life-foreign-national-working-kenya",
    name: "Foreign National Seeking to Work in Kenya",
    description: "You are a foreign national who has received a job offer in Kenya. You need to apply for a work permit before starting work.",
    urgency: "within_90_days",
    icon: "passport",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-work-permit-class-g"],
    ]),
    metadata: { triggers: ["work permit", "foreign national", "Class G", "immigration"] },
  },
  {
    slug: "ke-life-seeking-employment",
    name: "Seeking Employment in Kenya",
    description: "You are unemployed and looking for a job. Register with the National Employment Authority for free job placement and career guidance.",
    urgency: "anytime",
    icon: "search",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-nea-job-placement"],
    ]),
    metadata: { triggers: ["job search", "unemployment", "NEA", "career guidance"] },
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
    slug: "ke-article-employee-rights-guide",
    title: "Your Employment Rights in Kenya: A Complete Guide",
    summary: "A comprehensive guide to the rights of employees in Kenya under the Employment Act 2007, including minimum terms, leave, termination, and protection from unfair dismissal.",
    body: `Every employee in Kenya is protected by the Employment Act 2007. This guide explains your key rights.

**Minimum Terms of Employment**
- Minimum wage: set by the government (varies by sector and region)
- Working hours: maximum 52 hours per week (including overtime)
- Overtime: paid at 1.5x the normal rate (weekdays) or 2x (Sundays and public holidays)
- Annual leave: minimum 21 working days per year after 12 months of service
- Sick leave: 7 days on full pay, then 7 days on half pay per year
- Maternity leave: 3 months on full pay
- Paternity leave: 2 weeks on full pay

**Termination Rights**
Your employer can only terminate your employment for valid reasons (misconduct, poor performance, redundancy). You are entitled to:
- Notice: 28 days (or pay in lieu) for employees earning less than KES 10,000/month; 1 month for others
- Severance pay (for redundancy): 15 days' basic pay per year of service
- Accrued leave pay
- Certificate of service

**Protection from Unfair Dismissal**
You cannot be dismissed for: union membership, pregnancy, filing a complaint against your employer, or discrimination. If dismissed unfairly, file a claim at the ELRC within 3 years.

**NSSF and SHA**
Your employer must register you for NSSF and SHA and remit contributions on your behalf. If they fail to do so, report to the respective agencies.

**How to Enforce Your Rights**
1. Raise the issue with your employer in writing.
2. File a complaint with the Ministry of Labour (free mediation).
3. File a claim at the Employment and Labour Relations Court (ELRC).`,
    plainLanguageVersion: "In Kenya, your employer must pay you fairly, give you leave, and cannot fire you without a good reason. If your rights are violated, go to the Ministry of Labour or the ELRC.",
    faqs: JSON.stringify([
      { q: "How much notice must my employer give before dismissing me?", a: "At least 28 days (or 1 month for most employees). If no notice is given, you are entitled to pay in lieu of notice." },
      { q: "What is severance pay?", a: "15 days' basic pay for each year of service, paid when you are made redundant." },
      { q: "Can my employer dismiss me while I am on sick leave?", a: "No. Dismissal during sick leave is unfair dismissal unless there is a valid reason unrelated to the illness." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-employment-act-2007"], lawIds["ke-law-labour-relations-act-2007"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-redundancy-termination-rights"], workflowIds["ke-labour-dispute-elrc"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["mol-kenya"], orgIds["elrc-kenya"]]),
  },
  {
    slug: "ke-article-nssf-guide",
    title: "NSSF Guide: Registration, Contributions, and Benefits",
    summary: "Everything you need to know about the National Social Security Fund (NSSF) in Kenya — how to register, how contributions work, and how to claim benefits.",
    body: `The National Social Security Fund (NSSF) is Kenya's mandatory social security scheme for all workers. This guide explains how it works.

**Who Must Register**
All employees in Kenya must be registered with NSSF. This includes domestic workers, casual workers, and part-time employees. Self-employed persons may register voluntarily.

**Contributions**
- Employee contribution: 6% of gross salary (minimum KES 200 per month)
- Employer contribution: 6% of gross salary (minimum KES 200 per month)
- Total: 12% of gross salary per month
- Contributions are due by the 9th of each month

**How to Register**
Register online at nssf.or.ke or visit any NSSF office. You will need your national ID and employer details. Registration is free.

**Benefits**
- Retirement benefit: paid at age 60 (or 50 for early retirement)
- Invalidity benefit: paid if you become permanently disabled
- Survivors' benefit: paid to your dependants if you die
- Emigration benefit: paid if you leave Kenya permanently
- Withdrawal benefit: paid if you leave formal employment

**How to Claim**
Log in to the NSSF portal or visit any NSSF office. Submit a claim form with supporting documents. Processing takes 30–60 days.

**What to Do If Your Employer Fails to Contribute**
Report to the nearest NSSF office. NSSF will investigate and recover the contributions from your employer. Your employer may face penalties.`,
    plainLanguageVersion: "NSSF is a savings scheme for all workers. Your employer deducts 6% from your salary and adds another 6%. You get the money when you retire or leave work permanently.",
    faqs: JSON.stringify([
      { q: "What is the minimum NSSF contribution?", a: "KES 200 per month from the employee and KES 200 from the employer (total KES 400)." },
      { q: "When can I access my NSSF savings?", a: "At retirement (age 60), or earlier if you become permanently disabled, leave Kenya permanently, or leave formal employment." },
      { q: "What if my employer is not remitting my NSSF contributions?", a: "Report to the nearest NSSF office. NSSF will recover the contributions and penalise your employer." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-nssf-act-2013"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-nssf-employee-registration"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["nssf-kenya"]]),
  },
  {
    slug: "ke-article-work-permit-guide",
    title: "Work Permits in Kenya: A Guide for Foreign Nationals",
    summary: "A step-by-step guide for foreign nationals seeking to work in Kenya, covering Class G work permits, the application process, fees, and renewal.",
    body: `Foreign nationals who wish to work in Kenya must obtain a valid work permit from the Department of Immigration. This guide covers the most common type — the Class G work permit for employees.

**Types of Work Permits**
- Class G: for employees of companies or organisations in Kenya
- Class I: for investors
- Class M: for missionaries
- Class K: for persons of independent means
- Class D: for students

**Class G Work Permit**
A Class G permit is issued to foreign nationals employed by a Kenyan company. The employer must apply on your behalf and demonstrate that no qualified Kenyan is available for the position.

**Application Process**
1. Your employer applies online via eCitizen (ecitizen.go.ke).
2. You upload your personal documents (passport, certificates, police clearance, medical certificate).
3. Pay the fee of USD 2,000 (approximately KES 260,000).
4. Wait 30–60 days for processing.
5. Collect the permit from the Department of Immigration (Nyayo House, Nairobi).

**Validity and Renewal**
Class G permits are valid for up to 2 years and are renewable. Apply for renewal at least 3 months before expiry.

**Important Notes**
- Working without a permit is a criminal offence.
- Permits are employer-specific — if you change jobs, you need a new permit.
- Do not use agents — the process is fully online via eCitizen.`,
    plainLanguageVersion: "If you are a foreigner and want to work in Kenya, your employer must apply for a Class G work permit for you. It costs about KES 260,000 and takes 30–60 days.",
    faqs: JSON.stringify([
      { q: "How much does a Class G work permit cost?", a: "USD 2,000 (approximately KES 260,000)." },
      { q: "How long does the process take?", a: "30–60 days from the date of application." },
      { q: "Can I work while waiting for my permit?", a: "No. You must wait for the permit to be issued before starting work." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-employment-act-2007"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-work-permit-class-g"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["mol-kenya"]]),
  },
  {
    slug: "ke-article-redundancy-rights-guide",
    title: "Redundancy Rights in Kenya: What You Are Entitled To",
    summary: "A guide to your rights when facing redundancy in Kenya, including notice pay, severance pay, and how to challenge an unfair redundancy.",
    body: `Redundancy occurs when your position is no longer needed by the employer. In Kenya, the Employment Act 2007 provides strong protections for employees facing redundancy.

**Your Entitlements**
1. **Notice**: At least 1 month's written notice (or pay in lieu).
2. **Severance pay**: 15 days' basic pay for each year of service.
3. **Accrued leave pay**: Payment for any unused annual leave.
4. **Certificate of service**: A written record of your employment.

**Calculating Severance Pay**
Severance pay = (Basic monthly salary ÷ 2) × years of service.
Example: If you earn KES 30,000/month and have worked for 5 years:
Severance = (30,000 ÷ 2) × 5 = KES 75,000.

**Challenging an Unfair Redundancy**
A redundancy may be unfair if: it was not genuine (the position was immediately re-filled); you were selected for discriminatory reasons; or the correct procedure was not followed. File a claim at the ELRC within 3 years.

**What to Do**
1. Request a written redundancy notice.
2. Calculate your entitlements.
3. Demand payment in writing.
4. If refused, file a complaint with the Ministry of Labour (free).
5. If mediation fails, file at the ELRC.`,
    plainLanguageVersion: "If you are made redundant in Kenya, you are entitled to 1 month's notice, severance pay (15 days per year of service), and your unused leave pay. If your employer refuses to pay, go to the Ministry of Labour.",
    faqs: JSON.stringify([
      { q: "How is severance pay calculated?", a: "15 days' basic pay for each year of service. Example: 5 years of service at KES 30,000/month = KES 75,000." },
      { q: "Can I challenge my redundancy?", a: "Yes, if the redundancy was not genuine or was discriminatory. File a claim at the ELRC within 3 years." },
      { q: "Do I get severance pay if I resign?", a: "No. Severance pay is only for redundancy (involuntary termination). If you resign, you are entitled to notice pay and accrued leave pay only." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-employment-act-2007"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-redundancy-termination-rights"], workflowIds["ke-labour-dispute-elrc"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["mol-kenya"], orgIds["elrc-kenya"]]),
  },
  {
    slug: "ke-article-labour-dispute-guide",
    title: "How to File a Labour Dispute in Kenya",
    summary: "A step-by-step guide to filing a labour dispute in Kenya — from Ministry of Labour mediation to the Employment and Labour Relations Court (ELRC).",
    body: `If your employer has violated your employment rights — by not paying your salary, dismissing you unfairly, or failing to pay your benefits — you have the right to file a labour dispute. This guide explains the process.

**Step 1: Ministry of Labour Mediation (Start Here)**
Before going to court, visit your nearest Ministry of Labour district office. A Labour Officer will invite both parties to a conciliation meeting. This is free, fast (1–4 weeks), and confidential. Most disputes are resolved at this stage.

**Step 2: Certificate of Conciliation Failure**
If mediation fails, request a Certificate of Conciliation Failure. This is required before filing at the ELRC.

**Step 3: File at the ELRC**
File a Statement of Claim (ELRC Form 1) at the ELRC registry. Pay the filing fee (KES 2,000–10,000). The court will set a hearing date and serve your employer.

**Time Limits**
- Claims must be filed within 3 years of the violation.
- This limit is strictly enforced — do not delay.

**Evidence to Gather**
- Employment contract
- Payslips
- Termination letter (if dismissed)
- Any correspondence with your employer
- Witness statements

**Legal Aid**
If you cannot afford a lawyer, contact: Kituo cha Sheria (0722 204 164), Federation of Women Lawyers (FIDA Kenya), or the Law Society of Kenya pro bono programme.`,
    plainLanguageVersion: "If your employer has not paid you or has fired you unfairly, go to the Ministry of Labour first (it is free). If that fails, file a case at the ELRC. You have 3 years to file.",
    faqs: JSON.stringify([
      { q: "Do I need a lawyer to file at the ELRC?", a: "No, but it is recommended. You can represent yourself. Legal aid is available from Kituo cha Sheria and FIDA Kenya." },
      { q: "How long does an ELRC case take?", a: "3–12 months for a straightforward case. Complex cases may take longer." },
      { q: "What can the ELRC order?", a: "Payment of owed wages, severance pay, compensation for unfair dismissal, reinstatement, or any other appropriate remedy." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-employment-act-2007"], lawIds["ke-law-labour-relations-act-2007"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-labour-dispute-elrc"], workflowIds["ke-redundancy-termination-rights"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["elrc-kenya"], orgIds["mol-kenya"]]),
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
    "kp04.0.0",
    2816,
    JSON.stringify(allWorkflowIds),
    JSON.stringify(contactIds),
    JSON.stringify([]),
    expiresAtStr,
    JSON.stringify({
      packName: "ke-employment-offline-pack",
      label: "Kenya Employment & Labour Offline Pack",
      description: "Offline access to NSSF, SHA, work permit, redundancy, labour dispute, internship, and job placement workflows.",
      domain: "employment",
      workflows: allWorkflowIds.length,
      contacts: contactIds.length,
      generatedBy: "seed-kp04-employment-labour.mjs",
    }),
  ]
);
console.log("   ✓ Offline pack: ke-employment-offline-pack (version kp04.0.0)\n");

// ─── SUMMARY ──────────────────────────────────────────────────────────────────
await db.end();

console.log("═══════════════════════════════════════════════════════════════");
console.log("KP04 — Employment & Labour seed COMPLETE");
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
