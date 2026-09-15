import "dotenv/config";
import { getDb } from "../server/db";
import { sql, getTableColumns } from "drizzle-orm";
import { getTableName } from "drizzle-orm";
import * as schema from "../drizzle/schema";

const CKM_TABLE_KEYS = [
  "ckmOrganisations", "ckmLocations", "ckmContacts", "ckmWorkflows",
  "ckmWorkflowSteps", "ckmServices", "ckmLaws", "ckmLifeEvents", "ckmKnowledgeArticles", "ckmOfflinePacks",
] as const;

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");
  for (const key of CKM_TABLE_KEYS) {
    const table = (schema as any)[key];
    if (!table) { console.log(`${key}: NOT FOUND IN SCHEMA`); continue; }
    const tableName = getTableName(table);
    const expectedCols = Object.values(getTableColumns(table)).map((c: any) => c.name);
    const liveColsResult = await db.execute(sql`SELECT column_name FROM information_schema.columns WHERE table_name = ${tableName}`);
    const liveCols = new Set((liveColsResult.rows ?? liveColsResult).map((r: any) => r.column_name));
    const missing = expectedCols.filter((c) => !liveCols.has(c));
    if (missing.length > 0) {
      console.log(`${tableName}: MISSING ${missing.length} columns: ${missing.join(", ")}`);
    } else {
      console.log(`${tableName}: OK (${expectedCols.length} columns match)`);
    }
  }
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
