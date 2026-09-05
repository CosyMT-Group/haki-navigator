import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

// Reconciliation fix, OIC Market & Customer Intelligence (Section 2, demand
// capture): analytics_events has been defined in drizzle/schema.ts and read
// by server/routers/analytics.ts (trackEvent/adminGetSearchTrends/etc.)
// since Phase 13, and its CREATE TABLE has existed in
// drizzle/migrations/0002_magenta_serpent_society.sql since that migration
// was authored -- but this live database was never actually migrated
// through that file (confirmed live: no drizzle migration-tracking table
// exists here at all; this DB's schema was assembled through a different,
// more ad hoc path than sequential drizzle-kit migrate). The result: every
// analytics.ts procedure, and now businesses.searchBusinesses' new
// demand-signal logging, has been writing/reading a table that never
// existed in production.
//
// The platform is not live yet (no real users to risk), so this is a safe,
// idempotent, one-time creation of exactly the missing table -- the same
// column shape the existing migration file and schema.ts have always
// specified, nothing added or changed beyond that.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM users;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1) throw new Error("Refusing to proceed -- wrong database.");

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "analytics_events" (
      "id" serial PRIMARY KEY NOT NULL,
      "userId" integer,
      "sessionId" varchar(128),
      "eventType" varchar(64) NOT NULL,
      "entityType" varchar(64),
      "entityId" integer,
      "metadata" json,
      "createdAt" timestamp DEFAULT now() NOT NULL
    );
  `);

  const check = await db.execute(sql`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name = 'analytics_events';`);
  console.log("analytics_events table present:", (check.rows ?? check).length > 0);
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
