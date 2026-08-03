/**
 * Knowledge Population 02 — Land & Housing
 * ═══════════════════════════════════════════════════════════════════════════════
 * Populates the Canonical Knowledge Model (CKM) with Land & Housing domain
 * knowledge for Kenya. Follows the canonical pattern of seed-phase30-transport-ntsa.mjs.
 *
 * ENGINEERING STANDARDS COMPLIANCE:
 *   - All column names verified against drizzle/schema.ts before writing
 *   - All enum values verified against drizzle/schema.ts before writing
 *   - All notNull() fields confirmed present in every INSERT
 *   - FK resolution via SELECT id after every org/workflow insert
 *   - INSERT IGNORE for workflow steps (no unique slug column)
 *   - ON DUPLICATE KEY UPDATE for slug-keyed tables (idempotent)
 *   - expiresAt included as a proper column in offline pack INSERT
 *   - Zero new tables, zero new routers, zero new UI pages
 *
 * CONTENT SCOPE:
 *   Taxonomy  : 8 categories (land tree)
 *   Orgs      : 3 (Ministry of Lands, NLC, Kenya Revenue Authority — KRA may exist)
 *   Locations : 6 (Ardhi House Nairobi, NLC HQ, county land registries)
 *   Contacts  : 6 (Ardhi House helpline, NLC toll-free, eCitizen, email, etc.)
 *   Laws      : 5 (Land Registration Act 2012, Land Act 2012, NLC Act 2012,
 *                  Community Land Act 2016, Constitution Art 60-68)
 *   Workflows : 8 (title search, title deed, NLC complaint, eviction defence,
 *                  land rates, succession/inheritance, mutation, caution)
 *   Services  : 8 (one per workflow)
 *   Life Events: 4
 *   Articles  : 5
 *   Offline Pack: 1 (ke-land-offline-pack)
 *
 * RUN:
 *   node scripts/seed-kp02-land-housing.mjs
 */

import mysql from "mysql2/promise";
import * as dotenv from "dotenv";
dotenv.config();

const conn = await mysql.createConnection(process.env.DATABASE_URL);

console.log("═".repeat(60));
console.log("Knowledge Population 02 — Land & Housing");
console.log("═".repeat(60));

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 1: TAXONOMY CATEGORIES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[1/10] Taxonomy categories...");

const taxonomyCategories = [
  {
    slug: "land",
    parentSlug: null,
    label: "Land & Housing",
    description: "Land ownership, title deeds, housing rights, eviction defence, and property transactions in Kenya.",
    icon: "home",
    colorToken: "green",
    sortOrder: 40,
    isPinned: 0,
    journeyDomain: "land",
    exampleQuery: "I want to search for a land title or transfer property",
  },
  {
    slug: "land.title-search",
    parentSlug: "land",
    label: "Land Title Search",
    description: "Search land ownership records at the Ministry of Lands or via eCitizen.",
    icon: "search",
    colorToken: "green",
    sortOrder: 1,
    isPinned: 0,
    journeyDomain: "land",
    exampleQuery: "How do I search for a land title in Kenya?",
  },
  {
    slug: "land.title-deed",
    parentSlug: "land",
    label: "Title Deed Application",
    description: "Apply for a title deed or replace a lost title deed through the Ministry of Lands.",
    icon: "file-text",
    colorToken: "green",
    sortOrder: 2,
    isPinned: 0,
    journeyDomain: "land",
    exampleQuery: "How do I get a title deed for my land?",
  },
  {
    slug: "land.nlc-complaint",
    parentSlug: "land",
    label: "NLC Land Complaint",
    description: "File a complaint with the National Land Commission about land injustice, historical grievances, or public land misuse.",
    icon: "alert-triangle",
    colorToken: "orange",
    sortOrder: 3,
    isPinned: 0,
    journeyDomain: "land",
    exampleQuery: "How do I report a land injustice to the NLC?",
  },
  {
    slug: "land.eviction",
    parentSlug: "land",
    label: "Eviction Defence",
    description: "Know your rights and the legal steps to challenge an unlawful eviction in Kenya.",
    icon: "shield",
    colorToken: "red",
    sortOrder: 4,
    isPinned: 1,
    journeyDomain: "land",
    exampleQuery: "I am being evicted illegally — what are my rights?",
  },
  {
    slug: "land.land-rates",
    parentSlug: "land",
    label: "Land Rates & Rent",
    description: "Pay land rates to the county government or land rent to the national government.",
    icon: "credit-card",
    colorToken: "blue",
    sortOrder: 5,
    isPinned: 0,
    journeyDomain: "land",
    exampleQuery: "How do I pay land rates or land rent in Kenya?",
  },
  {
    slug: "land.succession",
    parentSlug: "land",
    label: "Land Succession & Inheritance",
    description: "Transfer land to heirs through the succession and probate process in Kenya.",
    icon: "users",
    colorToken: "purple",
    sortOrder: 6,
    isPinned: 0,
    journeyDomain: "land",
    exampleQuery: "How do I inherit land after a parent dies in Kenya?",
  },
  {
    slug: "land.mutation",
    parentSlug: "land",
    label: "Land Subdivision & Mutation",
    description: "Subdivide land or amalgamate parcels through the official mutation process.",
    icon: "git-branch",
    colorToken: "teal",
    sortOrder: 7,
    isPinned: 0,
    journeyDomain: "land",
    exampleQuery: "How do I subdivide my land in Kenya?",
  },
];

for (const cat of taxonomyCategories) {
  await conn.execute(
    `INSERT INTO taxonomy_categories
      (slug, parentSlug, jurisdiction, label, description, icon, colorToken,
       sortOrder, isPinned, isActive, journeyDomain, exampleQuery)
     VALUES (?, ?, 'KE', ?, ?, ?, ?, ?, ?, 1, ?, ?)
     ON DUPLICATE KEY UPDATE
       label = VALUES(label),
       description = VALUES(description),
       icon = VALUES(icon),
       colorToken = VALUES(colorToken),
       sortOrder = VALUES(sortOrder),
       isPinned = VALUES(isPinned),
       journeyDomain = VALUES(journeyDomain),
       exampleQuery = VALUES(exampleQuery)`,
    [
      cat.slug, cat.parentSlug, cat.label, cat.description,
      cat.icon, cat.colorToken, cat.sortOrder, cat.isPinned,
      cat.journeyDomain, cat.exampleQuery,
    ]
  );
}
console.log(`  ✓ ${taxonomyCategories.length} taxonomy categories upserted`);

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 2: ORGANISATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[2/10] Organisations...");

const organisations = [
  {
    slug: "ministry-of-lands-kenya",
    name: "Ministry of Lands and Physical Planning",
    acronym: "MoLPP",
    orgType: "government",
    description: "The national government ministry responsible for land administration, physical planning, and housing policy in Kenya. Operates Ardhi House in Nairobi.",
    website: "https://lands.go.ke",
  },
  {
    slug: "nlc-kenya",
    name: "National Land Commission",
    acronym: "NLC",
    orgType: "government",
    description: "An independent constitutional commission established under Article 67 of the Constitution of Kenya 2010. Manages public land, investigates historical land injustices, and monitors land use.",
    website: "https://www.nlc.go.ke",
  },
  {
    slug: "kra-kenya",
    name: "Kenya Revenue Authority",
    acronym: "KRA",
    orgType: "government",
    description: "The national tax authority responsible for collecting land rent, stamp duty on property transactions, and capital gains tax on land sales.",
    website: "https://www.kra.go.ke",
  },
];

