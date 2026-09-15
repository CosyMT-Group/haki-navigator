import "dotenv/config";
import { getDb } from "../server/db";
import { ckmWorkflows, ckmWorkflowSteps, ckmServices } from "../drizzle/schema";
import { sql, eq } from "drizzle-orm";

// Government Services A-Z buildout, batch B: National Registration Bureau's
// two existing shell services (First-Time National ID, ID Replacement) had
// no workflow at all -- brand-new workflows built here from well-established
// public facts about Huduma Namba / Maisha Namba issuance. eCitizen Account
// Creation (a lightweight enabling step, not a full bureaucratic process)
// gets a short workflow rather than being left as a bare shell.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  async function upsertSteps(workflowId: number, steps: Array<Omit<typeof ckmWorkflowSteps.$inferInsert, "workflowId">>) {
    const existing = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_workflow_steps WHERE "workflowId" = ${workflowId}`);
    const n = (existing.rows ?? existing)[0]?.n ?? 0;
    if (n > 0) { console.log(`  steps already exist for workflow ${workflowId} (${n}), skipping`); return; }
    await db.insert(ckmWorkflowSteps).values(steps.map((s) => ({ ...s, workflowId })));
    console.log(`  inserted ${steps.length} steps for workflow ${workflowId}`);
  }

  // ── 1. First-Time National ID Application (service id 42, org 2 NRB) ──
  const [idFirstWf] = await db.insert(ckmWorkflows).values({
    slug: "ke-national-id-first-application", jurisdictionCode: "KE",
    title: "First-Time National ID Application (Maisha Namba)",
    situation: "Turning 18, or a Kenyan citizen who has never been issued a National ID.",
    purpose: "Obtain your first National Identity Card, the primary proof of citizenship and identity used for nearly every other government and financial service.",
    eligibility: "Kenyan citizens aged 18 and above who have not previously been issued a National ID.",
    estimatedDays: 30,
    expectedOutputs: ["A physical National Identity Card bearing your unique National ID number / Maisha Namba"],
    citizenRights: "You are entitled to apply for and receive a National ID free of charge as a Kenyan citizen aged 18+.",
    citizenObligations: "Report to the correct registration office (based on your parents'/guardian's registration location or your area of birth) with your own and your parents' documents.",
    warnings: ["Vetting can take significantly longer in some regions (particularly border/frontier counties) due to additional identity verification requirements -- budget extra time.", "A missing or unclear parent's ID number is one of the most common causes of delay -- confirm your parents' ID details before applying."],
    dos: ["Apply as soon as you turn 18 -- delays compound since many other services (SIM registration, bank accounts, voting) require a National ID", "Bring your parents or guardians' ID numbers and your birth certificate"],
    donts: ["Do not pay anyone claiming to expedite issuance outside the official NRB process"],
    officialFeesJson: [{ label: "First-time National ID", amountKes: 0, amountDescription: "Free for first-time applicants" }],
    completionCriteria: "Physical National ID card collected and details verified against your birth certificate.",
    faqs: [{ question: "Do I need my parents present?", answer: "You typically need your parents' or guardians' National ID numbers on the application; requirements on their physical presence vary by registration office, confirm locally." }],
    taxonomyCategorySlug: "identity", domainTag: "identity",
    offlineAvailable: true, trackingSupported: true, notificationSupported: true,
    verificationStatus: "unverified",
  }).onConflictDoNothing().returning({ id: ckmWorkflows.id });
  if (idFirstWf) {
    await upsertSteps(idFirstWf.id, [
      { title: "Gather required documents", description: "Collect your original birth certificate and your parents'/guardians' National ID numbers.", stepOrder: 1, actionType: "submit", timeEstimate: "Varies", institution: "Applicant", requiredDocumentsJson: ["Birth certificate (original)", "Parents'/guardians' National ID numbers", "Passport photo (at some offices)"] },
      { title: "Visit your local Huduma Centre or Registration of Persons office", description: "Report in person to the office serving your area of birth or your parents' registration location.", stepOrder: 2, actionType: "attend", timeEstimate: "1-2 hours (including queue)", institution: "National Registration Bureau" },
      { title: "Complete the application form and biometric capture", description: "Fill in the application form and have your fingerprints and photo captured.", stepOrder: 3, actionType: "attend", timeEstimate: "30-45 minutes", institution: "National Registration Bureau" },
      { title: "Wait for vetting and processing", description: "Your application is vetted before the ID is produced -- this step takes the most time and varies by region.", stepOrder: 4, actionType: "wait", timeEstimate: "2-6 weeks, longer in some regions", institution: "National Registration Bureau", commonFailures: ["Extended vetting in border/frontier counties", "Unclear or mismatched parent ID details"] },
      { title: "Collect your National ID", description: "Return to the same registration office to collect your card once notified.", stepOrder: 5, actionType: "attend", timeEstimate: "Varies", institution: "National Registration Bureau" },
    ]);
  }
  const idFirstWfId = idFirstWf?.id ?? (await db.execute(sql`SELECT id FROM ckm_workflows WHERE slug='ke-national-id-first-application'`)).rows[0]?.id;
  await db.update(ckmServices).set({
    workflowId: idFirstWfId, isFullyDigital: false, baseFeeAmount: "0.00", estProcessingDays: 30,
    requiredDocuments: ["Birth certificate (original)", "Parents'/guardians' National ID numbers"],
    commonPitfalls: ["Extended vetting in some regions", "Unclear parent ID details causing delay"],
  }).where(eq(ckmServices.id, 42));
  console.log("✓ First-Time National ID Application built + linked");

  // ── 2. Replacement of Lost or Damaged ID Card (service id 43, org 2 NRB) ──
  const [idReplaceWf] = await db.insert(ckmWorkflows).values({
    slug: "ke-national-id-replacement", jurisdictionCode: "KE",
    title: "Replacement of Lost or Damaged National ID Card",
    situation: "Your National ID card has been lost, stolen, or damaged beyond legibility.",
    purpose: "Obtain a replacement National ID card bearing your existing National ID number.",
    eligibility: "Kenyan citizens who previously held a National ID that is now lost, stolen, or damaged.",
    estimatedDays: 21,
    expectedOutputs: ["A replacement National Identity Card bearing your existing National ID number"],
    citizenObligations: "Report a lost or stolen ID to the police and obtain an abstract before applying for replacement -- this is required to protect you against identity misuse.",
    warnings: ["Using your ID number for financial or SIM transactions while it is reported lost creates fraud risk -- report promptly.", "A damaged card must usually be surrendered when applying, so do not discard it before your appointment."],
    dos: ["Get a police abstract immediately after noticing your ID is lost or stolen", "Keep the police abstract reference number for the replacement application"],
    donts: ["Do not wait to report a lost ID -- delays increase the window for identity fraud using your details"],
    officialFeesJson: [{ label: "Replacement National ID", amountKes: 300, amountDescription: "Approximate -- confirm current fee at the registration office" }],
    completionCriteria: "Replacement National ID card collected and details verified.",
    faqs: [{ question: "Do I need a new ID number?", answer: "No -- a replacement card carries your existing National ID number, it is not reassigned." }],
    taxonomyCategorySlug: "identity", domainTag: "identity",
    offlineAvailable: true, trackingSupported: true, notificationSupported: true,
    verificationStatus: "unverified",
  }).onConflictDoNothing().returning({ id: ckmWorkflows.id });
  if (idReplaceWf) {
    await upsertSteps(idReplaceWf.id, [
      { title: "Report the loss or theft to police", description: "Obtain a police abstract confirming the loss or theft.", stepOrder: 1, actionType: "attend", timeEstimate: "30-60 minutes", institution: "Kenya Police Service", requiredDocumentsJson: ["Police abstract"] },
      { title: "Visit a Huduma Centre or Registration of Persons office", description: "Apply for replacement in person, presenting your police abstract (or damaged card, if applicable).", stepOrder: 2, actionType: "attend", timeEstimate: "1-2 hours (including queue)", institution: "National Registration Bureau", requiredDocumentsJson: ["Police abstract or damaged card", "Birth certificate"] },
      { title: "Pay the replacement fee", description: "Pay the prescribed replacement fee at the registration office.", stepOrder: 3, actionType: "pay", timeEstimate: "5-10 minutes", institution: "National Registration Bureau", feesJson: { amountKes: 300, note: "Approximate -- confirm current fee" } },
      { title: "Biometric re-verification", description: "Your fingerprints and photo are re-captured to confirm identity against your existing record.", stepOrder: 4, actionType: "attend", timeEstimate: "20-30 minutes", institution: "National Registration Bureau" },
      { title: "Collect your replacement ID", description: "Return once notified to collect your new card.", stepOrder: 5, actionType: "attend", timeEstimate: "2-3 weeks", institution: "National Registration Bureau", commonFailures: ["Missing police abstract delaying the application"] },
    ]);
  }
  const idReplaceWfId = idReplaceWf?.id ?? (await db.execute(sql`SELECT id FROM ckm_workflows WHERE slug='ke-national-id-replacement'`)).rows[0]?.id;
  await db.update(ckmServices).set({
    workflowId: idReplaceWfId, isFullyDigital: false, baseFeeAmount: "300.00", estProcessingDays: 21,
    requiredDocuments: ["Police abstract (if lost/stolen)", "Damaged card (if damaged)"],
    commonPitfalls: ["Missing police abstract delaying the application"],
  }).where(eq(ckmServices.id, 43));
  console.log("✓ National ID Replacement built + linked");

  // ── 3. eCitizen Account Creation & Verification (service id 41, org 1 eCitizen) ──
  const [ecitizenWf] = await db.insert(ckmWorkflows).values({
    slug: "ke-ecitizen-account-creation", jurisdictionCode: "KE",
    title: "eCitizen Account Creation & Verification",
    situation: "You need an eCitizen account before you can apply for a passport, business registration, police clearance, or dozens of other government services online.",
    purpose: "Create and verify a personal eCitizen account, the single sign-on gateway to most of Kenya's digital government services.",
    eligibility: "Kenyan citizens and residents with a National ID or passport number.",
    estimatedDays: 1,
    expectedOutputs: ["A verified eCitizen account linked to your National ID, usable across immigration, NTSA, business registration, and other government e-services"],
    citizenObligations: "Keep your login details private -- your eCitizen account can be used to submit and pay for official applications in your name.",
    warnings: ["Using a phone number or email you don't control means you may miss critical application status notifications."],
    dos: ["Use a phone number and email you check regularly, since status updates are sent there", "Verify your account immediately after registering rather than leaving it pending"],
    donts: ["Do not share your eCitizen login with a third party \"agent\" to apply on your behalf without supervision"],
    officialFeesJson: [{ label: "Account creation", amountKes: 0, amountDescription: "Free" }],
    completionCriteria: "Account verified via SMS/email OTP and able to log in.",
    faqs: [{ question: "Can I use eCitizen without a National ID?", answer: "Foreign nationals can typically register using a passport number instead, depending on the specific service being accessed." }],
    taxonomyCategorySlug: "digital-government", domainTag: "identity",
    offlineAvailable: false, trackingSupported: false, notificationSupported: true,
    verificationStatus: "unverified",
  }).onConflictDoNothing().returning({ id: ckmWorkflows.id });
  if (ecitizenWf) {
    await upsertSteps(ecitizenWf.id, [
      { title: "Go to the eCitizen website", description: "Navigate to the official eCitizen portal and select 'Create Account'.", stepOrder: 1, actionType: "online", timeEstimate: "2 minutes", institution: "eCitizen", officialUrl: "https://www.ecitizen.go.ke" },
      { title: "Enter your National ID and personal details", description: "Provide your National ID number, name, phone number, and email address.", stepOrder: 2, actionType: "online", timeEstimate: "5 minutes", institution: "eCitizen", requiredDocumentsJson: ["National ID number"] },
      { title: "Verify via OTP", description: "Enter the one-time password sent to your phone or email to activate your account.", stepOrder: 3, actionType: "online", timeEstimate: "2 minutes", institution: "eCitizen", commonFailures: ["OTP sent to an old/inactive phone number or email"] },
      { title: "Log in and explore available services", description: "Your account is now ready to apply for passports, business names, driving licenses, and other services.", stepOrder: 4, actionType: "online", timeEstimate: "Immediate", institution: "eCitizen" },
    ]);
  }
  const ecitizenWfId = ecitizenWf?.id ?? (await db.execute(sql`SELECT id FROM ckm_workflows WHERE slug='ke-ecitizen-account-creation'`)).rows[0]?.id;
  await db.update(ckmServices).set({
    workflowId: ecitizenWfId, digitalChannelUrl: "https://www.ecitizen.go.ke", isFullyDigital: true,
    baseFeeAmount: "0.00", estProcessingDays: 1,
    requiredDocuments: ["National ID number"],
    commonPitfalls: ["OTP sent to an old/inactive phone or email"],
  }).where(eq(ckmServices.id, 41));
  console.log("✓ eCitizen Account Creation built + linked");

  console.log("\nBatch B complete.");
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e); process.exit(1); });
