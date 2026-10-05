/**
 * QA/browser-testing setup for HAKI Navigator's own org profile and the
 * existing AgriHQ Africa test fixture -- requested so both can be clicked
 * through end-to-end (directory listing, public profile, Edit Organization
 * form, Business Dashboard, and the 7-screen OIC Command Center) with real
 * content instead of empty states.
 *
 * Uses the REAL tRPC procedures (appRouter.createCaller), never direct
 * table writes, exactly like scripts/seed-cipe-kenya-test-polls.ts -- every
 * value set here goes through the same Zod validation and business logic
 * the actual forms call, so running this script is itself a smoke test of
 * those forms/mutations.
 *
 * HAKI (organizations.id=644, "Haki Navigator Technologies Ltd") existed as
 * a bare canonical organization with no business_profile -- there was no
 * real form to attach one to an existing org, only to register a brand new
 * one (which would have been rejected as a duplicate). This script uses the
 * new adminAttachBusinessProfile mutation (added alongside this script) to
 * fix that gap, then runs the normal submitClaimRequest -> adminApproveClaim
 * flow so ownership lands on the real HAKI admin account (hakinavigator@
 * gmail.com, Google-OAuth login, already used today) -- no new credentials
 * needed for HAKI.
 *
 * AgriHQ Africa (organizations.id=3388) already existed as a real claimed
 * profile (owner: agrihq.africa@gmail.com, password login) from earlier
 * session work -- this script only fills in what was missing (social
 * links, a sample event, a sample announcement, activates its existing
 * pending subscription request) and resets its password via the real
 * request/reset-password mutations so there's a known login to hand back.
 *
 * Safe to re-run for the social/event/announcement/subscription steps
 * (events/announcements will add additional rows each run, same as using
 * the real forms twice); the HAKI attach/claim/verify steps detect and skip
 * work that's already done.
 *
 * Run manually: npx tsx scripts/seed-test-org-profiles-haki-agrihq.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });

import { appRouter } from "../server/routers";
import type { TrpcContext } from "../server/_core/context";
import { getDb } from "../server/db";
import { users, businessProfiles, businessClaims } from "../drizzle/schema";
import { eq, desc } from "drizzle-orm";

const HAKI_ORGANIZATION_ID = 644;
// hakinavigator@gmail.com exists as TWO user rows (ids 41 role=user, 11834
// role=admin) -- use the id directly, not the email, to avoid picking the
// non-admin duplicate.
const HAKI_ADMIN_USER_ID = 11834;
const AGRIHQ_BUSINESS_PROFILE_ID = 3323;
const AGRIHQ_OWNER_EMAIL = "agrihq.africa@gmail.com"; // role=admin, password login -- real existing test fixture
const AGRIHQ_NEW_PASSWORD = "AgriHQ-Test-2026!";
const AGRIHQ_PENDING_SUBSCRIPTION_ID = 4;

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function callerForEmail(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) throw new Error(`User with email ${email} not found`);
  return { caller: appRouter.createCaller(makeContext(user)), user };
}

async function callerForId(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, id: number) {
  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) throw new Error(`User id=${id} not found`);
  return { caller: appRouter.createCaller(makeContext(user)), user };
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No database connection");

  console.log(`=== HAKI Navigator (organizations.id=${HAKI_ORGANIZATION_ID}) ===`);

  const { caller: adminCaller, user: hakiAdmin } = await callerForId(db, HAKI_ADMIN_USER_ID);
  console.log(`Using HAKI admin account: ${hakiAdmin.email} (id=${hakiAdmin.id}, role=${hakiAdmin.role})`);

  let hakiBusinessProfileId: number;
  const [existingHakiProfile] = await db.select({ id: businessProfiles.id }).from(businessProfiles).where(eq(businessProfiles.organizationId, HAKI_ORGANIZATION_ID)).limit(1);
  if (existingHakiProfile) {
    hakiBusinessProfileId = existingHakiProfile.id;
    console.log(`  Business profile already exists (id=${hakiBusinessProfileId}) -- reusing it.`);
  } else {
    const attached = await adminCaller.businesses.adminAttachBusinessProfile({
      organizationId: HAKI_ORGANIZATION_ID,
      taxonomyNodeSlug: "ngos__technology-civic", // "Technology & Civic" -- a real, existing fit
      contactEmail: "info@hakinavigator.com",
      contactPhone: "+254728538676",
      area: "Upper Hill",
      countyCode: "KE-047", // Nairobi
      town: "Nairobi",
      description: "HAKI Navigator is Kenya's civic-tech platform connecting citizens, organizations, and government to real services, organization intelligence, and participation tools.",
      websiteUrl: "https://hakinavigator.com",
    });
    hakiBusinessProfileId = attached.id;
    console.log(`  Created business profile id=${hakiBusinessProfileId}, slug=${attached.slug}`);
  }

  // Claim it as the real HAKI admin account, then approve as admin -- the
  // same two-step flow any other organization's claim goes through.
  const dashboard = await adminCaller.businesses.getMyBusinessDashboard();
  if (!dashboard?.profile) {
    await adminCaller.businesses.submitClaimRequest({
      businessProfileId: hakiBusinessProfileId,
      claimDescription: "HAKI Navigator's own organization profile, claimed by the platform's real admin account for internal testing of the Business Dashboard and OIC Command Center.",
    });
    const [claim] = await db.select({ id: businessClaims.id }).from(businessClaims)
      .where(eq(businessClaims.businessProfileId, hakiBusinessProfileId)).orderBy(desc(businessClaims.id)).limit(1);
    await adminCaller.businesses.adminApproveClaim({ claimId: claim!.id });
    await adminCaller.businesses.adminVerifyBusiness({ id: hakiBusinessProfileId });
    console.log("  Claimed + approved + verified.");
  } else {
    console.log("  Already claimed by this account -- skipping claim step.");
  }

  await adminCaller.businesses.updateMyOrganization({
    contactEmail: "info@hakinavigator.com",
    contactPhone: "+254728538676",
    websiteUrl: "https://hakinavigator.com",
    socialLinks: {
      twitter: "https://x.com/hakinavigator",
      youtube: "https://www.youtube.com/@hakinavigator",
      linkedin: "https://linkedin.com/company/hakinavigator",
      whatsapp: "+254728538676",
    },
  });
  console.log("  Website/phone/social links set.");

  const hakiEvent = await adminCaller.businessEvents.submit({
    businessProfileId: hakiBusinessProfileId,
    title: "HAKI Navigator Civic Tech Demo Day",
    description: "A walkthrough of HAKI Navigator's organization intelligence tools for civic organizations, government partners, and the public.",
    eventType: "workshop",
    scheduledStart: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    isVirtual: true,
    virtualLink: "https://hakinavigator.com/events/demo-day",
    contactEmail: "info@hakinavigator.com",
    contactPhone: "+254728538676",
  });
  await adminCaller.businessEvents.adminModerate({ id: hakiEvent.id, decision: "approved", notes: "Internal test event, approved for QA." });
  console.log(`  Event submitted + approved (id=${hakiEvent.id}).`);

  const hakiAnnouncement = await adminCaller.businesses.publishAnnouncement({
    businessProfileId: hakiBusinessProfileId,
    title: "HAKI Navigator launches the Organization Intelligence Command Center",
    category: "Announcements",
    summary: "A new 7-screen command center gives every organization on HAKI real-time visibility into demand, operations, growth, risk, and decisions.",
    content: "HAKI Navigator's Organization Intelligence Command Center is now available to organizations on the Organization Intelligence plan and above. It brings together Executive, Market & Customer, Operations & Service, Growth & Opportunity, Risk & Trust, Decision & Future Intelligence, and an open Intelligence Explorer into one place.",
    websiteUrl: "https://hakinavigator.com",
  });
  console.log(`  Announcement published (id=${hakiAnnouncement.id}).`);

  const hakiSub = await adminCaller.businesses.requestPaidSubscription({ plan: "monthly", planSlug: "organization_intelligence" });
  await adminCaller.businesses.adminActivateSubscription({ id: hakiSub.subscription.id });
  console.log(`  Organization Intelligence subscription requested + activated (id=${hakiSub.subscription.id}).`);

  console.log(`\n=== AgriHQ Africa (business_profiles.id=${AGRIHQ_BUSINESS_PROFILE_ID}) ===`);

  const { caller: agriCaller, user: agriOwner } = await callerForEmail(db, AGRIHQ_OWNER_EMAIL);
  console.log(`Using AgriHQ owner account: ${agriOwner.email} (id=${agriOwner.id})`);

  await agriCaller.businesses.updateMyOrganization({
    contactEmail: "contact@agrihq.africa",
    contactPhone: "+254711000000",
    websiteUrl: "https://agrihq.africa",
  });
  console.log("  Website/phone set. Social links intentionally left unset -- AgriHQ's real X/YouTube/LinkedIn/WhatsApp accounts were never supplied, and socialLinks is a genuine per-field-optional feature (not every organization has one), not something to fill with invented handles. Set them for real via the Edit Organization form once AgriHQ provides them.");

  const agriEvent = await agriCaller.businessEvents.submit({
    businessProfileId: AGRIHQ_BUSINESS_PROFILE_ID,
    title: "AgriHQ Regional Farmer Expo",
    description: "A regional showcase of AgriHQ's produce aggregation and farmer support services.",
    eventType: "exhibition",
    scheduledStart: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
    venueName: "AgriHQ Nakuru Aggregation Center",
    county: "Nakuru",
    isVirtual: false,
    contactEmail: "contact@agrihq.africa",
    contactPhone: "+254711000000",
  });
  await adminCaller.businessEvents.adminModerate({ id: agriEvent.id, decision: "approved", notes: "Internal test event, approved for QA." });
  console.log(`  Event submitted + approved (id=${agriEvent.id}).`);

  const agriAnnouncement = await agriCaller.businesses.publishAnnouncement({
    businessProfileId: AGRIHQ_BUSINESS_PROFILE_ID,
    title: "AgriHQ opens a new produce aggregation center",
    category: "Announcements",
    summary: "AgriHQ's newest aggregation center is now live, giving smallholder farmers in the region direct access to market buyers.",
    content: "AgriHQ Africa has opened a new produce aggregation center, expanding direct market access for smallholder farmers and strengthening the regional supply chain.",
    websiteUrl: "https://agrihq.africa",
  });
  console.log(`  Announcement published (id=${agriAnnouncement.id}).`);

  await adminCaller.businesses.adminActivateSubscription({ id: AGRIHQ_PENDING_SUBSCRIPTION_ID });
  console.log(`  Existing pending subscription (id=${AGRIHQ_PENDING_SUBSCRIPTION_ID}) activated.`);

  // Real password reset -- requestPasswordReset + resetPassword, exactly
  // the two mutations the "Forgot password" form calls. NODE_ENV must not
  // be "production" for this script run so the dev-only raw token comes
  // back directly instead of only "would be emailed" (no email provider is
  // configured in this codebase -- see localAuth.ts's own header comment).
  const publicCaller = appRouter.createCaller(makeContext(null));
  const resetRequest = (await publicCaller.auth.requestPasswordReset({ email: AGRIHQ_OWNER_EMAIL })) as any;
  if (!resetRequest.devResetLink) {
    console.warn("  Could not obtain a reset token (NODE_ENV=production?) -- skipping password reset.");
  } else {
    const token = new URLSearchParams(resetRequest.devResetLink.split("?")[1]).get("token")!;
    await publicCaller.auth.resetPassword({ token, newPassword: AGRIHQ_NEW_PASSWORD });
    console.log("  Password reset to a known value via the real reset-password flow.");
  }

  console.log("\n=== Done ===");
  console.log(`HAKI Navigator: log in as hakinavigator@gmail.com (existing Google sign-in, admin account id=${HAKI_ADMIN_USER_ID}) -> /business/dashboard or /organizations/edit`);
  console.log(`AgriHQ Africa: log in as ${AGRIHQ_OWNER_EMAIL} / ${AGRIHQ_NEW_PASSWORD} -> /business/dashboard or /organizations/edit`);
}

main().then(() => process.exit(0)).catch((err) => { console.error(err); process.exit(1); });
