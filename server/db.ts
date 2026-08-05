// @ts-ignore — @types/pg resolved via drizzle-orm/node-postgres bundled types
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { InsertUser, users } from "../drizzle/schema";

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: Pool | null = null;
let _testedConnection = false;
let _lastConnectionAttempt = 0;
const CONNECTION_RETRY_INTERVAL = 30000; // 30 seconds cooldown between retries if connection failed

// Lazily create and test the drizzle instance so local tooling/apps without PG can run safely
export async function getDb() {
  if (_db) {
    return _db;
  }

  const now = Date.now();
  if (_testedConnection && now - _lastConnectionAttempt < CONNECTION_RETRY_INTERVAL) {
    return null;
  }

  _testedConnection = true;
  _lastConnectionAttempt = now;

  const dbUrl = process.env.DATABASE_URL || process.env.CANONICAL_DATABASE_URL;

  if (dbUrl) {
    try {
      const isCloudPg = dbUrl.includes("supabase") || dbUrl.includes("pooler") || dbUrl.includes("sslmode=");
      const sslConfig = isCloudPg ? { rejectUnauthorized: false } : undefined;

      const testPool = new Pool({
        connectionString: dbUrl,
        connectionTimeoutMillis: 3000,
        ssl: sslConfig,
      });
      await testPool.query("SELECT 1");
      _pool = testPool;
      _db = drizzle(_pool);
      console.log("[Database] Connected to PostgreSQL successfully");

      // Ensure database columns are up-to-date and seed database asynchronously
      import("./db/autoMigrate").then(({ autoMigrateDatabase }) => {
        return autoMigrateDatabase(testPool).then(() => {
          return import("./seeds").then(({ runMasterSeed }) => {
            runMasterSeed().catch((e) => console.warn("[Database] Master seed error:", e.message));
          });
        });
      }).catch((e) => console.warn("[Database] Auto-migrate error:", e.message));
    } catch (error) {
      console.warn("[Database] PostgreSQL connection unavailable:", (error as Error).message);
      _db = null;
    }
  } else {
    _db = null;
  }

  return _db;
}

// Export db as a proxy to maintain compatibility with routers that import { db }
// while still allowing lazy initialization via getDb()
export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_, prop) {
    if (!_db) {
      return () => [];
    }
    return (_db as any)[prop];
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
