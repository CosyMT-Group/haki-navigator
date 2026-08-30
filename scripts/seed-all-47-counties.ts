import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Fixes a real, serious gap the taxonomy audit found: jurisdiction_
// administrative_levels had only 3 of Kenya's 47 counties (Nairobi,
// Mombasa, Kisumu), causing 96% of the 814 organization_locations rows
// with a real county link to incorrectly cluster on Nairobi (the only
// county most name-matches could ever resolve to). Official order and
// codes (KE-001..KE-047) per the First Schedule to the Constitution of
// Kenya (2010) -- same list already researched and used for this session's
// real government-structure seed (server/seeds/governmentStructure.ts).
const COUNTIES = [
  "Mombasa", "Kwale", "Kilifi", "Tana River", "Lamu", "Taita-Taveta", "Garissa", "Wajir",
  "Mandera", "Marsabit", "Isiolo", "Meru", "Tharaka-Nithi", "Embu", "Kitui", "Machakos",
  "Makueni", "Nyandarua", "Nyeri", "Kirinyaga", "Murang'a", "Kiambu", "Turkana", "West Pokot",
  "Samburu", "Trans Nzoia", "Uasin Gishu", "Elgeyo-Marakwet", "Nandi", "Baringo", "Laikipia",
  "Nakuru", "Narok", "Kajiado", "Kericho", "Bomet", "Kakamega", "Vihiga", "Bungoma", "Busia",
  "Siaya", "Kisumu", "Homa Bay", "Migori", "Kisii", "Nyamira", "Nairobi",
];

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  const jurisdiction = await db.execute(sql`SELECT id FROM jurisdictions WHERE "isoCode" = 'KE' LIMIT 1;`);
  const jurisdictionId = ((jurisdiction.rows ?? jurisdiction)[0] as { id: number } | undefined)?.id;
  if (!jurisdictionId) throw new Error("Kenya jurisdiction row not found");

  let inserted = 0;
  for (let i = 0; i < COUNTIES.length; i++) {
    const code = `KE-${String(i + 1).padStart(3, "0")}`;
    const name = `${COUNTIES[i]} County`;
    const result = await db.execute(sql`
      INSERT INTO jurisdiction_administrative_levels ("jurisdictionId", code, name, level)
      VALUES (${jurisdictionId}, ${code}, ${name}, 'county')
      ON CONFLICT ("jurisdictionId", code) DO NOTHING
      RETURNING id;
    `);
    if (((result.rows ?? result) as any[]).length > 0) inserted++;
  }
  console.log(`Inserted ${inserted} new county rows (${COUNTIES.length} total in the official list).`);

  const total = await db.execute(sql`SELECT count(*)::int AS n FROM jurisdiction_administrative_levels WHERE level = 'county';`);
  console.log("Total county rows now:", (total.rows ?? total)[0]);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
