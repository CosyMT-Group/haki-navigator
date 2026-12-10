// @ts-ignore — @types/pg resolved via drizzle-orm/node-postgres bundled types
import { eq } from "drizzle-orm";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { Pool } from "pg";
import fs from "fs";
import path from "path";
import { InsertUser, users } from "../drizzle/schema";
import { instrumentPool } from "./_core/metrics";

let _db: any = null;
let _pool: Pool | null = null;
let _pglite: PGlite | null = null;
let _initializingPromise: Promise<any> | null = null;

export type DatabaseRuntimeStatus = {
  mode: "initializing" | "managed" | "embedded" | "unavailable";
  reason: "ready" | "test_fixture" | "incompatible_url" | "connection_unavailable" | "fallback_unavailable";
};

let runtimeStatus: DatabaseRuntimeStatus = { mode: "initializing", reason: "ready" };

export function getDatabaseRuntimeStatus(): DatabaseRuntimeStatus {
  return runtimeStatus;
}

export async function resolveDatabaseRuntimeStatus(): Promise<DatabaseRuntimeStatus> {
  await getDb();
  return runtimeStatus;
}

// Lazily create and test the drizzle instance (or PGlite fallback)
export async function getDb(): Promise<any> {
  if (_db) {
    return _db;
  }

  if (_initializingPromise) {
    return _initializingPromise;
  }

  _initializingPromise = (async () => {
    const isTestMode = process.env.NODE_ENV !== "production" && process.env.HAKI_TEST_MODE === "true";
    const isPg = (u: string | undefined): u is string =>
      Boolean(u && /^postgres(?:ql)?:\/\//i.test(u));

    // In production, HAKI must connect to the explicitly configured Supabase
    // project. Render and other hosts can inject DATABASE_URL for a separate
    // managed database; never silently prefer that over HAKI's canonical DB.
    const getSupabaseProjectRef = (connectionString: string | undefined): string | null => {
      if (!connectionString || !isPg(connectionString)) return null;
      try {
        const parsed = new URL(connectionString);
        const direct = parsed.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i);
        if (direct) return direct[1];
        if (parsed.hostname.endsWith(".pooler.supabase.com")) {
          const username = decodeURIComponent(parsed.username);
          const pooled = username.match(/^postgres\.([a-z0-9]+)$/i);
          if (pooled) return pooled[1];
        }
      } catch {
        return null;
      }
      return null;
    };

    let dbUrl: string | undefined;
    if (isTestMode) {
      dbUrl = undefined;
    } else if (process.env.NODE_ENV === "production") {
      const canonicalUrl = process.env.CANONICAL_DATABASE_URL;
      const expectedProjectRef = process.env.SUPABASE_PROJECT_REF;
      const canonicalProjectRef = getSupabaseProjectRef(canonicalUrl);
      const injectedDatabaseUrl = process.env.DATABASE_URL;
      const injectedProjectRef = isPg(injectedDatabaseUrl)
        ? getSupabaseProjectRef(injectedDatabaseUrl)
        : null;

      if (!canonicalUrl || !isPg(canonicalUrl) || !expectedProjectRef || canonicalProjectRef !== expectedProjectRef) {
        runtimeStatus = { mode: "unavailable", reason: "incompatible_url" };
        console.error("[Database] Production requires CANONICAL_DATABASE_URL and SUPABASE_PROJECT_REF matching the HAKI Supabase project.");
        return null;
      }
      if (isPg(injectedDatabaseUrl) && injectedProjectRef !== expectedProjectRef) {
        runtimeStatus = { mode: "unavailable", reason: "incompatible_url" };
        console.error("[Database] Production DATABASE_URL points to a different or unverified PostgreSQL project; refusing to connect.");
        return null;
      }
      dbUrl = canonicalUrl;
    } else {
      dbUrl = [process.env.DATABASE_URL, process.env.CANONICAL_DATABASE_URL].find(isPg)
        ?? process.env.DATABASE_URL;
    }

    const isPostgresUrl = isPg(dbUrl);

    if (isTestMode) {
      console.info("[Database] Test mode uses the isolated embedded fixture database.");
    }

    if (dbUrl && isPostgresUrl) {
      // Resilience fix: this pool isn't just a startup probe -- once the
      // initial "SELECT 1" succeeds, it becomes _pool, the actual
      // long-lived pool every real query uses for the server's entire
      // lifetime. Two real bugs this pass fixed:
      //   1. connectionTimeoutMillis: 3000 is too tight for a real internet
      //      round-trip (TLS handshake + auth) to a remote Supabase
      //      pooler, especially under any transient network jitter --
      //      confirmed live: a query-level "Connection terminated due to
      //      connection timeout" on an otherwise-healthy connection
      //      (pg_stat_activity showed low, normal connection counts, not
      //      pool exhaustion), which retried successfully seconds later.
      //   2. A single failed attempt here previously fell straight through
      //      to the PGlite fallback with no retry -- meaning one transient
      //      blip during startup permanently committed the whole server
      //      process to the empty local database until manually
      //      restarted, which is exactly what made the frontend show zero
      //      organizations while the real database had 3,000+.
      const isCloudPg = dbUrl.includes("supabase") || dbUrl.includes("pooler") || dbUrl.includes("sslmode=");
      const sslConfig = isCloudPg ? { rejectUnauthorized: false } : undefined;
      const CONNECT_ATTEMPTS = 3;
      let lastError: unknown = null;

      for (let attempt = 1; attempt <= CONNECT_ATTEMPTS; attempt++) {
        try {
          const testPool = new Pool({
            connectionString: dbUrl,
            connectionTimeoutMillis: 10000,
            idleTimeoutMillis: 30000,
            max: 10,
            ssl: sslConfig,
          });
          await testPool.query("SELECT 1");
          // Instrumented before drizzle wraps it, so every query drizzle
          // issues through the pool is timed (see server/_core/metrics.ts).
          // Purely additive: the wrapper passes through all call shapes and
          // rethrows unchanged, so it cannot alter query behaviour.
          _pool = instrumentPool(testPool);
          const dbInstance = drizzlePg(_pool);
          runtimeStatus = { mode: "managed", reason: "ready" };
          console.log(`[Database] Connected to PostgreSQL successfully${attempt > 1 ? ` (attempt ${attempt}/${CONNECT_ATTEMPTS})` : ""}`);

          // Managed database connections are read-only by default at startup. Schema
          // migrations and canonical seed writes must be explicitly executed in their
          // own approved workflow, never as a side effect of serving application traffic.
          if (process.env.DATABASE_AUTOPROVISION === "true" && process.env.NODE_ENV !== "production") {
            try {
              const { autoMigrateDatabase } = await import("./db/autoMigrate");
              await autoMigrateDatabase(testPool);
              const { runMasterSeed } = await import("./seeds");
              await runMasterSeed(dbInstance).catch((e) => console.warn("[Database] Master seed error:", e.message));
            } catch (e: any) {
              console.warn("[Database] Auto-provision error:", e?.message || e);
            }
          } else if (process.env.NODE_ENV === "production" && process.env.DATABASE_AUTOPROVISION === "true") {
            console.error("[Database] DATABASE_AUTOPROVISION is ignored in production. Apply reviewed migrations through the deployment workflow.");
          } else {
            console.info("[Database] Connected to managed PostgreSQL without automatic migrations or seeding.");
          }

          _db = dbInstance;
          return _db;
        } catch (error) {
          lastError = error;
          // ENOTFOUND means DNS couldn't resolve the pooler host at all -- this
          // network has no route to it, which is categorically different from
          // the transient "connection terminated due to timeout" case the
          // retry-with-backoff above was built for (see comment above). No
          // number of retries fixes a host that doesn't resolve, so burning
          // the remaining attempts (and their 1s/2s backoff sleeps) just
          // delays every single cold start / tsx-watch restart in a sandbox
          // with no path to Supabase, for no benefit.
          const isDnsFailure = (error as NodeJS.ErrnoException)?.code === "ENOTFOUND";
          if (attempt < CONNECT_ATTEMPTS && !isDnsFailure) {
            console.warn(`[Database] PostgreSQL connection attempt ${attempt}/${CONNECT_ATTEMPTS} failed, retrying:`, (error as Error).message);
            await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
          } else if (isDnsFailure) {
            console.warn(`[Database] PostgreSQL host unreachable (DNS), skipping remaining retries:`, (error as Error).message);
            break;
          }
        }
      }

      runtimeStatus = { mode: "initializing", reason: "connection_unavailable" };
      console.warn(`[Database] PostgreSQL connection unavailable after ${CONNECT_ATTEMPTS} attempts:`, (lastError as Error)?.message);
    } else if (dbUrl) {
      runtimeStatus = { mode: "initializing", reason: "incompatible_url" };
      console.warn("[Database] Skipping non-PostgreSQL DATABASE_URL for the PostgreSQL runtime; using embedded fallback.");
    }

    // Embedded PGlite is strictly a development/test fixture. In production,
    // silently switching to an empty process-local database can make the app
    // appear healthy while reads/writes diverge from the authoritative database.
    // Fail closed instead: the HTTP server performs a startup health gate.
    if (process.env.NODE_ENV === "production" && !isTestMode) {
      runtimeStatus = {
        mode: "unavailable",
        reason: isPostgresUrl ? "connection_unavailable" : dbUrl ? "incompatible_url" : "connection_unavailable",
      };
      console.error("[Database] Production startup refused: authoritative PostgreSQL is unavailable. Embedded PGlite fallback is disabled.");
      return null;
    }

    // Embedded PGlite is permitted only for local development and explicit test mode.
    try {
      console.log("[Database] Initializing embedded PGlite in-memory database fallback...");
      // Canonical Organization Architecture (migration 0070+) added
      // CREATE EXTENSION pg_trgm/pgcrypto/unaccent and a function built on
      // them (immutable_unaccent, backing organization_names.normalizedName)
      // -- without loading the matching PGlite contrib modules, those
      // CREATE EXTENSION statements silently no-op, gen_random_uuid()/
      // unaccent()/similarity() are all undefined, and every downstream
      // CREATE TABLE that depends on them fails just as silently in
      // initPgliteSchema's per-statement catch block (real regression this
      // caused: organization_names never existed in the test fallback,
      // breaking every registerOrganization test that reached the new
      // identity-resolution check).
      _pglite = new PGlite({ extensions: { pg_trgm, pgcrypto, unaccent } });
      const dbInstance = drizzlePglite({ client: _pglite });

      // Apply migrations & seed data to PGlite synchronously before returning
      await initPgliteSchema(_pglite, dbInstance);

      _db = dbInstance;
      runtimeStatus = { mode: "embedded", reason: isTestMode ? "test_fixture" : runtimeStatus.reason };
      return _db;
    } catch (e: any) {
      console.error("[Database] Failed to initialize PGlite fallback:", e.message);
      _db = null;
      runtimeStatus = { mode: "unavailable", reason: "fallback_unavailable" };
      return null;
    }
  })();

  const res = await _initializingPromise;
  _initializingPromise = null;
  return res;
}

