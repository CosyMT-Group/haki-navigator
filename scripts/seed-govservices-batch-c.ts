import "dotenv/config";
import { getDb } from "../server/db";
import { ckmWorkflows, ckmWorkflowSteps, ckmServices } from "../drizzle/schema";
import { sql } from "drizzle-orm";

// Government Services A-Z buildout, batch C: brand-new services for 5
// institutions that had zero services on record (NSSF, HELB, NEMA) plus
// new services for 2 institutions that already had one but needed more
// (Immigration, NTSA). The "Kenya Service Ecosystem Research(HAKI)" wave
// files for these domains were confirmed (via 6 parallel research passes)
// to be an abstract journey-taxonomy/redress-architecture layer with no
// operational facts (no fees, documents, phone numbers, or timelines) --
// so this content is built from well-established general knowledge of
// these Kenyan institutions instead, marked verificationStatus:
// "unverified" throughout, with numeric fees flagged as approximate.
async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB");

  async function addService(opts: {
    workflow: typeof ckmWorkflows.$inferInsert;
    steps: Array<Omit<typeof ckmWorkflowSteps.$inferInsert, "workflowId">>;
    service: Omit<typeof ckmServices.$inferInsert, "workflowId">;
  }) {
    const [wf] = await db.insert(ckmWorkflows).values(opts.workflow).onConflictDoNothing().returning({ id: ckmWorkflows.id });
    const wfId = wf?.id ?? (await db.execute(sql`SELECT id FROM ckm_workflows WHERE slug=${opts.workflow.slug}`)).rows[0]?.id;
    if (!wfId) throw new Error(`Could not resolve workflow id for ${opts.workflow.slug}`);
    const existingSteps = await db.execute(sql`SELECT count(*)::int AS n FROM ckm_workflow_steps WHERE "workflowId" = ${wfId}`);
    if (((existingSteps.rows ?? existingSteps)[0]?.n ?? 0) === 0) {
      await db.insert(ckmWorkflowSteps).values(opts.steps.map((s) => ({ ...s, workflowId: wfId })));
    }
    const svc = await db.insert(ckmServices).values({ ...opts.service, workflowId: wfId }).onConflictDoNothing().returning({ id: ckmServices.id });
    console.log(`✓ ${opts.service.name} -> workflow ${wfId}, service`, JSON.stringify(svc));
  }

  // ── NSSF: Member Registration ──
  await addService({
    workflow: {
      slug: "ke-nssf-member-registration", jurisdictionCode: "KE",
      title: "NSSF Member Registration",
      situation: "Starting your first job, or becoming self-employed, and registering for mandatory social security savings.",
      purpose: "Obtain an NSSF membership number so your (and, if employed, your employer's) contributions are recorded toward your future retirement, survivor, or invalidity benefits.",
      eligibility: "Kenyan employees and self-employed/voluntary contributors.",
      estimatedDays: 1,
      expectedOutputs: ["An NSSF membership number", "An active contribution record you can check via the NSSF self-service portal"],
      citizenObligations: "Confirm your employer is remitting contributions on your behalf every month -- registration alone does not guarantee contributions are being paid.",
      warnings: ["Contribution rates are tiered (Tier I and Tier II, under the NSSF Act 2013 amendment) and have been phased in over several years -- confirm the current rate and earnings thresholds with NSSF rather than relying on an old figure.", "A new employer must also register you with them specifically -- your NSSF number from a previous job doesn't automatically link to a new employer's remittances."],
      dos: ["Register promptly when starting your first job", "Periodically check your contribution statement to confirm your employer is remitting"],
      donts: ["Do not assume verbal confirmation from an employer means contributions are actually being remitted -- verify on your statement"],
      officialFeesJson: [{ label: "Registration", amountKes: 0, amountDescription: "Free" }, { label: "Monthly contribution", amountDescription: "Tiered under the NSSF Act 2013 amendment -- confirm current rate and earnings bands with NSSF" }],
      completionCriteria: "NSSF number issued and visible on the self-service portal.",
      faqs: [{ question: "Is NSSF the same as SHA/NHIF?", answer: "No -- NSSF is a retirement/social-security savings scheme; SHA (formerly NHIF) is health insurance. They are separate registrations." }],
      taxonomyCategorySlug: "employment", domainTag: "employment",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
    },
    steps: [
      { title: "Gather your documents", description: "National ID and KRA PIN.", stepOrder: 1, actionType: "submit", timeEstimate: "5 minutes", institution: "Applicant", requiredDocumentsJson: ["National ID", "KRA PIN"] },
      { title: "Register with NSSF", description: "Register online via the NSSF e-service portal or in person at an NSSF branch.", stepOrder: 2, actionType: "online", timeEstimate: "15-20 minutes", institution: "National Social Security Fund", officialUrl: "https://www.nssf.or.ke" },
      { title: "Provide your NSSF number to your employer", description: "Your employer registers you under their contribution account for payroll remittance.", stepOrder: 3, actionType: "submit", timeEstimate: "Same day", institution: "Employer" },
      { title: "Check your contribution statement periodically", description: "Confirm on the NSSF self-service portal that contributions are being remitted monthly.", stepOrder: 4, actionType: "online", timeEstimate: "5 minutes", institution: "National Social Security Fund", commonFailures: ["Employer registers late or fails to remit, leaving gaps in the contribution record"] },
    ],
    service: {
      slug: "ke-svc-nssf-registration", jurisdictionCode: "KE", name: "NSSF Member Registration",
      description: "Register for the National Social Security Fund's mandatory retirement savings scheme.",
      serviceType: "financial", organisationId: 153,
      digitalChannelUrl: "https://www.nssf.or.ke", isFullyDigital: true,
      baseFeeAmount: "0.00", estProcessingDays: 1,
      requiredDocuments: ["National ID", "KRA PIN"],
      commonPitfalls: ["Employer registers late or fails to remit"],
      verificationStatus: "unverified",
    },
  });

  // ── NSSF: Benefits Claim ──
  await addService({
    workflow: {
      slug: "ke-nssf-benefits-claim", jurisdictionCode: "KE",
      title: "NSSF Benefits Claim (Retirement, Withdrawal, or Survivor)",
      situation: "Reaching retirement age, leaving employment for an extended period, emigrating permanently, or a dependant claiming a deceased member's benefit.",
      purpose: "Claim your accumulated NSSF contributions and any accrued benefit.",
      eligibility: "Members experiencing a qualifying event -- retirement (typically age 60), unemployment beyond the qualifying period, permanent emigration, invalidity, or death (claimed by a dependant/next of kin).",
      estimatedDays: 60,
      expectedOutputs: ["Disbursement of your accumulated NSSF benefit to your bank account"],
      citizenObligations: "Provide accurate next-of-kin/dependant details in advance -- this significantly affects how smoothly a survivor benefit claim is processed after a member's death.",
      warnings: ["Claims involving multiple former employers can take longer while NSSF reconciles contribution records across employment history.", "Disputes over a claim decision should first go through NSSF's internal review before external escalation."],
      dos: ["Gather all supporting documents (ID, bank details, proof of the qualifying event) before submitting your claim, to avoid processing delays", "Keep your NSSF number and personal details up to date throughout your working life"],
      donts: ["Do not submit a claim without proof of the qualifying event (e.g. termination letter, retirement notice, death certificate for survivor claims)"],
      officialFeesJson: [{ label: "Claim processing", amountKes: 0, amountDescription: "No fee to file a claim" }],
      completionCriteria: "Benefit disbursed and confirmed received.",
      faqs: [{ question: "What if my claim is rejected or I disagree with the amount?", answer: "Raise it for internal review with NSSF/the scheme first; if unresolved, the Retirement Benefits Authority (RBA) and ultimately the Retirement Benefits Appeals Tribunal handle formal disputes." }],
      sourceReferences: ["Retirement Benefits Authority regulatory framework"],
      taxonomyCategorySlug: "employment", domainTag: "employment",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
    },
    steps: [
      { title: "Confirm your qualifying event", description: "Retirement, prolonged unemployment, permanent emigration, invalidity, or (for a dependant) the member's death.", stepOrder: 1, actionType: "submit", timeEstimate: "N/A", institution: "Applicant" },
      { title: "Gather supporting documents", description: "National ID, bank account details, and proof of the qualifying event (e.g. termination letter, retirement notice, death certificate).", stepOrder: 2, actionType: "submit", timeEstimate: "Varies", institution: "Applicant", requiredDocumentsJson: ["National ID", "Bank account details", "Proof of qualifying event"] },
      { title: "Submit your claim", description: "Submit the claim form and documents at an NSSF branch or via the self-service portal.", stepOrder: 3, actionType: "submit", timeEstimate: "30-60 minutes", institution: "National Social Security Fund", officialUrl: "https://www.nssf.or.ke" },
      { title: "NSSF verifies your contribution record", description: "NSSF reconciles your contribution history, which can involve multiple past employers.", stepOrder: 4, actionType: "wait", timeEstimate: "Weeks", institution: "National Social Security Fund", commonFailures: ["Contribution gaps from an employer who under-remitted or failed to remit"] },
      { title: "Receive disbursement", description: "Approved benefit is paid out to your registered bank account.", stepOrder: 5, actionType: "wait", timeEstimate: "Varies", institution: "National Social Security Fund" },
      { title: "Escalate if disputed", description: "If you disagree with the outcome, raise an internal review with NSSF, then the Retirement Benefits Authority, then the Retirement Benefits Appeals Tribunal if still unresolved.", stepOrder: 6, actionType: "submit", timeEstimate: "Varies", institution: "Retirement Benefits Authority", isMandatory: false },
    ],
    service: {
      slug: "ke-svc-nssf-benefits-claim", jurisdictionCode: "KE", name: "NSSF Benefits Claim",
      description: "Claim your accumulated NSSF savings on retirement, prolonged unemployment, emigration, invalidity, or as a survivor/dependant.",
      serviceType: "financial", organisationId: 153,
      digitalChannelUrl: "https://www.nssf.or.ke", isFullyDigital: false,
      baseFeeAmount: "0.00", estProcessingDays: 60,
      requiredDocuments: ["National ID", "Bank account details", "Proof of qualifying event"],
      commonPitfalls: ["Contribution gaps from an employer's under-remittance", "Missing proof of the qualifying event"],
      alternativeServiceIds: ["ke-svc-nssf-registration"],
      verificationStatus: "unverified",
    },
  });

  // ── HELB: Undergraduate Loan Application ──
  await addService({
    workflow: {
      slug: "ke-helb-loan-application", jurisdictionCode: "KE",
      title: "HELB Undergraduate Student Loan Application",
      situation: "Admitted to a university or TVET institution and needing financial support for tuition and upkeep.",
      purpose: "Obtain a HELB loan covering tuition (paid directly to your institution) and an upkeep allowance.",
      eligibility: "Kenyan citizens admitted to a recognised public or private university or TVET institution.",
      estimatedDays: 30,
      expectedOutputs: ["Tuition funds disbursed directly to your institution", "Upkeep allowance disbursed to your bank or mobile money account"],
      citizenObligations: "Provide accurate guarantor and household information -- HELB uses this, along with your academic and identity details, for the means-tested funding decision.",
      warnings: ["Applying late in the admission cycle can delay disbursement relative to when tuition is due at your institution.", "The exact appeal process for a declined or reduced award is tied to HELB's variable funding model each year -- confirm the current appeal route directly with HELB rather than assuming a fixed procedure."],
      dos: ["Apply as soon as you have your admission letter, don't wait for the semester to start", "Keep your guarantor's contact and ID details accurate and reachable"],
      donts: ["Do not submit guarantor details you haven't confirmed with the guarantor first -- HELB may need to verify them"],
      officialFeesJson: [{ label: "Application", amountKes: 0, amountDescription: "Free to apply" }],
      completionCriteria: "Award letter received and funds disbursed.",
      faqs: [{ question: "What if I'm not satisfied with my award amount?", answer: "HELB has an appeal/review mechanism for funding decisions -- confirm the current process on the HELB portal, as it is tied to each funding cycle." }],
      taxonomyCategorySlug: "education", domainTag: "education",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
    },
    steps: [
      { title: "Create/log into the HELB or HEF student portal", description: "Register using your National ID and academic details.", stepOrder: 1, actionType: "online", timeEstimate: "10 minutes", institution: "Higher Education Loans Board", officialUrl: "https://www.helb.co.ke" },
      { title: "Fill in the loan application", description: "Provide identity, academic (admission letter), guarantor, and payment details.", stepOrder: 2, actionType: "online", timeEstimate: "30-45 minutes", institution: "Higher Education Loans Board", requiredDocumentsJson: ["National ID", "Admission letter", "Guarantor's ID and contact details", "Bank/mobile money details"] },
      { title: "Submit and await assessment", description: "HELB assesses your household financial need alongside your academic status.", stepOrder: 3, actionType: "wait", timeEstimate: "2-4 weeks", institution: "Higher Education Loans Board" },
      { title: "Receive your award letter", description: "Confirms your approved tuition and upkeep amounts.", stepOrder: 4, actionType: "online", timeEstimate: "N/A", institution: "Higher Education Loans Board", commonFailures: ["Incomplete or unverifiable guarantor information delaying assessment"] },
      { title: "Funds disbursed", description: "Tuition is paid directly to your institution; upkeep is credited to your bank or mobile money account.", stepOrder: 5, actionType: "wait", timeEstimate: "Varies by disbursement cycle", institution: "Higher Education Loans Board" },
    ],
    service: {
      slug: "ke-svc-helb-loan-application", jurisdictionCode: "KE", name: "HELB Undergraduate Loan Application",
      description: "Apply for a HELB loan to cover university/TVET tuition and upkeep.",
      serviceType: "financial", organisationId: 193,
      digitalChannelUrl: "https://www.helb.co.ke", isFullyDigital: true,
      baseFeeAmount: "0.00", estProcessingDays: 30,
      requiredDocuments: ["National ID", "Admission letter", "Guarantor's ID and contact details", "Bank/mobile money details"],
      commonPitfalls: ["Incomplete guarantor information delaying assessment", "Applying late in the admission cycle"],
      verificationStatus: "unverified",
    },
  });

  // ── HELB: Loan Repayment ──
  await addService({
    workflow: {
      slug: "ke-helb-loan-repayment", jurisdictionCode: "KE",
      title: "HELB Loan Repayment & Clearance Certificate",
      situation: "You've completed your studies (or started earning) and need to begin repaying your HELB loan, or need a clearance certificate showing your loan is in good standing.",
      purpose: "Repay your HELB loan and obtain a compliance/clearance certificate, often required for job applications, professional licensing, or further study.",
      eligibility: "Graduates or former students who received a HELB loan.",
      estimatedDays: 7,
      expectedOutputs: ["Confirmed repayment record on your HELB account", "A HELB Compliance/Clearance Certificate once your loan is in good standing"],
      citizenObligations: "Start repayment once you begin earning, per your loan terms -- defaulting affects your credit record and can block a clearance certificate.",
      warnings: ["Even a partial or informal-sector income doesn't exempt you from repayment obligations -- confirm your repayment schedule with HELB directly rather than assuming it doesn't apply to you."],
      dos: ["Register on the HELB portal as a loanee to see your repayment schedule and balance", "Request your clearance certificate well ahead of any deadline that requires it"],
      donts: ["Do not ignore repayment reminders -- prolonged default can result in your details being shared with credit reference bureaus"],
      officialFeesJson: [{ label: "Repayment", amountDescription: "Based on your original loan amount and repayment schedule -- confirm your exact balance and installment on the HELB portal" }],
      completionCriteria: "Clearance certificate issued (once loan is fully repaid or in good standing per HELB's terms).",
      faqs: [{ question: "Can I get a clearance certificate before fully repaying?", answer: "This depends on HELB's current compliance criteria (e.g. being up to date on installments) -- confirm directly with HELB rather than assuming full repayment is always required." }],
      taxonomyCategorySlug: "education", domainTag: "education",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
    },
    steps: [
      { title: "Register as a loanee", description: "Log into the HELB portal and confirm your loanee status after completing studies.", stepOrder: 1, actionType: "online", timeEstimate: "10 minutes", institution: "Higher Education Loans Board", officialUrl: "https://www.helb.co.ke" },
      { title: "Review your repayment schedule and balance", description: "Check your outstanding balance and monthly installment amount.", stepOrder: 2, actionType: "online", timeEstimate: "5 minutes", institution: "Higher Education Loans Board" },
      { title: "Make repayments", description: "Pay via M-Pesa Paybill, bank, or payroll check-off (for formally employed graduates).", stepOrder: 3, actionType: "pay", timeEstimate: "5 minutes per payment", institution: "Higher Education Loans Board" },
      { title: "Request a clearance/compliance certificate", description: "Once eligible, request the certificate through the HELB portal.", stepOrder: 4, actionType: "download", timeEstimate: "A few days", institution: "Higher Education Loans Board", commonFailures: ["Requesting a certificate while in default on installments"] },
    ],
    service: {
      slug: "ke-svc-helb-loan-repayment", jurisdictionCode: "KE", name: "HELB Loan Repayment & Clearance Certificate",
      description: "Manage your HELB loan repayment and obtain a compliance/clearance certificate.",
      serviceType: "financial", organisationId: 193,
      digitalChannelUrl: "https://www.helb.co.ke", isFullyDigital: true,
      baseFeeAmount: "0.00", estProcessingDays: 7,
      requiredDocuments: ["National ID", "HELB loanee account"],
      commonPitfalls: ["Requesting clearance while in default", "Ignoring repayment reminders leading to credit reference bureau listing"],
      alternativeServiceIds: ["ke-svc-helb-loan-application"],
      verificationStatus: "unverified",
    },
  });

  // ── NEMA: EIA Licence Application ──
  await addService({
    workflow: {
      slug: "ke-nema-eia-licence", jurisdictionCode: "KE",
      title: "Environmental Impact Assessment (EIA) Licence Application",
      situation: "Planning a development project (construction, industrial, extractive, or other activity) that requires environmental approval before it can lawfully proceed.",
      purpose: "Obtain a NEMA EIA licence confirming your project's environmental impact has been assessed and approved, with any required mitigation conditions.",
      eligibility: "Project proponents (individuals, businesses, or agencies) undertaking an activity listed as requiring an EIA under Kenyan environmental law.",
      estimatedDays: 90,
      expectedOutputs: ["A NEMA EIA Licence, with any attached operating conditions"],
      citizenObligations: "Comply with all licence conditions during and after project implementation -- NEMA can suspend or revoke a licence for non-compliance.",
      warnings: ["Public participation is a mandatory part of the EIA process for most projects -- unresolved community objections can delay or block approval.", "Starting project works before the licence is issued is a legal violation, not just a procedural risk."],
      dos: ["Engage a NEMA-registered EIA lead expert to prepare your study and report", "Budget realistic time for the public participation and NEMA review stages, not just the study itself"],
      donts: ["Do not begin construction or site works before the EIA licence is granted"],
      officialFeesJson: [{ label: "EIA licence fee", amountDescription: "Set relative to project cost/category under NEMA's fee schedule -- confirm the exact amount for your project type and value with NEMA before budgeting" }],
      completionCriteria: "EIA licence issued and any conditions accepted.",
      faqs: [{ question: "What if NEMA rejects my EIA report?", answer: "You can appeal a NEMA licensing decision to the National Environment Tribunal (NET), Kenya's specialised body for environmental disputes." }],
      sourceReferences: ["Environmental Management and Co-ordination Act (EMCA)"],
      taxonomyCategorySlug: "environment", domainTag: "environment",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
    },
    steps: [
      { title: "Engage a NEMA-registered EIA expert", description: "A registered lead expert conducts the environmental impact study.", stepOrder: 1, actionType: "submit", timeEstimate: "Varies by project", institution: "NEMA-registered EIA expert" },
      { title: "Conduct the EIA study and prepare the report", description: "Assess the project's likely environmental impacts and proposed mitigation measures.", stepOrder: 2, actionType: "submit", timeEstimate: "Weeks to months, depending on project scale", institution: "EIA lead expert" },
      { title: "Submit the EIA report to NEMA", description: "Lodge the report with the relevant NEMA office along with the prescribed fee.", stepOrder: 3, actionType: "submit", timeEstimate: "1 day", institution: "National Environment Management Authority", officialUrl: "https://www.nema.go.ke" },
      { title: "Public participation period", description: "Affected communities and stakeholders can review and comment on the project.", stepOrder: 4, actionType: "wait", timeEstimate: "Statutory notice period", institution: "National Environment Management Authority", commonFailures: ["Unresolved community objections during public participation"] },
      { title: "NEMA review and decision", description: "NEMA reviews the report and public comments, then issues, conditions, or rejects the licence.", stepOrder: 5, actionType: "wait", timeEstimate: "Weeks to months", institution: "National Environment Management Authority" },
      { title: "Appeal if rejected", description: "A rejected or disputed decision can be appealed to the National Environment Tribunal.", stepOrder: 6, actionType: "submit", timeEstimate: "Varies", institution: "National Environment Tribunal", isMandatory: false },
    ],
    service: {
      slug: "ke-svc-nema-eia-licence", jurisdictionCode: "KE", name: "Environmental Impact Assessment (EIA) Licence",
      description: "Obtain NEMA approval for a development project through the Environmental Impact Assessment process.",
      serviceType: "administrative", organisationId: 88,
      digitalChannelUrl: "https://www.nema.go.ke", isFullyDigital: false,
      baseFeeAmount: "0.00", estProcessingDays: 90,
      requiredDocuments: ["EIA study report", "Project proposal/description", "Lead expert registration details"],
      commonPitfalls: ["Unresolved public participation objections", "Starting works before licence issuance"],
      verificationStatus: "unverified",
    },
  });

  // ── NEMA: Complaint / Pollution Reporting ──
  await addService({
    workflow: {
      slug: "ke-nema-complaint-reporting", jurisdictionCode: "KE",
      title: "NEMA Environmental Complaint / Pollution Reporting",
      situation: "Witnessing illegal dumping, pollution, unlicensed environmentally-damaging activity, or a neighbor/business violating environmental conditions.",
      purpose: "Report the violation to NEMA for investigation and enforcement action.",
      eligibility: "Any member of the public.",
      estimatedDays: 30,
      expectedOutputs: ["NEMA investigation of the reported violation", "Enforcement action against the violator, if confirmed"],
      citizenObligations: "Provide as much specific evidence as possible (location, photos, dates, names of parties involved) to help NEMA investigate effectively.",
      warnings: ["Enforcement timelines vary significantly depending on the severity and complexity of the violation -- a complaint doesn't guarantee an immediate site visit."],
      dos: ["Note the exact location and take photos/videos if it's safe to do so", "Follow up if you don't hear back within a reasonable time"],
      donts: ["Do not confront a polluting party directly if it could be unsafe -- report to NEMA or the police instead"],
      officialFeesJson: [{ label: "Filing a complaint", amountKes: 0, amountDescription: "Free" }],
      completionCriteria: "NEMA investigation completed and outcome communicated to the complainant.",
      faqs: [{ question: "What if NEMA doesn't act on my complaint?", answer: "You can escalate to the National Environment Tribunal or pursue a constitutional environmental rights claim under Article 42, with legal support if needed." }],
      taxonomyCategorySlug: "environment", domainTag: "environment",
      offlineAvailable: true, trackingSupported: false, notificationSupported: false,
      verificationStatus: "unverified",
    },
    steps: [
      { title: "Document the violation", description: "Record the location, date, photos/videos, and details of who is responsible, if known.", stepOrder: 1, actionType: "submit", timeEstimate: "Varies", institution: "Complainant" },
      { title: "Report to your nearest NEMA county office", description: "Submit your complaint in person, by phone, or via NEMA's official channels.", stepOrder: 2, actionType: "submit", timeEstimate: "30-60 minutes", institution: "National Environment Management Authority", officialUrl: "https://www.nema.go.ke" },
      { title: "NEMA investigates", description: "NEMA officers assess the site and evidence.", stepOrder: 3, actionType: "wait", timeEstimate: "Days to weeks", institution: "National Environment Management Authority" },
      { title: "Enforcement action or closure", description: "NEMA issues an enforcement notice, penalty, or closes the case if no violation is confirmed.", stepOrder: 4, actionType: "wait", timeEstimate: "Varies", institution: "National Environment Management Authority", commonFailures: ["Insufficient evidence to establish the violation"] },
      { title: "Escalate if unresolved", description: "Appeal to the National Environment Tribunal if NEMA's response is inadequate or the case is closed unsatisfactorily.", stepOrder: 5, actionType: "submit", timeEstimate: "Varies", institution: "National Environment Tribunal", isMandatory: false },
    ],
    service: {
      slug: "ke-svc-nema-complaint", jurisdictionCode: "KE", name: "NEMA Environmental Complaint / Pollution Reporting",
      description: "Report pollution, illegal dumping, or other environmental violations to NEMA for investigation and enforcement.",
      serviceType: "administrative", organisationId: 88,
      digitalChannelUrl: "https://www.nema.go.ke", isFullyDigital: false,
      baseFeeAmount: "0.00", estProcessingDays: 30,
      requiredDocuments: ["Evidence: photos, location, dates, names if known"],
      commonPitfalls: ["Insufficient evidence to establish the violation"],
      alternativeServiceIds: ["ke-svc-nema-eia-licence"],
      verificationStatus: "unverified",
    },
  });

  // ── Immigration: Foreign National Registration (Alien Card) ──
  await addService({
    workflow: {
      slug: "ke-immigration-alien-registration", jurisdictionCode: "KE",
      title: "Foreign National Registration (Alien Card)",
      situation: "A foreigner residing in Kenya for more than 90 days who needs to register as required by law.",
      purpose: "Obtain a Foreigner Certificate (\"Alien Card\") confirming registered foreign-national status.",
      eligibility: "Foreign nationals residing in Kenya for more than 90 days who hold a valid underlying immigration status (permit, pass, or permanent residence).",
      estimatedDays: 30,
      expectedOutputs: ["A Foreigner Certificate (Alien Card)"],
      citizenObligations: "Register within the required timeframe of your residence beginning -- this is a legal registration requirement, not optional paperwork.",
      warnings: ["You must hold a valid underlying immigration status (work permit, pass, or residence) before you can register -- this is not a standalone route to legal residence."],
      dos: ["Book your appointment as early as possible once you know you'll exceed 90 days of residence"],
      donts: ["Do not let your underlying permit/pass lapse while your alien card application is pending"],
      officialFeesJson: [{ label: "Alien Card registration", amountDescription: "Not established in available research -- confirm current fee with the Directorate of Immigration Services" }],
      completionCriteria: "Foreigner Certificate collected.",
      taxonomyCategorySlug: "immigration", domainTag: "identity",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
      sourceReferences: ["Directorate of Immigration Services published process, immigration.go.ke"],
    },
    steps: [
      { title: "Apply online via eFNS", description: "Submit your application through the Directorate of Immigration Services' eFNS portal.", stepOrder: 1, actionType: "online", timeEstimate: "20-30 minutes", institution: "Directorate of Immigration Services", officialUrl: "https://immigration.go.ke" },
      { title: "Submit supporting documents", description: "Upload evidence of your underlying immigration status and identity as required by the portal.", stepOrder: 2, actionType: "upload", timeEstimate: "Varies", institution: "Directorate of Immigration Services" },
      { title: "Book an appointment", description: "Schedule a date for in-person verification.", stepOrder: 3, actionType: "online", timeEstimate: "10 minutes", institution: "Directorate of Immigration Services" },
      { title: "Attend document verification and biometric capture", description: "Present original documents and have your biometrics captured at an immigration office.", stepOrder: 4, actionType: "attend", timeEstimate: "30-60 minutes", institution: "Directorate of Immigration Services" },
      { title: "Wait for your waiting slip, then collect your certificate", description: "You receive an interim waiting slip, then collect the Foreigner Certificate once ready.", stepOrder: 5, actionType: "wait", timeEstimate: "Weeks", institution: "Directorate of Immigration Services", commonFailures: ["Underlying permit/pass lapsing while the application is pending"] },
    ],
    service: {
      slug: "ke-svc-alien-registration", jurisdictionCode: "KE", name: "Foreign National Registration (Alien Card)",
      description: "Register as a foreign national residing in Kenya and obtain a Foreigner Certificate.",
      serviceType: "administrative", organisationId: 3,
      digitalChannelUrl: "https://immigration.go.ke", isFullyDigital: false,
      baseFeeAmount: "0.00", estProcessingDays: 30,
      requiredDocuments: ["Valid passport", "Evidence of underlying immigration status (permit/pass/residence)"],
      commonPitfalls: ["Underlying permit/pass lapsing while application pending"],
      verificationStatus: "unverified",
    },
  });

  // ── Immigration: Work Permit / Pass Application ──
  await addService({
    workflow: {
      slug: "ke-immigration-work-permit", jurisdictionCode: "KE",
      title: "Work Permit / Pass Application",
      situation: "A foreign national needing legal authorization to work, study, or stay in Kenya for a specific purpose.",
      purpose: "Obtain the correct class of work permit or pass (e.g. Special Pass, Student's Pass, Dependant's Pass, or a permit Class A/B/C/D/F/G/I/K/M) matching your purpose of stay.",
      eligibility: "Foreign nationals with a confirmed purpose of stay (employment, study, dependant status, investment, etc.) matching one of the recognised permit/pass classes.",
      estimatedDays: 60,
      expectedOutputs: ["An approved work permit or pass, endorsed in your passport or issued as a separate document, tied to your specific class"],
      citizenObligations: "Apply for renewal before your current permit/pass expires -- working or staying beyond its validity is a legal violation.",
      warnings: ["Each permit/pass class has different eligibility requirements depending on your purpose of stay -- confirm the correct class with the Directorate of Immigration Services or an immigration advisor before applying, since applying under the wrong class can cause rejection."],
      dos: ["Confirm your correct permit/pass class before applying", "Start your renewal application well before your current permit/pass expires"],
      donts: ["Do not begin working in Kenya before your work permit is approved"],
      officialFeesJson: [{ label: "Work permit/pass fee", amountDescription: "Varies by class -- confirm current fee schedule with the Directorate of Immigration Services" }],
      completionCriteria: "Permit or pass issued and endorsed.",
      taxonomyCategorySlug: "immigration", domainTag: "identity",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
      sourceReferences: ["Kenya Citizenship and Immigration Act (ss.36, 40-42) and Regulations; Directorate of Immigration Services, immigration.go.ke"],
    },
    steps: [
      { title: "Determine your purpose of stay and permit/pass class", description: "Identify which class (Special Pass, Student's Pass, Dependant's Pass, or Class A/B/C/D/F/G/I/K/M) matches your situation.", stepOrder: 1, actionType: "submit", timeEstimate: "Varies", institution: "Applicant" },
      { title: "Gather supporting documents", description: "Documents required vary by class -- typically include passport, employer/institution letters, and proof of the underlying purpose.", stepOrder: 2, actionType: "submit", timeEstimate: "Varies", institution: "Applicant" },
      { title: "Submit application via eFNS", description: "Apply online through the Directorate of Immigration Services' eFNS portal.", stepOrder: 3, actionType: "online", timeEstimate: "30-45 minutes", institution: "Directorate of Immigration Services", officialUrl: "https://immigration.go.ke" },
      { title: "Assessment", description: "The Directorate assesses your application against the requirements for your permit/pass class.", stepOrder: 4, actionType: "wait", timeEstimate: "Weeks to months", institution: "Directorate of Immigration Services", commonFailures: ["Applying under the wrong permit/pass class"] },
      { title: "Decision and issuance", description: "Once approved, your permit or pass is issued and endorsed.", stepOrder: 5, actionType: "wait", timeEstimate: "Varies", institution: "Directorate of Immigration Services" },
    ],
    service: {
      slug: "ke-svc-work-permit", jurisdictionCode: "KE", name: "Work Permit / Pass Application",
      description: "Apply for the correct class of Kenyan work permit or pass matching your purpose of stay.",
      serviceType: "administrative", organisationId: 3,
      digitalChannelUrl: "https://immigration.go.ke", isFullyDigital: false,
      baseFeeAmount: "0.00", estProcessingDays: 60,
      requiredDocuments: ["Valid passport", "Supporting documents specific to your permit/pass class"],
      commonPitfalls: ["Applying under the wrong permit/pass class"],
      alternativeServiceIds: ["ke-svc-alien-registration"],
      verificationStatus: "unverified",
    },
  });

  // ── NTSA: Vehicle Registration & Transfer of Ownership ──
  await addService({
    workflow: {
      slug: "ke-ntsa-vehicle-transfer", jurisdictionCode: "KE",
      title: "Motor Vehicle Registration & Transfer of Ownership (Logbook Transfer)",
      situation: "Buying or selling a motor vehicle in Kenya, or registering a newly imported vehicle.",
      purpose: "Transfer legal ownership of a vehicle (logbook transfer) or register a new/imported vehicle in the buyer's name via NTSA TIMS.",
      eligibility: "Both the seller (or importer) and buyer must have valid NTSA TIMS accounts.",
      estimatedDays: 14,
      expectedOutputs: ["An updated logbook (registration certificate) reflecting the new owner"],
      citizenObligations: "Complete the transfer promptly after a sale -- an unregistered change of ownership can leave the previous owner liable for traffic offences committed by the new owner.",
      warnings: ["Both parties (buyer and seller) must act on TIMS to complete a transfer -- an uncooperative seller can stall the process indefinitely.", "Confirm there's no outstanding loan/lien on the vehicle before completing a purchase, since this can block or complicate the logbook transfer."],
      dos: ["Verify the vehicle's ownership and logbook status on TIMS before paying for it", "Complete the transfer as soon as possible after the sale"],
      donts: ["Do not release full payment before confirming the seller can actually initiate a valid transfer on TIMS"],
      officialFeesJson: [{ label: "Transfer of ownership", amountKes: 1500, amountDescription: "Approximate -- confirm current fee on TIMS before paying" }],
      completionCriteria: "New logbook reflecting the buyer as registered owner.",
      taxonomyCategorySlug: "transport", domainTag: "transport",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
    },
    steps: [
      { title: "Verify vehicle details on TIMS", description: "Buyer checks the vehicle's registration status and ownership history before purchase.", stepOrder: 1, actionType: "online", timeEstimate: "10 minutes", institution: "National Transport and Safety Authority", officialUrl: "https://tims.nta.go.ke" },
      { title: "Seller initiates the transfer", description: "The registered owner initiates the ownership transfer on TIMS, naming the buyer.", stepOrder: 2, actionType: "online", timeEstimate: "15 minutes", institution: "National Transport and Safety Authority" },
      { title: "Buyer accepts the transfer", description: "The buyer confirms acceptance of the transfer on their own TIMS account.", stepOrder: 3, actionType: "online", timeEstimate: "10 minutes", institution: "National Transport and Safety Authority" },
      { title: "Pay the transfer fee", description: "Pay via M-Pesa or the TIMS payment gateway.", stepOrder: 4, actionType: "pay", timeEstimate: "5 minutes", institution: "National Transport and Safety Authority", feesJson: { amountKes: 1500, note: "Approximate -- confirm current fee" } },
      { title: "Receive the updated logbook", description: "The new logbook reflecting the buyer as owner is issued/printed.", stepOrder: 5, actionType: "wait", timeEstimate: "1-2 weeks", institution: "National Transport and Safety Authority", commonFailures: ["Uncooperative seller not completing their side of the transfer", "Undisclosed lien/loan against the vehicle"] },
    ],
    service: {
      slug: "ke-svc-vehicle-transfer", jurisdictionCode: "KE", name: "Motor Vehicle Registration & Transfer of Ownership",
      description: "Transfer vehicle ownership (logbook transfer) or register a newly acquired/imported vehicle via NTSA TIMS.",
      serviceType: "administrative", organisationId: 39,
      digitalChannelUrl: "https://tims.nta.go.ke", isFullyDigital: true,
      baseFeeAmount: "1500.00", estProcessingDays: 14,
      requiredDocuments: ["National ID (both parties)", "Original logbook", "Sale agreement"],
      commonPitfalls: ["Uncooperative seller stalling the transfer", "Undisclosed lien against the vehicle"],
      verificationStatus: "unverified",
    },
  });

  // ── NTSA: Vehicle Inspection / Roadworthiness Certificate ──
  await addService({
    workflow: {
      slug: "ke-ntsa-vehicle-inspection", jurisdictionCode: "KE",
      title: "Motor Vehicle Inspection & Roadworthiness Certificate",
      situation: "Operating a public service vehicle (PSV), commercial vehicle, or a private vehicle requiring a periodic roadworthiness inspection.",
      purpose: "Obtain a valid roadworthiness inspection certificate confirming your vehicle meets NTSA safety standards.",
      eligibility: "Vehicle owners/operators, with PSVs and commercial vehicles typically required to inspect more frequently (often annually) than private vehicles.",
      estimatedDays: 1,
      expectedOutputs: ["A roadworthiness inspection certificate/sticker, or a fail notice listing required repairs"],
      citizenObligations: "Address any faults identified at inspection before returning your vehicle to the road -- operating a PSV without a valid, current inspection certificate is an offence.",
      warnings: ["A failed inspection requires the identified faults to be fixed and the vehicle re-inspected before certification -- it isn't a one-time formality."],
      dos: ["Service common failure points (brakes, tyres, lights, seatbelts) before your inspection appointment", "Book your inspection slot ahead of your certificate's expiry, especially for PSVs"],
      donts: ["Do not continue operating a PSV on an expired inspection certificate"],
      officialFeesJson: [{ label: "Inspection fee", amountDescription: "Varies by vehicle category (private, PSV, commercial) -- confirm current fee with NTSA or your inspection centre" }],
      completionCriteria: "Valid inspection certificate/sticker issued.",
      taxonomyCategorySlug: "transport", domainTag: "transport",
      offlineAvailable: false, trackingSupported: true, notificationSupported: true,
      verificationStatus: "unverified",
    },
    steps: [
      { title: "Book an inspection slot", description: "Schedule an appointment at an NTSA-approved vehicle inspection centre via TIMS.", stepOrder: 1, actionType: "online", timeEstimate: "10 minutes", institution: "National Transport and Safety Authority", officialUrl: "https://tims.nta.go.ke" },
      { title: "Pay the inspection fee", description: "Pay via M-Pesa or the inspection centre's payment channel.", stepOrder: 2, actionType: "pay", timeEstimate: "5 minutes", institution: "National Transport and Safety Authority" },
      { title: "Attend the inspection", description: "Present the vehicle for physical inspection of brakes, tyres, lights, structural condition, and other safety criteria.", stepOrder: 3, actionType: "attend", timeEstimate: "30-60 minutes", institution: "NTSA-approved inspection centre" },
      { title: "Receive certificate or fail notice", description: "Pass results in a certificate/sticker; a fail results in a notice listing required repairs.", stepOrder: 4, actionType: "download", timeEstimate: "Same day", institution: "National Transport and Safety Authority", commonFailures: ["Faults not addressed before re-inspection, causing repeat failure"] },
    ],
    service: {
      slug: "ke-svc-vehicle-inspection", jurisdictionCode: "KE", name: "Motor Vehicle Inspection & Roadworthiness Certificate",
      description: "Obtain a mandatory roadworthiness inspection certificate for a PSV, commercial, or private vehicle.",
      serviceType: "administrative", organisationId: 39,
      digitalChannelUrl: "https://tims.nta.go.ke", isFullyDigital: false,
      baseFeeAmount: "0.00", estProcessingDays: 1,
      requiredDocuments: ["Original logbook", "National ID"],
      commonPitfalls: ["Faults not addressed before re-inspection"],
      alternativeServiceIds: ["ke-svc-vehicle-transfer"],
      verificationStatus: "unverified",
    },
  });

  console.log("\nBatch C complete.");
}
main().then(() => process.exit(0)).catch((e) => { console.error("FAILED:", e); process.exit(1); });
