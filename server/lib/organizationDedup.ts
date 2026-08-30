/**
 * Cross-type duplicate detection for the canonical organization spine.
 *
 * registerOrganization (routers/businesses.ts) previously checked only
 * whether the authenticated user already owned an organization -- nothing
 * stopped a second, unrelated registration of an organization that already
 * exists as a business_profiles, ckm_organisations, or institutions row
 * (the root cause behind real duplicates like Kenya Revenue Authority
 * existing as two separate canonical organizations). This is a soft,
 * message-based guard, not a DB-level unique constraint -- real
 * organizations can legitimately share generic names, so a hard constraint
 * would block legitimate registrations; an exact-match check with a clear,
 * human-reviewable rejection is the safer bar.
 *
 * Reuses the same three-table union pattern already proven in
 * routers/organizations.ts's `search` procedure.
 */
import { ilike, eq, or } from "drizzle-orm";
import { businessProfiles, ckmOrganisations, institutions } from "../../drizzle/schema";

export type OrganizationDedupKind = "business" | "government" | "institution";

export interface OrganizationDedupMatch {
  kind: OrganizationDedupKind;
  name: string;
}

export interface FindLikelyExistingOrganizationParams {
  name: string;
  websiteUrl?: string | null;
  registrationNumber?: string | null;
}

export async function findLikelyExistingOrganization(
  db: any,
  params: FindLikelyExistingOrganizationParams
): Promise<OrganizationDedupMatch | null> {
  const name = params.name.trim();
  const websiteUrl = params.websiteUrl?.trim() || undefined;
  const registrationNumber = params.registrationNumber?.trim() || undefined;

  const bizConditions = [ilike(businessProfiles.name, name)];
  if (websiteUrl) bizConditions.push(eq(businessProfiles.websiteUrl, websiteUrl));
  if (registrationNumber) bizConditions.push(eq(businessProfiles.registrationNumber, registrationNumber));

  const ckmConditions = [ilike(ckmOrganisations.name, name)];
  if (websiteUrl) ckmConditions.push(eq(ckmOrganisations.website, websiteUrl));
  if (registrationNumber) ckmConditions.push(eq(ckmOrganisations.registrationNumber, registrationNumber));

  const instConditions = [ilike(institutions.name, name)];
  if (websiteUrl) instConditions.push(eq(institutions.websiteUrl, websiteUrl));

  const [bizRows, ckmRows, instRows] = await Promise.all([
    db.select({ name: businessProfiles.name }).from(businessProfiles).where(or(...bizConditions)).limit(1),
    db.select({ name: ckmOrganisations.name }).from(ckmOrganisations).where(or(...ckmConditions)).limit(1),
    db.select({ name: institutions.name }).from(institutions).where(or(...instConditions)).limit(1),
  ]);

  if (bizRows[0]) return { kind: "business", name: bizRows[0].name };
  if (ckmRows[0]) return { kind: "government", name: ckmRows[0].name };
  if (instRows[0]) return { kind: "institution", name: instRows[0].name };
  return null;
}
