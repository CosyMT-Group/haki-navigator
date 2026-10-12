import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { users, businessProfiles } from "../drizzle/schema";
import { eq } from "drizzle-orm";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");
  const [u] = await db.select().from(users).where(eq(users.email, "lifefirst.orgtest@hakinavigator.test")).limit(1);
  console.log("USER:", JSON.stringify(u, null, 2));
  if (u) {
    const [profile] = await db.select({ id: businessProfiles.id, name: businessProfiles.name, slug: businessProfiles.slug }).from(businessProfiles).where(eq(businessProfiles.claimedByUserId, u.id)).limit(1);
    console.log("CLAIMED PROFILE:", JSON.stringify(profile, null, 2));
  }
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
