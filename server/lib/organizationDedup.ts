/**
 * Cross-type duplicate detection for the canonical organization spine --
 * the identity-resolution choke point the Canonical Organization
 * Architecture calls for every organization-creation write path to use
 * (registerOrganization today; admin creation and future import/seed paths
 * should route through this same function rather than inserting directly).
 *
 * registerOrganization (routers/businesses.ts) previously checked only
 * whether the authenticated user already owned an organization -- nothing
 * stopped a second, unrelated registration of an organization that already
 * exists as a business_profiles, ckm_organisations, or institutions row
 * (the root cause behind real duplicates like Kenya Revenue Authority
 * existing as two separate canonical organizations -- see
 * scripts/merge-duplicate-organizations.ts for the 61-group cleanup this
 * caused). This is a soft, message-based guard, not a DB-level unique
 * constraint -- real organizations can legitimately share generic names, so
 * a hard constraint would block legitimate registrations; an exact-match
 * check with a clear, human-reviewable rejection is the safer bar.
 *
 * Checks organization_names first (the canonical name registry covering
 * every organization type, including its aliases/acronyms/former names --
 * broader coverage than matching only a profile table's own `name` column)
 * before falling back to the original three-table union pattern.
 */
import { ilike, eq, or, sql } from "drizzle-orm";
import { businessProfiles, ckmOrganisations, institutions } from "../../drizzle/schema";

export type OrganizationDedupKind = "business" | "government" | "institution";

export interface OrganizationDedupMatch {
  kind: OrganizationDedupKind;
  name: string;
  organizationId: number | null;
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

  // Broadest, cheapest check first: an exact normalized-name match against
  // the canonical name registry (covers every org type's primary name plus
  // every alias/acronym/former name recorded for it).
  const nameMatch = await db.execute(sql`
    SELECT o.id AS "organizationId", o."canonicalName",
      EXISTS (SELECT 1 FROM business_profiles b WHERE b."organizationId" = o.id) AS "hasBusiness",
      EXISTS (SELECT 1 FROM ckm_organisations c WHERE c."organizationId" = o.id) AS "hasCkm",
      EXISTS (SELECT 1 FROM institutions i WHERE i."organizationId" = o.id) AS "hasInstitution"
    FROM organization_names n
    JOIN organizations o ON o.id = n."organizationId"
    WHERE n."normalizedName" = lower(immutable_unaccent(${name})) AND o.status = 'active'
    LIMIT 1;
  `);
  const nameMatchRow = (nameMatch.rows ?? nameMatch)[0] as
    { organizationId: number; canonicalName: string; hasBusiness: boolean; hasCkm: boolean; hasInstitution: boolean } | undefined;
  if (nameMatchRow) {
    const kind: OrganizationDedupKind = nameMatchRow.hasBusiness ? "business" : nameMatchRow.hasCkm ? "government" : "institution";
    return { kind, name: nameMatchRow.canonicalName, organizationId: nameMatchRow.organizationId };
  }

  const bizConditions = [ilike(businessProfiles.name, name)];
  if (websiteUrl) bizConditions.push(eq(businessProfiles.websiteUrl, websiteUrl));
  if (registrationNumber) bizConditions.push(eq(businessProfiles.registrationNumber, registrationNumber));

  const ckmConditions = [ilike(ckmOrganisations.name, name)];
  if (websiteUrl) ckmConditions.push(eq(ckmOrganisations.website, websiteUrl));
  if (registrationNumber) ckmConditions.push(eq(ckmOrganisations.registrationNumber, registrationNumber));

  const instConditions = [ilike(institutions.name, name)];
  if (websiteUrl) instConditions.push(eq(institutions.websiteUrl, websiteUrl));

  const [bizRows, ckmRows, instRows] = await Promise.all([
    db.select({ name: businessProfiles.name, organizationId: businessProfiles.organizationId }).from(businessProfiles).where(or(...bizConditions)).limit(1),
    db.select({ name: ckmOrganisations.name, organizationId: ckmOrganisations.organizationId }).from(ckmOrganisations).where(or(...ckmConditions)).limit(1),
    db.select({ name: institutions.name, organizationId: institutions.organizationId }).from(institutions).where(or(...instConditions)).limit(1),
  ]);

  if (bizRows[0]) return { kind: "business", name: bizRows[0].name, organizationId: bizRows[0].organizationId };
  if (ckmRows[0]) return { kind: "government", name: ckmRows[0].name, organizationId: ckmRows[0].organizationId };
  if (instRows[0]) return { kind: "institution", name: instRows[0].name, organizationId: instRows[0].organizationId };
  return null;
}
