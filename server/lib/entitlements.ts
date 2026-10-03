/**
 * Centralized entitlement service -- HAKI commercial packages Phase 2
 * (2026-10-02). Every feature gate anywhere in the app should resolve
 * through this module rather than re-implementing its own ad-hoc
 * "is there an active row" check (the pattern the OIC paywall used before
 * this existed, now generalized).
 *
 * Deliberately computes the effective plan live from organization_
 * subscriptions on every call rather than caching it on a mirror column
 * (e.g. organizations.currentPlan) -- this session independently found and
 * fixed a real data-integrity bug caused by exactly that pattern drifting
 * out of sync (business_profiles.institutionType vs. the real
 * organization_institution_type_links table, 299 stale rows). An
 * organization's plan is cheap to compute and must never be allowed to
 * disagree with its own subscription history.
 */
import { eq, and, desc } from "drizzle-orm";
import { organizationSubscriptions, organizationPlans } from "../../drizzle/schema";

/**
 * The highest-tier organization_plans.slug this organization currently has
 * an active, non-expired subscription for -- "starter" if none exists
 * (every organization is at least Starter for free, with no row needed to
 * represent that).
 */
export async function getEffectivePlanSlug(db: any, organizationId: number): Promise<string> {
  const rows = await db
    .select({ planSlug: organizationSubscriptions.planSlug, status: organizationSubscriptions.status, expiresAt: organizationSubscriptions.expiresAt })
    .from(organizationSubscriptions)
    .where(eq(organizationSubscriptions.organizationId, organizationId));

  const now = new Date();
  const active = rows.filter((r: any) => r.status === "active" && (!r.expiresAt || new Date(r.expiresAt) > now));
  if (active.length === 0) return "starter";

  const plans = await db.select({ slug: organizationPlans.slug, sortOrder: organizationPlans.sortOrder }).from(organizationPlans);
  const sortOrderBySlug = new Map<string, number>(plans.map((p: any) => [p.slug, p.sortOrder]));

  let best = active[0].planSlug;
  let bestOrder = sortOrderBySlug.get(best) ?? 0;
  for (const row of active) {
    const order = sortOrderBySlug.get(row.planSlug) ?? 0;
    if (order > bestOrder) { best = row.planSlug; bestOrder = order; }
  }
  return best;
}

/** Whether this organization's effective plan meets or exceeds the required tier. */
export async function canAccess(db: any, organizationId: number, requiredPlanSlug: string): Promise<boolean> {
  const effectiveSlug = await getEffectivePlanSlug(db, organizationId);
  if (effectiveSlug === requiredPlanSlug) return true;

  const plans = await db.select({ slug: organizationPlans.slug, sortOrder: organizationPlans.sortOrder }).from(organizationPlans);
  const sortOrderBySlug = new Map<string, number>(plans.map((p: any) => [p.slug, p.sortOrder]));
  const effectiveOrder = sortOrderBySlug.get(effectiveSlug) ?? 0;
  const requiredOrder = sortOrderBySlug.get(requiredPlanSlug) ?? 0;
  return effectiveOrder >= requiredOrder;
}
