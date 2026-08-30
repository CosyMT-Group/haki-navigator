import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { users } from "../drizzle/schema";
import { eq, sql } from "drizzle-orm";

// Sets role='admin' on an EXISTING real account (already authenticated via
// the app's real local email/password login -- server/routers/localAuth.ts,
// same session-issuance mechanism OAuth login uses). This is not a new
// auth mechanism and not a bypass -- `role` is an existing column on the
// real users table, and this only elevates an account the caller already
// controls and can already log into with their own real, known password.
// Reversible any time by re-running with TARGET_ROLE=user.
const TARGET_EMAIL = process.argv[2];
const TARGET_ROLE = process.argv[3] ?? "admin";

async function main() {
  if (!TARGET_EMAIL) throw new Error("Usage: npx tsx scripts/grant-admin-role.ts <email> [role]");
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM users;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1) throw new Error("Refusing to proceed -- wrong database.");

  const [account] = await db.select({ id: users.id, role: users.role, loginMethod: users.loginMethod })
    .from(users).where(eq(users.email, TARGET_EMAIL)).limit(1);
  if (!account) throw new Error(`No account found for ${TARGET_EMAIL}. Register one at /register first.`);

  await db.update(users).set({ role: TARGET_ROLE }).where(eq(users.id, account.id));
  console.log(`Updated ${TARGET_EMAIL}: role ${account.role} -> ${TARGET_ROLE} (loginMethod: ${account.loginMethod})`);
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
