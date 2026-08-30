import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Canonical Organization Architecture -- Stage 2: CKM orphan resolution.
//
// For every ckm_organisations row with organizationId IS NULL, resolve it to
// a real canonical organization:
//   Tier 1 (certain)  -- exact normalized-name match against organization_names.
//   Tier 2 (high conf)-- "core name" similarity >= 0.65 after stripping
//                        common institutional boilerplate (Embassy of/High
//                        Commission of/Ministry of/State Department for/
//                        Office of the/in Nairobi/in Kenya/the Republic of/
//                        etc.) -- this residual-comparison approach was
//                        calibrated against real false positives found in
//                        this exact dataset (raw trigram similarity on full
//                        names wrongly matched "High Commission of Malawi"
//                        to "Embassy of India" at 0.62 purely from shared
//                        boilerplate; stripping the boilerplate first and
//                        comparing only the residual country/entity name
//                        fixed every verified case).
//   Review queue       -- core similarity 0.4-0.65: plausible but not
//                        certain, never silently guessed.
//   Create new          -- core similarity < 0.4 or no candidate: no
//                        credible existing canonical organization, so a new
//                        one is created and this ckm row becomes its first
//                        (and initially only) profile.
//
// If a Tier 1/2 match's target organization already has a DIFFERENT
// ckm_organisations row linked (migration 0029's per-table unique index),
// auto-linking would violate that constraint and likely indicates a real
// internal ckm_organisations duplicate -- routed to review instead of
// guessing which one is correct.

// Safety guard found necessary by dry-run inspection: raw/core name
// similarity alone let through real false positives where the institutional
// TYPE differs even though most of the string overlaps -- "National Police
// Service Commission" (an oversight commission) scored 0.69 against
// "National Police Service" (the operational force itself, a different real
// organization); "State Department for Roads" scored 1.0 against "Ministry
// of Roads" (a department is a sub-unit of a ministry, not automatically
// the same canonical organization). If a strong institutional-type keyword
// appears in exactly one of the two names (not both, not neither), the
// match is downgraded to review regardless of similarity score.
const TYPE_KEYWORDS = ["commission", "authority", "ministry", "department", "corporation", "agency", "board", "council", "committee", "institute", "university", "hospital"];
function typeKeywordMismatch(a: string, b: string): boolean {
  const la = a.toLowerCase(), lb = b.toLowerCase();
  for (const kw of TYPE_KEYWORDS) {
    const inA = la.includes(kw), inB = lb.includes(kw);
    if (inA !== inB) return true;
  }
  return false;
}

