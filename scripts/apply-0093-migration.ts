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

  const exists = await db.execute(sql`
    SELECT EXISTS (
      SELECT FROM pg_indexes WHERE indexname = 'idx_civic_polls_status'
    ) AS "exists";
  `);
  const alreadyExists = ((exists.rows ?? exists)[0] as any).exists === true;
  console.log("BEFORE -- idx_civic_polls_status exists:", alreadyExists);

  if (alreadyExists) {
    console.log("Already applied -- index already exists. Skipping.");
    process.exit(0);
  }

  const file = resolve(process.cwd(), "drizzle/migrations/0093_civic_polls_status_index.sql");
  const raw = readFileSync(file, "utf8");
  await db.execute(sql.raw(raw));
  console.log("Applied 0093.");

  const after = await db.execute(sql`
    SELECT EXISTS (
      SELECT FROM pg_indexes WHERE indexname = 'idx_civic_polls_status'
    ) AS "exists";
  `);
  console.log("AFTER -- idx_civic_polls_status exists:", ((after.rows ?? after)[0] as any).exists);

  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
