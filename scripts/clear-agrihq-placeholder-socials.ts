/**
 * One-off correction: the previous seeding pass invented placeholder social
 * handles for AgriHQ Africa (Twitter/YouTube/LinkedIn/WhatsApp) since none
 * were actually supplied. Clears them back to unset via the real
 * updateMyOrganization mutation -- socialLinks is a genuine per-field
 * optional feature (not every organization will have every account), so
 * "unset" is a real, supported state, not a gap to paper over with
 * fabricated data. HAKI's own handles are untouched -- those were real,
 * user-supplied values, not placeholders.
 *
 * Run manually: npx tsx scripts/clear-agrihq-placeholder-socials.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });

import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { getDb } from "../server/db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

const AGRIHQ_OWNER_EMAIL = "agrihq.africa@gmail.com";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No database connection");
  const [user] = await db.select().from(users).where(eq(users.email, AGRIHQ_OWNER_EMAIL)).limit(1);
  if (!user) throw new Error("AgriHQ owner account not found");

  const caller = appRouter.createCaller(makeContext(user));
  await caller.businesses.updateMyOrganization({
    socialLinks: { twitter: "", youtube: "", linkedin: "", whatsapp: "" },
  });
  console.log("AgriHQ's placeholder social links cleared (socialLinks is now null until real handles are supplied).");
}

main().then(() => process.exit(0)).catch((err) => { console.error(err); process.exit(1); });