function coreExpr(colExpr: string) {
  const strip = (inner: string) => `
    regexp_replace(${inner},
      '^(the[[:space:]]+|federal[[:space:]]+republic[[:space:]]+of[[:space:]]+|islamic[[:space:]]+republic[[:space:]]+of[[:space:]]+|kingdom[[:space:]]+of[[:space:]]+|republic[[:space:]]+of[[:space:]]+|state[[:space:]]+of[[:space:]]+)', '', 'i')`;
  let inner = colExpr;
  inner = `regexp_replace(${inner}, '^(high commission of|embassy of|ministry of|state department for|office of the)[[:space:]]+', '', 'i')`;
  inner = `regexp_replace(${inner}, '[[:space:]]+(in nairobi|in kenya)$', '', 'i')`;
  inner = strip(inner);
  inner = strip(inner);
  return `trim(${inner})`;
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const orphansResult = await db.execute(sql`
    SELECT id, name, acronym, website, "registrationNumber", "orgType"
    FROM ckm_organisations WHERE "organizationId" IS NULL ORDER BY id;
  `);
  const orphans = (orphansResult.rows ?? orphansResult) as Array<{
    id: number; name: string; acronym: string | null; website: string | null;
    registrationNumber: string | null; orgType: string;
  }>;
  console.log(`Resolving ${orphans.length} orphaned ckm_organisations rows...`);

  let tier1 = 0, tier2 = 0, review = 0, created = 0, skippedConflict = 0;

  for (const orphan of orphans) {
    const escapedName = orphan.name.replace(/'/g, "''");
    const nameCore = coreExpr(`lower(immutable_unaccent('${escapedName}'))`);

    const candidatesResult = await db.execute(sql.raw(`
      SELECT n."organizationId" AS org_id, n."nameText" AS name_text,
        (n."normalizedName" = lower(immutable_unaccent('${escapedName}'))) AS exact_match,
        similarity(${coreExpr(`n."normalizedName"`)}, ${nameCore}) AS core_sim
      FROM organization_names n
      ORDER BY core_sim DESC
      LIMIT 5;
    `));
    const candidates = (candidatesResult.rows ?? candidatesResult) as Array<{
      org_id: number; name_text: string; exact_match: boolean; core_sim: number;
    }>;
    const best = candidates[0];

    let decision: "tier1" | "tier2" | "review" | "create";
    if (best?.exact_match) decision = "tier1";
    else if (best && Number(best.core_sim) >= 0.65) decision = "tier2";
    else if (best && Number(best.core_sim) >= 0.4) decision = "review";
    else decision = "create";

    if ((decision === "tier1" || decision === "tier2") && best && typeKeywordMismatch(orphan.name, best.name_text)) {
      decision = "review";
    }

    if (decision === "tier1" || decision === "tier2") {
      const conflictResult = await db.execute(sql`
        SELECT id FROM ckm_organisations WHERE "organizationId" = ${best.org_id} LIMIT 1;
      `);
      const hasConflict = ((conflictResult.rows ?? conflictResult) as any[]).length > 0;
      if (hasConflict) {
        await db.execute(sql`
          INSERT INTO organization_dedup_review ("subjectTable", "subjectId", "candidateOrganizationIds", "reason", "confidenceScore")
          VALUES ('ckm_organisations', ${orphan.id}, ${JSON.stringify([best.org_id])}::json,
            ${`Matched organization ${best.org_id} (via "${best.name_text}", ${decision}, score ${best.core_sim}) already has a different ckm_organisations row linked -- likely an internal ckm_organisations duplicate, not a simple orphan link.`},
            ${Number(best.core_sim)});
        `);
        skippedConflict++;
        continue;
      }
      await db.execute(sql`
        UPDATE ckm_organisations SET "organizationId" = ${best.org_id}, "updatedAt" = now() WHERE id = ${orphan.id};
      `);
      await db.execute(sql`
        UPDATE organizations SET "orgType" = ${orphan.orgType}, "updatedAt" = now()
        WHERE id = ${best.org_id} AND "orgType" = 'business';
      `);
      if (decision === "tier1") tier1++; else tier2++;
    } else if (decision === "review") {
      await db.execute(sql`
        INSERT INTO organization_dedup_review ("subjectTable", "subjectId", "candidateOrganizationIds", "reason", "confidenceScore")
        VALUES ('ckm_organisations', ${orphan.id}, ${JSON.stringify(candidates.slice(0, 3).map(c => c.org_id))}::json,
          ${`Best candidate organization ${best!.org_id} (via "${best!.name_text}") scored ${best!.core_sim} core-similarity against "${orphan.name}" -- plausible but below the 0.65 auto-link threshold.`},
          ${Number(best!.core_sim)});
      `);
      review++;
    } else {
      const newOrgResult = await db.execute(sql`
        INSERT INTO organizations ("canonicalName", "orgType", "verificationStatus")
        VALUES (${orphan.name}, ${orphan.orgType}, 'unverified')
        RETURNING id;
      `);
      const newOrgId = (newOrgResult.rows ?? newOrgResult)[0].id;
      await db.execute(sql`
        UPDATE ckm_organisations SET "organizationId" = ${newOrgId}, "updatedAt" = now() WHERE id = ${orphan.id};
      `);
      await db.execute(sql`
        INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
        VALUES (${newOrgId}, ${orphan.name}, 'legal', true);
      `);
      if (orphan.acronym) {
        await db.execute(sql`
          INSERT INTO organization_names ("organizationId", "nameText", "nameType", "isPrimary")
          VALUES (${newOrgId}, ${orphan.acronym}, 'acronym', false);
        `);
      }
      created++;
    }
  }

  console.log(`Done — Tier1 (exact): ${tier1}, Tier2 (core>=0.65): ${tier2}, Review queue: ${review}, Conflicts->review: ${skippedConflict}, New orgs created: ${created}`);

  const remaining = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_organisations WHERE "organizationId" IS NULL;`);
  console.log("Remaining orphans (should be 0):", (remaining.rows ?? remaining)[0]);

  const reviewCount = await db.execute(sql`SELECT count(*)::int AS n FROM organization_dedup_review WHERE status = 'pending';`);
  console.log("Pending review queue entries:", (reviewCount.rows ?? reviewCount)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
