import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";
import fs from "fs";
import path from "path";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  const orgCount = ((sanity as any).rows ?? sanity)[0].n;
  if (orgCount < 100) throw new Error(`Refusing to proceed -- wrong database (organizations count = ${orgCount}).`);
  console.log("Sanity check passed: organizations count =", orgCount);

  const filePath = path.join(process.cwd(), "drizzle", "migrations", "0081_cipe_petition_domain.sql");
  const rawSql = fs.readFileSync(filePath, "utf-8");
  await db.execute(sql.raw(rawSql));
  console.log("Migration 0081 applied.");

  const tables = await db.execute(sql`
    SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'civic_petition%' ORDER BY table_name;
  `);
  console.log("civic_petition* tables:", JSON.stringify((tables as any).rows ?? tables, null, 2));
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