export function convertMysqlToPostgres(sql: string): string {
  let res = sql;
  // Strip single-line "-- comment" text FIRST, before any other transform or
  // the caller's naive semicolon-split. This function and initPgliteSchema's
  // statement splitter have no awareness of SQL comments or quoted strings —
  // a comment containing a semicolon, or the literal phrase "ON DUPLICATE KEY
  // UPDATE", previously corrupted statement boundaries for everything that
  // followed it in the file (confirmed directly: drizzle/migrations/0005's
  // header comment silently swallowed its own CREATE UNIQUE INDEX statement
  // this way, with the failure hidden by the blanket try/catch below). The
  // negative lookahead preserves the drizzle-kit "--> statement-breakpoint"
  // marker, which intentionally starts with "--".
  res = res.replace(/--(?!>)[^\n]*/g, "");
  // Convert backticks to double quotes
  res = res.replace(/`([^`]+)`/g, '"$1"');
  // Remove COMMENT strings
  res = res.replace(/COMMENT\s+'[^']*'/gi, "");
  res = res.replace(/COMMENT\s+"[^"]*"/gi, "");
  // Convert AUTO_INCREMENT / AUTOINCREMENT to SERIAL
  res = res.replace(/(?:integer|int)\s+(?:PRIMARY\s+KEY\s+AUTOINCREMENT|AUTO_INCREMENT\s+PRIMARY\s+KEY|PRIMARY\s+KEY\s+AUTO_INCREMENT|AUTOINCREMENT\s+PRIMARY\s+KEY)/gi, "SERIAL PRIMARY KEY");
  res = res.replace(/(?:integer|int)\s+AUTO_INCREMENT\s+NOT\s+NULL/gi, "SERIAL");
  res = res.replace(/(?:integer|int)\s+(?:AUTO_INCREMENT|AUTOINCREMENT)/gi, "SERIAL");
  res = res.replace(/AUTO_INCREMENT/gi, "");
  res = res.replace(/AUTOINCREMENT/gi, "");
  res = res.replace(/\bUNSIGNED\b/gi, "");
  res = res.replace(/ENUM\([^)]+\)/gi, "TEXT");
  res = res.replace(/ON\s+UPDATE\s+(CURRENT_TIMESTAMP|NOW\(\))/gi, "");
  res = res.replace(/DEFAULT\s+\(now\(\)\)/gi, "DEFAULT NOW()");
  res = res.replace(/DEFAULT\s+datetime\([^)]*\)/gi, "DEFAULT NOW()");
  res = res.replace(/datetime\([^)]*\)/gi, "NOW()");
  res = res.replace(/\s+AFTER\s+"?\w+"?/gi, "");
  // Convert UNIQUE KEY / UNIQUE INDEX with quotes or word chars
  res = res.replace(/UNIQUE\s+(KEY|INDEX)\s+["\w]+\s*\(([^)]+)\)/gi, "UNIQUE ($2)");
  // Remove inline INDEX or KEY statements inside CREATE TABLE
  res = res.replace(/,\s*(INDEX|KEY)\s+["\w]+\s*\([^)]+\)/gi, "");
  // Remove standalone inline INDEX or KEY statements
  res = res.replace(/^\s*(INDEX|KEY)\s+["\w]+\s*\([^)]+\),?/gm, "");
  // Remove ON DUPLICATE KEY UPDATE statements
  res = res.replace(/ON\s+DUPLICATE\s+KEY\s+UPDATE[\s\S]*?;/gi, ";");
  res = res.split("--> statement-breakpoint").join(";");
  return res;
}

// A naive `sql.split(";")` breaks any migration containing a dollar-quoted
// function body (`CREATE FUNCTION ... AS $$ ... ; ... $$ LANGUAGE ...`) --
// the semicolons inside the body get treated as statement boundaries,
// producing syntactically invalid fragments that fail silently in
// initPgliteSchema's per-statement catch block. This tracks whether the
// scanner is inside a `$tag$...$tag$` block (Postgres's dollar-quoting,
// tag may be empty as in `$$`) and only splits on `;` outside of one.
function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let dollarTag: string | null = null;
  for (let i = 0; i < sql.length; i++) {
    if (dollarTag === null) {
      const tagMatch = sql.slice(i).match(/^\$([a-zA-Z_]*)\$/);
      if (tagMatch) {
        dollarTag = tagMatch[0];
        current += dollarTag;
        i += dollarTag.length - 1;
        continue;
      }
      if (sql[i] === ";") {
        statements.push(current);
        current = "";
        continue;
      }
      current += sql[i];
    } else {
      if (sql.slice(i, i + dollarTag.length) === dollarTag) {
        current += dollarTag;
        i += dollarTag.length - 1;
        dollarTag = null;
        continue;
      }
      current += sql[i];
    }
  }
  if (current.trim()) statements.push(current);
  return statements;
}

async function initPgliteSchema(pglite: PGlite, dbInstance: any) {
  try {
    const drizzleDir = path.join(process.cwd(), "drizzle");
    const migrationsDir = path.join(drizzleDir, "migrations");

    const directoriesToScan = [migrationsDir, drizzleDir];

    for (const dir of directoriesToScan) {
      if (!fs.existsSync(dir)) continue;

      const files = fs.readdirSync(dir)
        .filter((f) => f.endsWith(".sql") && !f.startsWith("seed_"))
        .sort();

      for (const file of files) {
        const filePath = path.join(dir, file);

        try {
          if (fs.statSync(filePath).isDirectory()) continue;

          const rawSql = fs.readFileSync(filePath, "utf8");
          const cleanSql = convertMysqlToPostgres(rawSql);
          const statements = splitSqlStatements(cleanSql);

          for (const stmt of statements) {
            const trimmed = stmt.trim();
            if (!trimmed) continue;
            try {
              await pglite.exec(trimmed);
            } catch (err: any) {
              // ignore duplicate table or already existing constraint warnings
            }
          }
        } catch (err: any) {
          // ignore individual file errors
        }
      }
    }

    console.log("[Database] PGlite schema initialization completed.");

    // Ensure all additional columns exist on human_intents & taxonomy_categories
    const extraColumns = [
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "tradingName" varchar(255);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "logoUrl" varchar(512);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "industry" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "subcategory" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "county" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "town" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "physicalAddress" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "googleMapsUrl" varchar(512);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "description" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "yearEstablished" integer;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "ownership" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "companySize" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "registrationStatus" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "verificationStatus" varchar(64) DEFAULT 'unverified';`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "contactEmail" varchar(320);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "contactPhone" varchar(64);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "websiteUrl" varchar(512);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "socialLinks" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "servicesOffered" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "productsOffered" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "brandsCarried" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "specializations" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "pricingInfo" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "operatingHours" varchar(255);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "deliveryOptions" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "paymentMethods" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "accessibilityInfo" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "languagesSpoken" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "headquarters" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "branchLocations" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "serviceCoverageAreas" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "licenses" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "certifications" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "accreditations" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "awards" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "memberships" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "coverImageUrl" varchar(512);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "primaryColor" varchar(32) DEFAULT '#0f172a';`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "secondaryColor" varchar(32) DEFAULT '#1e293b';`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "accentColor" varchar(32) DEFAULT '#f59e0b';`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "acronym" varchar(64);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "alternativeNames" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "missionVision" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "organizationType" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "legalStatus" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "country" varchar(128) DEFAULT 'Kenya';`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "region" varchar(128);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "solutionsOffered" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "industriesServed" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "customerGroupsServed" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "appointmentRequirements" varchar(255);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "responseChannels" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "digitalChannels" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "officialWebsiteVerification" varchar(255);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "complianceInfo" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "trustBadges" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "cxMetrics" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "performanceMetrics" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "relationships" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "industryPosition" varchar(255);`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "marketsServed" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "distributionNetwork" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "exportMarkets" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "procurementEligibility" text;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "faqs" json;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "rating" real DEFAULT 0;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "reviewCount" integer DEFAULT 0;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "claimedByUserId" integer;`,
      `ALTER TABLE IF EXISTS "business_profiles" ADD COLUMN IF NOT EXISTS "claimStatus" varchar(64) DEFAULT 'unclaimed';`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "canonicalSlug" varchar(128);`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "intentType" varchar(32) DEFAULT 'transactional';`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "intentStatus" varchar(32) DEFAULT 'active';`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "priority" integer DEFAULT 0;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "parentIntentSlug" varchar(128);`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "primaryCategorySlug" varchar(128);`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "relatedCategorySlugs" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "keywords" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "synonyms" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "aliases" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "naturalLanguagePhrases" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "contextHints" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "confidenceThreshold" real DEFAULT 0.85;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "disambiguationQuestions" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "searchPriority" integer DEFAULT 0;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "boostScore" real DEFAULT 1.0;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "popularityScore" integer DEFAULT 0;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "resolutionCount" integer DEFAULT 0;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "avgConfidenceScore" real DEFAULT 0.0;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "navigationTarget" text;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "candidateJourneySlugs" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "candidateUdreRuleCodes" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "candidateKnowledgeSlugs" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "candidateInstitutionKeys" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "candidateFacilityTypes" json;`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "intentVersion" varchar(32) DEFAULT '1.0.0';`,
      `ALTER TABLE IF EXISTS "human_intents" ADD COLUMN IF NOT EXISTS "schemaVersion" varchar(32) DEFAULT '2.0.0';`,
      `ALTER TABLE IF EXISTS "taxonomy_categories" ADD COLUMN IF NOT EXISTS "synonyms" json;`,
      `ALTER TABLE IF EXISTS "taxonomy_categories" ADD COLUMN IF NOT EXISTS "aliases" json;`,
      `ALTER TABLE IF EXISTS "taxonomy_categories" ADD COLUMN IF NOT EXISTS "searchKeywords" json;`,
      `ALTER TABLE IF EXISTS "taxonomy_categories" ADD COLUMN IF NOT EXISTS "navigationMetadata" json;`,
      `CREATE TABLE IF NOT EXISTS "notices" ("id" SERIAL PRIMARY KEY, "title" varchar(512), "isPublished" boolean DEFAULT false);`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "sourceId" integer;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "title" varchar(512);`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "slug" varchar(512);`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "category" text DEFAULT 'other';`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "headline" text;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "plainLanguageSummary" text;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "bodyHtml" text;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "originalUrl" varchar(512);`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "publicationDate" date;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "effectiveDate" date;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "deadlineDate" date;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "affectedGroups" text;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "whatChanged" text;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "previousPosition" text;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "whatToDoNext" text;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "verificationStatus" text DEFAULT 'unverified';`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "reviewedBy" integer;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "reviewedAt" timestamp;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "supersededById" integer;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "isPublished" boolean DEFAULT false;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "publishedAt" timestamp;`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "createdAt" timestamp DEFAULT NOW();`,
      `ALTER TABLE IF EXISTS "notices" ADD COLUMN IF NOT EXISTS "updatedAt" timestamp DEFAULT NOW();`,
      `ALTER TABLE IF EXISTS "consultations" ADD COLUMN IF NOT EXISTS "category" text;`,
      `ALTER TABLE IF EXISTS "consultations" ADD COLUMN IF NOT EXISTS "jurisdiction" text;`,
      `ALTER TABLE IF EXISTS "consultations" ADD COLUMN IF NOT EXISTS "memorandaCount" integer DEFAULT 0;`
    ];
    for (const colSql of extraColumns) {
      try {
        await pglite.exec(colSql);
      } catch (err: any) {
        // ignore
      }
    }

    // Seed master data into PGlite
    const { runMasterSeed } = await import("./seeds");
    await runMasterSeed(dbInstance);
    const { seedDeterministicTestFixtures } = await import("./seeds/testFixtures");
    await seedDeterministicTestFixtures(dbInstance);
  } catch (err: any) {
    console.warn("[Database] initPgliteSchema warning:", err.message);
  }
}

// Export db as a proxy to maintain compatibility with routers that import { db }
export const db = new Proxy({} as any, {
  get(_, prop) {
    if (!_db) {
      getDb().catch(() => {});
    }
    if (_db) {
      return (_db as any)[prop];
    }
    return () => [];
  }
});

/** Look up a user by their OAuth openId. Returns null if not found. */
export async function getUserByOpenId(openId: string) {
  const dbInstance = await getDb();
  if (!dbInstance) return null;
  const [user] = await dbInstance
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);
  return user ?? null;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const dbInstance = await getDb();
  if (!dbInstance) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      (values as any)[field] = value;
      updateSet[field] = value;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }

    await dbInstance
      .insert(users)
      .values(values)
      .onConflictDoUpdate({
        target: users.openId,
        set: updateSet,
      });
  } catch (error) {
    console.error("[Database] upsertUser failed:", error);
    throw error;
  }
}
