/**
 * Local password authentication — hashing and reset-token handling.
 *
 * No new dependency: uses Node's built-in crypto.scrypt (a real,
 * memory-hard KDF, not a plain hash) rather than adding bcrypt/argon2 for
 * a codebase that currently has zero password-hashing dependencies.
 * Format: "scrypt:<salt-hex>:<hash-hex>". Comparison is timing-safe.
 */
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from "crypto";
import { promisify } from "util";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hashHex] = parts;
  const derivedKey = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  const storedKey = Buffer.from(hashHex, "hex");
  if (derivedKey.length !== storedKey.length) return false;
  return timingSafeEqual(derivedKey, storedKey);
}

export function isPasswordStrongEnough(password: string): boolean {
  return typeof password === "string" && password.length >= 8;
}

// Reset tokens: the RAW token is what's ever given to the user (in the
// response, in dev-mode disclosure -- see localAuth.ts). Only its SHA-256
// hash is ever stored, so a database read alone can never be used to
// complete a password reset.
export function generateResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  return { rawToken, tokenHash };
}

export function hashResetToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Strips password-related fields before a user record is ever sent to the
 * client. The users table now carries passwordHash/passwordResetTokenHash
 * (added alongside local email/password auth) -- every procedure that
 * returns a user object to the client must go through this, never return
 * the raw row directly.
 */
export function sanitizeUser<T extends { passwordHash?: unknown; passwordResetTokenHash?: unknown; passwordResetExpiresAt?: unknown }>(
  user: T
): Omit<T, "passwordHash" | "passwordResetTokenHash" | "passwordResetExpiresAt"> {
  const { passwordHash, passwordResetTokenHash, passwordResetExpiresAt, ...safe } = user;
  return safe;
}

export function sanitizeUserOrNull<T extends { passwordHash?: unknown; passwordResetTokenHash?: unknown; passwordResetExpiresAt?: unknown } | null>(
  user: T
): T extends null ? null : Omit<NonNullable<T>, "passwordHash" | "passwordResetTokenHash" | "passwordResetExpiresAt"> | null {
  return (user ? sanitizeUser(user) : null) as any;
}
