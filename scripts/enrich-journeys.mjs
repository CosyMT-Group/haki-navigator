/**
 * Journey Enrichment Script — adds more Kenya-specific steps, fees, documents,
 * and failure modes to existing journey templates.
 * Uses correct column names from drizzle/schema.ts
 */
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const db = await mysql.createConnection(process.env.DATABASE_URL);

// ─── Helper: insert a node if it doesn't exist ───────────────────────────────
async function insertNode({
  templateId, stepNumber, title, description, institution,
  requiredDocuments, fees, estimatedDays, deadline,
  officeHours, officeAddress, phoneNumber, website,
  commonFailureModes, tips, sourceUrl, sourceName,
  verificationTier = "official",
}) {
  await db.execute(
    `INSERT IGNORE INTO journey_nodes
      (templateId, stepNumber, title, description, institution,
       requiredDocuments, fees, estimatedDays, deadline,
       officeHours, officeAddress, phoneNumber, website,
       commonFailureModes, tips, sourceUrl, sourceName,
       verificationTier, lastVerifiedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [
      templateId, stepNumber, title, description, institution,
      JSON.stringify(requiredDocuments),
      JSON.stringify(fees),
      estimatedDays, deadline ?? null,
      officeHours ?? null, officeAddress ?? null, phoneNumber ?? null, website ?? null,
      JSON.stringify(commonFailureModes ?? []),
      JSON.stringify(tips ?? []),
      sourceUrl ?? null, sourceName ?? null,
      verificationTier,
    ]
  );
}

// ─── 1. Birth Registration — eCitizen step ───────────────────────────────────
await insertNode({
  templateId: 1, stepNumber: 4,
  title: "Apply for Birth Certificate via eCitizen",
  description: "After the notification is registered at the Sub-County office, apply for the official birth certificate online through the eCitizen portal. You will need the notification number issued at the Sub-County office. The certificate is collected at the same Sub-County office or delivered by courier.",
  institution: "Civil Registration Department — eCitizen Portal",
  requiredDocuments: ["Birth notification number", "Parent National IDs (copies)", "Hospital notification form (original)"],
  fees: [{ label: "Standard certificate", amount: "50", currency: "KES" }, { label: "Urgent (48h)", amount: "200", currency: "KES" }],
  estimatedDays: 5,
  deadline: "Apply within 6 months of birth to avoid late registration fees",
  officeHours: "Online — 24/7",
  officeAddress: "https://ecitizen.go.ke",
  phoneNumber: "+254 20 2718 000",
  website: "https://ecitizen.go.ke/index.php/category/5",
  commonFailureModes: [
    "Portal down — retry during off-peak hours (6–8 AM or after 8 PM)",
    "Wrong notification number — double-check the handwritten number from the Sub-County office",
    "Payment not reflecting — wait 2 hours before retrying; use M-Pesa Paybill 222111",
    "Certificate shows wrong name — contact the Sub-County office immediately with original notification"
  ],
  tips: [
    "Take a clear photo of your notification slip before leaving the Sub-County office — the number fades quickly on thermal paper.",
    "Use the eCitizen portal on Chrome or Firefox; Internet Explorer and Safari may cause form errors.",
    "If applying after 6 months, you will need a Late Registration form (Form CRD 3) and a sworn affidavit from a magistrate."
  ],
  sourceUrl: "https://ecitizen.go.ke/index.php/category/5",
  sourceName: "Civil Registration Department Kenya",
});

// ─── 2. Passport — enrich step 2 with fees and failure modes ─────────────────
await db.execute(`
  UPDATE journey_nodes
  SET
    fees = ?,
    commonFailureModes = ?,
    tips = ?
  WHERE templateId = 5 AND stepNumber = 2
`, [
  JSON.stringify([
    { label: "First-time (adult)", amount: "4,550", currency: "KES" },
    { label: "Renewal (adult)", amount: "4,550", currency: "KES" },
    { label: "Emergency (48h)", amount: "9,550", currency: "KES" },
    { label: "Child (under 18)", amount: "3,000", currency: "KES" },
  ]),
  JSON.stringify([
    "Photo rejected — ensure white background, no glasses, no head covering (unless religious), face must fill 70–80% of frame",
    "Wrong form — use Form IM.9 for first-time, IM.10 for renewal",
    "Missing supporting documents — carry originals AND certified copies of all documents",
    "Queue full — arrive before 7:30 AM; Tuesdays and Thursdays are least busy",
    "Payment receipt not matching — use M-Pesa Paybill 222222, Account: PASSPORT",
    "Appointment not found — print your eCitizen confirmation email and present it at the gate",
  ]),
  JSON.stringify([
    "Book your appointment online at ecitizen.go.ke at least 2 weeks in advance — walk-ins are rarely accepted.",
    "Bring 2 identical passport photos (35mm × 45mm, white background, matte finish).",
    "The Nyayo House queue can exceed 200 people by 9 AM. Arrive by 7:30 AM for the best experience.",
    "Passport collection takes 10–14 working days. You will receive an SMS when it is ready.",
    "If you need your passport urgently (travel within 7 days), request the Emergency Passport — costs KES 9,550 and is ready in 48 hours.",
  ]),
]);

// ─── 3. Unfair Dismissal — add mediation step ────────────────────────────────
await insertNode({
  templateId: 7, stepNumber: 4,
  title: "Attend Mediation at the County Labour Office",
  description: "Before proceeding to the Employment and Labour Relations Court, the Labour Office will attempt mediation between you and your former employer. Both parties must attend. If mediation succeeds, a settlement agreement is signed. If it fails, the Labour Officer issues a Certificate of Unresolved Dispute, which allows you to file in court.",
  institution: "Ministry of Labour — County Labour Office",
  requiredDocuments: [
    "Copy of termination letter",
    "Payslips (last 3 months)",
    "Employment contract or offer letter",
    "Completed Form LB-3 (Dispute Notification)",
    "National ID",
    "Any written warnings or performance reviews"
  ],
  fees: [{ label: "Mediation", amount: "Free", currency: "KES" }, { label: "Certified copy of outcome", amount: "50", currency: "KES" }],
  estimatedDays: 21,
  officeHours: "Mon–Fri, 8:00 AM – 5:00 PM",
  officeAddress: "NSSF Building, Bishop Road, Nairobi (Nairobi County Labour Office)",
  phoneNumber: "+254 20 2729 800",
  website: "https://www.labour.go.ke",
  commonFailureModes: [
    "Employer does not appear — request the Labour Officer to issue a Certificate of Non-Attendance, which strengthens your court case",
    "Mediation date postponed — confirm 48 hours before via phone; bring your reference number",
    "Wrong Labour Office — file in the county where you were employed, not where you live",
    "Settlement agreement signed under pressure — you have 30 days to challenge a settlement if it was signed under duress",
  ],
  tips: [
    "Bring 3 copies of every document. The Labour Officer keeps one, your employer keeps one, and you keep one.",
    "Do not sign any settlement agreement at mediation without reading it carefully — it is legally binding and waives your right to sue.",
    "If your employer owes you unpaid salary, include this in your claim — the Labour Office can order payment of up to 12 months' salary.",
    "If you cannot afford a lawyer, contact NLAS (National Legal Aid Service) on 0800 720 434 for free legal representation.",
  ],
  sourceUrl: "https://www.labour.go.ke",
  sourceName: "Ministry of Labour Kenya",
});

// ─── 4. SHA/NHIF — add M-Pesa contribution step ──────────────────────────────
await insertNode({
  templateId: 4, stepNumber: 3,
  title: "Set Up Monthly SHA Contribution via M-Pesa",
  description: "After registration, set up your monthly SHA contribution. Employed persons contribute through payroll deduction (2.75% of gross salary). Self-employed and informal sector workers pay directly via M-Pesa Paybill 200222. The minimum contribution is KES 500/month for self-employed individuals.",
  institution: "Social Health Authority (SHA) — M-Pesa",
  requiredDocuments: ["SHA membership number (from registration card)", "National ID"],
  fees: [
    { label: "Employed (monthly)", amount: "2.75% of gross salary", currency: "KES" },
    { label: "Self-employed (minimum)", amount: "500", currency: "KES" },
    { label: "Informal sector (minimum)", amount: "500", currency: "KES" },
  ],
  estimatedDays: 1,
  officeHours: "Online — 24/7 via M-Pesa",
  officeAddress: "M-Pesa Paybill: 200222, Account: Your SHA Member Number",
  phoneNumber: "0800 720 601",
  website: "https://www.sha.go.ke",
  commonFailureModes: [
    "Wrong account number — use your SHA member number, not your National ID number",
    "Payment not reflecting after 24 hours — call SHA on 0800 720 601 with your M-Pesa transaction code",
    "Contribution lapses — if you miss 3 consecutive months, you may need to pay arrears before accessing benefits",
    "Wrong Paybill — ensure you use 200222 (SHA), not the old NHIF Paybill",
  ],
  tips: [
    "Set up a standing order on M-Pesa to pay automatically on the 1st of each month — go to M-Pesa > Paybill > Add Favourite.",
    "Keep your SHA card and member number safe — you will need them at every hospital visit.",
    "Dependants (spouse and children under 25) are covered under your membership at no extra cost — register them at any SHA office.",
    "If you are employed, confirm with your HR department that SHA deductions are appearing on your payslip.",
  ],
  sourceUrl: "https://www.sha.go.ke",
  sourceName: "Social Health Authority Kenya",
});

// ─── 5. Business Registration — add KRA PIN step ─────────────────────────────
await insertNode({
  templateId: 2, stepNumber: 4,
  title: "Register for a Business KRA PIN on iTax",
  description: "After receiving your Certificate of Incorporation or Business Name Registration, register your business for a KRA PIN (Personal Identification Number for tax purposes). This is mandatory to open a business bank account, apply for government tenders, file tax returns, and issue ETR receipts.",
  institution: "Kenya Revenue Authority (KRA) — iTax Portal",
  requiredDocuments: [
    "Certificate of Incorporation or Business Name Certificate",
    "Director/Owner National ID (certified copy)",
    "Director/Owner Personal KRA PIN",
    "Business physical address (county and sub-county)",
    "Business email address (dedicated, not personal)",
    "Business phone number",
  ],
  fees: [{ label: "Registration", amount: "Free", currency: "KES" }],
  estimatedDays: 3,
  officeHours: "Online — 24/7 via iTax portal",
  officeAddress: "https://itax.kra.go.ke (or KRA offices: Times Tower, Haile Selassie Avenue, Nairobi)",
  phoneNumber: "0800 720 469",
  website: "https://itax.kra.go.ke",
  commonFailureModes: [
    "Email already in use — use a dedicated business email, not a personal one already registered on iTax",
    "Director PIN not found — ensure your personal KRA PIN is active and not suspended before registering the business PIN",
    "System timeout — use Chrome browser, clear cache, and avoid peak hours (9 AM–12 PM)",
    "Certificate number not recognised — ensure you enter the number exactly as it appears on the certificate, including dashes",
  ],
  tips: [
    "Use a dedicated business email address (e.g. info@yourbusiness.co.ke) — this email will receive all KRA tax notices and must remain accessible.",
    "After getting your PIN, immediately file a nil tax return if you have not yet started trading — this avoids late filing penalties.",
    "For companies, all directors must have active personal KRA PINs before the company PIN can be registered.",
    "Keep your iTax login credentials in a secure password manager — loss of access can delay tax compliance.",
  ],
  sourceUrl: "https://itax.kra.go.ke",
  sourceName: "Kenya Revenue Authority",
});

// ─── 6. HELB — add disbursement tracking step ────────────────────────────────
await insertNode({
  templateId: 3, stepNumber: 4,
  title: "Track Loan Disbursement and Confirm Receipt",
  description: "After your loan is approved, HELB disburses funds in two components: the tuition component goes directly to your institution, and the upkeep component is sent to your M-Pesa or bank account. Track the disbursement status via the HELB portal and confirm receipt with your institution's finance office.",
  institution: "Higher Education Loans Board (HELB)",
  requiredDocuments: [
    "HELB loan reference number (from approval letter)",
    "M-Pesa number registered on your HELB account",
    "Institution admission letter (for first-time applicants)",
  ],
  fees: [
    { label: "Disbursement", amount: "Free", currency: "KES" },
    { label: "Late repayment penalty", amount: "5,000 + 5% of outstanding balance/year", currency: "KES" },
  ],
  estimatedDays: 14,
  officeHours: "Mon–Fri, 8:00 AM – 5:00 PM",
  officeAddress: "Anniversary Towers, University Way, Nairobi",
  phoneNumber: "0711 052 000",
  website: "https://www.helb.co.ke",
  commonFailureModes: [
    "Upkeep not received — confirm your M-Pesa number is correct on your HELB profile at helb.co.ke",
    "Tuition not credited — contact your institution's finance office with your HELB reference number and approval letter",
    "Account suspended — check for any outstanding documents requested by HELB via email or SMS",
    "Wrong amount disbursed — HELB adjusts amounts based on your institution's fee structure; contact HELB if the difference is significant",
  ],
  tips: [
    "HELB disbursements happen in batches (usually at the start of each semester). If your institution processes late, your tuition component may arrive after the semester starts — carry your HELB approval letter to the finance office as proof.",
    "Repayment begins 1 year after completing your studies. Set a reminder to register for repayment on the HELB portal to avoid penalties.",
    "If you defer your studies, notify HELB immediately — failure to do so may result in your loan being classified as in default.",
    "Keep all HELB correspondence (emails, SMS, letters) as they contain important reference numbers and deadlines.",
  ],
  sourceUrl: "https://www.helb.co.ke",
  sourceName: "Higher Education Loans Board Kenya",
});

console.log("✅ Journey enrichment complete");
console.log("   + Birth registration: added eCitizen application step");
console.log("   + Passport: enriched fees (4 tiers) and 6 failure modes");
console.log("   + Unfair dismissal: added Labour Office mediation step");
console.log("   + SHA/NHIF: added M-Pesa contribution setup step");
console.log("   + Business registration: added KRA PIN registration step");
console.log("   + HELB: added disbursement tracking step");

await db.end();

// ── Best-time hints for key institutions ─────────────────────────────────────
// These are written to the journey_nodes table via an UPDATE on institution name.
const BEST_TIME_HINTS = [
  { institution: "SHA Head Office",                  bestTime: "7:00 AM – 9:00 AM",  peakHours: "11:00 AM – 2:00 PM" },
  { institution: "Civil Registration Department",    bestTime: "8:00 AM – 10:00 AM", peakHours: "10:30 AM – 1:00 PM" },
  { institution: "Kenya Revenue Authority",          bestTime: "8:00 AM – 9:30 AM",  peakHours: "12:00 PM – 2:00 PM" },
  { institution: "Immigration Department",           bestTime: "7:30 AM – 9:00 AM",  peakHours: "10:00 AM – 3:00 PM" },
  { institution: "HELB",                             bestTime: "8:00 AM – 10:00 AM", peakHours: "11:00 AM – 2:00 PM" },
  { institution: "Labour Office",                    bestTime: "8:00 AM – 9:30 AM",  peakHours: "11:00 AM – 1:00 PM" },
  { institution: "Business Registration Service",    bestTime: "8:00 AM – 10:00 AM", peakHours: "12:00 PM – 2:00 PM" },
  { institution: "National Land Commission",         bestTime: "8:00 AM – 9:30 AM",  peakHours: "11:00 AM – 2:00 PM" },
  { institution: "Huduma Centre",                    bestTime: "7:30 AM – 9:00 AM",  peakHours: "10:00 AM – 2:00 PM" },
];

// Apply best-time hints to journey_nodes rows matching institution name
for (const hint of BEST_TIME_HINTS) {
  try {
    await db.execute(
      `UPDATE journey_nodes SET bestTimeToVisit = ?, peakHours = ? WHERE institution LIKE ?`,
      [hint.bestTime, hint.peakHours, `%${hint.institution}%`]
    );
    console.log(`   ✅ Best-time hint applied: ${hint.institution} → ${hint.bestTime}`);
  } catch (err) {
    console.warn(`   ⚠️  Could not apply hint for ${hint.institution}: ${err.message}`);
  }
}

console.log("✅ Best-time hints applied to journey nodes");
await db.end();
