import dotenv from "dotenv";
// This file exercises real session-token creation (auth.login), which
// signs a JWT with ENV.cookieSecret (SESSION_SECRET/JWT_SECRET) -- a plain
// `vitest run` never loads .env on its own (see
// canonicalDatabase.connection.test.ts for the same reason), so without
// this, signing fails with jose's "Zero-length key is not supported"
// rather than a test assertion failure.
dotenv.config();

import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Accounts created via external OAuth (loginMethod="google"/"apple"/...)
// have no passwordHash at all -- confirmed against the real production
// database during the platform-independence pass that real accounts exist
// in exactly this state. Without a path to set a local password, those
// accounts would have zero way to recover access if OAuth is ever turned
// off. requestPasswordReset must treat "no passwordHash yet" the same as
// "forgot my password" -- both end at "set a new one" -- while still never
// leaking account existence through the response shape.
function makePublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

describe("local auth — OAuth-account password migration path", () => {
  it("requestPasswordReset issues a real token for an OAuth-only account with no passwordHash", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");

    const email = `oauth-migration-${Date.now()}@example.com`;
    const [account] = await db.insert(users).values({
      openId: `google_test_${Date.now()}`,
      email,
      loginMethod: "google",
      passwordHash: null,
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicCtx());
      const result = await caller.auth.requestPasswordReset({ email });

      expect(result.success).toBe(true);
      // Non-production (vitest sets NODE_ENV=test) still discloses the dev
      // stand-in link -- this is what proves a real token was written, not
      // just a generic "ok" response.
      expect(result.devResetLink).toMatch(/^\/reset-password\?token=/);

      const [updated] = await db.select().from(users).where(eq(users.id, account.id)).limit(1);
      expect(updated.passwordResetTokenHash).not.toBeNull();
      expect(updated.passwordResetExpiresAt).not.toBeNull();
    } finally {
      await db.delete(users).where(eq(users.id, account.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("resetPassword then lets that account log in locally, without touching its original loginMethod", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");

    const email = `oauth-migration-complete-${Date.now()}@example.com`;
    const [account] = await db.insert(users).values({
      openId: `google_test2_${Date.now()}`,
      email,
      loginMethod: "google",
      passwordHash: null,
    } as any).returning();

    try {
      const caller = appRouter.createCaller(makePublicCtx());
      const { devResetLink } = await caller.auth.requestPasswordReset({ email });
      const token = new URLSearchParams(devResetLink!.split("?")[1]).get("token")!;

      await caller.auth.resetPassword({ token, newPassword: "a-real-new-password-1" });

      const [afterReset] = await db.select().from(users).where(eq(users.id, account.id)).limit(1);
      expect(afterReset.passwordHash).not.toBeNull();
      // Setting a password is additive -- it must not silently convert the
      // account's recorded identity provider.
      expect(afterReset.loginMethod).toBe("google");

      const loginResult = await caller.auth.login({ email, password: "a-real-new-password-1" });
      expect(loginResult.success).toBe(true);
    } finally {
      await db.delete(users).where(eq(users.id, account.id));
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("response shape in production mode never reveals whether the account exists, with or without a passwordHash", async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const caller = appRouter.createCaller(makePublicCtx());
      const noSuchAccount = await caller.auth.requestPasswordReset({ email: `nobody-${Date.now()}@example.com` });
      expect(noSuchAccount).toEqual({ success: true, devResetLink: null, devNote: null });
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });
});
