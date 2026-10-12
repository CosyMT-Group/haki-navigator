import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { users, businessProfiles, organizationMemberships } from "../drizzle/schema";
import { eq, and, sql } from "drizzle-orm";

// Populates a real, publicly-sourced organization (LIFCOT Limited, the
// Kenya entity of LifeFirst Concepts & Technologies -- water/wastewater/
// sanitation group, www.life-first.in) as a fully-filled benchmark profile,
// using the app's REAL tRPC procedures (not a bespoke insert script) so the
// result is byte-identical to what the actual UI would produce. Every field
// below was read directly off the company's public website on 2026-10-06 --
// nothing fabricated. The org ends up UNCLAIMED (no fictitious "owner"
// account) since LIFCOT never actually registered on HAKI themselves --
// HAKI staff can edit it going forward via the new admin-edit-any-org
// capability (?org=<slug> on /organizations/edit).

function makeStewardContext(userId: number): TrpcContext {
  return {
    user: { id: userId, role: "admin", openId: `haki-benchmark-steward-${userId}`, name: "HAKI Benchmark Curator" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection available");
  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  if (((sanity.rows ?? sanity)[0] as any).n < 1000) throw new Error("Refusing to proceed -- wrong database.");

  const stewardId = 888_777_050;
  const [existingSteward] = await db.select({ id: users.id }).from(users).where(eq(users.id, stewardId)).limit(1);
  if (!existingSteward) {
    await db.insert(users).values({ id: stewardId, openId: `haki-benchmark-steward-${stewardId}`, name: "HAKI Benchmark Curator", role: "admin" });
  }
  const ctx = makeStewardContext(stewardId);
  const caller = appRouter.createCaller(ctx);

  const [existing] = await db.select({ id: businessProfiles.id, slug: businessProfiles.slug })
    .from(businessProfiles).where(eq(businessProfiles.name, "LIFCOT Limited")).limit(1);

  let businessProfileId: number;
  let slug: string;

  if (existing) {
    console.log("LIFCOT Limited already exists:", existing);
    businessProfileId = existing.id;
    slug = existing.slug;
  } else {
    const registered = await caller.businesses.registerOrganization({
      name: "LIFCOT Limited",
      acronym: "LIFCOT",
      taxonomyNodeSlug: "water-wastewater-sanitation-engineering",
      institutionType: "Subsidiary",
      industry: "Water, Wastewater & Sanitation Solutions",
      contactPersonName: "Kipkoros Kandie",
      contactEmail: "mdken@life-first.in",
      contactPhone: "+254 721 796515",
      area: "Nairobi CBD",
      countyCode: "KE-047",
      town: "Nairobi",
      physicalAddress: "Luther Plaza, Nyerere Road, P.O Box 161 - 00100, Nairobi, Kenya",
      description: "LIFCOT Limited is the Kenya entity of LifeFirst Concepts & Technologies, a water, wastewater and sanitation solutions group founded in 2019 in Pune, India by Sagar Shah and Gajanan Ghule. The group has delivered 500+ water, wastewater and sanitation projects treating 50+ million litres per day for government and private clients, and is ISO 9001:2015 and CE certified, compliant with CPCB, MPCB and Zero Liquid Discharge (ZLD) norms. In Kenya, LIFCOT is led by Managing Director Kipkoros Kandie.",
      websiteUrl: "https://www.life-first.in",
      logoUrl: "https://res.cloudinary.com/dsvfcckqy/image/upload/f_auto,q_auto/v1755163758/Logo_Mark_cxtx7h.png",
    });
    businessProfileId = registered.id;
    slug = registered.slug;
    console.log("Registered:", registered);
  }

  await caller.businesses.adminVerifyBusiness({ id: businessProfileId });
  console.log("Verified + activated.");

  await caller.businesses.updateMyOrganization({
    targetBusinessProfileId: businessProfileId,
    socialLinks: {
      linkedin: "https://www.linkedin.com/company/lifefirstconceptsandtechnologies",
      twitter: "https://x.com/lifefirstindia",
      facebook: "https://www.facebook.com/share/14HnstPQUQW/",
      instagram: "https://www.instagram.com/lifefirstconcepts",
    },
  });
  console.log("Social links set.");

  const locations = [
    { locationName: "India Headquarters & Manufacturing Facility", locationType: "Headquarters" as const, country: "India", town: "Pune", address: "Gat. No 1086, Next to Wadki Timber Market, Pune Saswad Road, Wadki, Pune - 412308, Maharashtra, India", phone: "+91 9011 677 277", email: "sales@life-first.in" },
    { locationName: "LifeFirst Concepts & Technologies (Private) Limited", locationType: "Regional Office" as const, country: "Zimbabwe", town: "Harare", address: "29 College Road, New Alexandra Park, Harare", phone: "+263 787 196333", email: "export@life-first.in" },
    { locationName: "LifeFirst Concepts & Technologies (Pty) Limited", locationType: "Regional Office" as const, country: "South Africa", town: "Cape Town", address: "282 Tryall Road, Cape Town, Western Cape, 7441", phone: "+27 72 777 0653", email: "mdsa@life-first.in" },
    { locationName: "LifeFirst Europe", locationType: "Regional Office" as const, country: "Netherlands", town: "Utrecht", address: "Oosterlengte 57, 3454 RH, De Meern, Utrecht", phone: "+31 6 44118794", email: "nitin@life-first.in" },
    { locationName: "LifeFirst Water & Environmental Solutions Limited", locationType: "Regional Office" as const, country: "Nigeria", town: "Lagos", address: "No 161, Ajao Road, Ikeja, Lagos State, Nigeria", phone: "+234 806 393 6747", email: "nigbd@life-first.in" },
    { locationName: "Mumbai Project Office", locationType: "Project Office" as const, country: "India", town: "Mumbai" },
    { locationName: "Nagpur Project Office", locationType: "Project Office" as const, country: "India", town: "Nagpur" },
    { locationName: "Aurangabad Project Office", locationType: "Project Office" as const, country: "India", town: "Aurangabad" },
    { locationName: "Chandrapur Project Office", locationType: "Project Office" as const, country: "India", town: "Chandrapur" },
    { locationName: "Panvel Project Office", locationType: "Project Office" as const, country: "India", town: "Panvel" },
    { locationName: "Nanded Project Office", locationType: "Project Office" as const, country: "India", town: "Nanded" },
    { locationName: "Latur Project Office", locationType: "Project Office" as const, country: "India", town: "Latur" },
    { locationName: "Solapur Project Office", locationType: "Project Office" as const, country: "India", town: "Solapur" },
  ];
  for (const loc of locations) {
    await caller.businesses.addMyBusinessLocation({ ...loc, targetBusinessProfileId: businessProfileId });
  }
  console.log(`Added ${locations.length} locations.`);

  const offerings = [
    { offeringType: "service" as const, offeringName: "Water Treatment", description: "Comprehensive water purification systems for clean and safe drinking water.", category: "Water & Sanitation" },
    { offeringType: "service" as const, offeringName: "Wastewater Treatment", description: "Advanced wastewater treatment solutions for industrial and municipal applications.", category: "Water & Sanitation" },
    { offeringType: "service" as const, offeringName: "Sanitation Solutions", description: "Sustainable sanitation systems for environmental protection.", category: "Water & Sanitation" },
    { offeringType: "service" as const, offeringName: "Hydration Monitoring Systems", description: "Smart, IoT-enabled monitoring systems for real-time water quality control.", category: "Water & Sanitation" },
    { offeringType: "service" as const, offeringName: "Operation & Maintenance", description: "Ongoing operation and maintenance support for installed water, wastewater and sanitation systems.", category: "Water & Sanitation" },
    { offeringType: "service" as const, offeringName: "Consultation", description: "Engineering consultation for customised water, wastewater and sanitation solutions.", category: "Water & Sanitation" },
  ];
  for (const off of offerings) {
    await caller.businesses.addMyBusinessOffering({ ...off, targetBusinessProfileId: businessProfileId });
  }
  console.log(`Added ${offerings.length} offerings.`);

  const announcement = await caller.businesses.publishAnnouncement({
    businessProfileId,
    title: "Profile spotlight: LIFCOT Limited (LifeFirst Group)",
    category: "Announcements",
    summary: "Water, wastewater & sanitation specialist LIFCOT Limited (Kenya entity of the LifeFirst Group) is now fully profiled on HAKI Navigator.",
    content: "LIFCOT Limited, the Kenya entity of LifeFirst Concepts & Technologies, is now fully profiled on HAKI Navigator. Founded in 2019 in Pune, India, the group has delivered 500+ water, wastewater and sanitation projects treating 50+ million litres per day, and is ISO 9001:2015 and CE certified. Compiled from the company's public materials (life-first.in) as a reference profile.",
    imageUrl: "https://res.cloudinary.com/dsvfcckqy/image/upload/f_auto,q_auto/v1766260081/logo_and_text_mark_with_tm_mtomnl.png",
    priority: "normal",
  });
  console.log("Announcement published:", announcement.id);

  // Unclaim: LIFCOT never actually registered on HAKI themselves -- this is
  // a HAKI-curated reference profile, not a self-registered one, so it
  // should read as unclaimed/admin-managed like the platform's other
  // reference organizations (government bodies, etc.), not falsely
  // attributed to a fictitious "owner" account.
  await db.update(businessProfiles).set({ claimedByUserId: null, claimStatus: "unclaimed" }).where(eq(businessProfiles.id, businessProfileId));
  const [profile] = await db.select({ organizationId: businessProfiles.organizationId }).from(businessProfiles).where(eq(businessProfiles.id, businessProfileId)).limit(1);
  if (profile?.organizationId) {
    await db.delete(organizationMemberships).where(and(eq(organizationMemberships.organizationId, profile.organizationId), eq(organizationMemberships.userId, stewardId)));
  }
  console.log("Unclaimed -- now admin-managed reference profile.");

  console.log("\nDONE. Profile slug:", slug, "| businessProfileId:", businessProfileId);
  console.log("Public profile: /directory/" + slug);
  console.log("Admin edit: /organizations/edit?org=" + slug);
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
