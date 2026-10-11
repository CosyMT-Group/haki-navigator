/**
 * Organization membership authorization primitive (Foundational Remediation
 * reconciliation, Section 13).
 *
 * user -> organization_membership -> role -> scope -> permission -> action
 *
 * A single, shared enforcement path for any future organization-scoped
 * procedure. Not wired into any procedure yet -- nothing in the current
 * codebase requires organization-membership authorization (OIC still uses
 * the single-owner business_profiles.claimedByUserId pattern via
 * businesses.getMyOicAuthorization, which remains untouched). This exists
 * so the risk/evidence/verification layer (a later, separately-gated
 * phase) has a real, tested primitive to build on rather than each router
 * inventing its own membership-checking logic -- the exact inconsistency
 * Phase 2 found across ckm.ts/governance.ts/udre.ts.
 *
 * Authentication (who is this request from) is unchanged and untouched --
 * this only answers "may this already-authenticated user act for this
 * organization, at this role, in this scope."
 */
import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { businessProfiles, organizationMemberships } from "../../drizzle/schema";
import type { getDb } from "../db";
import { ENV } from "./env";

export const ORG_ROLES = ["owner", "admin", "editor", "contributor", "verifier", "viewer", "delegated"] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

// Role rank for minRole comparisons. "delegated" and "editor" are treated
// as peers (both above contributor/verifier, below admin/owner) -- a
// delegated user acts on the organization's behalf without full admin
// rights, matching ADR-002's definition, not a strictly linear hierarchy
// with every other role.
const ROLE_RANK: Record<OrgRole, number> = {
  viewer: 0,
  contributor: 1,
  verifier: 2,
  editor: 3,
  delegated: 3,
  admin: 4,
  owner: 5,
};

export type OrgAccessResult = {
  membershipId: number;
  role: OrgRole;
  scopeType: "organization" | "presence";
};

/**
 * Verify the requesting user has an active membership in `organizationId`
 * at or above `minRole`. If the membership is presence-scoped, the caller
 * must also provide the matching `presenceId` -- an organization-level
 * membership implicitly covers every presence beneath it (inheritance is
 * one-directional: organization-scoped inherits down, presence-scoped
 * never inherits up), per ADR-002.
 *
 * Throws FORBIDDEN for: no membership, revoked/suspended/pending
 * membership, wrong presence scope, or insufficient role. Never throws a
 * different error class for "doesn't exist" vs. "not authorized" --
 * deliberately, so this cannot be used to enumerate which organizations
 * exist.
 */
export async function requireOrgAccess(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  userId: number,
  organizationId: number,
  minRole: OrgRole,
  presenceId?: number,
): Promise<OrgAccessResult> {
  const [membership] = await db
    .select()
    .from(organizationMemberships)
    .where(
      and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.userId, userId),
        eq(organizationMemberships.status, "active"),
      ),
    )
    .limit(1);

  if (!membership) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Not an active member of this organization." });
  }

  const scopeType = membership.scopeType as "organization" | "presence";
  if (scopeType === "presence") {
    if (presenceId === undefined || membership.scopePresenceId !== presenceId) {
      throw new TRPCError({ code: "FORBIDDEN", message: "This membership is scoped to a different presence." });
    }
  }

  const role = membership.role as OrgRole;
  if (ROLE_RANK[role] < ROLE_RANK[minRole]) {
    throw new TRPCError({ code: "FORBIDDEN", message: `Requires ${minRole} role or higher.` });
  }

  return { membershipId: membership.id, role, scopeType };
}

export type OicViewTarget = {
  /** business_profiles.id -- kept consistent with the existing
   * getMyOicAuthorization/getMyOrganizationOperations convention, which has
   * always called this "organizationId" despite it being the profile id,
   * not organizations.id. Not renamed here to avoid a wider breaking change. */
  organizationId: number;
  organizationSlug: string;
  organizationName: string;
  viewMode: "owner" | "member" | "admin-dev-access";
  primaryColor: string | null;
  secondaryColor: string | null;
  accentColor: string | null;
  logoUrl: string | null;
  industry: string | null;
  category: string;
  verificationStatus: string;
};

/**
 * Resolves whether the given user may view a SPECIFIC organization's
 * Intelligence Center by slug -- the investigative counterpart to "my own
 * organization" (getMyOicAuthorization/getMyOrganizationOperations with no
 * slug, both untouched by this function). Three ways in, checked in order:
 *
 *   1. Real ownership (business_profiles.claimedByUserId).
 *   2. Real organization_memberships row (any active role).
 *   3. Admin + explicit ORGANIZATION_ANALYTICS_DEV_ACCESS=true (never true
 *      in production -- see ENV.orgAnalyticsDevAccessEnabled). This is a
 *      development investigation path, not a permission grant: it is never
 *      persisted, never implied by role alone, and re-evaluated on every call.
 *
 * Never distinguishes "organization doesn't exist" from "not authorized" in
 * its return value, matching requireOrgAccess's own anti-enumeration stance.
 */
export async function resolveOicViewTarget(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  user: { id: number; role: string },
  organizationSlug: string,
): Promise<OicViewTarget | null> {
  const [target] = await db
    .select({
      id: businessProfiles.id,
      slug: businessProfiles.slug,
      name: businessProfiles.name,
      organizationId: businessProfiles.organizationId,
      claimedByUserId: businessProfiles.claimedByUserId,
      primaryColor: businessProfiles.primaryColor,
      secondaryColor: businessProfiles.secondaryColor,
      accentColor: businessProfiles.accentColor,
      logoUrl: businessProfiles.logoUrl,
      industry: businessProfiles.industry,
      category: businessProfiles.category,
      verificationStatus: businessProfiles.verificationStatus,
    })
    .from(businessProfiles)
    .where(eq(businessProfiles.slug, organizationSlug))
    .limit(1);

  if (!target) return null;

  const colors = { primaryColor: target.primaryColor, secondaryColor: target.secondaryColor, accentColor: target.accentColor };
  const identity = { logoUrl: target.logoUrl, industry: target.industry, category: target.category, verificationStatus: target.verificationStatus };

  if (target.claimedByUserId === user.id) {
    return { organizationId: target.id, organizationSlug: target.slug, organizationName: target.name, viewMode: "owner", ...colors, ...identity };
  }

  if (target.organizationId) {
    const [membership] = await db
      .select({ id: organizationMemberships.id })
      .from(organizationMemberships)
      .where(
        and(
          eq(organizationMemberships.organizationId, target.organizationId),
          eq(organizationMemberships.userId, user.id),
          eq(organizationMemberships.status, "active"),
        ),
      )
      .limit(1);
    if (membership) {
      return { organizationId: target.id, organizationSlug: target.slug, organizationName: target.name, viewMode: "member", ...colors, ...identity };
    }
  }

  if (user.role === "admin" && ENV.orgAnalyticsDevAccessEnabled) {
    return { organizationId: target.id, organizationSlug: target.slug, organizationName: target.name, viewMode: "admin-dev-access", ...colors, ...identity };
  }

  return null;
}
