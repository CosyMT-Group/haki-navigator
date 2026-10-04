/**
 * Organization Input Form -> Canonical Database Orchestration.
 *
 * The registration/edit form is the controlled entry point into the
 * canonical Organization Intelligence model, not a standalone CRUD screen
 * writing to a single table. One submission must coordinate writes across
 * every canonical structure this session's architecture work established:
 * organization_names, organization_classifications, organization_locations,
 * organization_contacts, organization_institution_type_links, and (on
 * first creation only) organization_verifications/organization_sources.
 *
 * This module is the SHARED logic both `registerOrganization` (create) and
 * `updateMyOrganization` (edit) call -- per the explicit requirement that
 * create and edit reuse the same canonical mapping rather than maintaining
 * two competing business-rule sets. Every write here is idempotent/upsert-
 * shaped (find-and-update where a row should already exist, insert only
 * when it doesn't) so calling this twice for the same organization never
 * creates duplicate names/locations/contacts/classifications.
 *
 * Must be called with a transaction handle (`tx` from `db.transaction(...)`)
 * -- a failure partway through must roll back the whole submission, never
 * leave a canonical organization row with no profile, or a profile with no
 * classification, sitting half-created.
 */
import { eq, and, ne } from "drizzle-orm";
import {
  organizationNames,
  organizationClassifications,
  organizationLocations,
  organizationContacts,
  organizationInstitutionTypes,
  organizationInstitutionTypeLinks,
  organizationVerifications,
  organizationSources,
  organizationSectorTaxonomy,
  jurisdictionAdministrativeLevels,
} from "../../drizzle/schema";

export interface OrganizationProfileInput {
  organizationId: number;
  name: string;
  acronym?: string | null;
  taxonomyNodeSlug?: string | null;
  institutionTypeLabel?: string | null;
  countyCode?: string | null;
  town?: string | null;
  area?: string | null;
  physicalAddress?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  websiteUrl?: string | null;
}

export interface TaxonomyPathNode { id: number; slug: string; label: string; parentSlug: string | null; level: number }

export interface OrganizationProfileWriteResult {
  classification: { path: TaxonomyPathNode[]; taxonomyNodeId: number; sectorLabel: string; subcategoryLabel: string | null } | null;
  location: { countyName: string | null } | null;
  contactsLinked: number;
  institutionTypeLinked: string | null;
  namesLinked: number;
}

/** Walks parentSlug upward from a node to the root, root-first order. */
async function resolveTaxonomyPath(tx: any, slug: string): Promise<TaxonomyPathNode[]> {
  const path: TaxonomyPathNode[] = [];
  let currentSlug: string | null = slug;
  let guard = 0;
  while (currentSlug && guard++ < 20) {
    const [node] = await tx.select({
      id: organizationSectorTaxonomy.id, slug: organizationSectorTaxonomy.slug,
      label: organizationSectorTaxonomy.label, parentSlug: organizationSectorTaxonomy.parentSlug,
      level: organizationSectorTaxonomy.level,
    }).from(organizationSectorTaxonomy).where(eq(organizationSectorTaxonomy.slug, currentSlug)).limit(1);
    if (!node) break;
    path.unshift(node);
    currentSlug = node.parentSlug;
  }
  return path;
}

