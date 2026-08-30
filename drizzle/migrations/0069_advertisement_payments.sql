-- Real paid-placement infrastructure for advertisements: plans, coupons,
-- payments, and paid-plan state on the advertisements table itself.
-- Additive only.

ALTER TABLE advertisements ADD COLUMN IF NOT EXISTS "planTier" varchar(16) NOT NULL DEFAULT 'free';
ALTER TABLE advertisements ADD COLUMN IF NOT EXISTS "sponsoredUntil" timestamp;

CREATE TABLE IF NOT EXISTS advertisement_plans (
  id serial PRIMARY KEY,
  "name" varchar(128) NOT NULL,
  "priceKes" integer NOT NULL,
  "priceUsd" decimal(10, 2),
  "durationDays" integer NOT NULL,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS advertisement_coupons (
  id serial PRIMARY KEY,
  code varchar(64) NOT NULL UNIQUE,
  "discountPercent" integer NOT NULL,
  "maxRedemptions" integer,
  "timesRedeemed" integer NOT NULL DEFAULT 0,
  "expiresAt" timestamp,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS advertisement_payments (
  id serial PRIMARY KEY,
  "advertisementId" integer NOT NULL REFERENCES advertisements(id) ON DELETE CASCADE,
  "planId" integer NOT NULL REFERENCES advertisement_plans(id) ON DELETE RESTRICT,
  "couponId" integer REFERENCES advertisement_coupons(id) ON DELETE SET NULL,
  provider varchar(16) NOT NULL,
  "amountKes" integer NOT NULL,
  status varchar(16) NOT NULL DEFAULT 'pending',
  "providerReference" text,
  "phoneNumber" varchar(20),
  "failureReason" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "completedAt" timestamp
);

CREATE INDEX IF NOT EXISTS advertisement_payments_advertisement_idx
  ON advertisement_payments ("advertisementId");
CREATE INDEX IF NOT EXISTS advertisement_payments_provider_ref_idx
  ON advertisement_payments ("providerReference");
