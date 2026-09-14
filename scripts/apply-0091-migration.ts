import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { readFileSync } from "fs";
import { resolve } from "path";
import { sql } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  const before = await db.execute(sql`
    SELECT "slug" FROM "ckm_workflows" WHERE "slug" IN ('business-formation-sole-trader', 'business-formation-private-limited-company');
  `);
  const beforeRows = (before.rows ?? before) as any[];
  const beforeCr2 = await db.execute(sql`SELECT "title" FROM "official_forms" WHERE "formCode" = 'CR2';`);
  const beforeCr2Title = ((beforeCr2.rows ?? beforeCr2)[0] as any)?.title;
  console.log("BEFORE -- ckm_workflows rows found:", JSON.stringify(beforeRows));
  console.log("BEFORE -- official_forms.CR2.title:", beforeCr2Title);

  if (beforeRows.length === 2 && beforeCr2Title === "Model Memorandum for a Company with Share Capital") {
    console.log("Already applied -- both ckm_workflows rows exist and CR2 title is already correct. Skipping.");
    process.exit(0);
  }

  const file = resolve(process.cwd(), "drizzle/migrations/0091_canonical_business_formation_workflows.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0091.");

  const after = await db.execute(sql`
    SELECT "slug", "title", "verificationStatus" FROM "ckm_workflows" WHERE "slug" IN ('business-formation-sole-trader', 'business-formation-private-limited-company') ORDER BY "slug";
  `);
  console.log("AFTER -- ckm_workflows rows:", JSON.stringify(after.rows ?? after));

  const afterCr2 = await db.execute(sql`SELECT "title", "purpose", "sourceUrl" FROM "official_forms" WHERE "formCode" = 'CR2';`);
  console.log("AFTER -- official_forms.CR2:", JSON.stringify(afterCr2.rows ?? afterCr2));

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
