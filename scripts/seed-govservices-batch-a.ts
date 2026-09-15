import "dotenv/config";
import { getDb } from "../server/db";
import { ckmWorkflows, ckmWorkflowSteps, ckmServices } from "../drizzle/schema";
import { sql, eq } from "drizzle-orm";

// Government Services A-Z buildout, batch A: 6 real, already-existing "shell"
// records (workflows seeded with situation/purpose/eligibility but every
// rich field null and zero steps; services seeded but never linked to their
// matching workflow, or not created at all -- SHA and the KRA annual return
// had a workflow row but no ckmServices row at all). Fleshed out with
// well-established public facts about these Kenyan services. Numeric fees
// are marked as approximate in copy since official fee schedules are
// revised periodically -- never presented as verified-exact.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  async function upsertSteps(workflowId: number, steps: Array<Omit<typeof ckmWorkflowSteps.$inferInsert, "workflowId">>) {
    const existing = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_workflow_steps WHERE "workflowId" = ${workflowId}`);
    const n = (existing.rows ?? existing)[0]?.n ?? 0;
    if (n > 0) {
      console.log(`  steps already exist for workflow ${workflowId} (${n}), skipping`);
      return;
    }
    await db.insert(ckmWorkflowSteps).values(steps.map((s) => ({ ...s, workflowId })));
    console.log(`  inserted ${steps.length} steps for workflow ${workflowId}`);
  }

  // ── 1. NTSA Smart Driving License (workflow 41 -> service NTSA Smart Driving License Renewal & Capture) ──
  await db.update(ckmWorkflows).set({
    expectedOutputs: ["A physical polycarbonate Smart Driving License card, valid 3 years", "A digital record on TIMS linked to your National ID"],
    citizenObligations: "Collect your Smart DL from the station you selected at application time -- it is not delivered automatically. Renew before expiry to avoid being flagged for driving on an expired license.",
    warnings: ["Card production and delivery to your chosen collection point can take longer than the standard estimate during peak periods -- check status on TIMS before travelling to collect it.", "A mismatch between your name on the National ID and on your existing driving license record will stall the application until corrected at NRB."],
    dos: ["Confirm your TIMS profile details (name, ID number) match your National ID exactly before applying", "Keep your M-Pesa payment confirmation and TIMS reference number until you have the card in hand"],
    donts: ["Do not pay any amount to a third party claiming to \"fast-track\" your Smart DL outside TIMS/eCitizen"],
    officialFeesJson: [{ label: "Smart Driving License (3-year card)", amountKes: 3000, amountDescription: "Approximate -- confirm current fee on TIMS before paying, fees are revised periodically", paymentMethods: ["M-Pesa", "eCitizen (card/mobile money)"] }],
    completionCriteria: "Physical Smart DL card collected and verified against your TIMS profile.",
    faqs: [{ question: "Can I drive while waiting for my Smart DL card?", answer: "Yes -- TIMS issues an interim/provisional confirmation immediately after your biometric capture, which is valid until your card is ready for collection." }, { question: "What if I never receive an SMS that my card is ready?", answer: "Check your application status directly on the TIMS portal using your ID number rather than waiting indefinitely for a notification." }],
  }).where(eq(ckmWorkflows.id, 41));
  await upsertSteps(41, [
    { title: "Log into TIMS or eCitizen", description: "Access the NTSA Transport Integrated Management System (TIMS) via portal.ntsa.go.ke or through your eCitizen account.", stepOrder: 1, actionType: "online", timeEstimate: "5 minutes", institution: "NTSA", officialUrl: "https://tims.nta.go.ke" },
    { title: "Apply for renewal or first Smart DL", description: "Select your license class and confirm your existing driver record details.", stepOrder: 2, actionType: "online", timeEstimate: "10 minutes", institution: "NTSA" },
    { title: "Pay the prescribed fee", description: "Pay via M-Pesa or the eCitizen payment gateway.", stepOrder: 3, actionType: "pay", timeEstimate: "5 minutes", institution: "NTSA", feesJson: { amountKes: 3000, note: "Approximate -- confirm current fee before paying" } },
    { title: "Attend biometric capture", description: "Visit a Huduma Centre or NTSA service point for photo, fingerprint, and signature capture.", stepOrder: 4, actionType: "attend", timeEstimate: "30-60 minutes (including queue)", institution: "NTSA / Huduma Centre", requiredDocumentsJson: ["National ID (original)", "Existing driving license (if renewal)"] },
    { title: "Collect your Smart DL card", description: "Return to your chosen collection point once TIMS shows the card is ready.", stepOrder: 5, actionType: "attend", timeEstimate: "Varies, check TIMS status first", institution: "NTSA", commonFailures: ["Card not yet ready at chosen station despite an SMS being sent", "Name mismatch between ID and driver record blocking collection"] },
  ]);
  await db.update(ckmServices).set({
    workflowId: 41, digitalChannelUrl: "https://tims.nta.go.ke", isFullyDigital: false,
    baseFeeAmount: "3000.00", estProcessingDays: 14,
    requiredDocuments: ["National ID (original)", "Existing driving license, if renewing"],
    commonPitfalls: ["Card not delivered to chosen station on time", "ID/driver-record name mismatch"],
  }).where(eq(ckmServices.id, 47));
  console.log("✓ NTSA Smart Driving License linked + fleshed out");

  // ── 2. e-Passport (workflow 42 -> service e-Passport Initial Application & Renewal) ──
  await db.update(ckmWorkflows).set({
    expectedOutputs: ["A biometric East African Community e-passport (34, 50, or 66-page booklet)"],
    citizenObligations: "Report a lost passport to police and obtain an abstract before applying for a replacement. Keep your old passport until the new one is confirmed valid, unless it was reported lost or stolen.",
    warnings: ["Standard processing is around 10-14 working days -- do not book non-refundable travel assuming same-week collection.", "Appointment slots at Nyayo House and regional offices can be booked out weeks in advance during peak season (school holidays, December)."],
    dos: ["Double-check your names and date of birth match your National ID and birth certificate exactly before submitting", "Print or save your eCitizen appointment confirmation"],
    donts: ["Do not use a passport photo booth photo that doesn't meet the ICAO biometric photo specification -- it will be rejected at the counter"],
    officialFeesJson: [{ label: "34-page ordinary passport", amountKes: 4550, amountDescription: "Approximate -- confirm current fee on eCitizen before paying" }, { label: "50-page passport", amountKes: 6050, amountDescription: "Approximate" }],
    completionCriteria: "Passport collected in person or via chosen delivery option and details verified.",
    faqs: [{ question: "What if my old passport is lost, not just expired?", answer: "You must first obtain a police abstract reporting the loss before eCitizen will let you apply for a replacement." }],
  }).where(eq(ckmWorkflows.id, 42));
  await upsertSteps(42, [
    { title: "Create or log into your eCitizen account", description: "Register with your National ID if you don't already have an account.", stepOrder: 1, actionType: "online", timeEstimate: "10 minutes", institution: "eCitizen", officialUrl: "https://www.ecitizen.go.ke" },
    { title: "Select the passport service", description: "Choose new application, renewal, or replacement (lost/damaged), and fill in the application form.", stepOrder: 2, actionType: "online", timeEstimate: "15-20 minutes", institution: "Directorate of Immigration Services", requiredDocumentsJson: ["National ID (original + copy)", "Birth certificate", "Old passport, if renewing or replacing", "Police abstract, if lost"] },
    { title: "Pay the passport fee", description: "Pay online via M-Pesa or card through eCitizen.", stepOrder: 3, actionType: "pay", timeEstimate: "5 minutes", institution: "eCitizen", feesJson: { amountKes: 4550, note: "34-page passport, approximate -- confirm current fee" } },
    { title: "Book and attend your appointment", description: "Select an appointment slot at Nyayo House (Nairobi) or a regional immigration office for biometric capture (fingerprints, photo, signature) and document verification.", stepOrder: 4, actionType: "attend", timeEstimate: "30-90 minutes (including queue)", institution: "Directorate of Immigration Services" },
    { title: "Track and collect your passport", description: "Track processing status on eCitizen, then collect in person or via the chosen delivery option.", stepOrder: 5, actionType: "wait", timeEstimate: "10-14 working days", institution: "Directorate of Immigration Services", commonFailures: ["Appointment slots fully booked during peak travel season", "Photo rejected for not meeting biometric specification"] },
  ]);
  await db.update(ckmServices).set({
    workflowId: 42, digitalChannelUrl: "https://www.ecitizen.go.ke", isFullyDigital: false,
    baseFeeAmount: "4550.00", estProcessingDays: 14,
    requiredDocuments: ["National ID (original + copy)", "Birth certificate", "Old passport, if renewing/replacing", "Police abstract, if lost"],
    commonPitfalls: ["Appointment slots fully booked during peak season", "Photo doesn't meet biometric specification"],
  }).where(eq(ckmServices.id, 44));
  console.log("✓ e-Passport linked + fleshed out");

  // ── 3. SHA / SHIF Registration (workflow 43 exists, NO service row yet -- create it under Ministry of Health & SHA, org 85) ──
  await db.update(ckmWorkflows).set({
    expectedOutputs: ["Active SHA membership record", "Access to the Primary Healthcare Fund, Social Health Insurance Fund (SHIF), and Emergency, Chronic & Critical Illness Fund at accredited facilities"],
    citizenObligations: "Keep your contribution payments current -- a lapsed contribution can mean cover is not active when you need it at a facility. Register dependents so they are covered under your household.",
    warnings: ["SHA replaced NHIF in 2024 -- an old NHIF card or number does not guarantee active SHA cover; confirm your registration status directly with SHA.", "Contribution rates and the means-testing bands for informal-sector/self-employed members are periodically revised -- confirm the current rate before your first payment."],
    dos: ["Register your KRA PIN and phone number accurately -- SHA uses these to verify identity and send confirmations", "Register all eligible dependents at the same time as your own registration"],
    donts: ["Do not assume a facility accepts SHA cover without asking at the reception/SHA desk first"],
    officialFeesJson: [{ label: "Formal sector contribution", amountDescription: "2.75% of gross monthly income, minimum approximately KES 300/month -- confirm current rate with SHA" }, { label: "Informal sector / self-employed", amountDescription: "Banded amount set by the SHA Means Testing Instrument -- confirm current band" }],
    completionCriteria: "SHA registration confirmed by SMS/portal and first contribution successfully paid.",
    faqs: [{ question: "Do I need to re-register if I already had an NHIF number?", answer: "Confirm your status on the SHA portal or at a Huduma Centre -- SHA migrated NHIF records, but registration and contribution status should still be verified directly." }],
  }).where(eq(ckmWorkflows.id, 43));
  await upsertSteps(43, [
    { title: "Start registration", description: "Register as a principal member via the SHA portal or at a Huduma Centre, using your National ID and KRA PIN.", stepOrder: 1, actionType: "online", timeEstimate: "15-20 minutes", institution: "Social Health Authority", officialUrl: "https://www.sha.go.ke", requiredDocumentsJson: ["National ID", "KRA PIN", "Phone number"] },
    { title: "Register your dependents", description: "Add your spouse and children so they're covered under your household registration.", stepOrder: 2, actionType: "online", timeEstimate: "10 minutes", institution: "Social Health Authority", requiredDocumentsJson: ["Dependents' National ID / birth certificates"] },
    { title: "Complete means testing (if informal sector)", description: "Self-employed and informal-sector applicants complete the SHA Means Testing Instrument to determine their contribution band.", stepOrder: 3, actionType: "online", timeEstimate: "10-15 minutes", institution: "Social Health Authority" },
    { title: "Make your first contribution payment", description: "Pay via M-Pesa Paybill, bank, or payroll deduction (formal employees).", stepOrder: 4, actionType: "pay", timeEstimate: "5 minutes", institution: "Social Health Authority", feesJson: { note: "2.75% of gross salary (formal) or means-tested band (informal) -- confirm current rate" } },
    { title: "Confirm active cover", description: "Check your registration and contribution status on the SHA portal before relying on it at a facility.", stepOrder: 5, actionType: "online", timeEstimate: "5 minutes", institution: "Social Health Authority", commonFailures: ["Contribution lapsed without the member noticing", "Dependents not registered, so denied cover at the facility"] },
  ]);
  const shaService = await db.insert(ckmServices).values({
    slug: "ke-svc-sha-registration", jurisdictionCode: "KE", name: "SHA / SHIF Health Insurance Registration",
    description: "Register for national health insurance cover under the Social Health Authority (SHA), which replaced NHIF in 2024.",
    serviceType: "healthcare", organisationId: 85, workflowId: 43,
    digitalChannelUrl: "https://www.sha.go.ke", isFullyDigital: true,
    baseFeeAmount: "0.00", estProcessingDays: 1,
    requiredDocuments: ["National ID", "KRA PIN", "Phone number", "Dependents' ID/birth certificates"],
    commonPitfalls: ["Contribution lapses without the member noticing", "Dependents not registered so denied cover at the facility"],
    verificationStatus: "unverified",
  }).onConflictDoNothing().returning({ id: ckmServices.id });
  console.log("✓ SHA/SHIF Registration service created:", JSON.stringify(shaService));

  // ── 4. Business Name Registration (workflow 44 -> service Business Name Registration (Sole Proprietorship)) ──
  await db.update(ckmWorkflows).set({
    expectedOutputs: ["A downloadable BRS Certificate of Registration for your business name"],
    citizenObligations: "Renew or update your registration if ownership or business details change. A registered business name is separate from a County Single/Unified Business Permit -- you still need to apply for that separately before trading from business premises.",
    warnings: ["A reserved business name is held for a limited period only -- complete registration before the reservation expires or you may need to search and reserve again.", "Registering a business name does not itself create a separate legal entity -- for that, a private limited company registration is needed instead."],
    dos: ["Search for name availability before settling on a business name to avoid a rejected reservation", "Keep your KRA PIN active, since it's required for both business name and later business permit applications"],
    donts: ["Do not start trading under the name before the Certificate of Registration is issued"],
    officialFeesJson: [{ label: "Name search", amountKes: 150, amountDescription: "Approximate -- confirm current fee on eCitizen" }, { label: "Business name registration", amountKes: 950, amountDescription: "Approximate -- confirm current fee" }],
    completionCriteria: "Certificate of Registration downloaded from eCitizen/BRS portal.",
    faqs: [{ question: "Is this the same as registering a company?", answer: "No -- this registers a business name for a sole proprietorship or partnership. A private limited company is a separate, distinct registration process." }],
  }).where(eq(ckmWorkflows.id, 44));
  await upsertSteps(44, [
    { title: "Search and reserve a business name", description: "Use the eCitizen Business Registration Service (BRS) portal to check name availability and reserve it.", stepOrder: 1, actionType: "online", timeEstimate: "10-15 minutes", institution: "Business Registration Service", officialUrl: "https://brs.ecitizen.go.ke", feesJson: { amountKes: 150, note: "Approximate name search fee" } },
    { title: "Complete the BN2 registration form", description: "Fill in proprietor and business details online.", stepOrder: 2, actionType: "online", timeEstimate: "15 minutes", institution: "Business Registration Service", requiredDocumentsJson: ["National ID", "KRA PIN", "Passport photo"] },
    { title: "Pay the registration fee", description: "Pay via M-Pesa or card through eCitizen.", stepOrder: 3, actionType: "pay", timeEstimate: "5 minutes", institution: "Business Registration Service", feesJson: { amountKes: 950, note: "Approximate -- confirm current fee" } },
    { title: "Download your Certificate of Registration", description: "Once approved, download the certificate directly from your eCitizen account.", stepOrder: 4, actionType: "download", timeEstimate: "Usually same day to a few days", institution: "Business Registration Service" },
    { title: "Apply for a County Business Permit", description: "Separately apply to your county government for a Single/Unified Business Permit before trading from business premises -- this is a different institution and process.", stepOrder: 5, actionType: "submit", timeEstimate: "Varies by county", institution: "County Government", commonFailures: ["Assuming the BRS certificate alone is enough to legally trade without a county permit"] },
  ]);
  await db.update(ckmServices).set({
    workflowId: 44, digitalChannelUrl: "https://brs.ecitizen.go.ke", isFullyDigital: true,
    baseFeeAmount: "950.00", estProcessingDays: 3,
    requiredDocuments: ["National ID", "KRA PIN", "Passport photo"],
    commonPitfalls: ["Reservation expires before registration completed", "Assuming this replaces a county business permit"],
  }).where(eq(ckmServices.id, 48));
  console.log("✓ Business Name Registration linked + fleshed out");

  // ── 5. KRA Annual Tax Return (workflow 46 exists, NO service row for it yet -- add as a 3rd KRA service alongside PIN & TCC, org 23) ──
  await db.update(ckmWorkflows).set({
    expectedOutputs: ["A downloadable acknowledgement receipt confirming your return was filed"],
    citizenObligations: "File by 30 June every year, even if you have no income (a Nil Return) -- the obligation applies to every KRA PIN holder, not only those who earned income.",
    warnings: ["Late filing attracts a penalty -- KES 2,000 for individuals or a percentage of tax due for companies, whichever is higher (confirm current penalty rules with KRA).", "A PIN with no return filed for the year cannot obtain a Tax Compliance Certificate."],
    dos: ["Get your P9 form from your employer before the filing season starts", "File a Nil Return promptly if you had no income, rather than leaving your PIN inactive"],
    donts: ["Do not wait until June 30th itself -- the iTax portal slows down significantly under peak-day load"],
    officialFeesJson: [{ label: "Filing itself", amountKes: 0, amountDescription: "No fee to file; penalties apply only for late or non-filing" }, { label: "Late filing penalty", amountKes: 2000, amountDescription: "Approximate, individuals -- confirm current penalty with KRA" }],
    completionCriteria: "Acknowledgement receipt downloaded from iTax.",
    faqs: [{ question: "What if I have no income to declare?", answer: "File a Nil Return through iTax -- it still satisfies your annual filing obligation and keeps your PIN compliant." }],
  }).where(eq(ckmWorkflows.id, 46));
  await upsertSteps(46, [
    { title: "Log into iTax", description: "Access the KRA iTax portal with your PIN and password.", stepOrder: 1, actionType: "online", timeEstimate: "5 minutes", institution: "Kenya Revenue Authority", officialUrl: "https://itax.kra.go.ke" },
    { title: "Gather your P9 or income records", description: "Employed individuals get a P9 form from their employer; self-employed individuals gather their own income and expense records.", stepOrder: 2, actionType: "submit", timeEstimate: "Varies", institution: "Employer / self", requiredDocumentsJson: ["P9 form (employed) or income records (self-employed)"] },
    { title: "Select the return type and tax period", description: "Choose Income Tax Resident Individual, then the relevant year.", stepOrder: 3, actionType: "online", timeEstimate: "5 minutes", institution: "Kenya Revenue Authority" },
    { title: "Fill in and submit the return", description: "Enter employment income, deductions, and any other income; or file a Nil Return if you had none.", stepOrder: 4, actionType: "submit", timeEstimate: "15-30 minutes", institution: "Kenya Revenue Authority" },
    { title: "Download your acknowledgement receipt", description: "Save this as proof of filing.", stepOrder: 5, actionType: "download", timeEstimate: "Immediate", institution: "Kenya Revenue Authority", commonFailures: ["Portal slowdowns near the 30 June deadline", "Filing under the wrong return type"] },
  ]);
  const kraReturnService = await db.insert(ckmServices).values({
    slug: "ke-svc-kra-annual-return", jurisdictionCode: "KE", name: "Annual Income Tax Return Filing (iTax)",
    description: "File your mandatory annual income tax return, including Nil Returns, via the KRA iTax portal before the 30 June deadline.",
    serviceType: "administrative", organisationId: 23, workflowId: 46,
    digitalChannelUrl: "https://itax.kra.go.ke", isFullyDigital: true,
    baseFeeAmount: "0.00", estProcessingDays: 1,
    requiredDocuments: ["P9 form (employed) or income records (self-employed)"],
    commonPitfalls: ["Portal slowdowns near the 30 June deadline", "Filing under the wrong return type"],
    verificationStatus: "unverified",
  }).onConflictDoNothing().returning({ id: ckmServices.id });
  console.log("✓ KRA Annual Return service created:", JSON.stringify(kraReturnService));

  // ── 6. Police Clearance Certificate (workflow 47 -> service Police Clearance Certificate (Certificate of Good Conduct)) ──
  await db.update(ckmWorkflows).set({
    expectedOutputs: ["A DCI-verified Certificate of Good Conduct, downloadable from eCitizen or collected in person"],
    citizenObligations: "Apply well ahead of any deadline (job offer, visa, tender) -- vetting takes time and cannot be rushed by paying extra outside the official channel.",
    warnings: ["Processing commonly takes 5-10 working days but can extend during high-demand periods (visa/job application seasons).", "A criminal record under a similar name can delay clearance while DCI confirms identity -- keep supporting ID documents ready if contacted."],
    dos: ["Book your fingerprinting appointment as early as possible after applying online", "Keep your eCitizen application/payment reference until the certificate is issued"],
    donts: ["Do not pay anyone claiming to expedite vetting outside the official eCitizen/DCI process"],
    officialFeesJson: [{ label: "Certificate of Good Conduct", amountKes: 1050, amountDescription: "Approximate -- confirm current fee on eCitizen" }],
    completionCriteria: "Certificate downloaded from eCitizen or collected in person and details verified.",
    faqs: [{ question: "Can I apply if I live outside Nairobi?", answer: "Yes -- the application is submitted online via eCitizen; fingerprinting can typically be done at a designated police station or DCI office closer to you, confirm the nearest option when booking." }],
  }).where(eq(ckmWorkflows.id, 47));
  await upsertSteps(47, [
    { title: "Apply via eCitizen", description: "Select the Police Clearance Certificate / Certificate of Good Conduct service under DCI on eCitizen.", stepOrder: 1, actionType: "online", timeEstimate: "10-15 minutes", institution: "Directorate of Criminal Investigations", officialUrl: "https://www.ecitizen.go.ke", requiredDocumentsJson: ["National ID", "Passport photo"] },
    { title: "Pay the application fee", description: "Pay via M-Pesa or card through eCitizen.", stepOrder: 2, actionType: "pay", timeEstimate: "5 minutes", institution: "eCitizen", feesJson: { amountKes: 1050, note: "Approximate -- confirm current fee" } },
    { title: "Book a fingerprinting appointment", description: "Schedule biometric fingerprint capture at DCI CID Headquarters or a designated station.", stepOrder: 3, actionType: "online", timeEstimate: "5 minutes", institution: "Directorate of Criminal Investigations" },
    { title: "Attend fingerprinting in person", description: "Have your fingerprints captured and identity verified.", stepOrder: 4, actionType: "attend", timeEstimate: "30-60 minutes (including queue)", institution: "Directorate of Criminal Investigations" },
    { title: "Wait for vetting and collect your certificate", description: "Track status on eCitizen; download or collect the certificate once approved.", stepOrder: 5, actionType: "wait", timeEstimate: "5-10 working days", institution: "Directorate of Criminal Investigations", commonFailures: ["Identity confusion with a similarly-named record, extending processing time"] },
  ]);
  await db.update(ckmServices).set({
    workflowId: 47, digitalChannelUrl: "https://www.ecitizen.go.ke", isFullyDigital: false,
    baseFeeAmount: "1050.00", estProcessingDays: 10,
    requiredDocuments: ["National ID", "Passport photo"],
    commonPitfalls: ["Identity confusion with a similarly-named record extending processing time"],
  }).where(eq(ckmServices.id, 49));
  console.log("✓ Police Clearance Certificate linked + fleshed out");

  console.log("\nBatch A complete.");
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e); process.exit(1); });
