import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Canonical Organization Architecture -- backfill organization_relationships.
//
// Confirmed live: ckm_organisations.parentOrganisationId (0 populated) and
// organizations.globalParentOrganizationId (0 populated) have zero real data
// anywhere -- there is nothing to backfill from those two columns, and
// nothing is fabricated here to make the table look populated. The one real
// source is business_profiles.relationships (JSON), which has exactly one
// non-null row (id=1, "Haki Navigator Platform") naming 3 real partner
// organizations by name -- resolved to canonical organizationIds via
// organization_names.
const RELATIONSHIP_TYPE_MAP: Record<string, string> = {
  "partners with": "partners_with",
  "collaborates with": "affiliated_with",
  "integrates with": "affiliated_with",
};

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const rows = await db.execute(sql`
    SELECT "organizationId", relationships FROM business_profiles
    WHERE relationships IS NOT NULL AND relationships::text != 'null';
  `);
  const profiles = (rows.rows ?? rows) as Array<{ organizationId: number; relationships: Array<{ targetOrgName: string; relationshipType: string; notes?: string }> }>;

  let inserted = 0, unresolved = 0;
  for (const p of profiles) {
    for (const rel of p.relationships) {
      const targetResult = await db.execute(sql`
        SELECT o.id FROM organization_names n JOIN organizations o ON o.id = n."organizationId"
        WHERE n."normalizedName" = lower(immutable_unaccent(${rel.targetOrgName})) AND o.status = 'active'
        LIMIT 1;
      `);
      const target = (targetResult.rows ?? targetResult)[0] as { id: number } | undefined;
      if (!target) {
        console.log(`UNRESOLVED target org name: "${rel.targetOrgName}" (from organization ${p.organizationId})`);
        unresolved++;
        continue;
      }
      const relationshipType = RELATIONSHIP_TYPE_MAP[rel.relationshipType.toLowerCase()] ?? "affiliated_with";
      await db.execute(sql`
        INSERT INTO organization_relationships ("fromOrganizationId", "toOrganizationId", "relationshipType", "notes", "sourceId")
        VALUES (${p.organizationId}, ${target.id}, ${relationshipType}, ${rel.notes ?? null}, null)
        ON CONFLICT ("fromOrganizationId", "toOrganizationId", "relationshipType") DO NOTHING;
      `);
      inserted++;
    }
  }
  console.log(`Done -- ${inserted} relationships inserted, ${unresolved} target names unresolved (left unrecorded rather than guessed).`);

  const total = await db.execute(sql`SELECT count(*)::int AS n FROM organization_relationships;`);
  console.log("organization_relationships total:", (total.rows ?? total)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
