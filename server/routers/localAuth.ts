/**
 * Local email/password authentication.
 *
 * Additive alongside the existing external-OAuth sign-in (which remains
 * unchanged and is still the platform's primary method) -- this gives
 * users a real, working local account option where none existed before.
 * Sessions created here use the exact same mechanism OAuth login already
 * uses (sdk.createSessionToken + the same cookie), so once signed in
 * through either path, the rest of the app behaves identically.
 *
 * Honest limitation, disclosed rather than faked: no email-sending
 * service is configured anywhere in this codebase. requestPasswordReset
 * generates a real, secure, single-use, expiring token and stores only
 * its hash -- but the raw reset link can only be returned to the caller
 * when NOT running in production (ENV.isProduction), clearly labeled as
 * a development-only stand-in for an email that isn't actually sent. In
 * production the endpoint behaves correctly (no enumeration, no token
 * leak) but delivery genuinely does not happen until a real email
 * provider is integrated -- this is a known, disclosed gap, not
 * something to silently pretend works.
 */
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, and, gt } from "drizzle-orm";
import { randomUUID } from "crypto";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { publicProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { users } from "../../drizzle/schema";
import { sdk } from "../_core/sdk";
import { getSessionCookieOptions } from "../_core/cookies";
import { ENV } from "../_core/env";
import { hashPassword, verifyPassword, isPasswordStrongEnough, generateResetToken, hashResetToken } from "../_core/password";

const EMAIL_SCHEMA = z.string().trim().toLowerCase().email();

async function issueSession(ctx: { req: any; res: any }, openId: string, name: string) {
  const sessionToken = await sdk.createSessionToken(openId, { name, expiresInMs: ONE_YEAR_MS });
  const cookieOptions = getSessionCookieOptions(ctx.req);
  ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
}

// A plain procedure object, not a wrapped router -- spread directly into
// the existing inline `auth: router({...})` in routers.ts, since tRPC v11
// merges routers via t.mergeRouters()/nested routers, not object spread on
// a router instance's internals.
export const localAuthProcedures = {
  register: publicProcedure
    .input(z.object({
      name: z.string().trim().min(2, "Enter your full name").max(255),
      email: EMAIL_SCHEMA,
      password: z.string().min(8, "Password must be at least 8 characters"),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "An account already exists for this email. Try signing in instead." });
      }

      const passwordHash = await hashPassword(input.password);
      const openId = `local_${randomUUID()}`;
      const now = new Date();

      await db.insert(users).values({
        openId,
        name: input.name,
        email: input.email,
        loginMethod: "password",
        passwordHash,
        lastSignedIn: now,
      });

      await issueSession(ctx, openId, input.name);
      return { success: true as const };
    }),

  login: publicProcedure
    .input(z.object({
      email: EMAIL_SCHEMA,
      password: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [account] = await db.select().from(users).where(eq(users.email, input.email)).limit(1);

      // Never reveal whether the email exists or the password was wrong --
      // a single generic message for both, and a real verify call even
      // when no account/passwordHash exists, so response timing doesn't
      // leak account existence either.
      const genericError = new TRPCError({ code: "UNAUTHORIZED", message: "Incorrect email or password." });
      if (!account || !account.passwordHash) {
        await verifyPassword(input.password, "scrypt:0000000000000000000000000000000000000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000");
        throw genericError;
      }

      const valid = await verifyPassword(input.password, account.passwordHash);
      if (!valid) throw genericError;

      await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, account.id));
      await issueSession(ctx, account.openId, account.name || "");
      return { success: true as const };
    }),

  requestPasswordReset: publicProcedure
    .input(z.object({ email: EMAIL_SCHEMA }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const [account] = await db.select({ id: users.id, passwordHash: users.passwordHash }).from(users).where(eq(users.email, input.email)).limit(1);

      // Always return the same success shape whether or not the account
      // exists -- prevents using this endpoint to enumerate real accounts.
      //
      // Deliberately NOT gated on `account.passwordHash` -- an account
      // created via external OAuth (loginMethod="google"/etc.) has no
      // passwordHash at all, and without this path it would have zero
      // self-service way to ever set one. This doubles as "set a local
      // password for the first time" for those accounts, which is the
      // real migration path off OAuth: resetPassword below only ever
      // writes passwordHash, never touches loginMethod, so once set, the
      // account can log in with either method going forward.
      if (account) {
        const { rawToken, tokenHash } = generateResetToken();
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        await db.update(users).set({ passwordResetTokenHash: tokenHash, passwordResetExpiresAt: expiresAt }).where(eq(users.id, account.id));

        if (!ENV.isProduction) {
          // Development-only stand-in for a real email -- no email
          // provider is configured in this codebase yet. Never returned
          // in production; a caller there gets only the generic message.
          return {
            success: true as const,
            devResetLink: `/reset-password?token=${rawToken}`,
            devNote: "No email service is configured yet -- this link would normally be emailed. Development mode only.",
          };
        }
      }

      return { success: true as const, devResetLink: null, devNote: null };
    }),

  resetPassword: publicProcedure
    .input(z.object({
      token: z.string().min(1),
      newPassword: z.string().min(8, "Password must be at least 8 characters"),
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const tokenHash = hashResetToken(input.token);
      const [account] = await db.select({ id: users.id }).from(users)
        .where(and(eq(users.passwordResetTokenHash, tokenHash), gt(users.passwordResetExpiresAt, new Date())))
        .limit(1);

      if (!account) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "This reset link is invalid or has expired. Request a new one." });
      }

      const passwordHash = await hashPassword(input.newPassword);
      await db.update(users).set({ passwordHash, passwordResetTokenHash: null, passwordResetExpiresAt: null }).where(eq(users.id, account.id));
      return { success: true as const };
    }),
};
