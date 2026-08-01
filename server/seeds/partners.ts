import { getDb } from "../db";
import { servicePartners, ckmOrganisations } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

export async function seedPartners(overrideDb?: any) {
  const db = overrideDb || (await getDb());
  if (!db) return;

  console.log("[SeedPartners] Seeding verified partners & civic institutions...");

  const partners = [
    {
      name: "Haki Navigator Secretariat",
      slug: "haki-navigator",
      partnerType: "legal_aid" as const,
      logoUrl: "/haki-logo.svg",
      description: "Kenya's premier civic and legal navigation platform guiding citizens and organizations through official statutory processes, public consultations, and legal aid rights.",
      websiteUrl: "https://hakinavigator.org",
      isVerified: true,
      verificationDate: new Date(),
    },
    {
      name: "Kituo Cha Haki (Legal Advice Centre)",
      slug: "kituo-cha-haki",
      partnerType: "legal_aid" as const,
      logoUrl: "/haki-logo.svg",
      description: "Leading non-governmental legal aid organization empowering poor and marginalized communities in Kenya through free legal representation and paralegal training.",
      websiteUrl: "https://kituochasheria.or.ke",
      isVerified: true,
      verificationDate: new Date(),
    },
    {
      name: "FIDA Kenya (Federation of Women Lawyers)",
      slug: "fida-kenya",
      partnerType: "legal_aid" as const,
      description: "Premier non-profit women's rights organization offering pro-bono legal counsel, family mediation, and protection from domestic abuse.",
      websiteUrl: "https://fidakenya.org",
      isVerified: true,
      verificationDate: new Date(),
    },
    {
      name: "Huduma Kenya National Secretariat",
      slug: "huduma-kenya",
      partnerType: "government_agency" as const,
      description: "Government program providing integrated public service delivery across 52 Huduma Centers in 47 counties.",
      websiteUrl: "https://hudumakenya.go.ke",
      isVerified: true,
      verificationDate: new Date(),
    },
    {
      name: "Law Society of Kenya (LSK) Legal Aid Committee",
      slug: "lsk-legal-aid",
      partnerType: "legal_aid" as const,
      description: "Statutory bar association coordinating pro-bono advocate representation for indigent litigants.",
      websiteUrl: "https://lsk.or.ke",
      isVerified: true,
      verificationDate: new Date(),
    },
  ];

  for (const p of partners) {
    try {
      const [existing] = await db
        .select()
        .from(servicePartners)
        .where(eq(servicePartners.slug, p.slug))
        .limit(1);

      if (!existing) {
        await db.insert(servicePartners).values(p);
      }
    } catch (e: any) {
      console.warn("[SeedPartners] Partner insert note:", e.message);
    }
  }

  // Also seed Organisations in ckmOrganisations
  const orgs = [
    {
      slug: "haki-navigator-sec",
      jurisdictionCode: "KE",
      name: "Haki Navigator Secretariat",
      acronym: "HAKI",
      orgType: "ngo",
      logoUrl: "/haki-logo.svg",
      description: "National civic and legal navigation platform secretariat.",
      website: "https://hakinavigator.org",
      verificationStatus: "verified",
      lastVerifiedAt: new Date(),
      isActive: true,
    },
    {
      slug: "huduma-kenya-sec",
      jurisdictionCode: "KE",
      name: "Huduma Kenya Secretariat",
      acronym: "HUDUMA",
      orgType: "government",
      description: "National public service delivery secretariat.",
      website: "https://hudumakenya.go.ke",
      verificationStatus: "verified",
      lastVerifiedAt: new Date(),
      isActive: true,
    },
    {
      slug: "national-police-service",
      jurisdictionCode: "KE",
      name: "National Police Service",
      acronym: "NPS",
      orgType: "government",
      description: "Kenya law enforcement service.",
      website: "https://nationalpolice.go.ke",
      verificationStatus: "verified",
      lastVerifiedAt: new Date(),
      isActive: true,
    },
  ];

  for (const o of orgs) {
    const [existing] = await db
      .select()
      .from(ckmOrganisations)
      .where(eq(ckmOrganisations.slug, o.slug))
      .limit(1);

    if (!existing) {
      await db.insert(ckmOrganisations).values(o);
    }
  }

  console.log("[SeedPartners] Seeding completed.");
}