export async function writeOrganizationCanonicalProfile(
  tx: any,
  input: OrganizationProfileInput,
  opts: { isCreate: boolean }
): Promise<OrganizationProfileWriteResult> {
  const result: OrganizationProfileWriteResult = {
    classification: null, location: null, contactsLinked: 0, institutionTypeLinked: null, namesLinked: 0,
  };

  // ─── Names: primary legal/trading name + acronym ─────────────────────────
  const existingPrimaryName = await tx.select({ id: organizationNames.id })
    .from(organizationNames)
    .where(and(eq(organizationNames.organizationId, input.organizationId), eq(organizationNames.isPrimary, true)))
    .limit(1);
  if (existingPrimaryName[0]) {
    await tx.update(organizationNames).set({ nameText: input.name, updatedAt: new Date() }).where(eq(organizationNames.id, existingPrimaryName[0].id));
  } else {
    await tx.insert(organizationNames).values({ organizationId: input.organizationId, nameText: input.name, nameType: "legal", isPrimary: true });
  }
  result.namesLinked++;

  if (input.acronym?.trim()) {
    const existingAcronym = await tx.select({ id: organizationNames.id })
      .from(organizationNames)
      .where(and(eq(organizationNames.organizationId, input.organizationId), eq(organizationNames.nameType, "acronym")))
      .limit(1);
    if (existingAcronym[0]) {
      await tx.update(organizationNames).set({ nameText: input.acronym.trim(), updatedAt: new Date() }).where(eq(organizationNames.id, existingAcronym[0].id));
    } else {
      await tx.insert(organizationNames).values({ organizationId: input.organizationId, nameText: input.acronym.trim(), nameType: "acronym", isPrimary: false });
    }
    result.namesLinked++;
  }

  // ─── Classification: resolve the deepest selected node + its ancestors ──
  // The form exposes exactly one classification selector, not an "add
  // another classification" affordance, so choosing a new value here means
  // REPLACE, not append. Any prior classification row for this organization
  // that isn't the newly selected node is deleted outright (not just
  // demoted to isPrimary=false) -- a demoted-but-retained row would still
  // match sector-scoped browsing (organization_classifications is joined by
  // taxonomyNodeId there, not filtered by isPrimary), silently leaving the
  // organization discoverable under a sector it was just moved out of.
  // Multi-classification remains structurally possible for a future
  // dedicated "add an additional classification" feature -- this form just
  // isn't that feature.
  if (input.taxonomyNodeSlug) {
    const path = await resolveTaxonomyPath(tx, input.taxonomyNodeSlug);
    if (path.length > 0) {
      const deepest = path[path.length - 1]!;
      await tx.delete(organizationClassifications)
        .where(and(
          eq(organizationClassifications.organizationId, input.organizationId),
          ne(organizationClassifications.taxonomyNodeId, deepest.id),
        ));
      const existingClassification = await tx.select({ id: organizationClassifications.id })
        .from(organizationClassifications)
        .where(and(eq(organizationClassifications.organizationId, input.organizationId), eq(organizationClassifications.taxonomyNodeId, deepest.id)))
        .limit(1);
      if (existingClassification[0]) {
        await tx.update(organizationClassifications).set({ isPrimary: true }).where(eq(organizationClassifications.id, existingClassification[0].id));
      } else {
        await tx.insert(organizationClassifications).values({
          organizationId: input.organizationId, taxonomyNodeId: deepest.id, isPrimary: true, classifiedBy: "self_submitted",
        });
      }
      result.classification = {
        path, taxonomyNodeId: deepest.id,
        sectorLabel: path[0]!.label,
        subcategoryLabel: path.length > 1 ? path[1]!.label : null,
      };
    }
  }

  // ─── Location: headquarters, county resolved to the real registry ───────
  if (input.area || input.town || input.countyCode || input.physicalAddress) {
    let administrativeAreaId: number | null = null;
    let countyName: string | null = null;
    if (input.countyCode) {
      const [county] = await tx.select({ id: jurisdictionAdministrativeLevels.id, name: jurisdictionAdministrativeLevels.name })
        .from(jurisdictionAdministrativeLevels)
        .where(eq(jurisdictionAdministrativeLevels.code, input.countyCode))
        .limit(1);
      // jurisdiction_administrative_levels.name is seeded with a " County"
      // suffix (scripts/seed-all-47-counties.ts: `${COUNTIES[i]} County`) --
      // fine as a dropdown label, but writing it verbatim here produced
      // "Nairobi County" alongside the plain "Nairobi" that every other
      // write path, KENYA_COUNTIES, and the countyCounts/Counties-Covered
      // stat already use, silently inflating the real 47-county count to
      // 48+ with a phantom duplicate county. Normalize to the plain form
      // this org's stored county actually gets compared/grouped against.
      if (county) { administrativeAreaId = county.id; countyName = county.name.replace(/\s+County$/i, ""); }
    }
    const existingLocation = await tx.select({ id: organizationLocations.id })
      .from(organizationLocations)
      .where(and(eq(organizationLocations.organizationId, input.organizationId), eq(organizationLocations.isPrimary, true)))
      .limit(1);
    const locationValues = {
      addressLine1: input.physicalAddress || input.area || null,
      city: input.town || input.area || null,
      administrativeAreaId,
      updatedAt: new Date(),
    };
    if (existingLocation[0]) {
      await tx.update(organizationLocations).set(locationValues).where(eq(organizationLocations.id, existingLocation[0].id));
    } else {
      await tx.insert(organizationLocations).values({
        organizationId: input.organizationId, locationType: "headquarters", isPrimary: true, ...locationValues,
      });
    }
    result.location = { countyName };
  }

  // ─── Contacts: phone + email, upserted by contactType ────────────────────
  async function upsertContact(contactType: string, value: string | null | undefined) {
    if (!value?.trim()) return;
    const existing = await tx.select({ id: organizationContacts.id })
      .from(organizationContacts)
      .where(and(eq(organizationContacts.organizationId, input.organizationId), eq(organizationContacts.contactType, contactType)))
      .limit(1);
    if (existing[0]) {
      await tx.update(organizationContacts).set({ value: value.trim() }).where(eq(organizationContacts.id, existing[0].id));
    } else {
      await tx.insert(organizationContacts).values({
        organizationId: input.organizationId, contactType, value: value.trim(), isPrimary: true,
      });
    }
    result.contactsLinked++;
  }
  await upsertContact("phone", input.contactPhone);
  await upsertContact("email", input.contactEmail);
  await upsertContact("website", input.websiteUrl);

  // ─── Institution type: only linked when it matches the real controlled
  // vocabulary -- never mints a new type from free text, matching this
  // project's "never force-classify without evidence" rule established
  // throughout this session's taxonomy work. Same replace-not-append
  // reasoning as classification above: the form has one selector, so a
  // prior link to a different type is deleted, not merely demoted, since
  // browseOrganizations's institutionTypeCode filter isn't isPrimary-aware
  // either. ──────────────────────────────────────────────────────────────
  if (input.institutionTypeLabel?.trim()) {
    const [typeRow] = await tx.select({ id: organizationInstitutionTypes.id, label: organizationInstitutionTypes.label })
      .from(organizationInstitutionTypes)
      .where(eq(organizationInstitutionTypes.label, input.institutionTypeLabel.trim()))
      .limit(1);
    if (typeRow) {
      await tx.delete(organizationInstitutionTypeLinks)
        .where(and(
          eq(organizationInstitutionTypeLinks.organizationId, input.organizationId),
          ne(organizationInstitutionTypeLinks.institutionTypeId, typeRow.id),
        ));
      const existingLink = await tx.select({ id: organizationInstitutionTypeLinks.id })
        .from(organizationInstitutionTypeLinks)
        .where(and(eq(organizationInstitutionTypeLinks.organizationId, input.organizationId), eq(organizationInstitutionTypeLinks.institutionTypeId, typeRow.id)))
        .limit(1);
      if (existingLink[0]) {
        await tx.update(organizationInstitutionTypeLinks).set({ isPrimary: true }).where(eq(organizationInstitutionTypeLinks.id, existingLink[0].id));
      } else {
        await tx.insert(organizationInstitutionTypeLinks).values({
          organizationId: input.organizationId, institutionTypeId: typeRow.id, isPrimary: true, classifiedBy: "self_submitted",
        });
      }
      result.institutionTypeLinked = typeRow.label;
    }
  }

  // ─── First-creation-only: initial verification record + provenance ─────
  if (opts.isCreate) {
    await tx.insert(organizationVerifications).values({
      organizationId: input.organizationId, verificationType: "identity", status: "unverified", verifiedBy: "self_attested",
    });
    await tx.insert(organizationSources).values({
      organizationId: input.organizationId, fieldName: "organization_profile", sourceType: "self_submitted",
      sourceReference: "Self-registration form",
    });
  }

  return result;
}
