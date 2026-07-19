// @ts-ignore — @types/pg resolved via drizzle-orm/node-postgres bundled types
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { InsertUser, users } from "../drizzle/schema";

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: Pool | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _pool = new Pool({ connectionString: process.env.DATABASE_URL });
      _db = drizzle(_pool);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// Export db as a proxy to maintain compatibility with routers that import { db }
// while still allowing lazy initialization via getDb()
export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_, prop) {
    if (!_db) {
      if (process.env.DATABASE_URL) {
        _pool = new Pool({ connectionString: process.env.DATABASE_URL });
        _db = drizzle(_pool);
      } else {
        // Fallback for build time or when URL is missing but proxy is accessed
        return () => ({});
      }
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
