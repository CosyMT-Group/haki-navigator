-- Local email/password authentication. Additive, nullable -- existing
-- OAuth-based accounts are completely unaffected. passwordHash uses scrypt
-- (server/_core/password.ts), never plain text. passwordResetTokenHash
-- stores only a SHA-256 hash of the raw reset token actually given to the
-- user, never the raw token itself.
ALTER TABLE users ADD COLUMN IF NOT EXISTS "passwordHash" varchar(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "passwordResetTokenHash" varchar(128);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "passwordResetExpiresAt" timestamp;
