import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Frontend orchestration directive: institution type ("Ministry", "State
// Corporation", "Regulatory Authority") must be its own independent
// dimension, never folded into a sector category label. Seeds a controlled
// vocabulary from the real, already-existing free-text values on all three
// profile tables (deduplicated/normalized -- e.g. ckm_organisations.orgType
// had an inconsistent "Private Technology Institution" value alongside
// snake_case ones), plus a few real Kenya-government-specific types
// (Ministry/State Department/Constitutional Commission/etc.) derived from
// each ckm_organisations row's actual taxonomy branch, which is a cleaner
// signal than its own generic orgType='government' field.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const VOCAB: Array<{ code: string; label: string }> = [
    // From business_profiles.institutionType (real, already-clean values)
    { code: "state_corporation", label: "State Corporation" },
    { code: "regulatory_authority", label: "Regulatory Authority" },
    { code: "county_government", label: "County Government" },
    { code: "embassy", label: "Embassy / Diplomatic Mission" },
    { code: "ministry", label: "Ministry" },
    { code: "insurance_company", label: "Insurance Company" },
    { code: "capital_markets_entity", label: "Capital Markets Entity" },
    { code: "ngo", label: "NGO / Civil Society Organization" },
    { code: "public_hospital", label: "Public Hospital" },
    // From ckm_organisations.orgType + real taxonomy branches
    { code: "state_department", label: "State Department" },
    { code: "constitutional_commission", label: "Constitutional Commission / Independent Office" },
    { code: "judicial_institution", label: "Judicial Institution" },
    { code: "legislative_body", label: "Legislative Body" },
    { code: "utility", label: "Public Utility" },
    { code: "police_service", label: "Police / Security Service" },
    { code: "professional_body", label: "Professional Body" },
    { code: "huduma_centre", label: "Huduma Centre" },
    { code: "private_technology_institution", label: "Private Technology Institution" },
    // From institutions.institutionType
    { code: "multinational", label: "Multinational Corporation" },
    { code: "private_company", label: "Private Company" },
    { code: "subsidiary", label: "Subsidiary" },
    { code: "industry_association", label: "Industry Association" },
    { code: "research_institution", label: "Research Institution" },
  ];

  for (let i = 0; i < VOCAB.length; i++) {
    await db.execute(sql`
      INSERT INTO organization_institution_types (code, label, "sortOrder")
      VALUES (${VOCAB[i]!.code}, ${VOCAB[i]!.label}, ${i})
      ON CONFLICT (code) DO NOTHING;
    `);
  }
  console.log(`Seeded ${VOCAB.length} institution type vocabulary entries.`);

  async function link(organizationId: number, code: string) {
    const typeRow = await db.execute(sql`SELECT id FROM organization_institution_types WHERE code = ${code} LIMIT 1;`);
    const typeId = ((typeRow.rows ?? typeRow)[0] as { id: number } | undefined)?.id;
    if (!typeId) return;
    await db.execute(sql`
      INSERT INTO organization_institution_type_links ("organizationId", "institutionTypeId", "classifiedBy")
      VALUES (${organizationId}, ${typeId}, 'system')
      ON CONFLICT ("organizationId", "institutionTypeId") DO NOTHING;
    `);
  }

  // 1. business_profiles.institutionType -> direct mapping (already-real values)
  const BP_MAP: Record<string, string> = {
    "State Corporation": "state_corporation", "Regulatory Authority": "regulatory_authority",
    "County Government": "county_government", "Embassy": "embassy", "Ministry": "ministry",
    "Insurance": "insurance_company", "Capital Markets": "capital_markets_entity",
    "NGO": "ngo", "Public Hospital": "public_hospital",
  };
  let bpLinked = 0;
  for (const [text, code] of Object.entries(BP_MAP)) {
    const rows = await db.execute(sql`
      SELECT "organizationId" FROM business_profiles WHERE "institutionType" = ${text} AND "organizationId" IS NOT NULL;
    `);
    for (const r of (rows.rows ?? rows) as any[]) { await link(r.organizationId, code); bpLinked++; }
  }
  console.log("business_profiles.institutionType links:", bpLinked);

  // 2. ckm_organisations -- derive from real taxonomy branch (more accurate
  // than the generic orgType field for government bodies).
  const CKM_TAXONOMY_MAP: Array<{ slugPrefix: string; code: string }> = [
    { slugPrefix: "government-national-ministries", code: "ministry" },
    { slugPrefix: "government-constitutional-commissions", code: "constitutional_commission" },
    { slugPrefix: "government-judiciary", code: "judicial_institution" },
    { slugPrefix: "government-state-corporations", code: "state_corporation" },
    { slugPrefix: "government-legislature", code: "legislative_body" },
    { slugPrefix: "county-government", code: "county_government" },
  ];
  let ckmLinked = 0;
  for (const m of CKM_TAXONOMY_MAP) {
    const rows = await db.execute(sql.raw(`
      WITH RECURSIVE d AS (
        SELECT id, slug FROM organization_sector_taxonomy WHERE slug = '${m.slugPrefix}'
        UNION ALL
        SELECT t.id, t.slug FROM organization_sector_taxonomy t JOIN d ON t."parentSlug" = d.slug
      )
      SELECT c."organizationId" FROM ckm_organisations c
      WHERE c."sectorTaxonomyId" IN (SELECT id FROM d) AND c."organizationId" IS NOT NULL;
    `));
    for (const r of (rows.rows ?? rows) as any[]) { await link(r.organizationId, m.code); ckmLinked++; }
  }
  // orgType-based fallbacks for the rest (diplomatic/utility/police/etc.)
  const CKM_ORGTYPE_MAP: Record<string, string> = {
    diplomatic: "embassy", utility: "utility", police: "police_service",
    ngo: "ngo", professional: "professional_body", huduma: "huduma_centre",
    "Private Technology Institution": "private_technology_institution",
  };
  for (const [text, code] of Object.entries(CKM_ORGTYPE_MAP)) {
    const rows = await db.execute(sql`
      SELECT "organizationId" FROM ckm_organisations WHERE "orgType" = ${text} AND "organizationId" IS NOT NULL;
    `);
    for (const r of (rows.rows ?? rows) as any[]) { await link(r.organizationId, code); ckmLinked++; }
  }
  console.log("ckm_organisations institution-type links:", ckmLinked);

  // 3. institutions.institutionType -> direct mapping
  const INST_MAP: Record<string, string> = {
    multinational: "multinational", government_agency: "state_corporation",
    private_company: "private_company", subsidiary: "subsidiary",
    ngo: "ngo", industry_association: "industry_association", research_institution: "research_institution",
  };
  let instLinked = 0;
  for (const [text, code] of Object.entries(INST_MAP)) {
    const rows = await db.execute(sql`
      SELECT "organizationId" FROM institutions WHERE "institutionType" = ${text} AND "organizationId" IS NOT NULL;
    `);
    for (const r of (rows.rows ?? rows) as any[]) { await link(r.organizationId, code); instLinked++; }
  }
  console.log("institutions.institutionType links:", instLinked);

  const total = await db.execute(sql`SELECT count(*)::int AS n FROM organization_institution_type_links;`);
  console.log("Total institution-type links:", (total.rows ?? total)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