const orgIds = {};
for (const org of organisations) {
  await conn.execute(
    `INSERT INTO ckm_organisations
      (slug, jurisdictionCode, name, acronym, orgType, description, website,
       verificationStatus, isActive, schemaVersion, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       acronym = VALUES(acronym),
       description = VALUES(description),
       website = VALUES(website),
       verificationStatus = 'verified'`,
    [
      org.slug, org.name, org.acronym, org.orgType,
      org.description, org.website,
      JSON.stringify({ domain: "land" }),
    ]
  );
  const [[row]] = await conn.execute(
    "SELECT id FROM ckm_organisations WHERE slug = ?", [org.slug]
  );
  orgIds[org.slug] = row.id;
  console.log(`  ✓ ${org.acronym || org.name} (id=${row.id})`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 3: LOCATIONS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[3/10] Locations...");

const locations = [
  {
    slug: "ardhi-house-nairobi",
    name: "Ardhi House — Ministry of Lands HQ",
    locationType: "office",
    addressStreet: "Ngong Road",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "ministry-of-lands-kenya",
    offlineDirections: "Located on Ngong Road, Nairobi. Take any matatu heading to Ngong Road from the CBD. Alight at Ardhi House, opposite the Kenya National Archives.",
  },
  {
    slug: "nlc-hq-nairobi",
    name: "National Land Commission Headquarters",
    locationType: "office",
    addressStreet: "1st Ngong Avenue, Community",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "nlc-kenya",
    offlineDirections: "Located at 1st Ngong Avenue, Community area, Nairobi. Near Nairobi Hospital.",
  },
  {
    slug: "lands-registry-mombasa",
    name: "Mombasa Land Registry",
    locationType: "office",
    addressStreet: "Moi Avenue",
    addressCity: "Mombasa",
    addressCounty: "Mombasa",
    orgSlug: "ministry-of-lands-kenya",
    offlineDirections: "Located on Moi Avenue in Mombasa CBD, near the Municipal Council offices.",
  },
  {
    slug: "lands-registry-kisumu",
    name: "Kisumu Land Registry",
    locationType: "office",
    addressStreet: "Oginga Odinga Street",
    addressCity: "Kisumu",
    addressCounty: "Kisumu",
    orgSlug: "ministry-of-lands-kenya",
    offlineDirections: "Located on Oginga Odinga Street in Kisumu town centre.",
  },
  {
    slug: "lands-registry-nakuru",
    name: "Nakuru Land Registry",
    locationType: "office",
    addressStreet: "Kenyatta Avenue",
    addressCity: "Nakuru",
    addressCounty: "Nakuru",
    orgSlug: "ministry-of-lands-kenya",
    offlineDirections: "Located on Kenyatta Avenue in Nakuru town, near the county government offices.",
  },
  {
    slug: "huduma-centre-nairobi-land",
    name: "Huduma Centre Nairobi (Land Services)",
    locationType: "huduma_centre",
    addressStreet: "Teleposta Towers, Kenyatta Avenue",
    addressCity: "Nairobi",
    addressCounty: "Nairobi",
    orgSlug: "ministry-of-lands-kenya",
    offlineDirections: "Huduma Centre is at Teleposta Towers on Kenyatta Avenue, Nairobi CBD. Open Monday to Friday 8am–5pm.",
  },
];

const locationIds = {};
for (const loc of locations) {
  await conn.execute(
    `INSERT INTO ckm_locations
      (slug, jurisdictionCode, name, locationType, addressStreet, addressCity,
       addressCounty, addressCountry, organisationId, offlineDirections,
       verificationStatus, isActive, schemaVersion, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 'Kenya', ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       locationType = VALUES(locationType),
       addressStreet = VALUES(addressStreet),
       addressCity = VALUES(addressCity),
       addressCounty = VALUES(addressCounty),
       organisationId = VALUES(organisationId),
       offlineDirections = VALUES(offlineDirections),
       verificationStatus = 'verified'`,
    [
      loc.slug, loc.name, loc.locationType,
      loc.addressStreet, loc.addressCity, loc.addressCounty,
      orgIds[loc.orgSlug] || null,
      loc.offlineDirections,
      JSON.stringify({ domain: "land" }),
    ]
  );
  const [[row]] = await conn.execute(
    "SELECT id FROM ckm_locations WHERE slug = ?", [loc.slug]
  );
  locationIds[loc.slug] = row.id;
  console.log(`  ✓ ${loc.name} (id=${row.id})`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 4: CONTACTS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[4/10] Contacts...");

const contacts = [
  {
    contactType: "phone",
    value: "0800 723 225",
    label: "Ministry of Lands Toll-Free Helpline",
    isTollFree: 1,
    isEmergency: 0,
    operatingHours: "Monday–Friday 08:00–17:00",
    orgSlug: "ministry-of-lands-kenya",
  },
  {
    contactType: "website",
    value: "https://ardhisasa.go.ke",
    label: "Ardhisasa — National Land Information Management System",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7 online",
    orgSlug: "ministry-of-lands-kenya",
  },
  {
    contactType: "website",
    value: "https://ecitizen.go.ke",
    label: "eCitizen Portal — Land Services",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7 online",
    orgSlug: "ministry-of-lands-kenya",
  },
  {
    contactType: "phone",
    value: "+254 20 271 0902",
    label: "National Land Commission Main Line",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Monday–Friday 08:00–17:00",
    orgSlug: "nlc-kenya",
  },
  {
    contactType: "email",
    value: "info@nlc.go.ke",
    label: "National Land Commission Email",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "Monitored Monday–Friday",
    orgSlug: "nlc-kenya",
  },
  {
    contactType: "website",
    value: "https://www.nlc.go.ke",
    label: "National Land Commission Website",
    isTollFree: 0,
    isEmergency: 0,
    operatingHours: "24/7 online",
    orgSlug: "nlc-kenya",
  },
];

const contactIds = [];
for (const c of contacts) {
  const [result] = await conn.execute(
    `INSERT INTO ckm_contacts
      (jurisdictionCode, contactType, value, label, isTollFree, isEmergency,
       operatingHours, responseStatus, isPreferred, organisationId,
       verificationStatus, isActive, schemaVersion, metadata)
     VALUES ('KE', ?, ?, ?, ?, ?, ?, 'live', 0, ?, 'verified', 1, 1, ?)`,
    [
      c.contactType, c.value, c.label, c.isTollFree, c.isEmergency,
      c.operatingHours,
      orgIds[c.orgSlug] || null,
      JSON.stringify({ domain: "land" }),
    ]
  );
  contactIds.push(result.insertId);
  console.log(`  ✓ ${c.label}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 5: LAWS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[5/10] Laws...");

const laws = [
  {
    slug: "land-registration-act-2012",
    title: "Land Registration Act, 2012",
    citation: "No. 3 of 2012",
    lawType: "act",
    effectiveDate: "2012-05-02",
    summary: "The principal statute governing registration of land titles in Kenya. Establishes the land registry system, defines title deeds, and governs transfers, charges, and easements. Repealed the Registration of Titles Act, Government Lands Act, and Land Titles Act.",
    fullTextUrl: "https://kenyalaw.org/lex/actview.xql?actid=No.%203%20of%202012",
  },
  {
    slug: "land-act-2012",
    title: "Land Act, 2012",
    citation: "No. 6 of 2012",
    lawType: "act",
    effectiveDate: "2012-05-02",
    summary: "Governs the management and administration of land in Kenya. Classifies land as public, community, or private. Defines the rights of landowners, the process for compulsory acquisition, and the role of the National Land Commission.",
    fullTextUrl: "https://kenyalaw.org/lex/actview.xql?actid=No.%206%20of%202012",
  },
  {
    slug: "nlc-act-2012",
    title: "National Land Commission Act, 2012",
    citation: "No. 5 of 2012",
    lawType: "act",
    effectiveDate: "2012-05-02",
    summary: "Establishes the National Land Commission, defines its mandate to manage public land on behalf of national and county governments, investigate historical land injustices, and make recommendations on land policy.",
    fullTextUrl: "https://kenyalaw.org/lex/actview.xql?actid=No.%205%20of%202012",
  },
  {
    slug: "community-land-act-2016",
    title: "Community Land Act, 2016",
    citation: "No. 27 of 2016",
    lawType: "act",
    effectiveDate: "2016-09-21",
    summary: "Provides for the recognition, protection, and registration of community land rights. Establishes community land management committees and the process for converting community land to other categories.",
    fullTextUrl: "https://kenyalaw.org/lex/actview.xql?actid=No.%2027%20of%202016",
  },
  {
    slug: "constitution-kenya-2010-land",
    title: "Constitution of Kenya 2010 — Chapter Five (Land and Environment)",
    citation: "Articles 60–68, Constitution of Kenya 2010",
    lawType: "constitution",
    effectiveDate: "2010-08-27",
    summary: "The constitutional foundation of land law in Kenya. Article 60 establishes principles of land policy. Articles 61–63 classify land as public, community, or private. Article 67 establishes the National Land Commission. Article 68 mandates Parliament to enact land legislation.",
    fullTextUrl: "https://www.constituteproject.org/constitution/Kenya_2010",
  },
];

const lawIds = {};
for (const law of laws) {
  await conn.execute(
    `INSERT INTO ckm_laws
      (slug, jurisdictionCode, title, citation, lawType, effectiveDate, status,
       summary, fullTextUrl, verificationStatus, isActive, schemaVersion, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, 'active', ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary),
       fullTextUrl = VALUES(fullTextUrl),
       verificationStatus = 'verified'`,
    [
      law.slug, law.title, law.citation, law.lawType,
      law.effectiveDate, law.summary, law.fullTextUrl,
      JSON.stringify({ domain: "land" }),
    ]
  );
  const [[row]] = await conn.execute(
    "SELECT id FROM ckm_laws WHERE slug = ?", [law.slug]
  );
  lawIds[law.slug] = row.id;
  console.log(`  ✓ ${law.title}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 6: WORKFLOWS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[6/10] Workflows...");

const workflows = [
  // ─── Workflow 1: Land Title Search ──────────────────────────────────────────
  {
    slug: "ke-land-title-search",
    title: "Land Title Search (Kenya)",
    situation: "I want to verify land ownership before buying land or resolving a dispute",
    purpose: "Search the official land register to confirm who owns a parcel of land, check for encumbrances, cautions, or charges, and obtain an official search certificate.",
    eligibility: "Any person. No restriction on who may conduct a land search.",
    estimatedDays: 3,
    expectedOutputs: JSON.stringify(["Official search certificate", "Ownership confirmation", "Encumbrance status"]),
    citizenRights: "You have the right to access land registry information. An official search certificate is a public document.",
    citizenObligations: "Pay the prescribed search fee. Provide the correct parcel number.",
    warnings: JSON.stringify([
      "Always conduct a search before paying any deposit on land.",
      "A clear search does not guarantee the seller has authority to sell — also verify identity documents.",
      "Fraudulent title deeds exist. Cross-check with the physical register at Ardhi House.",
    ]),
    dos: JSON.stringify([
      "Conduct the search yourself or through a licensed advocate.",
      "Use the Ardhisasa platform for faster online searches.",
      "Request a search certificate dated within 30 days of any transaction.",
    ]),
    donts: JSON.stringify([
      "Do not rely solely on a photocopy of a title deed.",
      "Do not pay any money to land before conducting a search.",
    ]),
    completionCriteria: "You hold an official search certificate from the Land Registry confirming ownership and encumbrance status.",
    officialFeesJson: JSON.stringify([{ label: "Search fee", amount: "500", currency: "KES" }]),
    taxonomyCategorySlug: "land.title-search",
    domainTag: "land",
    steps: [
      {
        title: "Obtain the parcel number",
        description: "Get the LR (Land Reference) number or parcel number from the seller, county records, or a previous title deed. This is required to conduct the search.",
        stepOrder: 1,
        actionType: "submit",
        timeEstimate: "1 day",
        institution: "Seller / County Land Registry",
        requiredDocumentsJson: JSON.stringify(["LR number or parcel number"]),
        feesJson: JSON.stringify([]),
        officialUrl: null,
      },
      {
        title: "Log in to Ardhisasa or visit the Land Registry",
        description: "For online search: log in to ardhisasa.go.ke and navigate to 'Land Search'. For in-person: visit the nearest Land Registry (Ardhi House, Nairobi, or county registry).",
        stepOrder: 2,
        actionType: "online",
        timeEstimate: "30 minutes",
        institution: "Ministry of Lands — Ardhisasa / Land Registry",
        requiredDocumentsJson: JSON.stringify(["National ID or passport", "Parcel number"]),
        feesJson: JSON.stringify([{ label: "Search fee", amount: "500", currency: "KES" }]),
        officialUrl: "https://ardhisasa.go.ke",
      },
      {
        title: "Pay the search fee",
        description: "Pay KES 500 via M-Pesa, bank, or eCitizen. Keep the payment receipt.",
        stepOrder: 3,
        actionType: "pay",
        timeEstimate: "15 minutes",
        institution: "M-Pesa / Bank / eCitizen",
        requiredDocumentsJson: JSON.stringify(["Payment receipt"]),
        feesJson: JSON.stringify([{ label: "Search fee", amount: "500", currency: "KES" }]),
        officialUrl: "https://ecitizen.go.ke",
      },
      {
        title: "Collect the official search certificate",
        description: "Online: download the search certificate from Ardhisasa. In-person: collect from the registry counter, usually within 1–3 working days.",
        stepOrder: 4,
        actionType: "download",
        timeEstimate: "1–3 days",
        institution: "Ministry of Lands — Ardhisasa / Land Registry",
        requiredDocumentsJson: JSON.stringify(["Payment receipt"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://ardhisasa.go.ke",
      },
    ],
  },
  // ─── Workflow 2: Title Deed Application ─────────────────────────────────────
  {
    slug: "ke-title-deed-application",
    title: "Title Deed Application / Replacement (Kenya)",
    situation: "I need a title deed for my land or I have lost my title deed",
    purpose: "Apply for a new title deed for land that has never been registered, or replace a lost, destroyed, or mutilated title deed through the Ministry of Lands.",
    eligibility: "Registered owner of the land parcel or their legal representative.",
    estimatedDays: 90,
    expectedOutputs: JSON.stringify(["New or replacement title deed", "Land Registry entry updated"]),
    citizenRights: "As a registered landowner, you have the right to a title deed as proof of ownership. A lost title deed can be replaced through a formal process.",
    citizenObligations: "Advertise the loss in the Kenya Gazette and a national newspaper before replacement. Pay all prescribed fees.",
    warnings: JSON.stringify([
      "Title deed replacement requires advertising the loss — this takes 60 days minimum.",
      "Fraudsters may offer to expedite title deed processing for a fee. Use only official channels.",
      "Ensure all land rates and land rent are paid before applying — arrears block processing.",
    ]),
    dos: JSON.stringify([
      "Engage a licensed advocate to assist with the process.",
      "Use Ardhisasa for online application where available.",
      "Ensure all rates and rent are cleared before applying.",
    ]),
    donts: JSON.stringify([
      "Do not pay any unofficial fees or 'facilitation' money.",
      "Do not sign any documents you do not understand.",
    ]),
    completionCriteria: "You hold a new title deed registered in your name at the Land Registry.",
    officialFeesJson: JSON.stringify([
      { label: "Application fee", amount: "2000", currency: "KES" },
      { label: "Stamp duty (on first registration)", amount: "Varies", currency: "KES" },
      { label: "Kenya Gazette advertisement (for replacement)", amount: "2500", currency: "KES" },
    ]),
    taxonomyCategorySlug: "land.title-deed",
    domainTag: "land",
    steps: [
      {
        title: "Clear land rates and land rent arrears",
        description: "Obtain a land rates clearance certificate from the county government and a land rent clearance certificate from the Ministry of Lands. Arrears must be paid before the application proceeds.",
        stepOrder: 1,
        actionType: "pay",
        timeEstimate: "1–5 days",
        institution: "County Government / Ministry of Lands",
        requiredDocumentsJson: JSON.stringify(["National ID", "Parcel number", "Previous title deed (if available)"]),
        feesJson: JSON.stringify([{ label: "Land rates arrears (if any)", amount: "Varies", currency: "KES" }]),
        officialUrl: "https://ardhisasa.go.ke",
      },
      {
        title: "Advertise loss in Kenya Gazette (replacement only)",
        description: "If replacing a lost title deed, advertise the loss in the Kenya Gazette and a national newspaper. This is a mandatory legal requirement. Wait 60 days after advertisement.",
        stepOrder: 2,
        actionType: "submit",
        timeEstimate: "60 days",
        institution: "Kenya Gazette / National Newspaper",
        requiredDocumentsJson: JSON.stringify(["Sworn affidavit of loss", "Police abstract (for lost title)"]),
        feesJson: JSON.stringify([{ label: "Kenya Gazette advertisement", amount: "2500", currency: "KES" }]),
        officialUrl: "https://kenyagazette.go.ke",
      },
      {
        title: "Submit application at the Land Registry",
        description: "Submit the title deed application form (Form RL1 or via Ardhisasa) with all supporting documents at Ardhi House or the relevant county land registry.",
        stepOrder: 3,
        actionType: "submit",
        timeEstimate: "1 day",
        institution: "Ministry of Lands — Ardhi House / County Land Registry",
        requiredDocumentsJson: JSON.stringify([
          "Completed application form",
          "National ID or passport",
          "Land rates clearance certificate",
          "Land rent clearance certificate",
          "Gazette notice (for replacement)",
          "Sworn affidavit (for replacement)",
          "Survey plan / mutation form (for new registration)",
        ]),
        feesJson: JSON.stringify([{ label: "Application fee", amount: "2000", currency: "KES" }]),
        officialUrl: "https://ardhisasa.go.ke",
      },
      {
        title: "Pay stamp duty (first registration only)",
        description: "For first-time registration, pay stamp duty to KRA based on the value of the land. This is assessed by the government valuer.",
        stepOrder: 4,
        actionType: "pay",
        timeEstimate: "5–10 days",
        institution: "Kenya Revenue Authority (KRA)",
        requiredDocumentsJson: JSON.stringify(["Valuation report", "Application reference number"]),
        feesJson: JSON.stringify([{ label: "Stamp duty (2–4% of land value)", amount: "Varies", currency: "KES" }]),
        officialUrl: "https://itax.kra.go.ke",
      },
      {
        title: "Collect the title deed",
        description: "After processing (typically 30–90 days), collect the title deed from the Land Registry. You will be notified via SMS or can track on Ardhisasa.",
        stepOrder: 5,
        actionType: "attend",
        timeEstimate: "30–90 days processing",
        institution: "Ministry of Lands — Land Registry",
        requiredDocumentsJson: JSON.stringify(["National ID", "Application receipt"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://ardhisasa.go.ke",
      },
    ],
  },
  // ─── Workflow 3: NLC Complaint ───────────────────────────────────────────────
  {
    slug: "ke-nlc-land-complaint",
    title: "NLC Land Complaint (Kenya)",
    situation: "I want to report a land injustice, illegal allocation, or misuse of public land to the National Land Commission",
    purpose: "File a formal complaint with the National Land Commission about historical land injustice, illegal allocation of public land, or violations of land rights.",
    eligibility: "Any individual, community, or organisation with a land grievance. Communities may file collective complaints.",
    estimatedDays: 180,
    expectedOutputs: JSON.stringify(["Complaint reference number", "NLC investigation report", "Recommendation or remedy"]),
    citizenRights: "Every person has the right to file a complaint with the NLC. The NLC must acknowledge receipt and investigate within a reasonable time.",
    citizenObligations: "Provide accurate information. Cooperate with the NLC investigation process.",
    warnings: JSON.stringify([
      "NLC investigations can take 6–24 months. Be patient.",
      "The NLC makes recommendations — enforcement may require court action.",
      "Do not pay any person claiming to facilitate your NLC complaint.",
    ]),
    dos: JSON.stringify([
      "Document your evidence thoroughly (photos, witnesses, documents).",
      "File in writing — oral complaints are not formally recorded.",
      "Follow up regularly with your complaint reference number.",
    ]),
    donts: JSON.stringify([
      "Do not pay unofficial fees.",
      "Do not destroy or alter any evidence.",
    ]),
    completionCriteria: "You have received an NLC investigation report or recommendation addressing your complaint.",
    officialFeesJson: JSON.stringify([{ label: "Filing fee", amount: "0", currency: "KES", note: "Free" }]),
    taxonomyCategorySlug: "land.nlc-complaint",
    domainTag: "land",
    steps: [
      {
        title: "Gather evidence and documentation",
        description: "Collect all relevant documents: title deeds, sale agreements, correspondence, photos, witness statements, and any government notices. The stronger your evidence, the more effective the complaint.",
        stepOrder: 1,
        actionType: "submit",
        timeEstimate: "1–7 days",
        institution: "Self / Legal Aid",
        requiredDocumentsJson: JSON.stringify(["Title deed or ownership evidence", "Photos of the land", "Witness statements", "Any relevant correspondence"]),
        feesJson: JSON.stringify([]),
        officialUrl: null,
      },
      {
        title: "Complete the NLC complaint form",
        description: "Download the complaint form from the NLC website (www.nlc.go.ke) or collect it from the NLC offices. Complete all sections clearly.",
        stepOrder: 2,
        actionType: "download",
        timeEstimate: "1 day",
        institution: "National Land Commission",
        requiredDocumentsJson: JSON.stringify(["Completed NLC complaint form"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.nlc.go.ke",
      },
      {
        title: "Submit the complaint to the NLC",
        description: "Submit the completed form and supporting documents at the NLC headquarters (1st Ngong Avenue, Nairobi) or any NLC regional office. You may also email to info@nlc.go.ke.",
        stepOrder: 3,
        actionType: "submit",
        timeEstimate: "1 day",
        institution: "National Land Commission",
        requiredDocumentsJson: JSON.stringify(["Completed complaint form", "All supporting evidence", "National ID copy"]),
        feesJson: JSON.stringify([{ label: "Filing fee", amount: "0", currency: "KES", note: "Free" }]),
        officialUrl: "https://www.nlc.go.ke",
      },
      {
        title: "Receive complaint reference and await investigation",
        description: "The NLC will issue a complaint reference number. An investigator will be assigned. You may be called for a hearing. The investigation typically takes 6–24 months.",
        stepOrder: 4,
        actionType: "wait",
        timeEstimate: "6–24 months",
        institution: "National Land Commission",
        requiredDocumentsJson: JSON.stringify(["Complaint reference number"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.nlc.go.ke",
      },
    ],
  },
  // ─── Workflow 4: Eviction Defence ────────────────────────────────────────────
  {
    slug: "ke-eviction-defence",
    title: "Eviction Defence — Know Your Rights (Kenya)",
    situation: "I am being threatened with eviction or have been forcibly evicted from my home or land",
    purpose: "Understand your legal rights against eviction in Kenya, the steps to challenge an unlawful eviction, and how to access emergency legal aid.",
    eligibility: "Any person facing eviction from residential or agricultural land in Kenya.",
    estimatedDays: 30,
    expectedOutputs: JSON.stringify(["Understanding of legal rights", "Court injunction (if applicable)", "Access to legal aid"]),
    citizenRights: "Under the Constitution of Kenya 2010 (Article 40), every person has the right to property. Forced eviction without due process, adequate notice, and compensation is unconstitutional. You have the right to go to court to stop an unlawful eviction.",
    citizenObligations: "Respond to any formal legal notices. Attend court hearings if summoned.",
    warnings: JSON.stringify([
      "Act immediately — courts can issue emergency injunctions to stop evictions.",
      "Do not resist eviction with violence — this can lead to arrest.",
      "Landlord evictions require a court order. A landlord cannot physically remove you without one.",
      "Government evictions require adequate notice, consultation, and compensation.",
    ]),
    dos: JSON.stringify([
      "Seek legal aid immediately from the Legal Aid Centre of East Africa or Kituo cha Sheria.",
      "Document everything: take photos, collect witness names, keep all notices.",
      "Apply for an emergency court injunction to halt the eviction.",
      "Report any violence to the police and obtain an OB number.",
    ]),
    donts: JSON.stringify([
      "Do not ignore any legal notices — respond within the stated deadline.",
      "Do not pay any unofficial fees to avoid eviction.",
      "Do not destroy any property or documents.",
    ]),
    completionCriteria: "You have obtained legal advice, filed for an injunction if applicable, and understand your rights and options.",
    officialFeesJson: JSON.stringify([
      { label: "Court filing fee (injunction)", amount: "1000–5000", currency: "KES" },
      { label: "Legal aid (if eligible)", amount: "0", currency: "KES", note: "Free from Legal Aid" },
    ]),
    taxonomyCategorySlug: "land.eviction",
    domainTag: "land",
    steps: [
      {
        title: "Understand the type of eviction",
        description: "Determine whether this is a landlord eviction (requires court order and notice), government eviction (requires consultation, notice, and compensation), or illegal forced eviction. The response differs for each.",
        stepOrder: 1,
        actionType: "submit",
        timeEstimate: "Immediate",
        institution: "Self / Legal Aid",
        requiredDocumentsJson: JSON.stringify(["Any eviction notice received", "Tenancy agreement or ownership documents"]),
        feesJson: JSON.stringify([]),
        officialUrl: null,
      },
      {
        title: "Seek emergency legal aid",
        description: "Contact Kituo cha Sheria (0800 720 134, free), Legal Aid Centre of East Africa, or the nearest Law Society of Kenya chapter. Legal aid is free for those who cannot afford a lawyer.",
        stepOrder: 2,
        actionType: "call",
        timeEstimate: "Same day",
        institution: "Kituo cha Sheria / Legal Aid Centre of East Africa",
        requiredDocumentsJson: JSON.stringify(["National ID", "Eviction notice", "Any tenancy or ownership documents"]),
        feesJson: JSON.stringify([{ label: "Legal aid", amount: "0", currency: "KES", note: "Free" }]),
        officialUrl: "https://kituochasheria.or.ke",
      },
      {
        title: "File for an emergency court injunction",
        description: "Through your advocate, file an urgent application for a temporary injunction at the Environment and Land Court (ELC) or the nearest magistrate's court. The court can issue an order halting the eviction within hours.",
        stepOrder: 3,
        actionType: "submit",
        timeEstimate: "1–3 days",
        institution: "Environment and Land Court / Magistrate's Court",
        requiredDocumentsJson: JSON.stringify(["Affidavit sworn by you", "Eviction notice", "Ownership or tenancy documents", "Photos of the property"]),
        feesJson: JSON.stringify([{ label: "Court filing fee", amount: "1000–5000", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Report any violence or illegal acts to the police",
        description: "If you have been subjected to violence, threats, or destruction of property, report to the nearest police station and obtain an OB (Occurrence Book) number. This creates an official record.",
        stepOrder: 4,
        actionType: "attend",
        timeEstimate: "Same day",
        institution: "Kenya Police Service",
        requiredDocumentsJson: JSON.stringify(["National ID", "Evidence of violence or damage (photos)"]),
        feesJson: JSON.stringify([]),
        officialUrl: null,
      },
      {
        title: "File a complaint with the NLC (for government evictions)",
        description: "If the eviction is by a government body and you believe it is unlawful, file a complaint with the National Land Commission. The NLC can investigate and make recommendations.",
        stepOrder: 5,
        actionType: "submit",
        timeEstimate: "1 day",
        institution: "National Land Commission",
        requiredDocumentsJson: JSON.stringify(["Written complaint", "Supporting evidence"]),
        feesJson: JSON.stringify([{ label: "Filing fee", amount: "0", currency: "KES", note: "Free" }]),
        officialUrl: "https://www.nlc.go.ke",
      },
    ],
  },
  // ─── Workflow 5: Land Rates Payment ─────────────────────────────────────────
  {
    slug: "ke-land-rates-payment",
    title: "Land Rates Payment (Kenya)",
    situation: "I need to pay my annual land rates to the county government",
    purpose: "Pay annual land rates to the county government to maintain compliance and avoid penalties. Land rates are a statutory obligation for all landowners.",
    eligibility: "All landowners in Kenya. Rates are assessed by the county government based on the value of the land.",
    estimatedDays: 1,
    expectedOutputs: JSON.stringify(["Land rates clearance certificate", "Payment receipt"]),
    citizenRights: "You have the right to receive a rates demand notice from the county government. You have the right to dispute an incorrect assessment.",
    citizenObligations: "Pay land rates annually by 31 March each year. Failure to pay attracts penalties and can result in the county government auctioning the land.",
    warnings: JSON.stringify([
      "Unpaid land rates can result in the county government placing a caution on your title deed.",
      "Always obtain a clearance certificate after payment — this is required for any land transaction.",
      "Rates vary by county — check with your county government for the current rate.",
    ]),
    dos: JSON.stringify([
      "Pay before 31 March each year to avoid penalties.",
      "Keep all payment receipts.",
      "Request a clearance certificate after payment.",
    ]),
    donts: JSON.stringify([
      "Do not pay to any unofficial agent — pay directly to the county government.",
    ]),
    completionCriteria: "You hold a land rates clearance certificate from the county government.",
    officialFeesJson: JSON.stringify([{ label: "Land rates (varies by county and land value)", amount: "Varies", currency: "KES" }]),
    taxonomyCategorySlug: "land.land-rates",
    domainTag: "land",
    steps: [
      {
        title: "Obtain your rates demand notice",
        description: "Contact your county government's land rates department to obtain the current rates demand notice for your parcel. You can also check online via the county portal or eCitizen.",
        stepOrder: 1,
        actionType: "online",
        timeEstimate: "1 day",
        institution: "County Government Land Rates Department",
        requiredDocumentsJson: JSON.stringify(["Parcel number / LR number", "National ID"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://ecitizen.go.ke",
      },
      {
        title: "Pay the land rates",
        description: "Pay via M-Pesa (county paybill), bank, or the county government cashier. Keep the payment receipt.",
        stepOrder: 2,
        actionType: "pay",
        timeEstimate: "30 minutes",
        institution: "County Government",
        requiredDocumentsJson: JSON.stringify(["Rates demand notice"]),
        feesJson: JSON.stringify([{ label: "Land rates", amount: "Varies", currency: "KES" }]),
        officialUrl: "https://ecitizen.go.ke",
      },
      {
        title: "Collect the land rates clearance certificate",
        description: "After payment, request a land rates clearance certificate from the county government. This is required for any land transaction (sale, transfer, mortgage).",
        stepOrder: 3,
        actionType: "attend",
        timeEstimate: "1–3 days",
        institution: "County Government Land Rates Department",
        requiredDocumentsJson: JSON.stringify(["Payment receipt", "National ID"]),
        feesJson: JSON.stringify([]),
        officialUrl: null,
      },
    ],
  },
  // ─── Workflow 6: Land Succession / Inheritance ───────────────────────────────
  {
    slug: "ke-land-succession",
    title: "Land Succession & Inheritance (Kenya)",
    situation: "A family member has died and I need to transfer their land to the rightful heirs",
    purpose: "Transfer land ownership from a deceased person to their legal heirs through the succession and probate process in Kenya.",
    eligibility: "Legal heirs of a deceased landowner (spouse, children, dependants). Administered through the High Court or Magistrate's Court (Succession Act).",
    estimatedDays: 365,
    expectedOutputs: JSON.stringify(["Grant of probate or letters of administration", "Land transferred to heirs", "New title deed in heir's name"]),
    citizenRights: "Every heir has the right to inherit land under the Law of Succession Act. Widows and daughters have equal inheritance rights under Kenyan law.",
    citizenObligations: "File for succession within 6 months of death. Pay all outstanding land rates and rent before transfer.",
    warnings: JSON.stringify([
      "Succession can take 1–3 years. Start early.",
      "All heirs must consent to the distribution — disputes can significantly delay the process.",
      "Widows have equal inheritance rights — no customary practice can override this.",
      "Engage a licensed advocate — the process involves court filings.",
    ]),
    dos: JSON.stringify([
      "Obtain the death certificate immediately after death.",
      "Engage a licensed advocate experienced in succession matters.",
      "Ensure all heirs are identified and agree on distribution.",
    ]),
    donts: JSON.stringify([
      "Do not sell or transfer land before succession is complete — this is illegal.",
      "Do not ignore any court summons.",
    ]),
    completionCriteria: "The land has been transferred to the heirs and new title deeds issued in their names.",
    officialFeesJson: JSON.stringify([
      { label: "Court filing fee", amount: "1000–5000", currency: "KES" },
      { label: "Advocate fees", amount: "Varies", currency: "KES" },
      { label: "Stamp duty on transfer", amount: "Varies", currency: "KES" },
    ]),
    taxonomyCategorySlug: "land.succession",
    domainTag: "land",
    steps: [
      {
        title: "Obtain the death certificate",
        description: "Obtain the official death certificate from the Registrar of Deaths at the nearest Huduma Centre or sub-county office. This is the foundational document for succession.",
        stepOrder: 1,
        actionType: "attend",
        timeEstimate: "1–7 days",
        institution: "Registrar of Deaths — Huduma Centre",
        requiredDocumentsJson: JSON.stringify(["Burial permit", "National ID of deceased", "Witnesses"]),
        feesJson: JSON.stringify([{ label: "Death certificate fee", amount: "50", currency: "KES" }]),
        officialUrl: "https://ecitizen.go.ke",
      },
      {
        title: "File for grant of probate or letters of administration",
        description: "File a succession cause at the High Court (for estates above KES 100,000) or Magistrate's Court. An advocate prepares the petition, affidavit, and supporting documents.",
        stepOrder: 2,
        actionType: "submit",
        timeEstimate: "30–90 days",
        institution: "High Court / Magistrate's Court",
        requiredDocumentsJson: JSON.stringify(["Death certificate", "Will (if any)", "List of heirs", "List of assets (including land)", "National IDs of all heirs"]),
        feesJson: JSON.stringify([{ label: "Court filing fee", amount: "1000–5000", currency: "KES" }]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Obtain the grant of probate or letters of administration",
        description: "After the court is satisfied, it issues a grant of probate (if there is a will) or letters of administration (if there is no will). This grants legal authority to administer the estate.",
        stepOrder: 3,
        actionType: "wait",
        timeEstimate: "6–18 months",
        institution: "High Court / Magistrate's Court",
        requiredDocumentsJson: JSON.stringify(["Court reference number"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://www.judiciary.go.ke",
      },
      {
        title: "Transfer the land at the Land Registry",
        description: "With the grant of probate or letters of administration, apply at the Land Registry to transfer the title deed to the heirs. Pay stamp duty on the transfer.",
        stepOrder: 4,
        actionType: "submit",
        timeEstimate: "30–60 days",
        institution: "Ministry of Lands — Land Registry",
        requiredDocumentsJson: JSON.stringify(["Grant of probate or letters of administration", "Original title deed", "Land rates clearance certificate", "Land rent clearance certificate", "National IDs of all heirs"]),
        feesJson: JSON.stringify([{ label: "Stamp duty on transfer", amount: "Varies", currency: "KES" }]),
        officialUrl: "https://ardhisasa.go.ke",
      },
      {
        title: "Collect new title deed(s) in heirs' names",
        description: "After processing, collect the new title deed(s) from the Land Registry. Each heir who received a share will have a title deed in their name.",
        stepOrder: 5,
        actionType: "attend",
        timeEstimate: "30–90 days",
        institution: "Ministry of Lands — Land Registry",
        requiredDocumentsJson: JSON.stringify(["National ID", "Application receipt"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://ardhisasa.go.ke",
      },
    ],
  },
  // ─── Workflow 7: Land Subdivision / Mutation ─────────────────────────────────
  {
    slug: "ke-land-mutation",
    title: "Land Subdivision & Mutation (Kenya)",
    situation: "I want to subdivide my land into smaller parcels",
    purpose: "Subdivide a land parcel into two or more smaller parcels through the official mutation process, resulting in new title deeds for each sub-parcel.",
    eligibility: "Registered owner of the land. The land must meet minimum plot size requirements set by the county government.",
    estimatedDays: 120,
    expectedOutputs: JSON.stringify(["Approved mutation form", "New title deeds for each sub-parcel"]),
    citizenRights: "You have the right to subdivide your land subject to planning regulations and minimum plot size requirements.",
    citizenObligations: "Comply with county government planning regulations. Pay all prescribed fees.",
    warnings: JSON.stringify([
      "Minimum plot sizes vary by county and zone — check before starting.",
      "Subdivision requires county government approval — not all land can be subdivided.",
      "Engage a licensed surveyor — only licensed surveyors can prepare mutation forms.",
    ]),
    dos: JSON.stringify([
      "Engage a licensed land surveyor.",
      "Check county government zoning regulations before starting.",
      "Ensure all rates and rent are cleared.",
    ]),
    donts: JSON.stringify([
      "Do not sell subdivided portions before the mutation is approved and new titles issued.",
    ]),
    completionCriteria: "New title deeds have been issued for each sub-parcel.",
    officialFeesJson: JSON.stringify([
      { label: "Survey fees", amount: "Varies", currency: "KES" },
      { label: "County approval fee", amount: "Varies", currency: "KES" },
      { label: "Land Registry processing fee", amount: "2000", currency: "KES" },
    ]),
    taxonomyCategorySlug: "land.mutation",
    domainTag: "land",
    steps: [
      {
        title: "Engage a licensed land surveyor",
        description: "Hire a licensed surveyor registered with the Institution of Surveyors of Kenya (ISK). The surveyor will prepare the mutation form and conduct the physical survey.",
        stepOrder: 1,
        actionType: "attend",
        timeEstimate: "1–5 days",
        institution: "Licensed Land Surveyor (ISK member)",
        requiredDocumentsJson: JSON.stringify(["Title deed", "National ID"]),
        feesJson: JSON.stringify([{ label: "Surveyor fees", amount: "Varies", currency: "KES" }]),
        officialUrl: "https://www.isk.or.ke",
      },
      {
        title: "Obtain county government approval",
        description: "Submit the proposed subdivision plan to the county government's physical planning department for approval. The plan must comply with zoning regulations and minimum plot sizes.",
        stepOrder: 2,
        actionType: "submit",
        timeEstimate: "30–60 days",
        institution: "County Government — Physical Planning Department",
        requiredDocumentsJson: JSON.stringify(["Proposed subdivision plan", "Title deed", "National ID", "Land rates clearance certificate"]),
        feesJson: JSON.stringify([{ label: "County approval fee", amount: "Varies", currency: "KES" }]),
        officialUrl: null,
      },
      {
        title: "Submit mutation form to the Land Registry",
        description: "Submit the approved mutation form and supporting documents to the Land Registry (Ardhi House or county registry) for processing.",
        stepOrder: 3,
        actionType: "submit",
        timeEstimate: "30–60 days",
        institution: "Ministry of Lands — Land Registry",
        requiredDocumentsJson: JSON.stringify(["Approved mutation form", "County approval letter", "Original title deed", "Land rates clearance certificate", "Land rent clearance certificate"]),
        feesJson: JSON.stringify([{ label: "Land Registry processing fee", amount: "2000", currency: "KES" }]),
        officialUrl: "https://ardhisasa.go.ke",
      },
      {
        title: "Collect new title deeds",
        description: "After processing, collect the new title deeds for each sub-parcel from the Land Registry.",
        stepOrder: 4,
        actionType: "attend",
        timeEstimate: "30–90 days",
        institution: "Ministry of Lands — Land Registry",
        requiredDocumentsJson: JSON.stringify(["National ID", "Application receipt"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://ardhisasa.go.ke",
      },
    ],
  },
  // ─── Workflow 8: Land Caution / Restriction ──────────────────────────────────
  {
    slug: "ke-land-caution",
    title: "Registering a Land Caution (Kenya)",
    situation: "I want to protect my land from being sold or transferred without my knowledge",
    purpose: "Register a caution on a land title to prevent any dealings (sale, transfer, mortgage) without the cautioner's consent. Used to protect interests in land during disputes.",
    eligibility: "Any person with a claim or interest in land. Commonly used by spouses, beneficiaries, or parties in a land dispute.",
    estimatedDays: 14,
    expectedOutputs: JSON.stringify(["Caution registered on the title deed", "Confirmation from Land Registry"]),
    citizenRights: "Any person with an interest in land has the right to register a caution to protect that interest.",
    citizenObligations: "A caution must be based on a genuine claim. Frivolous cautions can be removed by court order and may attract liability.",
    warnings: JSON.stringify([
      "A caution does not give you ownership — it only prevents dealings without your consent.",
      "The registered owner can apply to court to have a frivolous caution removed.",
      "Cautions must be renewed or they may lapse.",
    ]),
    dos: JSON.stringify([
      "Register a caution immediately if you have a genuine interest in land.",
      "Keep a copy of the caution registration receipt.",
    ]),
    donts: JSON.stringify([
      "Do not register a caution frivolously — this can result in legal liability.",
    ]),
    completionCriteria: "The caution is registered on the title deed and confirmed by the Land Registry.",
    officialFeesJson: JSON.stringify([{ label: "Caution registration fee", amount: "500", currency: "KES" }]),
    taxonomyCategorySlug: "land.title-deed",
    domainTag: "land",
    steps: [
      {
        title: "Prepare the caution application",
        description: "Complete the caution application form (Form RL19 or via Ardhisasa). State the nature of your interest in the land and the grounds for the caution.",
        stepOrder: 1,
        actionType: "submit",
        timeEstimate: "1 day",
        institution: "Self / Advocate",
        requiredDocumentsJson: JSON.stringify(["Completed caution form", "National ID", "Evidence of interest in the land (sale agreement, court order, etc.)"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://ardhisasa.go.ke",
      },
      {
        title: "Submit the caution at the Land Registry",
        description: "Submit the caution application at Ardhi House or the relevant county land registry. Pay the caution registration fee.",
        stepOrder: 2,
        actionType: "submit",
        timeEstimate: "1 day",
        institution: "Ministry of Lands — Land Registry",
        requiredDocumentsJson: JSON.stringify(["Completed caution form", "National ID", "Supporting evidence"]),
        feesJson: JSON.stringify([{ label: "Caution registration fee", amount: "500", currency: "KES" }]),
        officialUrl: "https://ardhisasa.go.ke",
      },
      {
        title: "Receive confirmation of caution registration",
        description: "The Land Registry will confirm the caution has been registered on the title. The caution will appear on any subsequent land search.",
        stepOrder: 3,
        actionType: "wait",
        timeEstimate: "3–14 days",
        institution: "Ministry of Lands — Land Registry",
        requiredDocumentsJson: JSON.stringify(["Application receipt"]),
        feesJson: JSON.stringify([]),
        officialUrl: "https://ardhisasa.go.ke",
      },
    ],
  },
];

const workflowIds = {};
const workflowSlugs = [];

for (const wf of workflows) {
  await conn.execute(
    `INSERT INTO ckm_workflows
      (slug, jurisdictionCode, title, situation, purpose, eligibility,
       estimatedDays, expectedOutputs, citizenRights, citizenObligations,
       warnings, dos, donts, completionCriteria, officialFeesJson,
       taxonomyCategorySlug, domainTag, verificationStatus, isActive,
       schemaVersion, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
             'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       situation = VALUES(situation),
       purpose = VALUES(purpose),
       verificationStatus = 'verified'`,
    [
      wf.slug, wf.title, wf.situation, wf.purpose, wf.eligibility,
      wf.estimatedDays, wf.expectedOutputs, wf.citizenRights,
      wf.citizenObligations, wf.warnings, wf.dos, wf.donts,
      wf.completionCriteria, wf.officialFeesJson,
      wf.taxonomyCategorySlug, wf.domainTag,
      JSON.stringify({ domain: "land", kp: "02" }),
    ]
  );
  const [[row]] = await conn.execute(
    "SELECT id FROM ckm_workflows WHERE slug = ?", [wf.slug]
  );
  workflowIds[wf.slug] = row.id;
  workflowSlugs.push(wf.slug);
  console.log(`  ✓ Workflow: ${wf.title} (id=${row.id})`);

  // Insert steps
  for (const step of wf.steps) {
    await conn.execute(
      `INSERT IGNORE INTO ckm_workflow_steps
        (workflowId, title, description, stepOrder, isMandatory, actionType,
         timeEstimate, institution, requiredDocumentsJson, feesJson,
         officialUrl, provenanceSource, lastVerifiedAt)
       VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 'Ministry of Lands / NLC / KRA — official sources', NOW())`,
      [
        workflowIds[wf.slug],
        step.title, step.description, step.stepOrder, step.actionType,
        step.timeEstimate, step.institution,
        step.requiredDocumentsJson, step.feesJson, step.officialUrl,
      ]
    );
  }
  console.log(`    ✓ ${wf.steps.length} steps inserted`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 7: SERVICES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[7/10] Services...");

const services = [
  { slug: "ke-svc-land-title-search", name: "Land Title Search Service", workflowSlug: "ke-land-title-search", orgSlug: "ministry-of-lands-kenya" },
  { slug: "ke-svc-title-deed-application", name: "Title Deed Application / Replacement", workflowSlug: "ke-title-deed-application", orgSlug: "ministry-of-lands-kenya" },
  { slug: "ke-svc-nlc-complaint", name: "NLC Land Complaint Service", workflowSlug: "ke-nlc-land-complaint", orgSlug: "nlc-kenya" },
  { slug: "ke-svc-eviction-defence", name: "Eviction Defence Guidance", workflowSlug: "ke-eviction-defence", orgSlug: "nlc-kenya" },
  { slug: "ke-svc-land-rates-payment", name: "Land Rates Payment", workflowSlug: "ke-land-rates-payment", orgSlug: "ministry-of-lands-kenya" },
  { slug: "ke-svc-land-succession", name: "Land Succession & Inheritance", workflowSlug: "ke-land-succession", orgSlug: "ministry-of-lands-kenya" },
  { slug: "ke-svc-land-mutation", name: "Land Subdivision & Mutation", workflowSlug: "ke-land-mutation", orgSlug: "ministry-of-lands-kenya" },
  { slug: "ke-svc-land-caution", name: "Land Caution Registration", workflowSlug: "ke-land-caution", orgSlug: "ministry-of-lands-kenya" },
];

for (const svc of services) {
  await conn.execute(
    `INSERT INTO ckm_services
      (slug, jurisdictionCode, name, description, serviceType, availability,
       organisationId, workflowId, verificationStatus, isActive, schemaVersion, metadata)
     VALUES (?, 'KE', ?, ?, 'administrative', 'available', ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       organisationId = VALUES(organisationId),
       workflowId = VALUES(workflowId),
       verificationStatus = 'verified'`,
    [
      svc.slug, svc.name,
      `Official service for: ${svc.name}`,
      orgIds[svc.orgSlug] || null,
      workflowIds[svc.workflowSlug] || null,
      JSON.stringify({ domain: "land", kp: "02" }),
    ]
  );
  console.log(`  ✓ ${svc.name}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 8: LIFE EVENTS
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[8/10] Life events...");

const landWorkflowIds = Object.values(workflowIds);

const lifeEvents = [
  {
    slug: "ke-life-buying-land",
    name: "Buying Land or Property",
    description: "You are planning to buy land or property in Kenya. Conduct a title search, verify ownership, and understand the transfer process.",
    urgency: "within_90_days",
    icon: "home",
    relatedWorkflowIds: [workflowIds["ke-land-title-search"], workflowIds["ke-title-deed-application"]],
  },
  {
    slug: "ke-life-facing-eviction",
    name: "Facing Eviction",
    description: "You are being threatened with or have been subjected to eviction from your home or land. Know your rights and act immediately.",
    urgency: "immediate",
    icon: "shield",
    relatedWorkflowIds: [workflowIds["ke-eviction-defence"], workflowIds["ke-nlc-land-complaint"]],
  },
  {
    slug: "ke-life-inheriting-land",
    name: "Inheriting Land After a Death",
    description: "A family member has died and you need to transfer their land to the rightful heirs through the succession process.",
    urgency: "within_90_days",
    icon: "users",
    relatedWorkflowIds: [workflowIds["ke-land-succession"], workflowIds["ke-land-title-search"]],
  },
  {
    slug: "ke-life-land-dispute",
    name: "Land Dispute or Injustice",
    description: "You are involved in a land dispute, have been illegally dispossessed, or want to report a land injustice to the National Land Commission.",
    urgency: "within_30_days",
    icon: "alert-triangle",
    relatedWorkflowIds: [workflowIds["ke-nlc-land-complaint"], workflowIds["ke-eviction-defence"], workflowIds["ke-land-caution"]],
  },
];

for (const le of lifeEvents) {
  await conn.execute(
    `INSERT INTO ckm_life_events
      (slug, jurisdictionCode, name, description, urgency, icon,
       relatedWorkflowIds, isActive, schemaVersion, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       description = VALUES(description),
       urgency = VALUES(urgency),
       relatedWorkflowIds = VALUES(relatedWorkflowIds)`,
    [
      le.slug, le.name, le.description, le.urgency, le.icon,
      JSON.stringify(le.relatedWorkflowIds.filter(Boolean)),
      JSON.stringify({ domain: "land", kp: "02" }),
    ]
  );
  console.log(`  ✓ ${le.name}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 9: KNOWLEDGE ARTICLES
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[9/10] Knowledge articles...");

const articles = [
  {
    slug: "ke-article-land-title-search-guide",
    title: "How to Conduct a Land Title Search in Kenya",
    summary: "A complete guide to verifying land ownership before buying land in Kenya. Covers Ardhisasa, in-person registry searches, and what to look for in a search certificate.",
    body: `Before buying any land in Kenya, conducting a land title search is the single most important step you can take to protect yourself from fraud. This guide explains how to do it correctly.

**What is a land title search?**
A land title search is an official inquiry at the Land Registry to confirm who owns a parcel of land, whether the title is genuine, and whether there are any encumbrances (mortgages, charges, cautions, or restrictions) on the land.

**Why it matters**
Land fraud is common in Kenya. Fraudsters present fake title deeds, sell land they do not own, or sell land that is already mortgaged. An official search certificate, obtained directly from the Land Registry, is the only reliable way to verify ownership.

**How to conduct a search**
1. Obtain the LR (Land Reference) number from the seller.
2. Log in to Ardhisasa (ardhisasa.go.ke) for an online search, or visit the nearest Land Registry in person.
3. Pay the search fee of KES 500.
4. Download or collect the official search certificate.

**What to look for in the search certificate**
- The registered owner's name must match the seller's identity documents.
- There should be no cautions, charges, or restrictions unless the seller has explained them.
- The parcel description must match the physical land.

**Important warning**
Always conduct the search yourself or through your own advocate — never rely on a search certificate provided by the seller. Fraudsters have been known to present doctored search certificates.`,
    plainLanguageVersion: "Before buying land in Kenya, always search the Land Registry to check who really owns it. Pay KES 500 at Ardhisasa (ardhisasa.go.ke) or visit the Land Registry. Get the official search certificate yourself — never trust one from the seller.",
    relatedLawIds: [lawIds["land-registration-act-2012"]],
    relatedWorkflowIds: [workflowIds["ke-land-title-search"]],
    relatedOrganisationIds: [orgIds["ministry-of-lands-kenya"]],
  },
  {
    slug: "ke-article-eviction-rights-guide",
    title: "Your Rights Against Eviction in Kenya",
    summary: "A plain-language guide to eviction rights in Kenya. Covers landlord evictions, government evictions, and emergency legal aid options.",
    body: `Eviction is one of the most distressing experiences a person can face. In Kenya, the law provides strong protections against unlawful eviction. This guide explains your rights and what to do if you are threatened with eviction.

**Constitutional protection**
Article 40 of the Constitution of Kenya 2010 guarantees every person the right to property. Forced eviction without due process is unconstitutional.

**Landlord evictions**
A landlord cannot evict you without a court order. The process requires:
1. A valid notice to vacate (typically 30 days for residential tenancies).
2. A court order from the Magistrate's Court or Environment and Land Court.
3. Physical eviction can only be carried out by a court-appointed bailiff.

If a landlord attempts to evict you without a court order — by changing locks, removing your belongings, or threatening you — this is illegal. Report it to the police and seek legal aid immediately.

**Government evictions**
Government evictions (e.g., for road construction or public projects) require:
1. Adequate notice (usually 3 months minimum).
2. Genuine consultation with affected persons.
3. Fair and prompt compensation.

**Emergency legal aid**
- Kituo cha Sheria: 0800 720 134 (free)
- Legal Aid Centre of East Africa: 0800 720 134
- Law Society of Kenya: 020 271 3552

**What to do immediately**
1. Do not leave your home voluntarily unless you have received proper notice and compensation.
2. Document everything: take photos, collect witness names, keep all notices.
3. Call Kituo cha Sheria immediately for free legal advice.
4. Apply for an emergency court injunction to halt the eviction.`,
    plainLanguageVersion: "In Kenya, a landlord cannot evict you without a court order. The government must give you notice, consult you, and pay compensation. If you are being evicted illegally, call Kituo cha Sheria free on 0800 720 134 and apply for a court order to stop the eviction.",
    relatedLawIds: [lawIds["land-act-2012"], lawIds["constitution-kenya-2010-land"]],
    relatedWorkflowIds: [workflowIds["ke-eviction-defence"], workflowIds["ke-nlc-land-complaint"]],
    relatedOrganisationIds: [orgIds["nlc-kenya"]],
  },
  {
    slug: "ke-article-nlc-complaint-guide",
    title: "How to File a Land Complaint with the National Land Commission (NLC)",
    summary: "A step-by-step guide to filing a land injustice complaint with the NLC. Covers what the NLC can and cannot do, the process, and what to expect.",
    body: `The National Land Commission (NLC) is an independent constitutional body established to protect land rights in Kenya. If you have suffered a land injustice, you can file a complaint with the NLC for free.

**What the NLC can do**
- Investigate historical land injustices.
- Investigate illegal allocation of public land.
- Make recommendations for redress.
- Monitor land use and land policy compliance.

**What the NLC cannot do**
- The NLC makes recommendations — it cannot enforce them directly. Enforcement may require court action.
- The NLC cannot resolve private land disputes between individuals (these go to the Environment and Land Court).

**How to file a complaint**
1. Gather all evidence: title deeds, photos, witness statements, correspondence.
2. Download the complaint form from www.nlc.go.ke or collect it from the NLC offices.
3. Submit the completed form and evidence at NLC headquarters (1st Ngong Avenue, Nairobi) or by email to info@nlc.go.ke.
4. Receive your complaint reference number.
5. Cooperate with the NLC investigation.

**What to expect**
NLC investigations typically take 6–24 months. Be patient and follow up regularly using your reference number.

**Filing is free**
There is no fee to file a complaint with the NLC.`,
    plainLanguageVersion: "The NLC investigates land injustices for free. Download the complaint form from www.nlc.go.ke, fill it in, and submit it with your evidence. You will receive a reference number. Investigations take 6–24 months.",
    relatedLawIds: [lawIds["nlc-act-2012"], lawIds["land-act-2012"]],
    relatedWorkflowIds: [workflowIds["ke-nlc-land-complaint"]],
    relatedOrganisationIds: [orgIds["nlc-kenya"]],
  },
  {
    slug: "ke-article-land-succession-guide",
    title: "Land Succession and Inheritance in Kenya — A Complete Guide",
    summary: "How to transfer land from a deceased person to their heirs in Kenya. Covers the succession process, widows' rights, and common pitfalls.",
    body: `When a landowner dies in Kenya, their land does not automatically transfer to their family. A formal succession process is required. This guide explains how it works.

**The legal framework**
Land succession in Kenya is governed by the Law of Succession Act (Cap. 160). The process involves the courts and the Land Registry.

**Equal rights for widows and daughters**
Under Kenyan law, widows and daughters have equal inheritance rights. No customary practice can override this. If you are a widow or daughter being denied your inheritance rights, seek legal aid immediately.

**The succession process**
1. Obtain the death certificate from the Registrar of Deaths.
2. File a succession cause at the High Court (for estates above KES 100,000) or Magistrate's Court.
3. The court issues a grant of probate (if there is a will) or letters of administration (if there is no will).
4. Use the grant to transfer the land at the Land Registry.
5. Collect new title deeds in the heirs' names.

**How long does it take?**
The full process typically takes 1–3 years. Start early — the longer you wait, the more complicated it becomes.

**Common pitfalls**
- Selling land before succession is complete is illegal.
- All heirs must agree on the distribution — disputes can delay the process significantly.
- Land rates and rent must be cleared before transfer.

**Getting help**
Engage a licensed advocate experienced in succession matters. Legal aid is available from Kituo cha Sheria (0800 720 134, free) for those who cannot afford a lawyer.`,
    plainLanguageVersion: "When a landowner dies, you must go to court to transfer the land to the heirs. Get the death certificate, file at court, wait for the grant, then transfer the title at the Land Registry. The process takes 1–3 years. Widows and daughters have equal rights. Call Kituo cha Sheria free on 0800 720 134 for help.",
    relatedLawIds: [lawIds["land-registration-act-2012"], lawIds["land-act-2012"]],
    relatedWorkflowIds: [workflowIds["ke-land-succession"]],
    relatedOrganisationIds: [orgIds["ministry-of-lands-kenya"]],
  },
  {
    slug: "ke-article-land-fraud-prevention",
    title: "How to Avoid Land Fraud in Kenya",
    summary: "A practical guide to protecting yourself from land fraud in Kenya. Covers common fraud schemes, red flags, and protective measures.",
    body: `Land fraud is a serious problem in Kenya. Fraudsters use sophisticated methods to deceive buyers, sellers, and landowners. This guide explains the most common schemes and how to protect yourself.

**Common land fraud schemes**
1. **Fake title deeds**: Fraudsters present forged title deeds. Always verify at the Land Registry.
2. **Double selling**: Selling the same land to multiple buyers. A title search reveals if the land has been sold.
3. **Impersonation**: Fraudsters impersonate the registered owner. Verify identity documents carefully.
4. **Caution fraud**: Registering a fraudulent caution to extort money. Check for cautions in your search.
5. **Agent fraud**: Fake land agents who collect deposits and disappear.

**How to protect yourself**
1. Always conduct a land title search before paying any money.
2. Verify the seller's identity against the title deed — names must match exactly.
3. Use a licensed advocate for all land transactions.
4. Never pay cash — use bank transfers with clear references.
5. Register a caution on your land if you are not in residence.
6. Report any suspicious activity to the Land Fraud Unit at Ardhi House.

**Red flags**
- Seller is in a hurry and offers a below-market price.
- Seller refuses to allow a land search.
- Seller asks for cash payment only.
- Title deed has corrections, erasures, or looks unusual.
- Seller cannot produce a land rates clearance certificate.

**Reporting land fraud**
Report to the Land Fraud Unit at Ardhi House, Nairobi, or to the Directorate of Criminal Investigations (DCI).`,
    plainLanguageVersion: "Land fraud is common in Kenya. Always search the title before paying anything. Use a lawyer. Never pay cash. If the seller is rushing you or the price is too good, walk away. Report fraud to the Land Fraud Unit at Ardhi House.",
    relatedLawIds: [lawIds["land-registration-act-2012"]],
    relatedWorkflowIds: [workflowIds["ke-land-title-search"], workflowIds["ke-land-caution"]],
    relatedOrganisationIds: [orgIds["ministry-of-lands-kenya"]],
  },
];

for (const article of articles) {
  await conn.execute(
    `INSERT INTO ckm_knowledge_articles
      (slug, jurisdictionCode, title, summary, body, plainLanguageVersion,
       relatedLawIds, relatedWorkflowIds, relatedOrganisationIds,
       verificationStatus, isActive, schemaVersion, metadata)
     VALUES (?, 'KE', ?, ?, ?, ?, ?, ?, ?, 'verified', 1, 1, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       summary = VALUES(summary),
       body = VALUES(body),
       verificationStatus = 'verified'`,
    [
      article.slug, article.title, article.summary, article.body,
      article.plainLanguageVersion,
      JSON.stringify(article.relatedLawIds.filter(Boolean)),
      JSON.stringify(article.relatedWorkflowIds.filter(Boolean)),
      JSON.stringify(article.relatedOrganisationIds.filter(Boolean)),
      JSON.stringify({ domain: "land", kp: "02" }),
    ]
  );
  console.log(`  ✓ ${article.title}`);
}

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION 10: OFFLINE PACK
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n[10/10] Offline pack...");

const expiresAt = new Date();
expiresAt.setFullYear(expiresAt.getFullYear() + 1);

await conn.execute(
  `INSERT INTO ckm_offline_packs
    (version, jurisdictionCode, sizeKb, includedWorkflowIds, includedContactIds,
     includedEmergencyIds, expiresAt, isActive, schemaVersion, metadata)
   VALUES (?, 'KE', ?, ?, ?, ?, ?, 1, 1, ?)`,
  [
    "kp02.0.0",
    3072,
    JSON.stringify(landWorkflowIds),
    JSON.stringify(contactIds),
    JSON.stringify([]),
    expiresAt,
    JSON.stringify({
      label: "Land & Housing Offline Pack",
      domain: "land",
      packSlug: "ke-land-offline-pack",
      description: "Offline knowledge pack for Land & Housing domain. Includes all land workflows, contacts, and emergency guidance.",
      workflows: workflowSlugs,
      organisations: ["ministry-of-lands-kenya", "nlc-kenya"],
      kp: "02",
    }),
  ]
);
console.log("  ✓ ke-land-offline-pack created (version kp02.0.0)");

// ═══════════════════════════════════════════════════════════════════════════════
// SUMMARY
// ═══════════════════════════════════════════════════════════════════════════════
console.log("\n" + "═".repeat(60));
console.log("✅ Knowledge Population 02 — Land & Housing seed complete");
console.log("═".repeat(60));
console.log(`  Taxonomy categories : ${taxonomyCategories.length}`);
console.log(`  Organisations       : ${organisations.length}`);
console.log(`  Locations           : ${locations.length}`);
console.log(`  Contacts            : ${contacts.length}`);
console.log(`  Laws                : ${laws.length}`);
console.log(`  Workflows           : ${workflows.length}`);
console.log(`  Workflow steps      : ${workflows.reduce((n, w) => n + w.steps.length, 0)}`);
console.log(`  Services            : ${services.length}`);
console.log(`  Life events         : ${lifeEvents.length}`);
console.log(`  Knowledge articles  : ${articles.length}`);
console.log(`  Offline packs       : 1`);
console.log("═".repeat(60));
console.log("\nNext: Knowledge Population 03 — Education & Skills");
console.log("  Reference: scripts/seed-kp02-land-housing.mjs");
console.log("  Seed file: scripts/seed-kp03-education-skills.mjs");

await conn.end();
