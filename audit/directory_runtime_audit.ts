import { getDb } from "../server/db";
import { businessProfiles, ckmOrganisations } from "../drizzle/schema";

function asArray(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

function countBy<T extends Record<string, any>>(rows: T[], key: keyof T) {
  return rows.reduce<Record<string, number>>((acc, row) => {
    const value = String(row[key] ?? "missing");
    acc[value] = (acc[value] ?? 0) + 1;
    return acc;
  }, {});
}

function duplicates<T extends Record<string, any>>(rows: T[], key: keyof T) {
  return Object.entries(countBy(rows, key)).filter(([, count]) => count > 1).map(([value, count]) => ({ value, count }));
}

const db = await getDb();
if (!db) throw new Error("Database unavailable");

const businesses = await db.select().from(businessProfiles);
const organisations = await db.select().from(ckmOrganisations);

const businessCompleteness = businesses.map((row: any) => {
  const contactVerification = row.contactVerification && typeof row.contactVerification === "object" ? row.contactVerification : {};
  const metadata = row.metadata && typeof row.metadata === "object" ? row.metadata : {};
  const sourceUrl = contactVerification.sourceUrl ?? contactVerification.supportingSources?.[0] ?? metadata.sourceUrl ?? metadata.sourceReferences?.[0] ?? null;
  const required = [
    ["name", row.name], ["category", row.category], ["industry", row.industry], ["contactEmail", row.contactEmail],
    ["contactPhone", row.contactPhone], ["websiteUrl", row.websiteUrl], ["physicalAddress", row.physicalAddress],
    ["county", row.county], ["country", row.country], ["registrationStatus", row.registrationStatus],
    ["yearEstablished", row.yearEstablished], ["sourceUrl", sourceUrl], ["lastVerifiedAt", contactVerification.lastVerifiedAt ?? null],
  ];
  return { slug: row.slug, name: row.name, verificationStatus: row.verificationStatus, missing: required.filter(([, value]) => value === null || value === undefined || value === "").map(([key]) => key), sourceUrl };
});

const organisationCompleteness = organisations.map((row: any) => {
  const metadata = row.metadata && typeof row.metadata === "object" ? row.metadata : {};
  const sourceUrl = metadata.sourceUrl ?? metadata.sourceReferences?.[0] ?? metadata.sources?.[0] ?? null;
  const required = [
    ["name", row.name], ["orgType", row.orgType], ["website", row.website], ["registrationNumber", row.registrationNumber],
    ["sourceUrl", sourceUrl], ["lastVerifiedAt", row.lastVerifiedAt],
  ];
  return { slug: row.slug, name: row.name, verificationStatus: row.verificationStatus, missing: required.filter(([, value]) => value === null || value === undefined || value === "").map(([key]) => key), sourceUrl };
});

console.log(JSON.stringify({
  businessProfiles: {
    total: businesses.length,
    verificationStatuses: countBy(businesses, "verificationStatus"),
    duplicateSlugs: duplicates(businesses, "slug"),
    duplicateNames: duplicates(businesses, "name"),
    withSourceUrl: businessCompleteness.filter(row => row.sourceUrl).length,
    completeRequiredFieldSets: businessCompleteness.filter(row => row.missing.length === 0).length,
    records: businessCompleteness,
  },
  ckmOrganisations: {
    total: organisations.length,
    verificationStatuses: countBy(organisations, "verificationStatus"),
    duplicateSlugs: duplicates(organisations, "slug"),
    duplicateNames: duplicates(organisations, "name"),
    withSourceUrl: organisationCompleteness.filter(row => row.sourceUrl).length,
    completeRequiredFieldSets: organisationCompleteness.filter(row => row.missing.length === 0).length,
    records: organisationCompleteness,
  },
}, null, 2));
