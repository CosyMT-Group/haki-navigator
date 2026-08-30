/**
 * Classifies existing real organizations (business_profiles, ckm_organisations,
 * institutions) against the new canonical Sector -> Industry -> Sub-industry
 * -> Specialization taxonomy, setting sectorTaxonomyId.
 *
 * Production category/subcategory data turned out to be far more fragmented
 * than seed-file sampling suggested (many one-off, ungoverned strings like
 * "Atmospheric Water Generation" or "Water Automation & SCADA" -- not a
 * controlled vocabulary). Per the plan's explicit instruction, this does NOT
 * guess a deep classification for ambiguous long-tail strings -- it matches
 * confidently at the Sector level via a curated lookup of known category
 * strings, and leaves anything else as an exception for manual review rather
 * than force-classifying it. Never overwrites an existing sectorTaxonomyId.
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { businessProfiles, ckmOrganisations, institutions, organizationSectorTaxonomy } from "../drizzle/schema";
import { eq, isNull, and } from "drizzle-orm";

// Known business_profiles.category strings -> new taxonomy Sector slug.
// Curated from live distinct values; anything not listed here is a genuine
// long-tail/one-off string left as an exception, not guessed.
const CATEGORY_TO_SECTOR: Record<string, string> = {
  "Government": "government-public-administration",
  "Government-owned businesses": "government-public-administration",
  "Government — Water Regulation": "government-public-administration",
  "Finance": "finance",
  "Healthcare": "healthcare",
  "Education": "education",
  "Agriculture": "agriculture",
  "Construction": "construction-real-estate",
  "Real Estate": "construction-real-estate",
  "Technology": "technology-ict",
  "Manufacturing": "manufacturing",
  "Legal": "legal-professional-services",
  "Legal & Governance": "legal-professional-services",
  "Retail": "retail-wholesale",
  "Transport": "transport-logistics",
  "Hospitality": "tourism-hospitality",
  "NGOs": "ngos-civil-society",
  "Civil Society": "ngos-civil-society",
  "Mining": "mining-natural-resources",
  "Environment": "environment-climate",
  "Water & Waste Management": "water-sanitation",
};

// ckm_organisations: small enough (~15 rows) to map explicitly by name/orgType.
const CKM_NAME_TO_TAXONOMY: Record<string, string> = {
  "Business Registration Service": "government-ministries-trade-industry",
  "Kenya Revenue Authority": "government-ministries-finance-treasury-revenue",
  "National Transport and Safety Authority": "government-ministries-transport",
  "The Judiciary of Kenya": "government-judiciary",
  "Directorate of Immigration Services": "government-ministries-interior",
  "Ministry of Lands & Physical Planning": "government-ministries-lands",
  "National Environment Management Authority": "government-ministries-environment",
  "Public Procurement Regulatory Authority": "government-state-corporations-regulatory",
  "Ethics and Anti-Corruption Commission": "government-commission-ethics-anti-corruption",
  "Huduma Kenya Secretariat": "government-ministries-interior",
  "National Police Service": "government-ministries-interior",
  "Ministry of Health & Social Health Authority": "government-ministries-health",
  "Central Bank of Kenya": "regulatory-financial-sector",
  "Haki Navigator Secretariat": "ngos-development",
  "Haki Navigator Technologies Ltd": "technology-software",
  "eCitizen": "technology-software",
  "National Registration Bureau": "government-ministries-interior",
  "Department of Immigration Services": "government-ministries-interior",
  "National Hospital Insurance Fund": "healthcare-financing-sha",
  "Huduma Kenya": "government-ministries-interior",
  "Kenya Police Service": "government-ministries-interior",
  "Lands Registry": "government-ministries-lands",
  "Law Society of Kenya": "associations-professional-bodies",
  "Ministry of Lands and Physical Planning": "government-ministries-lands",
  "National Land Commission": "government-ministries-lands",
  "Kenya Power & Lighting Company": "energy-transmission-distribution",
  "Kenya National Highways Authority": "government-state-corporations-service-delivery",
  "Communications Authority of Kenya": "regulatory-utilities-infrastructure",
  "National Housing Corporation": "government-state-corporations-service-delivery",
  "Kenya Pipeline Company": "energy-petroleum-supply",
  "Posta Kenya": "telecom-postal-courier",
  "Ministry of Roads and Transport": "government-ministries-transport",
};

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sectorSlugToId = new Map<string, number>();
  async function resolveId(slug: string): Promise<number | null> {
    if (sectorSlugToId.has(slug)) return sectorSlugToId.get(slug)!;
    const [row] = await db.select({ id: organizationSectorTaxonomy.id })
      .from(organizationSectorTaxonomy)
      .where(eq(organizationSectorTaxonomy.slug, slug)).limit(1);
    if (!row) return null;
    sectorSlugToId.set(slug, row.id);
    return row.id;
  }

  // business_profiles
  const bizRows = await db.select({ id: businessProfiles.id, name: businessProfiles.name, category: businessProfiles.category, sectorTaxonomyId: businessProfiles.sectorTaxonomyId })
    .from(businessProfiles).where(isNull(businessProfiles.sectorTaxonomyId));
  let bizClassified = 0;
  const bizExceptionCategories = new Map<string, number>();
  for (const row of bizRows) {
    const sectorSlug = row.category ? CATEGORY_TO_SECTOR[row.category] : undefined;
    if (!sectorSlug) {
      bizExceptionCategories.set(row.category ?? "(none)", (bizExceptionCategories.get(row.category ?? "(none)") ?? 0) + 1);
      continue;
    }
    const id = await resolveId(sectorSlug);
    if (!id) {
      bizExceptionCategories.set(`${row.category} (taxonomy slug ${sectorSlug} not found)`, (bizExceptionCategories.get(row.category!) ?? 0) + 1);
      continue;
    }
    await db.update(businessProfiles).set({ sectorTaxonomyId: id }).where(and(eq(businessProfiles.id, row.id), isNull(businessProfiles.sectorTaxonomyId)));
    bizClassified++;
  }

  // ckm_organisations
  const ckmRows = await db.select({ id: ckmOrganisations.id, name: ckmOrganisations.name, sectorTaxonomyId: ckmOrganisations.sectorTaxonomyId })
    .from(ckmOrganisations).where(isNull(ckmOrganisations.sectorTaxonomyId));
  let ckmClassified = 0;
  const ckmExceptions: string[] = [];
  for (const row of ckmRows) {
    const slug = CKM_NAME_TO_TAXONOMY[row.name];
    if (!slug) { ckmExceptions.push(row.name); continue; }
    const id = await resolveId(slug);
    if (!id) { ckmExceptions.push(`${row.name} (taxonomy slug ${slug} not found)`); continue; }
    await db.update(ckmOrganisations).set({ sectorTaxonomyId: id }).where(and(eq(ckmOrganisations.id, row.id), isNull(ckmOrganisations.sectorTaxonomyId)));
    ckmClassified++;
  }

  // institutions: map by institutionType (small, coarse but real).
  const INSTITUTION_TYPE_TO_SECTOR: Record<string, string> = {
    government_agency: "government-state-corporations",
    ngo: "ngos-development",
    research_institution: "research-public-institutes",
    industry_association: "associations-trade-industry",
  };
  const instRows = await db.select({ id: institutions.id, name: institutions.name, institutionType: institutions.institutionType, sectorTaxonomyId: institutions.sectorTaxonomyId })
    .from(institutions).where(isNull(institutions.sectorTaxonomyId));
  let instClassified = 0;
  const instExceptions: string[] = [];
  for (const row of instRows) {
    const slug = INSTITUTION_TYPE_TO_SECTOR[row.institutionType];
    // "multinational", "private_company", "subsidiary" are legal/ownership
    // form, not a sector -- genuinely ambiguous without per-org research,
    // left as exceptions rather than guessed.
    if (!slug) { instExceptions.push(`${row.name} (institutionType: ${row.institutionType})`); continue; }
    const id = await resolveId(slug);
    if (!id) { instExceptions.push(`${row.name} (taxonomy slug ${slug} not found)`); continue; }
    await db.update(institutions).set({ sectorTaxonomyId: id }).where(and(eq(institutions.id, row.id), isNull(institutions.sectorTaxonomyId)));
    instClassified++;
  }

  console.log(`\n=== Classification results ===`);
  console.log(`business_profiles: ${bizClassified} / ${bizRows.length} classified`);
  console.log(`ckm_organisations: ${ckmClassified} / ${ckmRows.length} classified`);
  console.log(`institutions:      ${instClassified} / ${instRows.length} classified`);
  console.log(`\n--- business_profiles exceptions (category string -> count, not force-classified) ---`);
  const sortedExceptions = [...bizExceptionCategories.entries()].sort((a, b) => b[1] - a[1]);
  console.log(`${sortedExceptions.length} distinct exception category strings, top 20:`);
  console.log(JSON.stringify(sortedExceptions.slice(0, 20), null, 1));
  console.log(`\n--- ckm_organisations exceptions ---`);
  console.log(JSON.stringify(ckmExceptions, null, 1));
  console.log(`\n--- institutions exceptions (institutionType is ownership form, not sector) ---`);
  console.log(JSON.stringify(instExceptions, null, 1));

  process.exit(0);
}

main().catch((err) => { console.error("FAILED:", err); process.exit(1); });
