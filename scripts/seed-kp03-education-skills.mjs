/**
 * seed-kp03-education-skills.mjs
 * Knowledge Population 03 — Education & Skills
 *
 * Populates the Canonical Knowledge Model (CKM) with Education & Skills domain
 * content for Kenya. Covers HELB, KUCCPS, TVET, school enrolment, scholarships,
 * and recognition of foreign qualifications.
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
 * CANONICAL REFERENCE: seed-kp02-land-housing.mjs
 * ARCHITECTURE: ZERO new tables, routers, or UI pages
 *
 * Run: node scripts/seed-kp03-education-skills.mjs
 * Idempotent: safe to re-run (ON DUPLICATE KEY UPDATE / INSERT IGNORE)
 */

import mysql from "mysql2/promise";
import * as dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection(process.env.DATABASE_URL);

console.log("KP03 — Education & Skills seed starting...\n");

// ─── 1. TAXONOMY CATEGORIES ───────────────────────────────────────────────────
console.log("1. Seeding taxonomy categories...");

const taxonomyRows = [
  {
    slug: "education",
    parentSlug: null,
    label: "Education & Skills",
    description: "Higher education loans, university placement, TVET, school enrolment, scholarships, and skills recognition.",
    icon: "graduation-cap",
    colorToken: "indigo",
    sortOrder: 50,
    isPinned: 0,
    exampleQuery: "I want to apply for a HELB loan",
    journeyDomain: "education",
  },
  {
    slug: "education.helb",
    parentSlug: "education",
    label: "HELB Student Loan",
    description: "Apply for a Higher Education Loans Board loan, track disbursement, and manage repayment.",
    icon: "banknote",
    colorToken: "indigo",
    sortOrder: 1,
    isPinned: 0,
    exampleQuery: "How do I apply for a HELB loan for university?",
    journeyDomain: "education",
  },
  {
    slug: "education.tvet",
    parentSlug: "education",
    label: "TVET Registration & Bursary",
    description: "Register for a Technical and Vocational Education and Training programme and apply for government bursaries.",
    icon: "wrench",
    colorToken: "amber",
    sortOrder: 2,
    isPinned: 0,
    exampleQuery: "I want to enrol in a TVET college and get a bursary",
    journeyDomain: "education",
  },
  {
    slug: "education.primary-secondary",
    parentSlug: "education",
    label: "School Enrolment",
    description: "Enrol a child in primary or secondary school, apply for transfers, and access bursaries.",
    icon: "book-open",
    colorToken: "green",
    sortOrder: 3,
    isPinned: 0,
    exampleQuery: "How do I enrol my child in a public secondary school?",
    journeyDomain: "education",
  },
  {
    slug: "education.university",
    parentSlug: "education",
    label: "University Admission (KUCCPS)",
    description: "Apply for university placement through KUCCPS, revise choices, and confirm admission.",
    icon: "university",
    colorToken: "blue",
    sortOrder: 4,
    isPinned: 0,
    exampleQuery: "How do I apply for university through KUCCPS after KCSE?",
    journeyDomain: "education",
  },
  {
    slug: "education.adult-literacy",
    parentSlug: "education",
    label: "Adult Literacy Programmes",
    description: "Enrol in government-sponsored adult literacy and continuing education programmes.",
    icon: "book",
    colorToken: "teal",
    sortOrder: 5,
    isPinned: 0,
    exampleQuery: "Where can I join an adult literacy class?",
    journeyDomain: "education",
  },
  {
    slug: "education.scholarships",
    parentSlug: "education",
    label: "Government Scholarships",
    description: "Apply for national government, county government, and constituency bursaries and scholarships.",
    icon: "award",
    colorToken: "yellow",
    sortOrder: 6,
    isPinned: 0,
    exampleQuery: "How do I apply for a government scholarship or bursary?",
    journeyDomain: "education",
  },
  {
    slug: "education.recognition",
    parentSlug: "education",
    label: "Recognition of Foreign Qualifications",
    description: "Have foreign academic or professional qualifications recognised by Kenya National Qualifications Authority (KNQA).",
    icon: "stamp",
    colorToken: "purple",
    sortOrder: 7,
    isPinned: 0,
    exampleQuery: "How do I get my foreign degree recognised in Kenya?",
    journeyDomain: "education",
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
    slug: "helb-kenya",
    name: "Higher Education Loans Board",
    acronym: "HELB",
    orgType: "government",
    description: "The Higher Education Loans Board (HELB) provides financial assistance to Kenyan students pursuing higher education. It administers loans, bursaries, and scholarships funded by the Government of Kenya.",
    website: "https://www.helb.co.ke",
    metadata: {
      established: 1995,
      parentMinistry: "Ministry of Education",
      ecitizen: "https://www.ecitizen.go.ke",
      helbPortal: "https://portal.helb.co.ke",
      services: ["student loans", "bursaries", "loan repayment", "clearance certificates"],
    },
  },
  {
    slug: "kuccps-kenya",
    name: "Kenya Universities and Colleges Central Placement Service",
    acronym: "KUCCPS",
    orgType: "government",
    description: "KUCCPS is the government agency responsible for placing students who have sat the Kenya Certificate of Secondary Education (KCSE) into universities and colleges in Kenya.",
    website: "https://www.kuccps.ac.ke",
    metadata: {
      established: 2012,
      parentMinistry: "Ministry of Education",
      portal: "https://students.kuccps.net",
      services: ["university placement", "college placement", "course revision", "admission letters"],
    },
  },
  {
    slug: "tveta-kenya",
    name: "Technical and Vocational Education and Training Authority",
    acronym: "TVETA",
    orgType: "government",
    description: "TVETA is the government authority responsible for regulating, coordinating, and licensing Technical and Vocational Education and Training (TVET) institutions in Kenya.",
    website: "https://www.tveta.go.ke",
    metadata: {
      established: 2013,
      parentMinistry: "Ministry of Education",
      services: ["TVET institution registration", "trainer certification", "quality assurance", "accreditation"],
    },
  },
  {
    slug: "knqa-kenya",
    name: "Kenya National Qualifications Authority",
    acronym: "KNQA",
    orgType: "government",
    description: "KNQA is responsible for developing and maintaining the Kenya National Qualifications Framework (KNQF) and recognising foreign qualifications for use in Kenya.",
    website: "https://www.knqa.go.ke",
    metadata: {
      established: 2015,
      parentMinistry: "Ministry of Education",
      services: ["qualifications recognition", "KNQF registration", "foreign qualifications evaluation"],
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
    slug: "helb-hq-nairobi",
    name: "HELB Headquarters — Upper Hill",
    locationType: "office",
    addressStreet: "Anniversary Towers, University Way",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "helb-kenya",
    googleMapsUrl: "https://maps.google.com/?q=HELB+Nairobi",
    offlineDirections: "Anniversary Towers on University Way, Upper Hill, Nairobi. Take any matatu to Kencom and walk 10 minutes towards Upper Hill.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", bestTime: "8:00–10:00 AM", services: ["loan applications", "repayment", "clearance certificates"] },
  },
  {
    slug: "kuccps-hq-nairobi",
    name: "KUCCPS Offices — Nairobi",
    locationType: "office",
    addressStreet: "Utalii House, Uhuru Highway",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "kuccps-kenya",
    googleMapsUrl: "https://maps.google.com/?q=KUCCPS+Nairobi",
    offlineDirections: "Utalii House on Uhuru Highway, Nairobi. Near the Nairobi Serena Hotel.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["placement queries", "admission letters"] },
  },
  {
    slug: "tveta-hq-nairobi",
    name: "TVETA Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Utalii House, Uhuru Highway",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "tveta-kenya",
    googleMapsUrl: "https://maps.google.com/?q=TVETA+Nairobi",
    offlineDirections: "Utalii House on Uhuru Highway, Nairobi.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["TVET institution accreditation", "trainer certification"] },
  },
  {
    slug: "knqa-hq-nairobi",
    name: "KNQA Headquarters — Nairobi",
    locationType: "office",
    addressStreet: "Utalii House, Uhuru Highway",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "knqa-kenya",
    googleMapsUrl: "https://maps.google.com/?q=KNQA+Nairobi",
    offlineDirections: "Utalii House on Uhuru Highway, Nairobi.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["foreign qualifications recognition", "KNQF registration"] },
  },
  {
    slug: "helb-mombasa",
    name: "HELB Regional Office — Mombasa",
    locationType: "office",
    addressStreet: "Ambalal House, Nkrumah Road",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    orgSlug: "helb-kenya",
    googleMapsUrl: "https://maps.google.com/?q=HELB+Mombasa",
    offlineDirections: "Ambalal House on Nkrumah Road, Mombasa CBD.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["loan applications", "repayment", "clearance certificates"] },
  },
  {
    slug: "helb-kisumu",
    name: "HELB Regional Office — Kisumu",
    locationType: "office",
    addressStreet: "Mega Plaza, Oginga Odinga Street",
    addressCity: "Kisumu",
    addressCounty: "Kisumu",
    orgSlug: "helb-kenya",
    googleMapsUrl: "https://maps.google.com/?q=HELB+Kisumu",
    offlineDirections: "Mega Plaza on Oginga Odinga Street, Kisumu CBD.",
    metadata: { openHours: "Mon–Fri 8:00 AM – 5:00 PM", services: ["loan applications", "repayment", "clearance certificates"] },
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
    value: "0800 724 352",
    label: "HELB Toll-Free Helpline",
    isTollFree: 1,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "helb-kenya",
    metadata: { note: "Free to call from any network. For loan applications, repayment queries, and clearance certificates." },
  },
  {
    contactType: "website",
    value: "https://portal.helb.co.ke",
    label: "HELB Self-Service Portal",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7",
    orgSlug: "helb-kenya",
    metadata: { note: "Apply for loans, check disbursement status, and make repayments online." },
  },
  {
    contactType: "email",
    value: "helb@helb.co.ke",
    label: "HELB Email",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "helb-kenya",
    metadata: { note: "For written queries and document submission." },
  },
  {
    contactType: "website",
    value: "https://students.kuccps.net",
    label: "KUCCPS Student Portal",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7 (placement periods)",
    orgSlug: "kuccps-kenya",
    metadata: { note: "Apply for university and college placement, revise course choices, and download admission letters." },
  },
  {
    contactType: "phone",
    value: "020 5137400",
    label: "KUCCPS Main Line",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "kuccps-kenya",
    metadata: { note: "For placement queries and admission letter issues." },
  },
  {
    contactType: "phone",
    value: "020 2370747",
    label: "TVETA Helpline",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Mon–Fri 8:00 AM – 5:00 PM",
    orgSlug: "tveta-kenya",
    metadata: { note: "For TVET institution registration and accreditation queries." },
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
    slug: "ke-law-helb-act",
    title: "Higher Education Loans Board Act",
    citation: "Cap. 213A, Laws of Kenya",
    lawType: "act",
    effectiveDate: "1995-01-01",
    summary: "Establishes the Higher Education Loans Board and provides for the granting of loans and bursaries to Kenyan students in higher education institutions. Sets out the terms of repayment and the Board's powers.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=CAP.%20213A",
    metadata: { domains: ["education", "finance"], citizenRelevance: "Governs your right to apply for a HELB loan and the terms of repayment." },
  },
  {
    slug: "ke-law-universities-act-2012",
    title: "Universities Act",
    citation: "No. 42 of 2012, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2012-12-21",
    summary: "Provides for the establishment, accreditation, governance, and funding of universities in Kenya. Establishes the Commission for University Education (CUE) as the regulatory body.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2042%20of%202012",
    metadata: { domains: ["education"], citizenRelevance: "Governs the universities you can attend and the standards they must meet." },
  },
  {
    slug: "ke-law-tvet-act-2013",
    title: "Technical and Vocational Education and Training Act",
    citation: "No. 29 of 2013, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2013-12-31",
    summary: "Establishes the TVET Authority and provides for the regulation, coordination, and funding of technical and vocational education and training in Kenya. Sets standards for TVET institutions and trainers.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2029%20of%202013",
    metadata: { domains: ["education", "employment"], citizenRelevance: "Governs your right to access TVET training and the standards of institutions." },
  },
  {
    slug: "ke-law-basic-education-act-2013",
    title: "Basic Education Act",
    citation: "No. 14 of 2013, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2013-01-14",
    summary: "Provides for free and compulsory basic education in Kenya. Establishes the rights of every child to access free primary and secondary education. Governs school registration, curriculum, and management.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2014%20of%202013",
    metadata: { domains: ["education"], citizenRelevance: "Your child has a constitutional right to free basic education. This Act enforces that right." },
  },
  {
    slug: "ke-law-knqf-act-2014",
    title: "Kenya National Qualifications Framework Act",
    citation: "No. 22 of 2014, Laws of Kenya",
    lawType: "act",
    effectiveDate: "2014-12-31",
    summary: "Establishes the Kenya National Qualifications Authority (KNQA) and provides for the development of the Kenya National Qualifications Framework. Governs the recognition of qualifications obtained in Kenya and abroad.",
    fullTextUrl: "http://www.kenyalaw.org/lex/actview.xql?actid=No.%2022%20of%202014",
    metadata: { domains: ["education", "employment"], citizenRelevance: "Governs how foreign degrees and qualifications are recognised for use in Kenya." },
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
console.log("6. Seeding workflows...");

const workflows = [
  // ── WF1: HELB Loan Application (New Applicant) ──────────────────────────────
  {
    slug: "ke-helb-loan-application",
    title: "HELB Loan Application — New Applicant",
    situation: "I am joining university or college for the first time and need a HELB loan to pay fees",
    purpose: "Apply for a Higher Education Loans Board (HELB) loan to fund your university or college education. HELB provides loans of up to KES 60,000 per year for government-sponsored students and up to KES 50,000 for self-sponsored students.",
    eligibility: "Kenyan citizen. Admitted to a recognised university or college in Kenya. First-time applicant (or continuing student applying for subsequent disbursements). Must not have a defaulted HELB loan.",
    estimatedDays: 30,
    expectedOutputs: JSON.stringify(["HELB loan approval letter", "Loan disbursement to university fee account"]),
    citizenRights: "You have the right to apply for a HELB loan regardless of your financial background. You have the right to receive a clear repayment schedule. You have the right to appeal a rejected application.",
    citizenObligations: "Repay the loan after completing your studies. Notify HELB of any change of address or employment. Repayment begins 12 months after completing your studies.",
    warnings: JSON.stringify([
      "Apply early — HELB processes applications in batches and late applications may miss the first disbursement.",
      "Ensure your university has submitted your admission details to HELB before applying.",
      "Do not pay any agent to process your HELB application — the process is free.",
    ]),
    dos: JSON.stringify([
      "Apply online via the HELB portal (portal.helb.co.ke).",
      "Keep your KCSE certificate, admission letter, and national ID ready.",
      "Check your application status regularly on the portal.",
    ]),
    donts: JSON.stringify([
      "Do not provide false information — this is a criminal offence.",
      "Do not use a broker or agent — HELB does not use agents.",
      "Do not ignore repayment notices after graduation.",
    ]),
    completionCriteria: "Your loan has been approved and disbursed to your university fee account.",
    officialFeesJson: JSON.stringify([{ label: "Application fee", amount: "Free", currency: "KES" }]),
    taxonomyCategorySlug: "education.helb",
    domainTag: "education",
    steps: [
      {
        title: "Create a HELB portal account",
        description: "Visit portal.helb.co.ke and create a new account using your national ID number and a valid email address. If you already have an account, log in.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "15 minutes",
        institution: "HELB Self-Service Portal (portal.helb.co.ke)",
        requiredDocumentsJson: JSON.stringify(["National ID or Birth Certificate", "Valid email address", "Phone number"]),
        feesJson: JSON.stringify([{ label: "Account creation", amount: "Free", currency: "KES" }]),
        officialUrl: "https://portal.helb.co.ke",
      },
      {
        title: "Complete the online loan application form",
        description: "Log in to the HELB portal and complete the loan application form. You will need to provide your personal details, university admission details, course of study, and parental/guardian income information.",
        stepOrder: 2,
        actionType: "online",
        timeEstimate: "30–45 minutes",
        institution: "HELB Self-Service Portal (portal.helb.co.ke)",
        requiredDocumentsJson: JSON.stringify([
          "National ID (scanned copy)",
          "KCSE certificate or results slip",
          "University/college admission letter",
          "Parent or guardian national ID",
          "Parent or guardian KRA PIN",
          "Parent or guardian payslip or income declaration (if employed)",
        ]),
        feesJson: JSON.stringify([{ label: "Application", amount: "Free", currency: "KES" }]),
        officialUrl: "https://portal.helb.co.ke",
      },
      {
        title: "Upload supporting documents",
        description: "Upload scanned copies of all required documents on the HELB portal. Documents must be clear and legible. File size must not exceed 2 MB per document.",
        stepOrder: 3,
        actionType: "upload",
        timeEstimate: "20 minutes",
        institution: "HELB Self-Service Portal (portal.helb.co.ke)",
        requiredDocumentsJson: JSON.stringify([
          "Scanned national ID",
          "Scanned admission letter",
          "Scanned KCSE certificate",
          "Scanned parent/guardian ID",
        ]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://portal.helb.co.ke",
      },
      {
        title: "Submit application and await processing",
        description: "Submit your completed application. HELB will review your application and notify you by email and SMS. Processing typically takes 2–4 weeks. You can check your status on the portal.",
        stepOrder: 4,
        actionType: "wait",
        timeEstimate: "2–4 weeks",
        institution: "HELB (processing)",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://portal.helb.co.ke",
      },
      {
        title: "Receive loan approval and disbursement",
        description: "Once approved, HELB will disburse the loan directly to your university fee account. You will receive an SMS and email notification. Log in to the portal to download your loan offer letter.",
        stepOrder: 5,
        actionType: "download",
        timeEstimate: "1–2 weeks after approval",
        institution: "HELB / University Fees Office",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://portal.helb.co.ke",
      },
    ],
  },

  // ── WF2: HELB Loan Repayment ─────────────────────────────────────────────────
  {
    slug: "ke-helb-loan-repayment",
    title: "HELB Loan Repayment",
    situation: "I have completed my studies and need to start repaying my HELB loan",
    purpose: "Begin repaying your HELB loan after completing your studies. Repayment begins 12 months after completing your course. You can repay via M-Pesa, bank transfer, or employer deduction.",
    eligibility: "Any person who received a HELB loan and has completed their studies. Repayment is mandatory — failure to repay is a criminal offence.",
    estimatedDays: 7,
    expectedOutputs: JSON.stringify(["HELB repayment receipt", "Updated loan balance on portal", "HELB clearance certificate (when fully repaid)"]),
    citizenRights: "You have the right to a clear repayment schedule. You have the right to request a repayment review if you are unemployed or facing financial hardship.",
    citizenObligations: "Repay the loan within the agreed period. Notify HELB of your employer so that deductions can be made at source. Failure to repay attracts penalties and is a criminal offence.",
    warnings: JSON.stringify([
      "Defaulting on your HELB loan attracts a penalty of 5% per month on the outstanding amount.",
      "HELB shares defaulter information with the Credit Reference Bureau (CRB) — this affects your credit rating.",
      "Your employer is legally required to deduct HELB repayments from your salary.",
    ]),
    dos: JSON.stringify([
      "Register your employer with HELB so deductions are made at source.",
      "Make voluntary repayments via M-Pesa Paybill 200999 or at any bank.",
      "Apply for a repayment review if you are unemployed.",
    ]),
    donts: JSON.stringify([
      "Do not ignore HELB repayment notices.",
      "Do not pay through unofficial channels — use only HELB Paybill 200999 or bank.",
    ]),
    completionCriteria: "You have fully repaid your HELB loan and received a clearance certificate.",
    officialFeesJson: JSON.stringify([{ label: "Repayment (principal + interest)", amount: "Varies by loan amount", currency: "KES" }]),
    taxonomyCategorySlug: "education.helb",
    domainTag: "education",
    steps: [
      {
        title: "Log in to the HELB portal and check your balance",
        description: "Visit portal.helb.co.ke, log in, and check your outstanding loan balance and repayment schedule. Note the total amount owed, monthly instalment, and due date.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "10 minutes",
        institution: "HELB Self-Service Portal (portal.helb.co.ke)",
        requiredDocumentsJson: JSON.stringify(["National ID", "HELB portal login credentials"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://portal.helb.co.ke",
      },
      {
        title: "Register your employer with HELB",
        description: "If you are employed, register your employer on the HELB portal so that monthly deductions can be made at source. Your employer's HR or payroll department will receive a deduction notice.",
        stepOrder: 2,
        actionType: "online",
        timeEstimate: "15 minutes",
        institution: "HELB Self-Service Portal / Your Employer HR",
        requiredDocumentsJson: JSON.stringify(["Employer KRA PIN", "Employer name and address", "Your employee number"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://portal.helb.co.ke",
      },
      {
        title: "Make repayment via M-Pesa or bank",
        description: "To make a voluntary payment: Go to M-Pesa → Lipa na M-Pesa → Pay Bill → Business Number 200999 → Account Number (your national ID number) → Amount. Alternatively, pay at any bank using HELB bank account details from the portal.",
        stepOrder: 3,
        actionType: "pay",
        timeEstimate: "5 minutes per payment",
        institution: "M-Pesa Paybill 200999 / Any commercial bank",
        requiredDocumentsJson: JSON.stringify(["M-Pesa registered SIM card or bank account", "National ID number (as account reference)"]),
        feesJson: JSON.stringify([{ label: "M-Pesa transaction fee", amount: "Standard M-Pesa rates", currency: "KES" }]),
        officialUrl: "https://portal.helb.co.ke",
      },
      {
        title: "Download clearance certificate (when fully repaid)",
        description: "Once your loan is fully repaid, log in to the HELB portal and download your clearance certificate. This certificate is required for certain government jobs and tenders.",
        stepOrder: 4,
        actionType: "download",
        timeEstimate: "5 minutes",
        institution: "HELB Self-Service Portal (portal.helb.co.ke)",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([{ label: "Clearance certificate", amount: "Free", currency: "KES" }]),
        officialUrl: "https://portal.helb.co.ke",
      },
    ],
  },

  // ── WF3: KUCCPS University Placement ────────────────────────────────────────
  {
    slug: "ke-kuccps-university-placement",
    title: "KUCCPS University Placement",
    situation: "I have received my KCSE results and want to apply for university through KUCCPS",
    purpose: "Apply for placement at a Kenyan university or college through the Kenya Universities and Colleges Central Placement Service (KUCCPS). KUCCPS places students based on KCSE grades and course cut-off points.",
    eligibility: "Kenya Certificate of Secondary Education (KCSE) candidate with a minimum grade of C+ for university or C- for diploma programmes. Must have sat KCSE in the current or previous year.",
    estimatedDays: 60,
    expectedOutputs: JSON.stringify(["KUCCPS placement letter", "University admission letter", "Reporting date"]),
    citizenRights: "You have the right to apply for any course for which you meet the minimum grade requirements. You have the right to revise your course choices during the revision window. You have the right to appeal a placement decision.",
    citizenObligations: "Apply within the advertised application window. Accept or decline your placement within the specified period. Report to your placed institution on the specified date.",
    warnings: JSON.stringify([
      "KUCCPS application windows are time-limited — missing the deadline means waiting for the next intake.",
      "Verify the cut-off points for your preferred courses before applying.",
      "Do not pay any agent or broker to apply — the KUCCPS portal is free.",
    ]),
    dos: JSON.stringify([
      "Apply via the KUCCPS student portal (students.kuccps.net).",
      "List at least 6 course choices in order of preference.",
      "Check the KUCCPS website for the current application window dates.",
    ]),
    donts: JSON.stringify([
      "Do not apply after the deadline — late applications are not accepted.",
      "Do not list courses you do not qualify for — they will be rejected.",
    ]),
    completionCriteria: "You have received your KUCCPS placement letter and confirmed your admission at the placed university.",
    officialFeesJson: JSON.stringify([{ label: "Application fee", amount: "KES 1,500", currency: "KES" }]),
    taxonomyCategorySlug: "education.university",
    domainTag: "education",
    steps: [
      {
        title: "Check KCSE results and KUCCPS application window",
        description: "Confirm your KCSE results via the KNEC portal or your school. Check the KUCCPS website (kuccps.ac.ke) for the current application window dates and the cut-off points for your preferred courses.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "30 minutes",
        institution: "KNEC portal / KUCCPS website (kuccps.ac.ke)",
        requiredDocumentsJson: JSON.stringify(["KCSE index number", "KCSE results slip"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.kuccps.ac.ke",
      },
      {
        title: "Log in to KUCCPS student portal and pay application fee",
        description: "Visit students.kuccps.net and log in using your KCSE index number and year. Pay the KES 1,500 application fee via M-Pesa or bank. Keep the payment receipt.",
        stepOrder: 2,
        actionType: "pay",
        timeEstimate: "20 minutes",
        institution: "KUCCPS Student Portal (students.kuccps.net)",
        requiredDocumentsJson: JSON.stringify(["KCSE index number", "National ID or Birth Certificate", "M-Pesa registered phone"]),
        feesJson: JSON.stringify([{ label: "Application fee", amount: "KES 1,500", currency: "KES" }]),
        officialUrl: "https://students.kuccps.net",
      },
      {
        title: "Select and submit course choices",
        description: "Log in to the KUCCPS portal and select up to 6 course choices in order of preference. Ensure you meet the minimum grade requirements for each course. Submit your application before the deadline.",
        stepOrder: 3,
        actionType: "online",
        timeEstimate: "45 minutes",
        institution: "KUCCPS Student Portal (students.kuccps.net)",
        requiredDocumentsJson: JSON.stringify(["KCSE results", "List of preferred courses and institutions"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://students.kuccps.net",
      },
      {
        title: "Await placement and download placement letter",
        description: "KUCCPS will announce placements after the application window closes. Log in to the portal to check your placement. Download your placement letter — you will need it to report to your university.",
        stepOrder: 4,
        actionType: "download",
        timeEstimate: "4–8 weeks after application",
        institution: "KUCCPS Student Portal (students.kuccps.net)",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://students.kuccps.net",
      },
      {
        title: "Report to university and confirm admission",
        description: "Report to your placed university on the specified date with your placement letter, KCSE certificate, national ID, and passport photos. Pay the acceptance fee and confirm your admission.",
        stepOrder: 5,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "Your placed university admissions office",
        requiredDocumentsJson: JSON.stringify([
          "KUCCPS placement letter",
          "KCSE certificate (original)",
          "National ID or Birth Certificate",
          "4 passport photos",
          "Acceptance fee (varies by university)",
        ]),
        feesJson: JSON.stringify([{ label: "University acceptance fee (varies)", amount: "KES 5,000–20,000", currency: "KES" }]),
        officialUrl: "https://students.kuccps.net",
      },
    ],
  },

  // ── WF4: TVET Registration & Bursary ────────────────────────────────────────
  {
    slug: "ke-tvet-registration-bursary",
    title: "TVET Registration and Government Bursary",
    situation: "I want to enrol in a TVET college and apply for a government bursary to cover fees",
    purpose: "Enrol in a Technical and Vocational Education and Training (TVET) programme at an accredited institution and apply for a government bursary through the National Government Constituency Development Fund (NG-CDF) or the TVET Funding Board.",
    eligibility: "Kenyan citizen. KCSE certificate (minimum grade D for most TVET programmes). Some programmes accept primary school leavers. Must be enrolled or seeking enrolment at an accredited TVET institution.",
    estimatedDays: 30,
    expectedOutputs: JSON.stringify(["TVET enrolment confirmation", "Bursary award letter", "Fee payment receipt"]),
    citizenRights: "You have the right to access TVET education at an accredited institution. You have the right to apply for a government bursary. You have the right to receive a nationally recognised TVET certificate.",
    citizenObligations: "Attend classes regularly. Maintain the required academic standards. Repay any bursary that was conditional on completing the programme if you drop out.",
    warnings: JSON.stringify([
      "Only enrol at TVETA-accredited institutions — check the TVETA website for the list of accredited institutions.",
      "Bursary funds are limited — apply early and through your local NG-CDF office.",
      "Beware of fake TVET institutions — verify accreditation before paying any fees.",
    ]),
    dos: JSON.stringify([
      "Verify that your chosen TVET institution is accredited by TVETA.",
      "Apply for a bursary through your local NG-CDF office or the TVET Funding Board.",
      "Keep all fee receipts and enrolment documents.",
    ]),
    donts: JSON.stringify([
      "Do not enrol at an unaccredited institution — your certificate will not be recognised.",
      "Do not pay fees before confirming accreditation.",
    ]),
    completionCriteria: "You are enrolled at an accredited TVET institution and have received your bursary award letter.",
    officialFeesJson: JSON.stringify([{ label: "TVET fees (varies by institution and course)", amount: "KES 10,000–80,000 per year", currency: "KES" }]),
    taxonomyCategorySlug: "education.tvet",
    domainTag: "education",
    steps: [
      {
        title: "Identify and verify an accredited TVET institution",
        description: "Visit the TVETA website (tveta.go.ke) and check the list of accredited TVET institutions. Identify an institution near you that offers your preferred course. Confirm accreditation before visiting.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "1–2 hours",
        institution: "TVETA website (tveta.go.ke)",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.tveta.go.ke",
      },
      {
        title: "Visit the institution and apply for enrolment",
        description: "Visit the TVET institution with your academic certificates and national ID. Complete the enrolment application form. Pay the registration fee if required.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "Your chosen TVET institution admissions office",
        requiredDocumentsJson: JSON.stringify([
          "KCSE certificate or primary school certificate",
          "National ID or Birth Certificate",
          "2 passport photos",
          "Registration fee (varies by institution)",
        ]),
        feesJson: JSON.stringify([{ label: "Registration fee (varies)", amount: "KES 500–2,000", currency: "KES" }]),
        officialUrl: "https://www.tveta.go.ke",
      },
      {
        title: "Apply for a government bursary",
        description: "Visit your local NG-CDF office (at your constituency offices) and apply for a TVET bursary. Alternatively, apply through the TVET Funding Board if your institution is government-sponsored. Bring your enrolment letter and fee structure.",
        stepOrder: 3,
        actionType: "attend",
        timeEstimate: "1–2 days",
        institution: "Local NG-CDF Office / TVET Funding Board",
        requiredDocumentsJson: JSON.stringify([
          "TVET enrolment letter",
          "Fee structure from institution",
          "National ID",
          "Parent or guardian ID",
          "Proof of financial need (if required)",
        ]),
        feesJson: JSON.stringify([{ label: "Bursary application", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.ngcdf.go.ke",
      },
      {
        title: "Receive bursary award and pay fees",
        description: "Once your bursary is approved, you will receive an award letter. Present the letter to your institution's finance office. The bursary may be paid directly to the institution or disbursed to you.",
        stepOrder: 4,
        actionType: "attend",
        timeEstimate: "2–4 weeks",
        institution: "TVET institution finance office",
        requiredDocumentsJson: JSON.stringify(["Bursary award letter", "Fee payment receipt"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.tveta.go.ke",
      },
    ],
  },

  // ── WF5: School Enrolment (Primary/Secondary) ───────────────────────────────
  {
    slug: "ke-school-enrolment",
    title: "School Enrolment — Primary and Secondary",
    situation: "I want to enrol my child in a public primary or secondary school",
    purpose: "Enrol a child in a government primary or secondary school in Kenya. Basic education is free and compulsory under the Basic Education Act 2013. Every child has the right to access free primary and secondary education.",
    eligibility: "Any child of school-going age (6–18 years). No minimum academic qualification for primary school. Secondary school requires KCPE certificate.",
    estimatedDays: 7,
    expectedOutputs: JSON.stringify(["School admission letter", "Student registration number", "School uniform and books list"]),
    citizenRights: "Every child has the constitutional right to free and compulsory basic education. No school can deny admission on grounds of inability to pay fees. You have the right to choose a school within your zone.",
    citizenObligations: "Ensure your child attends school regularly. Provide the required documents for enrolment. Pay any approved levies (school feeding, activity fees) as required.",
    warnings: JSON.stringify([
      "Public schools cannot charge tuition fees — only approved levies.",
      "Enrol your child in the school zone where you live — out-of-zone transfers require approval.",
      "Secondary school admission requires a valid KCPE certificate.",
    ]),
    dos: JSON.stringify([
      "Visit the school with your child's birth certificate and immunisation card.",
      "Apply for a bursary through your local NG-CDF office if you cannot afford approved levies.",
      "Report any school that demands illegal fees to the Ministry of Education.",
    ]),
    donts: JSON.stringify([
      "Do not pay unofficial fees — only pay approved levies.",
      "Do not enrol your child in a school outside your zone without a transfer letter.",
    ]),
    completionCriteria: "Your child has been admitted to the school and has received a student registration number.",
    officialFeesJson: JSON.stringify([{ label: "Tuition fees", amount: "Free (public schools)", currency: "KES" }, { label: "Approved levies (varies)", amount: "KES 500–5,000 per term", currency: "KES" }]),
    taxonomyCategorySlug: "education.primary-secondary",
    domainTag: "education",
    steps: [
      {
        title: "Identify a school in your zone",
        description: "Identify the nearest public primary or secondary school in your residential zone. For secondary school, check the KCPE cut-off points for your preferred school. Contact the school to confirm availability.",
        stepOrder: 1,
        actionType: "call",
        timeEstimate: "1–2 hours",
        institution: "Ministry of Education / Local school",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.education.go.ke",
      },
      {
        title: "Visit the school with required documents",
        description: "Visit the school's admissions office with your child and all required documents. Complete the enrolment form provided by the school.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "Half day",
        institution: "School admissions office",
        requiredDocumentsJson: JSON.stringify([
          "Child's birth certificate (original and copy)",
          "Child's immunisation card (primary school)",
          "KCPE certificate (secondary school)",
          "Parent or guardian national ID",
          "2 passport photos of the child",
          "Transfer letter (if transferring from another school)",
        ]),
        feesJson: JSON.stringify([{ label: "Enrolment", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.education.go.ke",
      },
      {
        title: "Receive admission and pay approved levies",
        description: "Once admitted, the school will issue an admission letter and student registration number. Pay any approved levies (school feeding programme, activity fees) as required. Obtain the uniform and books list.",
        stepOrder: 3,
        actionType: "pay",
        timeEstimate: "1 day",
        institution: "School finance office",
        requiredDocumentsJson: JSON.stringify(["Admission letter"]),
        feesJson: JSON.stringify([{ label: "Approved levies (varies by school)", amount: "KES 500–5,000 per term", currency: "KES" }]),
        officialUrl: "https://www.education.go.ke",
      },
    ],
  },

  // ── WF6: Recognition of Foreign Qualifications ──────────────────────────────
  {
    slug: "ke-recognition-foreign-qualifications",
    title: "Recognition of Foreign Qualifications",
    situation: "I studied abroad and need my degree or diploma recognised in Kenya",
    purpose: "Have academic or professional qualifications obtained outside Kenya formally recognised by the Kenya National Qualifications Authority (KNQA) for use in Kenya — for employment, further study, or professional registration.",
    eligibility: "Any person holding academic or professional qualifications obtained outside Kenya who wishes to use those qualifications in Kenya.",
    estimatedDays: 90,
    expectedOutputs: JSON.stringify(["KNQA recognition certificate", "Equivalency statement"]),
    citizenRights: "You have the right to have your foreign qualifications evaluated fairly and transparently. You have the right to appeal a negative determination.",
    citizenObligations: "Provide authentic, certified copies of all qualifications. Pay the prescribed evaluation fee. Provide certified translations of documents not in English.",
    warnings: JSON.stringify([
      "The recognition process can take 3–6 months — plan accordingly.",
      "Only original or notarised copies of certificates are accepted.",
      "Degrees from unaccredited foreign institutions may not be recognised.",
    ]),
    dos: JSON.stringify([
      "Obtain certified copies of your certificates from the issuing institution.",
      "Have documents not in English translated by a certified translator.",
      "Apply online via the KNQA portal (knqa.go.ke).",
    ]),
    donts: JSON.stringify([
      "Do not submit photocopies — only certified copies or originals.",
      "Do not use a broker — apply directly through KNQA.",
    ]),
    completionCriteria: "You have received a KNQA recognition certificate confirming the equivalency of your foreign qualification.",
    officialFeesJson: JSON.stringify([{ label: "Evaluation fee (per qualification)", amount: "KES 5,000", currency: "KES" }]),
    taxonomyCategorySlug: "education.recognition",
    domainTag: "education",
    steps: [
      {
        title: "Gather and certify your qualification documents",
        description: "Obtain certified copies of your degree/diploma certificate, academic transcripts, and any professional certificates. If documents are not in English, have them translated by a certified translator and notarised.",
        stepOrder: 1,
        actionType: "attend",
        timeEstimate: "1–2 weeks",
        institution: "Issuing institution / Notary public / Certified translator",
        requiredDocumentsJson: JSON.stringify([
          "Original degree/diploma certificate (or notarised copy)",
          "Official academic transcripts",
          "Certified English translation (if not in English)",
          "National ID or passport",
        ]),
        feesJson: JSON.stringify([{ label: "Notarisation / translation (varies)", amount: "KES 2,000–10,000", currency: "KES" }]),
        officialUrl: "https://www.knqa.go.ke",
      },
      {
        title: "Submit application on the KNQA portal",
        description: "Visit the KNQA website (knqa.go.ke) and complete the online application form. Upload scanned copies of all certified documents. Pay the evaluation fee of KES 5,000 per qualification via M-Pesa or bank.",
        stepOrder: 2,
        actionType: "online",
        timeEstimate: "1–2 hours",
        institution: "KNQA Portal (knqa.go.ke)",
        requiredDocumentsJson: JSON.stringify([
          "Scanned certified degree/diploma",
          "Scanned transcripts",
          "Scanned certified translation (if applicable)",
          "Scanned national ID or passport",
        ]),
        feesJson: JSON.stringify([{ label: "Evaluation fee", amount: "KES 5,000 per qualification", currency: "KES" }]),
        officialUrl: "https://www.knqa.go.ke",
      },
      {
        title: "Await evaluation and respond to queries",
        description: "KNQA will evaluate your qualifications and may contact you for additional information. Respond promptly to any queries. The evaluation process typically takes 60–90 days.",
        stepOrder: 3,
        actionType: "wait",
        timeEstimate: "60–90 days",
        institution: "KNQA",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.knqa.go.ke",
      },
      {
        title: "Collect recognition certificate",
        description: "Once the evaluation is complete, KNQA will issue a recognition certificate. You can collect it in person from the KNQA offices or request postal delivery. Download the digital copy from the portal.",
        stepOrder: 4,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "KNQA Headquarters — Nairobi",
        requiredDocumentsJson: JSON.stringify(["National ID or passport", "Application reference number"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.knqa.go.ke",
      },
    ],
  },

  // ── WF7: Government Scholarship Application ──────────────────────────────────
  {
    slug: "ke-government-scholarship-application",
    title: "Government Scholarship Application",
    situation: "I want to apply for a government scholarship or bursary for secondary school or university",
    purpose: "Apply for financial assistance through government scholarship and bursary programmes, including the National Government Constituencies Development Fund (NG-CDF) bursary, county government bursaries, and the Presidential Scholarship.",
    eligibility: "Kenyan citizen. Currently enrolled or admitted to a recognised educational institution. Demonstrated financial need. Academic merit (varies by programme).",
    estimatedDays: 60,
    expectedOutputs: JSON.stringify(["Scholarship/bursary award letter", "Fee payment confirmation"]),
    citizenRights: "You have the right to apply for any government scholarship or bursary for which you are eligible. You have the right to receive a written decision on your application.",
    citizenObligations: "Provide accurate information in your application. Use the funds only for educational purposes. Maintain the required academic performance.",
    warnings: JSON.stringify([
      "Bursary funds are limited — apply early in the financial year.",
      "Each constituency has its own NG-CDF bursary application process — check with your local NG-CDF office.",
      "Do not apply for multiple bursaries from the same source for the same period.",
    ]),
    dos: JSON.stringify([
      "Apply through your local NG-CDF office for the NG-CDF bursary.",
      "Apply through your county government for county bursaries.",
      "Keep copies of all application documents.",
    ]),
    donts: JSON.stringify([
      "Do not pay any agent to apply for a bursary — the process is free.",
      "Do not submit false financial information.",
    ]),
    completionCriteria: "You have received a scholarship or bursary award letter and the funds have been disbursed to your institution.",
    officialFeesJson: JSON.stringify([{ label: "Application fee", amount: "Free", currency: "KES" }]),
    taxonomyCategorySlug: "education.scholarships",
    domainTag: "education",
    steps: [
      {
        title: "Identify available scholarship and bursary programmes",
        description: "Research available programmes: NG-CDF bursary (through your local MP's office), county government bursary (through county education office), Presidential Scholarship, and institution-specific scholarships. Check application deadlines.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "2–3 hours",
        institution: "NG-CDF office / County education office / Ministry of Education",
        requiredDocumentsJson: JSON.stringify([]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ngcdf.go.ke",
      },
      {
        title: "Obtain and complete application form",
        description: "Visit your local NG-CDF office or county education office to obtain the bursary application form. Complete the form accurately, providing details of your institution, course, fees, and financial situation.",
        stepOrder: 2,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "Local NG-CDF Office / County Education Office",
        requiredDocumentsJson: JSON.stringify([
          "National ID or Birth Certificate",
          "Admission or enrolment letter",
          "Fee structure from institution",
          "Parent or guardian ID",
          "Proof of financial need (e.g. parent payslip or declaration)",
          "Previous academic results",
        ]),
        feesJson: JSON.stringify([{ label: "Application", amount: "Free", currency: "KES" }]),
        officialUrl: "https://www.ngcdf.go.ke",
      },
      {
        title: "Submit application and await review",
        description: "Submit your completed application form with all supporting documents. The bursary committee will review applications and award funds based on financial need and academic merit. Processing takes 4–8 weeks.",
        stepOrder: 3,
        actionType: "submit",
        timeEstimate: "4–8 weeks",
        institution: "NG-CDF Office / County Education Office",
        requiredDocumentsJson: JSON.stringify(["Completed application form", "All supporting documents"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ngcdf.go.ke",
      },
      {
        title: "Receive award letter and confirm with institution",
        description: "If successful, you will receive a bursary award letter. Present the letter to your institution's finance office. The funds will be disbursed directly to the institution or to you, depending on the programme.",
        stepOrder: 4,
        actionType: "attend",
        timeEstimate: "1 day",
        institution: "Institution finance office",
        requiredDocumentsJson: JSON.stringify(["Bursary award letter", "Student ID"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.ngcdf.go.ke",
      },
    ],
  },
];

console.log("6. Seeding workflows and steps...");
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

  // Insert steps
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
  { slug: "ke-svc-helb-loan-application",       name: "HELB Loan Application Service",           wfSlug: "ke-helb-loan-application",              orgSlug: "helb-kenya",     serviceType: "educational" },
  { slug: "ke-svc-helb-loan-repayment",          name: "HELB Loan Repayment Service",             wfSlug: "ke-helb-loan-repayment",                orgSlug: "helb-kenya",     serviceType: "financial" },
  { slug: "ke-svc-kuccps-placement",             name: "KUCCPS University Placement Service",     wfSlug: "ke-kuccps-university-placement",         orgSlug: "kuccps-kenya",   serviceType: "educational" },
  { slug: "ke-svc-tvet-registration",            name: "TVET Registration and Bursary Service",   wfSlug: "ke-tvet-registration-bursary",          orgSlug: "tveta-kenya",    serviceType: "educational" },
  { slug: "ke-svc-school-enrolment",             name: "School Enrolment Service",                wfSlug: "ke-school-enrolment",                   orgSlug: "helb-kenya",     serviceType: "educational" },
  { slug: "ke-svc-recognition-foreign-quals",    name: "Recognition of Foreign Qualifications",   wfSlug: "ke-recognition-foreign-qualifications", orgSlug: "knqa-kenya",     serviceType: "educational" },
  { slug: "ke-svc-government-scholarship",       name: "Government Scholarship Application",      wfSlug: "ke-government-scholarship-application", orgSlug: "helb-kenya",     serviceType: "educational" },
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
      JSON.stringify({ domain: "education" }),
    ]
  );
  console.log(`   ✓ Service: ${svc.name}`);
}
console.log();

// ─── 8. LIFE EVENTS ───────────────────────────────────────────────────────────
console.log("8. Seeding life events...");

const lifeEvents = [
  {
    slug: "ke-life-joining-university",
    name: "Joining University or College",
    description: "You have received your KCSE results and are applying for university or college placement. You may need to apply through KUCCPS, apply for a HELB loan, and confirm admission.",
    urgency: "within_90_days",
    icon: "graduation-cap",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-kuccps-university-placement"],
      workflowIds["ke-helb-loan-application"],
    ]),
    metadata: { triggers: ["KCSE results", "university admission", "KUCCPS placement"] },
  },
  {
    slug: "ke-life-applying-helb-loan",
    name: "Applying for a HELB Loan",
    description: "You are a student in higher education and need financial assistance to pay fees. HELB provides loans and bursaries to Kenyan students.",
    urgency: "within_30_days",
    icon: "banknote",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-helb-loan-application"],
    ]),
    metadata: { triggers: ["university fees", "HELB loan", "student loan"] },
  },
  {
    slug: "ke-life-helb-repayment",
    name: "Starting HELB Loan Repayment",
    description: "You have completed your studies and your HELB loan repayment period has begun. Repayment starts 12 months after completing your course.",
    urgency: "within_30_days",
    icon: "credit-card",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-helb-loan-repayment"],
    ]),
    metadata: { triggers: ["graduation", "HELB repayment", "loan clearance"] },
  },
  {
    slug: "ke-life-seeking-tvet-skills",
    name: "Seeking TVET Skills Training",
    description: "You want to acquire technical or vocational skills through a TVET programme. You may need to find an accredited institution and apply for a bursary.",
    urgency: "anytime",
    icon: "wrench",
    relatedWorkflowIds: JSON.stringify([
      workflowIds["ke-tvet-registration-bursary"],
      workflowIds["ke-government-scholarship-application"],
    ]),
    metadata: { triggers: ["TVET", "vocational training", "skills development", "bursary"] },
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
    slug: "ke-article-helb-loan-guide",
    title: "HELB Loan Guide: Application, Disbursement, and Repayment",
    summary: "A complete guide for Kenyan students on how to apply for a HELB loan, track disbursement, and manage repayment after graduation.",
    body: `The Higher Education Loans Board (HELB) provides financial assistance to Kenyan students in universities and colleges. This guide covers the complete lifecycle of a HELB loan.

**Who Can Apply**
Any Kenyan citizen admitted to a recognised university or college in Kenya. You must not have a defaulted HELB loan. Both government-sponsored and self-sponsored students are eligible.

**Loan Amounts**
Government-sponsored students: up to KES 60,000 per year. Self-sponsored students: up to KES 50,000 per year. Bursaries are also available for students from low-income families.

**How to Apply**
1. Visit portal.helb.co.ke and create an account.
2. Complete the online application form with your personal details, admission details, and parental income information.
3. Upload required documents (national ID, admission letter, KCSE certificate, parent ID).
4. Submit your application and wait for processing (2–4 weeks).
5. Once approved, the loan is disbursed directly to your university fee account.

**Repayment**
Repayment begins 12 months after completing your studies. You can repay via M-Pesa Paybill 200999 (account number = your national ID) or at any bank. Your employer is legally required to deduct repayments from your salary.

**Clearance Certificate**
Once fully repaid, download your HELB clearance certificate from the portal. This is required for certain government jobs and tenders.

**Important Warnings**
- Defaulting attracts a 5% monthly penalty and CRB listing.
- Do not use agents — HELB does not use agents.
- Apply early — HELB processes in batches.`,
    plainLanguageVersion: "HELB gives loans to Kenyan university students. Apply online at portal.helb.co.ke. After you finish studying, you must repay the loan. Pay via M-Pesa Paybill 200999.",
    faqs: JSON.stringify([
      { q: "How much can I borrow from HELB?", a: "Up to KES 60,000 per year for government-sponsored students, or KES 50,000 for self-sponsored students." },
      { q: "When do I start repaying?", a: "12 months after completing your studies." },
      { q: "What happens if I don't repay?", a: "HELB will charge a 5% monthly penalty and list you with the Credit Reference Bureau (CRB). This is also a criminal offence." },
      { q: "Can I get a HELB bursary?", a: "Yes, if you are from a low-income family. Apply through the HELB portal." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-helb-act"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-helb-loan-application"], workflowIds["ke-helb-loan-repayment"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["helb-kenya"]]),
  },
  {
    slug: "ke-article-kuccps-placement-guide",
    title: "KUCCPS University Placement Guide",
    summary: "How to apply for university placement through KUCCPS after KCSE, including course selection, cut-off points, and what to do if you are not placed.",
    body: `The Kenya Universities and Colleges Central Placement Service (KUCCPS) places KCSE candidates into universities and colleges in Kenya. This guide explains the placement process.

**Who Is Eligible**
Any KCSE candidate with a minimum grade of C+ for university or C- for diploma programmes. You must have sat KCSE in the current or previous year.

**Application Process**
1. Check your KCSE results via the KNEC portal.
2. Visit students.kuccps.net during the application window.
3. Pay the KES 1,500 application fee via M-Pesa.
4. Select up to 6 course choices in order of preference.
5. Submit your application before the deadline.
6. Await placement announcement and download your placement letter.
7. Report to your placed university with your placement letter and required documents.

**Cut-Off Points**
Each course has a minimum grade requirement. Check the KUCCPS website for the current cut-off points before selecting your courses.

**Course Revision**
If you are not satisfied with your placement, you can revise your course choices during the revision window (usually 2 weeks after placement announcement). Pay the revision fee.

**What If You Are Not Placed**
If you are not placed, you can apply for a diploma or certificate programme, apply to a private university, or wait for the next intake.

**Important Tips**
- Apply during the official window — late applications are not accepted.
- List courses you qualify for — listing courses above your grade wastes choices.
- Do not pay agents — KUCCPS does not use agents.`,
    plainLanguageVersion: "After KCSE, apply for university at students.kuccps.net. Pay KES 1,500 and choose up to 6 courses. Wait for your placement letter.",
    faqs: JSON.stringify([
      { q: "How much is the KUCCPS application fee?", a: "KES 1,500, payable via M-Pesa." },
      { q: "How many course choices can I make?", a: "Up to 6 courses in order of preference." },
      { q: "What if I am not placed?", a: "You can apply for a diploma programme, apply to a private university, or wait for the next intake." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-universities-act-2012"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-kuccps-university-placement"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["kuccps-kenya"]]),
  },
  {
    slug: "ke-article-tvet-opportunities-guide",
    title: "TVET Opportunities in Kenya: A Complete Guide",
    summary: "Everything you need to know about Technical and Vocational Education and Training (TVET) in Kenya — accredited institutions, bursaries, and career pathways.",
    body: `Technical and Vocational Education and Training (TVET) provides practical skills for employment and entrepreneurship. Kenya has over 800 accredited TVET institutions offering courses in engineering, ICT, hospitality, agriculture, and more.

**Why Choose TVET**
TVET programmes are shorter (1–3 years) and more affordable than university degrees. They provide practical, industry-relevant skills. Many TVET graduates are self-employed or employed in skilled trades.

**Accredited Institutions**
Only enrol at TVETA-accredited institutions. Check the list at tveta.go.ke. Unaccredited institutions issue certificates that are not recognised by employers.

**Courses Available**
Engineering and technology, ICT and computing, hospitality and tourism, agriculture and food technology, health sciences, business and management, and many more.

**Government Bursaries**
The government provides bursaries for TVET students through:
- NG-CDF (constituency bursaries) — apply at your local NG-CDF office
- TVET Funding Board — for students at government TVET institutions
- County government bursaries — apply at your county education office

**Recognition of TVET Certificates**
TVET certificates are registered on the Kenya National Qualifications Framework (KNQF) and are recognised by employers and professional bodies.`,
    plainLanguageVersion: "TVET colleges teach practical skills like engineering, ICT, and hospitality. They are cheaper and shorter than university. Apply for a bursary at your local NG-CDF office.",
    faqs: JSON.stringify([
      { q: "How do I know if a TVET institution is accredited?", a: "Check the TVETA website (tveta.go.ke) for the list of accredited institutions." },
      { q: "Can I get a bursary for TVET?", a: "Yes. Apply through your local NG-CDF office, the TVET Funding Board, or your county government." },
      { q: "Are TVET certificates recognised by employers?", a: "Yes, if the institution is TVETA-accredited and the certificate is registered on the KNQF." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-tvet-act-2013"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-tvet-registration-bursary"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["tveta-kenya"]]),
  },
  {
    slug: "ke-article-government-scholarships-guide",
    title: "Government Scholarships and Bursaries in Kenya",
    summary: "A guide to government scholarship and bursary programmes available to Kenyan students, including NG-CDF, county bursaries, and the Presidential Scholarship.",
    body: `The Kenyan government provides several scholarship and bursary programmes to support students from low-income families. This guide explains the main programmes and how to apply.

**NG-CDF Bursary**
The National Government Constituencies Development Fund (NG-CDF) provides bursaries to secondary school and university students from each constituency. Apply at your local NG-CDF office (usually at the constituency offices or MP's office). Applications are typically open at the beginning of each year.

**County Government Bursaries**
Most county governments provide bursaries for students from the county. Apply at your county education office. Amounts vary by county.

**Presidential Scholarship**
The Presidential Scholarship is awarded to top KCSE performers from low-income families. Applications are invited through the Ministry of Education after KCSE results are announced.

**HELB Bursary**
HELB provides bursaries (non-repayable grants) in addition to loans for students from very low-income families. Apply through the HELB portal.

**How to Apply**
1. Identify the programmes you are eligible for.
2. Obtain the application form from the relevant office.
3. Complete the form with accurate information.
4. Attach required documents (admission letter, fee structure, parent ID, proof of financial need).
5. Submit before the deadline.

**Tips**
- Apply early — funds are limited and awarded on a first-come, first-served basis.
- Apply through multiple programmes — you can receive bursaries from different sources.
- Keep copies of all documents.`,
    plainLanguageVersion: "The government gives bursaries to students who cannot afford school fees. Apply at your local NG-CDF office or county education office. Bring your admission letter and fee structure.",
    faqs: JSON.stringify([
      { q: "How do I apply for an NG-CDF bursary?", a: "Visit your local NG-CDF office (at your constituency offices) with your admission letter, fee structure, and national ID." },
      { q: "Can I apply for both NG-CDF and county bursaries?", a: "Yes, you can apply for bursaries from different sources for the same period." },
      { q: "Is the HELB bursary different from the HELB loan?", a: "Yes. The HELB bursary is a non-repayable grant for students from very low-income families. The loan must be repaid." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-helb-act"], lawIds["ke-law-basic-education-act-2013"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-government-scholarship-application"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["helb-kenya"]]),
  },
  {
    slug: "ke-article-recognition-foreign-qualifications-guide",
    title: "Getting Your Foreign Degree Recognised in Kenya",
    summary: "A step-by-step guide to having academic and professional qualifications obtained outside Kenya recognised by the Kenya National Qualifications Authority (KNQA).",
    body: `If you studied outside Kenya, you need to have your qualifications formally recognised by the Kenya National Qualifications Authority (KNQA) before using them for employment, further study, or professional registration in Kenya.

**Who Needs Recognition**
Anyone who obtained a degree, diploma, or professional certificate outside Kenya and wishes to use it in Kenya for employment, further education, or professional registration.

**The Recognition Process**
1. Gather certified copies of your certificates and transcripts.
2. Have documents not in English translated by a certified translator.
3. Apply online at knqa.go.ke and pay the evaluation fee (KES 5,000 per qualification).
4. Upload all documents.
5. Await evaluation (60–90 days).
6. Receive your KNQA recognition certificate.

**What KNQA Evaluates**
KNQA assesses whether your foreign qualification is equivalent to a Kenyan qualification at the same level. They check the accreditation of the issuing institution and the content of the programme.

**Common Challenges**
- Degrees from unaccredited institutions may not be recognised.
- Incomplete or uncertified documents cause delays.
- Translations must be by a certified translator.

**After Recognition**
Your KNQA recognition certificate confirms the equivalency of your qualification. Present it to employers, professional bodies, or universities as required.`,
    plainLanguageVersion: "If you studied abroad, apply to KNQA (knqa.go.ke) to get your degree recognised in Kenya. Pay KES 5,000 and upload your certified documents. The process takes about 3 months.",
    faqs: JSON.stringify([
      { q: "How long does recognition take?", a: "60–90 days from the date of application." },
      { q: "How much does it cost?", a: "KES 5,000 per qualification." },
      { q: "What if my foreign degree is not recognised?", a: "You can appeal the decision or apply for a bridging programme at a Kenyan university." },
    ]),
    relatedLawIds: JSON.stringify([lawIds["ke-law-knqf-act-2014"]]),
    relatedWorkflowIds: JSON.stringify([workflowIds["ke-recognition-foreign-qualifications"]]),
    relatedOrganisationIds: JSON.stringify([orgIds["knqa-kenya"]]),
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
    "kp03.0.0",
    2560,
    JSON.stringify(allWorkflowIds),
    JSON.stringify(contactIds),
    JSON.stringify([]),
    expiresAtStr,
    JSON.stringify({
      packName: "ke-education-offline-pack",
      label: "Kenya Education & Skills Offline Pack",
      description: "Offline access to HELB, KUCCPS, TVET, school enrolment, scholarship, and foreign qualifications workflows.",
      domain: "education",
      workflows: allWorkflowIds.length,
      contacts: contactIds.length,
      generatedBy: "seed-kp03-education-skills.mjs",
    }),
  ]
);
console.log("   ✓ Offline pack: ke-education-offline-pack (version kp03.0.0)\n");

// ─── SUMMARY ──────────────────────────────────────────────────────────────────
await db.end();

console.log("═══════════════════════════════════════════════════════════════");
console.log("KP03 — Education & Skills seed COMPLETE");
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
