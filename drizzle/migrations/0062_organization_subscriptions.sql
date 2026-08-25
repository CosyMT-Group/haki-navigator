-- Organization analytics subscriptions (Organization Intelligence Center gate).
--
-- No subscription/billing table existed anywhere in this codebase prior to
-- this (checked: only civic_poll_notification_subscriptions and
-- notice_subscriptions exist, both unrelated -- notification preferences,
-- not paid plans). This is additive and does not touch or duplicate the
-- canonical organizations/business_profiles identity.
--
-- No payment gateway (M-Pesa, Stripe, Paystack, etc.) is integrated
-- anywhere in this codebase -- confirmed by inspection before writing this
-- migration. "paid" plans are therefore modeled honestly as a real,
-- DB-backed request/activation flow (status starts "pending_payment", an
-- admin marks it "active" once payment is actually received out-of-band),
-- not a fabricated instant-success checkout. The trial plan needs no
-- payment step and activates immediately and automatically.
CREATE TABLE IF NOT EXISTS organization_subscriptions (
  id serial PRIMARY KEY,
  "organizationId" integer NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  plan varchar(16) NOT NULL, -- 'trial' | 'monthly' | 'annual'
  status varchar(24) NOT NULL DEFAULT 'pending_payment', -- 'active' | 'pending_payment' | 'expired' | 'cancelled'
  "amountKsh" integer, -- null for trial (free)
  "startedAt" timestamp,
  "expiresAt" timestamp,
  "requestedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "activatedByUserId" integer REFERENCES users(id) ON DELETE SET NULL,
  "activatedAt" timestamp,
  notes text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS organization_subscriptions_org_idx ON organization_subscriptions("organizationId");

-- At most one trial per organization, ever -- prevents restarting the free
-- month by re-registering or re-requesting.
CREATE UNIQUE INDEX IF NOT EXISTS organization_subscriptions_one_trial_per_org
  ON organization_subscriptions("organizationId")
  WHERE plan = 'trial';

COMMENT ON TABLE organization_subscriptions IS 'Real subscription state gating Organization Intelligence Center analytics access. One free trial per organization (auto-activated, 30 days), then paid monthly/annual plans that require real out-of-band payment before an admin activates them -- no payment gateway is integrated, so this never fakes instant checkout success.';
