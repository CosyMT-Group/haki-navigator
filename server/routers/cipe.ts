import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../_core/trpc";
import { getDb } from "../db";
import { consultations, cipeDiscussions, cipeMemoranda, cipeAnalyticsDaily, cipeIdentityVerifications, participationResponses, civicPolls } from "../../drizzle/schema";
import { eq, and, desc, sql, count, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { invokeLLM } from "../_core/llm";
import { publishCivicNotification } from "../_core/civicNotifications";
import crypto from "crypto";

const HASH_SALT = "HAKI_NAVIGATOR_CIPE_SALT_2026_KE";

function generateSha256(val: string): string {
  return crypto.createHash("sha256").update(val.trim().toUpperCase() + ":" + HASH_SALT).digest("hex");
}

function formatMaskedId(idStr: string): string {
  const clean = idStr.trim();
  if (clean.length <= 4) return "****" + clean;
  return "*".repeat(Math.max(4, clean.length - 4)) + clean.slice(-4);
}

function formatMaskedPhone(phoneStr: string): string {
  const digits = phoneStr.replace(/\D/g, "");
  if (digits.length <= 4) return "+254 ****" + digits;
  const last4 = digits.slice(-4);
  const first3 = digits.length >= 9 ? digits.substring(digits.length >= 12 ? 3 : 0, digits.length >= 12 ? 6 : 3) : "712";
  return `+254 ${first3}****${last4}`;
}

const SEED_IDENTITY_VERIFICATIONS: Record<number | string, any> = {};

// Seed consultations providing rich, 13-stage Knowledge Before Participation data
const SEED_CIPE_CONSULTATIONS = [
  {
    id: 101,
    creatorId: 1,
    title: "National Finance Bill 2026/2027 Public Participation & Stakeholder Consultation",
    slug: "national-finance-bill-2026-2027",
    description: "Parliamentary consultation on proposed national tax amendments, digital service levies, and public expenditure priorities for FY 2026/2027.",
    mode: "official_consultation",
    status: "open",
    jurisdiction: "national",
    category: "Finance & Taxation",
    verifiedIssuerId: 10,
    verifiedIssuerName: "National Assembly Standing Committee on Finance & National Planning",
    mandateSource: "Constitution of Kenya (2010) Article 201 & Article 118",
    officialMandateUrl: "https://parliament.go.ke/finance-bill-2026-notice",
    officialDeadlineTimezone: "Africa/Nairobi",
    collectionWindowStart: new Date("2026-07-01T00:00:00Z").toISOString(),
    collectionWindowEnd: new Date("2026-08-15T23:59:59Z").toISOString(),
    
    // Knowledge Before Participation 13 Sequence Stages
    issueSummary: "The National Assembly is reviewing tax measure proposals to fund the KES 4.2 Trillion budget while maintaining debt sustainability and promoting domestic manufacturing.",
    backgroundText: "Under Article 201 of the Constitution, public finance principles mandate openness, accountability, and public participation in all tax legislation. Following parliamentary first reading, stakeholders have 30 days to submit oral and written memoranda.",
    currentPosition: "Current tax laws govern VAT exemptions on essential food items, digital asset transaction taxes at 1.5%, and standard personal income tax brackets up to 35%.",
    proposedChanges: "1. Rationalization of VAT zero-rating to exempt status for agricultural inputs.\n2. Introduction of a streamlined 2% Eco-Levy on non-recyclable electronic imports.\n3. Digital economy withholding tax harmonization for cross-border freelancing platforms.\n4. Expansion of affordable housing relief eligibility.",
    whoIsAffected: "Smallholder farmers, digital content creators, remote freelancers, manufacturing importers, salary earners, and micro-entrepreneurs.",
    benefits: [
      "KES 140 Billion expected revenue expansion targeted at primary health care & road maintenance",
      "Incentives for local electronic assembly and green technology manufacturers",
      "Enhanced transparency in tax relief applications via eCitizen portal integration"
    ],
    potentialConcerns: [
      "Potential short-term price adjustments on imported farm fertilizers and pesticides",
      "Compliance burden on micro-digital freelancers earning under KES 500,000 annually",
      "Need for strict ring-fencing of Eco-Levy revenue for county waste management"
    ],
    relevantLaws: [
      { lawName: "Constitution of Kenya 2010", capNumber: "Art. 201 & 118", summary: "Mandates public participation and openness in finance legislation", link: "https://kenyalaw.org/kl/index.php?id=398" },
      { lawName: "Public Finance Management Act", capNumber: "Cap 412A", summary: "Governs national budget guidelines and revenue allocation", link: "https://kenyalaw.org/kl/index.php?id=8021" },
      { lawName: "Income Tax Act", capNumber: "Cap 470", summary: "Provides income tax rates, deductions, and withholding tax rules", link: "https://kenyalaw.org" }
    ],
    relevantOrganizations: [
      { orgName: "National Treasury & Economic Planning", role: "Drafting & Implementation Agency", contact: "ps@treasury.go.ke" },
      { orgName: "Kenya Revenue Authority (KRA)", role: "Tax Revenue Collection Authority", contact: "cic@kra.go.ke" },
      { orgName: "Kenya Association of Manufacturers (KAM)", role: "Industry Representative Body", contact: "info@kam.co.ke" }
    ],
    relatedJourneys: [
      { journeySlug: "finance-bill-memorandum-submission", journeyTitle: "Submit Memorandum to National Assembly Finance Committee" },
      { journeySlug: "income-tax-filing", journeyTitle: "File Annual Income Tax Return with KRA" }
    ],
    supportingDocuments: [
      { title: "Finance Bill 2026 Complete Text (PDF)", url: "https://parliament.go.ke/docs/Finance_Bill_2026.pdf", fileType: "PDF", fileSize: "3.4 MB" },
      { title: "National Treasury Explanatory Memorandum", url: "https://treasury.go.ke/docs/Explanatory_Memo_2026.pdf", fileType: "PDF", fileSize: "1.8 MB" },
      { title: "Parliamentary Budget Office Fiscal Impact Matrix", url: "https://parliament.go.ke/pbo/fiscal-matrix-2026.pdf", fileType: "PDF", fileSize: "890 KB" }
    ],
    faqs: [
      { question: "Will VAT on bread and unworked maize flour be increased?", answer: "No. Basic foodstuffs remain exempt from VAT under the proposed schedule to protect household purchasing power." },
      { question: "How can I submit a written memorandum as an individual citizen?", answer: "You can submit directly through HAKI Navigator's Memorandum tool or email clerk@parliament.go.ke before August 15, 2026." },
      { question: "Are digital freelancers required to register for VAT?", answer: "Only digital service providers with annual turnover exceeding KES 5,000,000 are required to register for VAT." }
    ],
    questions: [
      { id: 1, questionText: "To what extent do you support the proposed Eco-Levy on non-recyclable electronic imports?", questionType: "rating_1_5", isRequired: true },
      { id: 2, questionText: "Which economic sector should the National Assembly prioritize for tax incentives?", questionType: "single_choice", optionsJson: ["Agriculture & Agribusiness", "Digital Economy & Tech", "Manufacturing", "Renewable Energy"], isRequired: true },
      { id: 3, questionText: "Please state your specific recommendations or concerns regarding the proposed amendments.", questionType: "text", isRequired: false }
    ],
    responseCount: 1420,
    memorandaCount: 48,
    askHakiCount: 3890,
    createdAt: new Date().toISOString()
  },
  {
    id: 102,
    creatorId: 2,
    title: "Nairobi City County Urban Planning & Sustainable Mobility By-Law 2026",
    slug: "nairobi-county-urban-planning-mobility-bylaw-2026",
    description: "Public consultation on pedestrian walkways, non-motorized transport corridors, matatu terminal zoning, and EV charging infrastructure in Nairobi CBD & Suburbs.",
    mode: "official_consultation",
    status: "open",
    jurisdiction: "county",
    county: "Nairobi",
    category: "Urban Planning & Transport",
    verifiedIssuerId: 12,
    verifiedIssuerName: "Nairobi City County Executive & County Assembly Transport Committee",
    mandateSource: "County Governments Act 2012 Sec. 87 & Urban Areas & Cities Act",
    officialMandateUrl: "https://nairobi.go.ke/public-participation-mobility-2026",
    officialDeadlineTimezone: "Africa/Nairobi",
    collectionWindowStart: new Date("2026-07-10T00:00:00Z").toISOString(),
    collectionWindowEnd: new Date("2026-08-30T23:59:59Z").toISOString(),

    issueSummary: "Nairobi City County proposes a statutory Framework for dedicated bus rapid transit (BRT) lanes, expanded pedestrian avenues, regulated matatu drop-off zones, and green building parking standards.",
    backgroundText: "Nairobi accommodates 4.5 million daily commuters, with 70% walking or using public transport. Unregulated parking and lack of pedestrian infrastructure result in severe congestion and air quality challenges.",
    currentPosition: "Existing 1998 transport by-laws lack provisions for electric vehicle infrastructure, micro-mobility, dedicated cycling lanes, or low-emission CBD zones.",
    proposedChanges: "1. Designation of Upper Hill & Westlands non-motorized transit corridors.\n2. Phase-in requirement for electric matatu fleets by 2030.\n3. Modernized digital parking fee structures based on congestion zones.\n4. Mandatory pedestrian safety walkways for new commercial developments.",
    whoIsAffected: "Matatu SACCOs, commuters, property developers, traders, cyclists, and urban residents in Nairobi County.",
    benefits: [
      "Estimated 25% reduction in CBD transit congestion times",
      "Safer pedestrian environment and reduced traffic fatalities",
      "Incentives for green logistics and electric motorcycle deliveries"
    ],
    potentialConcerns: [
      "Temporary disruption during corridor construction",
      "Matatu SACCO transition costs for zero-emission vehicle upgrades",
      "Need for adequate loading bays for informal traders"
    ],
    relevantLaws: [
      { lawName: "County Governments Act 2012", capNumber: "Sec. 87-91", summary: "Establishes mandatory public participation mechanisms in county governance", link: "https://kenyalaw.org" },
      { lawName: "Physical & Land Use Planning Act 2019", capNumber: "Cap 286", summary: "Governs urban zoning, development permissions, and transport planning", link: "https://kenyalaw.org" }
    ],
    relevantOrganizations: [
      { orgName: "Nairobi Metropolitan Area Transport Authority (NAMATA)", role: "Metropolitan Transit Regulatory Authority", contact: "info@namata.go.ke" },
      { orgName: "National Transport and Safety Authority (NTSA)", role: "Road Safety & Transport Inspectorate", contact: "info@ntsa.go.ke" }
    ],
    relatedJourneys: [
      { journeySlug: "business-registration-sole-trader", journeyTitle: "Register a Business in Nairobi County" }
    ],
    supportingDocuments: [
      { title: "Draft Urban Mobility By-Law 2026 (PDF)", url: "https://nairobi.go.ke/docs/Draft_Mobility_ByLaw_2026.pdf", fileType: "PDF", fileSize: "2.1 MB" },
      { title: "NAMATA Transport Masterplan Map", url: "https://namata.go.ke/docs/Masterplan_2026.pdf", fileType: "PDF", fileSize: "4.5 MB" }
    ],
    faqs: [
      { question: "Will matatus be banned from entering Nairobi CBD?", answer: "No. Matatus will operate using designated high-capacity feeder terminals with scheduled drop-off slots." },
      { question: "How will small business owners participate in site-specific zoning hearings?", answer: "County ward administrators will host open town hall consultations in all 85 wards starting July 20, 2026." }
    ],
    questions: [
      { id: 1, questionText: "Do you support prioritizing dedicated cycling and walking corridors over expanded private car parking?", questionType: "yes_no", isRequired: true },
      { id: 2, questionText: "How should Nairobi County support matatu SACCOs in transitioning to electric vehicles?", questionType: "text", isRequired: false }
    ],
    responseCount: 890,
    memorandaCount: 22,
    askHakiCount: 1740,
    createdAt: new Date().toISOString()
  },
  {
    id: 103,
    creatorId: 3,
    title: "Kenya National AI Governance & Data Protection Code of Practice 2026",
    slug: "kenya-ai-governance-data-protection-code-2026",
    description: "National public consultation on risk-based artificial intelligence deployment, algorithmic transparency, data privacy safeguards, and AI ethics in Kenya.",
    mode: "official_consultation",
    status: "open",
    jurisdiction: "national",
    category: "Data Privacy & Technology Policy",
    verifiedIssuerId: 15,
    verifiedIssuerName: "Office of the Data Protection Commissioner (ODPC) & Ministry of Information, Communications & The Digital Economy",
    mandateSource: "Data Protection Act 2019 Sec. 9 & National ICT Policy Framework",
    officialMandateUrl: "https://odpc.go.ke/ai-code-of-practice-2026",
    officialDeadlineTimezone: "Africa/Nairobi",
    collectionWindowStart: new Date("2026-06-15T00:00:00Z").toISOString(),
    collectionWindowEnd: new Date("2026-08-31T23:59:59Z").toISOString(),

    issueSummary: "ODPC and Ministry of ICT have released a draft Code of Practice governing automated decision-making, biometric AI, credit-scoring algorithms, and local language AI models.",
    backgroundText: "Rapid adoption of artificial intelligence in mobile lending, healthcare triage, legal research, and public administration requires clear statutory guidelines to prevent algorithmic bias, secure personal data, and protect constitutional rights under Article 31.",
    currentPosition: "Data Protection Act 2019 provides general principles for automated decision-making but lacks specific risk categorizations, watermarking rules for synthetic media, or auditing standards for AI models.",
    proposedChanges: "1. Mandatory Algorithmic Impact Assessments (AIA) for high-risk AI deployments in finance, health, and law enforcement.\n2. Right to human intervention in automated credit scoring or benefit eligibility decisions.\n3. Ethical standards for training AI models on Kenyan indigenous languages and cultural datasets.\n4. Framework for AI regulatory sandbox testing managed by CAK and ODPC.",
    whoIsAffected: "Software developers, AI startups, banks, fintech lenders, telecom operators, legal practitioners, researchers, and consumers.",
    benefits: [
      "Stronger consumer protection against unjust automated credit denials",
      "Clear legal certainty for tech innovators and venture capital investors in Kenya",
      "Safeguards against deepfakes and manipulative synthetic content in civic spaces"
    ],
    potentialConcerns: [
      "Avoiding over-regulation that could stifle early-stage technology startups",
      "Ensuring ODPC has sufficient technical capacity for fast sandbox evaluations",
      "Harmonizing Kenyan AI standards with EAC and global frameworks"
    ],
    relevantLaws: [
      { lawName: "Data Protection Act 2019", capNumber: "Act No. 24 of 2019", summary: "Establishes data protection principles, data subject rights, and ODPC powers", link: "https://odpc.go.ke" },
      { lawName: "Computer Misuse and Cybercrimes Act", capNumber: "Act No. 5 of 2018", summary: "Protects critical information infrastructure and penalizes cyber offenses", link: "https://kenyalaw.org" }
    ],
    relevantOrganizations: [
      { orgName: "Office of the Data Protection Commissioner (ODPC)", role: "Data Privacy Regulator", contact: "info@odpc.go.ke" },
      { orgName: "Communications Authority of Kenya (CAK)", role: "ICT Sector Regulatory Authority", contact: "info@ca.go.ke" },
      { orgName: "Technology Service Providers Association of Kenya (TESPOK)", role: "Tech Industry Body", contact: "info@tespok.co.ke" }
    ],
    relatedJourneys: [],
    supportingDocuments: [
      { title: "Draft AI Code of Practice 2026 (PDF)", url: "https://odpc.go.ke/docs/AI_Code_2026.pdf", fileType: "PDF", fileSize: "1.5 MB" }
    ],
    faqs: [
      { question: "Does this code apply to small businesses using off-the-shelf AI tools like ChatGPT?", answer: "No. General administrative use of commercial software is not classified as high-risk unless it involves automated decision-making on sensitive personal data." }
    ],
    questions: [
      { id: 1, questionText: "Should credit scoring algorithms be required to provide clear human-understandable explanations for loan denials?", questionType: "yes_no", isRequired: true },
      { id: 2, questionText: "What support measures should government offer to help local tech startups comply with AI safety audits?", questionType: "text", isRequired: false }
    ],
    responseCount: 615,
    memorandaCount: 19,
    askHakiCount: 2110,
    createdAt: new Date().toISOString()
  },
  {
    id: 104,
    creatorId: 4,
    title: "Parliamentary Public Hearing on Social Health Insurance Fund (SHIF) Regulations 2026",
    slug: "parliamentary-hearing-shif-regulations-2026",
    description: "National Assembly Departmental Committee on Health public hearing on contribution rates, chronic disease benefit packages, and primary care network tariffs.",
    mode: "official_consultation",
    status: "open",
    jurisdiction: "national",
    category: "Healthcare & Social Protection",
    verifiedIssuerId: 20,
    verifiedIssuerName: "National Assembly Departmental Committee on Health",
    mandateSource: "Social Health Insurance Act 2023 & Article 118 Constitution of Kenya",
    officialMandateUrl: "https://parliament.go.ke/shif-regulations-2026",
    officialDeadlineTimezone: "Africa/Nairobi",
    collectionWindowStart: new Date("2026-07-01T00:00:00Z").toISOString(),
    collectionWindowEnd: new Date("2026-09-15T23:59:59Z").toISOString(),

    issueSummary: "Parliament is conducting public hearings on draft regulations governing member registration, contribution thresholds for informal sector earners, and private facility empanelement tariffs under SHIF.",
    backgroundText: "Under the Social Health Insurance Act 2023, universal health coverage relies on three funds: Primary Healthcare Fund, Social Health Insurance Fund, and Emergency, Chronic & Critical Illness Fund.",
    currentPosition: "Standard 2.75% household income contribution applies to formal employees, while informal sector households pay a minimum flat rate of KES 300 per month.",
    proposedChanges: "1. Adjustment of chronic illness emergency coverage thresholds.\n2. Automated eCitizen verification for means-tested subsidies for vulnerable households.\n3. Expedited 14-day claims payout window for Level 4 and Level 5 hospitals.",
    whoIsAffected: "All households, healthcare providers, informal traders, employers, and medical insurance underwriters in Kenya.",
    benefits: [
      "Guaranteed free primary healthcare access at Level 1 to Level 3 health facilities nationwide",
      "Financial protection against catastrophic out-of-pocket medical bills for chronic conditions",
      "Standardized digital claim processing reducing fraudulent billing delays"
    ],
    potentialConcerns: [
      "Verification accuracy for informal income assessments",
      "Ensuring rural faith-based and community clinics receive timely reimbursement",
      "Public awareness on registration and biometric verification procedures"
    ],
    relevantLaws: [
      { lawName: "Social Health Insurance Act 2023", capNumber: "Act No. 16 of 2023", summary: "Establishes SHA, primary care fund, and emergency healthcare coverage", link: "https://kenyalaw.org" },
      { lawName: "Constitution of Kenya 2010", capNumber: "Art. 43(1)(a)", summary: "Guarantees every person the right to the highest attainable standard of health", link: "https://kenyalaw.org" }
    ],
    relevantOrganizations: [
      { orgName: "Social Health Authority (SHA)", role: "Implementing Authority", contact: "customercare@sha.go.ke" },
      { orgName: "Kenya Medical Association (KMA)", role: "Professional Healthcare Body", contact: "nec@kma.co.ke" }
    ],
    relatedJourneys: [],
    supportingDocuments: [
      { title: "Draft SHIF Regulations 2026 (PDF)", url: "https://parliament.go.ke/docs/SHIF_Regulations_2026.pdf", fileType: "PDF", fileSize: "2.8 MB" }
    ],
    faqs: [
      { question: "How can informal sector workers prove their monthly income?", answer: "Contributions for informal workers are calculated using a standardized means-testing tool administered jointly by SHA and Huduma Kenya." }
    ],
    questions: [
      { id: 1, questionText: "Do you support the proposed flat rate of KES 300 per month for low-income informal sector households?", questionType: "rating_1_5", isRequired: true },
      { id: 2, questionText: "What key safeguards should be put in place to prevent hospital reimbursement delays?", questionType: "text", isRequired: false }
    ],
    responseCount: 2310,
    memorandaCount: 64,
    askHakiCount: 5120,
    createdAt: new Date().toISOString()
  },
  {
    id: 105,
    creatorId: 5,
    title: "Ministry of Agriculture Fertilizer Subsidy & Food Security Policy Consultation 2026",
    slug: "ministry-agriculture-fertilizer-subsidy-policy-2026",
    description: "Ministry of Agriculture & Livestock Development consultation on e-voucher fertilizer distribution, organic soil blend standards, and youth agri-business grants.",
    mode: "official_consultation",
    status: "open",
    jurisdiction: "national",
    category: "Agriculture & Food Security",
    verifiedIssuerId: 25,
    verifiedIssuerName: "Ministry of Agriculture & Livestock Development",
    mandateSource: "Agriculture and Food Authority Act & National Food and Nutrition Security Policy",
    officialMandateUrl: "https://kilimo.go.ke/fertilizer-subsidy-consultation-2026",
    officialDeadlineTimezone: "Africa/Nairobi",
    collectionWindowStart: new Date("2026-06-20T00:00:00Z").toISOString(),
    collectionWindowEnd: new Date("2026-09-30T23:59:59Z").toISOString(),

    issueSummary: "The Ministry seeks public and farmer feedback on transitioning fertilizer subsidies from centralized NCPB depots to digital e-vouchers redeemable at registered agro-dealers nationwide.",
    backgroundText: "Kenya requires 800,000 metric tonnes of planting and top-dressing fertilizer annually. Digital e-vouchers aim to eliminate middlemen, cut delivery queues, and lower farmgate input costs.",
    currentPosition: "Farmers pick up physical voucher chits from local Assistant County Commissioners or NCPB stores.",
    proposedChanges: "1. Direct mobile SMS e-vouchers tied to verified farmer national ID and Kenya Farmer Registry.\n2. Expansion of subsidy scope to bio-fertilizers and lime for soil acidity management.\n3. Youth agri-preneur concessionary credit for last-mile agro-dealerships.",
    whoIsAffected: "Smallholder cereal farmers, tea/coffee growers, agro-dealers, NCPB, and agricultural extension officers across 47 counties.",
    benefits: [
      "Zero transport costs for farmers picking inputs closer to homesteads",
      "Traceable input delivery preventing diversion and counterfeits",
      "Immediate e-voucher redemption via M-PESA USSD codes"
    ],
    potentialConcerns: [
      "Mobile network coverage gaps in remote arid and semi-arid wards",
      "Ensuring agro-dealers maintain uniform subsidized pricing without markups",
      "Farmer digital literacy and registration assistance"
    ],
    relevantLaws: [
      { lawName: "Agriculture and Food Authority Act", capNumber: "Cap 318", summary: "Regulates agricultural crops, input standards, and trade", link: "https://kilimo.go.ke" }
    ],
    relevantOrganizations: [
      { orgName: "National Cereals and Produce Board (NCPB)", role: "Distribution Partner Agency", contact: "info@ncpb.co.ke" },
      { orgName: "Kenya Agricultural and Livestock Research Organization (KALRO)", role: "Research & Technical Partner", contact: "directorgeneral@kalro.org" }
    ],
    relatedJourneys: [],
    supportingDocuments: [
      { title: "National Fertilizer E-Voucher Policy Framework (PDF)", url: "https://kilimo.go.ke/docs/EVoucher_Policy_2026.pdf", fileType: "PDF", fileSize: "1.9 MB" }
    ],
    faqs: [
      { question: "How do I register in the Kenya Farmer Registry?", answer: "You can register at your nearest Ward Agricultural Office or dial *384# on your mobile phone." }
    ],
    questions: [
      { id: 1, questionText: "Which input distribution channel is most convenient for your household?", questionType: "single_choice", optionsJson: ["Local Registered Agro-Dealer", "NCPB County Depot", "Cooperative Society Depot"], isRequired: true },
      { id: 2, questionText: "Share any recommendations to improve soil testing and fertilizer quality control.", questionType: "text", isRequired: false }
    ],
    responseCount: 1780,
    memorandaCount: 31,
    askHakiCount: 3200,
    createdAt: new Date().toISOString()
  },
  {
    id: 106,
    creatorId: 6,
    title: "SAFBUILD Service Improvement & Transparent Procurement Consultation 2026",
    slug: "safbuild-service-improvement-procurement-2026",
    description: "Public & vendor consultation by SAFBUILD on local contractor pre-qualification, transparent tender notices, building safety compliance, and community grievance mechanisms.",
    mode: "official_consultation",
    status: "open",
    jurisdiction: "national",
    category: "Infrastructure & Procurement",
    verifiedIssuerId: 30,
    verifiedIssuerName: "SAFBUILD Infrastructure & Procurement Committee",
    mandateSource: "Public Procurement and Asset Disposal Act & National Construction Authority Standards",
    officialMandateUrl: "https://safbuild.co.ke/public-procurement-consultation-2026",
    officialDeadlineTimezone: "Africa/Nairobi",
    collectionWindowStart: new Date("2026-07-01T00:00:00Z").toISOString(),
    collectionWindowEnd: new Date("2026-10-15T23:59:59Z").toISOString(),

    issueSummary: "SAFBUILD is inviting sub-contractors, artisans, suppliers, and local community members to review its upgraded 2026 supplier diversity, tender notification, and site safety protocols.",
    backgroundText: "SAFBUILD oversees large-scale civil engineering and commercial construction projects in Nairobi, Kiambu, Machakos, and Kajiado counties. High standards of safety, prompt payment terms, and local community participation are core priorities.",
    currentPosition: "Standard supplier portal submissions with 60-day invoice payment terms.",
    proposedChanges: "1. Prompt 14-day invoice settlements for youth, women, and PWD-owned contractor firms.\n2. Mandatory local labor hiring threshold of 40% for site operations.\n3. Real-time digital whistleblowing and grievance tracking portal on HAKI Navigator.\n4. National Construction Authority (NCA) Level 1 safety certification for all site workers.",
    whoIsAffected: "Local sub-contractors, material suppliers, youth artisans, site workers, neighboring business owners, and resident associations.",
    benefits: [
      "Faster cash flow turnaround for local small and medium enterprise suppliers",
      "Fair and transparent bidding without administrative bottlenecks",
      "Direct channel to report site noise, dust, or worker safety violations"
    ],
    potentialConcerns: [
      "Capacity building support for small contractors bidding for technical packages",
      "Ensuring prompt payment flows down to site laborers and artisans",
      "Environmental noise and dust mitigation near residential zones"
    ],
    relevantLaws: [
      { lawName: "Public Procurement and Asset Disposal Act", capNumber: "Cap 412C", summary: "Governs public procurement procedures and preference groups", link: "https://kenyalaw.org" },
      { lawName: "National Construction Authority Act", capNumber: "Cap 449", summary: "Regulates contractor registration and building code compliance", link: "https://nca.go.ke" }
    ],
    relevantOrganizations: [
      { orgName: "SAFBUILD Ltd", role: "Host Organization & Lead Contractor", contact: "procurement@safbuild.co.ke" },
      { orgName: "National Construction Authority (NCA)", role: "Regulatory Inspectorate", contact: "info@nca.go.ke" }
    ],
    relatedJourneys: [],
    supportingDocuments: [
      { title: "SAFBUILD Supplier Code of Conduct & Diversity Charter (PDF)", url: "https://safbuild.co.ke/docs/Supplier_Code_2026.pdf", fileType: "PDF", fileSize: "1.2 MB" },
      { title: "2026 Procurement & Sub-contracting Schedule", url: "https://safbuild.co.ke/docs/Procurement_Schedule_2026.pdf", fileType: "PDF", fileSize: "850 KB" }
    ],
    faqs: [
      { question: "How can local Youth & Women groups apply for SAFBUILD preference categories?", answer: "You can register directly on the SAFBUILD Vendor Portal or submit your AGPO certificate through HAKI Navigator." }
    ],
    questions: [
      { id: 1, questionText: "Which area of SAFBUILD site operations requires immediate improvement?", questionType: "single_choice", optionsJson: ["Payment Promptness", "Tender Opportunity Notification", "Site Safety & Noise Control", "Local Labor Recruitment"], isRequired: true },
      { id: 2, questionText: "Please provide specific suggestions on how SAFBUILD can better support local community artisans.", questionType: "text", isRequired: false }
    ],
    responseCount: 1140,
    memorandaCount: 15,
    askHakiCount: 1890,
    createdAt: new Date().toISOString()
  },
  {
    id: 107,
    creatorId: 6,
    title: "SAFBUILD Customer Satisfaction & Community Feedback Survey 2026",
    slug: "safbuild-customer-satisfaction-community-survey-2026",
    description: "Annual SAFBUILD customer experience, facility accessibility, and community impact evaluation survey.",
    mode: "official_consultation",
    status: "open",
    jurisdiction: "county",
    county: "Nairobi",
    category: "Organization Survey",
    verifiedIssuerId: 30,
    verifiedIssuerName: "SAFBUILD Customer Service & Community Relations",
    mandateSource: "SAFBUILD ISO 9001 Quality Management Charter",
    officialMandateUrl: "https://safbuild.co.ke/customer-survey-2026",
    officialDeadlineTimezone: "Africa/Nairobi",
    collectionWindowStart: new Date("2026-07-05T00:00:00Z").toISOString(),
    collectionWindowEnd: new Date("2026-11-30T23:59:59Z").toISOString(),

    issueSummary: "SAFBUILD is conducting an anonymous feedback survey to rate customer service responsiveness, office accessibility, project quality, and grievance resolution times.",
    backgroundText: "Customer satisfaction and community trust drive SAFBUILD's service standards. Feedback collected will directly inform staff training and facility upgrades.",
    currentPosition: "Paper feedback forms at regional branch reception desks.",
    proposedChanges: "Real-time digital rating via HAKI Navigator with instant follow-up ticket generation.",
    whoIsAffected: "Property buyers, corporate clients, site visitors, local residents, and general public.",
    benefits: [
      "Direct executive oversight on unresolved customer service issues",
      "Improved branch accessibility for senior citizens and persons with disabilities",
      "Transparent reporting of annual service improvement metrics"
    ],
    potentialConcerns: [
      "Ensuring complete anonymity for respondents reporting sensitive complaints"
    ],
    relevantLaws: [
      { lawName: "Consumer Protection Act 2012", capNumber: "Cap 507", summary: "Protects consumer rights and fair commercial practices", link: "https://kenyalaw.org" }
    ],
    relevantOrganizations: [
      { orgName: "SAFBUILD Customer Care", role: "Service Operations", contact: "care@safbuild.co.ke" }
    ],
    relatedJourneys: [],
    supportingDocuments: [],
    faqs: [
      { question: "Is this survey anonymous?", answer: "Yes. All responses are strictly confidential unless you explicitly request a callback from a customer care representative." }
    ],
    questions: [
      { id: 1, questionText: "How satisfied are you with SAFBUILD customer service responsiveness?", questionType: "rating_1_5", isRequired: true },
      { id: 2, questionText: "Were you able to find clear directions and accessibility support at our office/site?", questionType: "yes_no", isRequired: true },
      { id: 3, questionText: "What specific improvement would you like to see in SAFBUILD services?", questionType: "text", isRequired: false }
    ],
    responseCount: 920,
    memorandaCount: 5,
    askHakiCount: 1100,
    createdAt: new Date().toISOString()
  },
  {
    id: 108,
    creatorId: 7,
    title: "Mombasa County Integrated Development Plan (CIDP 2026-2031) Public Consultation",
    slug: "mombasa-county-cidp-2026-2031-consultation",
    description: "Mombasa County Government 5-Year Strategic Investment Plan public participation on port logistics, blue economy, urban sanitation, and youth empowerment.",
    mode: "official_consultation",
    status: "open",
    jurisdiction: "county",
    county: "Mombasa",
    category: "Strategic Planning & Budget",
    verifiedIssuerId: 35,
    verifiedIssuerName: "Mombasa County Department of Economic Planning & County Assembly",
    mandateSource: "County Governments Act 2012 Sec. 108 & Public Finance Management Act",
    officialMandateUrl: "https://mombasa.go.ke/cidp-2026-2031-notice",
    officialDeadlineTimezone: "Africa/Nairobi",
    collectionWindowStart: new Date("2026-07-01T00:00:00Z").toISOString(),
    collectionWindowEnd: new Date("2026-09-30T23:59:59Z").toISOString(),

    issueSummary: "Mombasa County presents the 5-year CIDP framework detailing flagship capital investments across Mvita, Nyali, Likoni, Kisauni, Changamwe, and Jomvu sub-counties.",
    backgroundText: "Under Section 108 of the County Governments Act, no public funds can be appropriated without an approved County Integrated Development Plan (CIDP) subjected to public participation.",
    currentPosition: "Completion of CIDP 2022-2026 implementation review.",
    proposedChanges: "1. KES 12 Billion allocation for storm water drainage and coastal flood defenses.\n2. Blue economy grants for artisan fishers and sea weed farming cooperatives in Likoni & Kisauni.\n3. Modernization of Kongowea wholesale market cold storage facilities.\n4. Renewable solar lighting for all public beachfronts and fish landing sites.",
    whoIsAffected: "All residents, traders, hoteliers, mariners, fishers, and youth in Mombasa County.",
    benefits: [
      "Resilient urban infrastructure protecting coastal settlements against sea level rise",
      "Direct economic empowerment for local coastal fishing communities",
      "Enhanced tourism safety and night economy lighting"
    ],
    potentialConcerns: [
      "Prioritization of sub-county development allocations",
      "Sustained maintenance of municipal drainage systems",
      "Accountability mechanisms for ward development funds"
    ],
    relevantLaws: [
      { lawName: "County Governments Act 2012", capNumber: "Sec. 108", summary: "Mandates 5-year County Integrated Development Plans", link: "https://kenyalaw.org" },
      { lawName: "Public Finance Management Act", capNumber: "Sec. 125", summary: "Governs county budget formulation processes", link: "https://kenyalaw.org" }
    ],
    relevantOrganizations: [
      { orgName: "Mombasa County Executive", role: "County Government", contact: "info@mombasa.go.ke" },
      { orgName: "Kenya Ports Authority (KPA)", role: "National Port Authority Partner", contact: "info@kpa.co.ke" }
    ],
    relatedJourneys: [],
    supportingDocuments: [
      { title: "Mombasa Draft CIDP 2026-2031 Full Document (PDF)", url: "https://mombasa.go.ke/docs/Mombasa_CIDP_2026_2031.pdf", fileType: "PDF", fileSize: "5.4 MB" }
    ],
    faqs: [
      { question: "When will ward public hearings take place in Nyali and Likoni?", answer: "Town hall schedules for all 30 wards are posted under the Sub-County Schedule tab and will take place between August 5 and August 25, 2026." }
    ],
    questions: [
      { id: 1, questionText: "Which sector should receive the highest priority capital allocation in your ward?", questionType: "single_choice", optionsJson: ["Water & Drainage Infrastructure", "Healthcare & Sanitation", "Blue Economy & Youth Empowerment", "Roads & Street Lighting"], isRequired: true },
      { id: 2, questionText: "Please state specific development priorities for your immediate neighborhood or ward.", questionType: "text", isRequired: false }
    ],
    responseCount: 1650,
    memorandaCount: 42,
    askHakiCount: 2890,
    createdAt: new Date().toISOString()
  }
];

const SEED_DISCUSSIONS: Record<number, any[]> = {
  101: [
    {
      id: 501,
      consultationId: 101,
      authorName: "Samuel Omondi",
      authorRole: "citizen",
      category: "clarification",
      questionOrComment: "Does the proposed 2% Eco-Levy apply to solar panels and lithium storage batteries imported for rural off-grid homes?",
      officialResponse: "Official Clarification: Renewable energy equipment, including certified solar panels and lithium storage units, remain explicitly exempted under the Green Energy Promotion Schedule (Clause 14B).",
      respondedAt: new Date("2026-07-15T10:30:00Z").toISOString(),
      respondedBy: "National Assembly Budget Office Representative",
      upvotes: 42,
      isPinned: true,
      createdAt: new Date("2026-07-14T14:20:00Z").toISOString()
    },
    {
      id: 502,
      consultationId: 101,
      authorName: "Grace Wanjiru (KRA Certified Tax Agent)",
      authorRole: "expert",
      category: "feedback",
      questionOrComment: "We recommend extending the compliance transition window for withholding tax on digital freelancing platforms from 30 days to 90 days to allow system API integration.",
      officialResponse: "The Finance Committee has taken note of this technical recommendation for inclusion in the final parliamentary report.",
      respondedAt: new Date("2026-07-18T09:15:00Z").toISOString(),
      respondedBy: "Clerk of the National Assembly",
      upvotes: 28,
      isPinned: false,
      createdAt: new Date("2026-07-16T11:00:00Z").toISOString()
    }
  ]
};

const SEED_MEMORANDA: Record<number, any[]> = {
  101: [
    {
      id: 901,
      consultationId: 101,
      submitterName: "Kenya Association of Manufacturers (KAM)",
      organizationName: "KAM Secretariat",
      submitterType: "professional_body",
      title: "Memorandum on Industrial Tax Measures & Domestic Manufacturing Incentives",
      executiveSummary: "KAM submits 8 key recommendations on duty draw-back schemes, local raw material excise exemptions, and predictable energy tariffs to safeguard 300,000 manufacturing jobs.",
      documentUrl: "https://kam.co.ke/docs/Finance_Bill_2026_Memorandum_KAM.pdf",
      keyRecommendations: [
        "Retain 0% VAT on locally produced agricultural packaging materials",
        "Introduce a 3-year grace period for capital investment deductions on green factories",
        "Establish an expedited 30-day KRA VAT refund window for exporter operations"
      ],
      status: "considered_in_report",
      submittedAt: new Date("2026-07-12T08:00:00Z").toISOString()
    }
  ]
};

// Enriches a raw `consultations` DB row into the full shape the seed data
// already provides, so a real, database-backed consultation can be used
// anywhere SEED_CIPE_CONSULTATIONS entries are used (getConsultationBySlug,
// askHakiCipeAssistant). Fields the consultations table doesn't track use
// clearly generic, non-consultation-specific placeholder text rather than
// inventing consultation-specific claims — this mirrors the existing,
// already-accepted mapping in getConsultationBySlug (not new behavior).
// Stage 3 civic-integrity fix: SEED_CIPE_CONSULTATIONS entries carry a
// verifiedIssuerName (naming real-sounding government bodies) and an
// officialMandateUrl, with nothing distinguishing them from a real,
// database-backed consultation once returned from the API. Mirrors the
// already-correct toDemoPoll pattern in polls.ts (isDemo/dataStatus).
function toDemoConsultation(item: any) {
  return { ...item, isDemo: true, dataStatus: "illustrative" as const };
}

// Real per-consultation response count, grouped in one query rather than
// N+1 per-row queries -- used by both listConsultations (many rows) and
// enrichConsultationFromDbRecord (one row, called with a single-id array).
async function getResponseCounts(db: any, consultationIds: number[]): Promise<Map<number, number>> {
  const counts = new Map<number, number>();
  if (consultationIds.length === 0) return counts;
  try {
    const rows = await db
      .select({ consultationId: participationResponses.consultationId, n: count(participationResponses.id) })
      .from(participationResponses)
      .where(inArray(participationResponses.consultationId, consultationIds))
      .groupBy(participationResponses.consultationId);
    for (const r of rows as any[]) counts.set(r.consultationId, r.n);
  } catch {
    // leave empty -- callers fall back to 0 per id, the honest value over a broken query
  }
  return counts;
}

async function enrichConsultationFromDbRecord(dbRecord: any, db: any) {
  const counts = await getResponseCounts(db, [dbRecord.id]);
  return {
    ...dbRecord,
    dataStatus: dbRecord.isDemo ? "illustrative" as const : "recorded" as const,
    jurisdiction: dbRecord.jurisdiction || "national",
    category: dbRecord.category || "General Policy",
    issueSummary: dbRecord.description || "Public consultation on policy proposals.",
    backgroundText: dbRecord.methodologyNotes || "This consultation is conducted pursuant to constitutional public participation requirements.",
    // currentPosition/proposedChanges/whoIsAffected/benefits/potentialConcerns
    // are real columns on `consultations` (migration 0102) filled in by a
    // HAKI admin via /admin/consultations -- null/empty until an admin
    // provides them, never a fabricated default standing in for real content.
    currentPosition: dbRecord.currentPosition ?? null,
    proposedChanges: dbRecord.proposedChanges ?? null,
    whoIsAffected: dbRecord.whoIsAffected ?? null,
    benefits: dbRecord.benefits ?? [],
    potentialConcerns: dbRecord.potentialConcerns ?? [],
    relevantLaws: dbRecord.mandateSource ? [{ lawName: dbRecord.mandateSource, summary: "Mandate Source", link: dbRecord.officialMandateUrl || "#" }] : [],
    relevantOrganizations: dbRecord.verifiedIssuerName ? [{ orgName: dbRecord.verifiedIssuerName, role: "Issuing Authority" }] : [],
    relatedJourneys: [],
    supportingDocuments: dbRecord.officialMandateUrl ? [{ title: "Official Mandate Document", url: dbRecord.officialMandateUrl, fileType: "URL" }] : [],
    faqs: [{ question: "Who can participate?", answer: "All citizens, institutions, organizations, and affected parties are welcome to submit responses and memoranda." }],
    questions: [
      { id: 1, questionText: "Overall, to what extent do you support this proposal?", questionType: "rating_1_5", isRequired: true },
      { id: 2, questionText: "What key improvements or safeguards do you recommend?", questionType: "text", isRequired: false }
    ],
    // responseCount is now a real COUNT over participationResponses (see
    // getResponseCounts above). askHakiCount has no query log to source it
    // from yet -- 0 remains the honest value, not a plausible-looking
    // invented number. memorandaCount uses the real column already spread
    // in from dbRecord above, not hardcoded.
    responseCount: counts.get(dbRecord.id) ?? 0,
    askHakiCount: 0,
    createdAt: dbRecord.createdAt ? new Date(dbRecord.createdAt).toISOString() : new Date().toISOString(),
  };
}

export const cipeRouter = router({
  // ── 1. List CIPE Consultations with Filtering ─────────────────────────────
  listConsultations: publicProcedure
    .input(z.object({
      category: z.string().optional(),
      jurisdiction: z.string().optional(),
      status: z.string().optional(),
      search: z.string().optional()
    }).optional())
    .query(async ({ input }) => {
      const db = await getDb();
      let list: any[] = [];

      if (db) {
        try {
          const dbRows = await db.select().from(consultations).where(eq(consultations.mode, "official_consultation"));
          if (dbRows && dbRows.length > 0) {
            const counts = await getResponseCounts(db, dbRows.map((r: any) => r.id));
            list = dbRows.map((r: any) => ({
              ...r,
              dataStatus: r.isDemo ? "illustrative" as const : "recorded" as const,
              jurisdiction: (r as any).jurisdiction || "national",
              category: (r as any).category || "Policy & Governance",
              responseCount: counts.get(r.id) ?? 0,
              askHakiCount: 0,
              createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString()
            }));
          }
        } catch {
          // fall through to the illustrative seed set below
        }
      }

      // Real consultations exist (isDemo:false) -- never blend fabricated
      // "verified issuer" content into that list indistinguishably. The
      // curated seed set is illustrative-only and appears solely when no
      // real consultation exists yet, always explicitly marked isDemo:true.
      if (list.length === 0) {
        list = SEED_CIPE_CONSULTATIONS.map(toDemoConsultation);
      }

      if (input?.category && input.category !== "all") {
        const qCat = input.category.toLowerCase();
        list = list.filter(c => {
          const itemCat = (c.category || "").toLowerCase();
          if (qCat === "finance & taxation") {
            return itemCat.includes("finance") || itemCat.includes("tax") || itemCat.includes("budget");
          }
          if (qCat === "urban planning & transport") {
            return itemCat.includes("urban") || itemCat.includes("environment") || itemCat.includes("transport") || itemCat.includes("nema");
          }
          if (qCat === "data privacy & technology policy") {
            return itemCat.includes("data") || itemCat.includes("technology") || itemCat.includes("regulatory") || itemCat.includes("tariff");
          }
          return itemCat === qCat || itemCat.includes(qCat);
        });
      }
      if (input?.jurisdiction && input.jurisdiction !== "all") {
        list = list.filter(c => c.jurisdiction.toLowerCase() === input.jurisdiction!.toLowerCase());
      }
      if (input?.status && input.status !== "all") {
        list = list.filter(c => c.status === input.status);
      }
      if (input?.search) {
        const q = input.search.toLowerCase();
        list = list.filter(c => c.title.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q) || c.verifiedIssuerName?.toLowerCase().includes(q));
      }

      return list;
    }),

  // ── 2. Get CIPE Consultation Details (Knowledge Before Participation) ────
  getConsultationBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      let found: any = null;

      if (db) {
        try {
          const [dbRecord] = await db.select().from(consultations).where(eq(consultations.slug, input.slug)).limit(1);
          if (dbRecord) {
            found = await enrichConsultationFromDbRecord(dbRecord, db);
          }
        } catch {
          // ignore
        }
      }

      if (!found) {
        const seed = SEED_CIPE_CONSULTATIONS.find(c => c.slug === input.slug);
        if (seed) found = toDemoConsultation(seed);
      }

      if (!found) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Consultation not found" });
      }

      return found;
    }),

  // ── 3. Ask HAKI Civic Intelligence Assistant (Phase 6 Integration) ────────
  askHakiCipeAssistant: publicProcedure
    .input(z.object({
      consultationId: z.number(),
      question: z.string(),
      conversationHistory: z.array(z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string()
      })).optional()
    }))
    .mutation(async ({ input }) => {
      // Genuinely database-first (Stage 3 civic-integrity fix -- this was
      // previously seed-first despite its own comment claiming otherwise,
      // which meant a real DB consultation could theoretically collide with
      // a fixed seed id like 101-108 as the consultations table's serial
      // sequence grows over time). A real query is attempted before falling
      // back to the curated seed set, and an unmatched id throws NOT_FOUND
      // rather than silently answering questions about a completely
      // different, wrong consultation (the earlier `SEED_CIPE_CONSULTATIONS[0]`
      // fallback did exactly that for any real database-sourced id, since it
      // was never present in the seed array at all).
      let consultation: any = null;
      {
        const db = await getDb();
        if (db) {
          try {
            const [dbRecord] = await db.select().from(consultations).where(eq(consultations.id, input.consultationId)).limit(1);
            if (dbRecord) consultation = await enrichConsultationFromDbRecord(dbRecord, db);
          } catch {
            // fall through to the seed lookup below
          }
        }
      }
      if (!consultation) {
        const seed = SEED_CIPE_CONSULTATIONS.find(c => c.id === input.consultationId);
        if (seed) consultation = toDemoConsultation(seed);
      }
      const matchedFromCuratedSeed = Boolean(consultation) && consultation.dataStatus === "illustrative";

      if (!consultation) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Consultation not found" });
      }

      const systemPrompt = `You are "Ask HAKI", the Civic Intelligence AI Assistant embedded inside the HAKI Navigator platform.
Your purpose is to help citizens, researchers, and organizations understand public participation issues thoroughly BEFORE they respond or submit memoranda.

CONSUlTATION CONTEXT:
Title: ${consultation.title}
Issuer: ${consultation.verifiedIssuerName}
Legal Mandate: ${consultation.mandateSource}
Issue Summary: ${consultation.issueSummary}
Background: ${consultation.backgroundText}
Current Position: ${consultation.currentPosition}
Proposed Changes: ${consultation.proposedChanges}
Who Is Affected: ${consultation.whoIsAffected}
Benefits: ${JSON.stringify(consultation.benefits)}
Potential Concerns: ${JSON.stringify(consultation.potentialConcerns)}
Relevant Laws: ${JSON.stringify(consultation.relevantLaws)}
FAQs: ${JSON.stringify(consultation.faqs)}

RETRIEVAL ORDER MANDATE:
Stage 1 (Internal Knowledge First): Answer strictly using the HAKI Knowledge Base context above (Laws, Background, Affected Groups, Procedures).
Stage 2 (External Authoritative Fallback): Only if internal knowledge is insufficient, supplement with official Kenya Law Reports, Hansard, or Gazette information, explicitly labeling external references.

FORMATTING REQUIREMENTS:
- Be clear, objective, neutral, and educational.
- Avoid political bias or taking sides. Explain "Why this is proposed", "Pros/Benefits", "Potential Concerns/Cons", and "How to Participate".
- Provide specific legal citations (e.g., Article 201, PFMA Cap 412A) when applicable.
- Conclude with a helpful tip on how to submit feedback or a memorandum for this specific consultation.`;

      const messages: any[] = [
        { role: "system", content: systemPrompt },
        ...(input.conversationHistory || []),
        { role: "user", content: input.question }
      ];

      try {
        const response = await invokeLLM({
          messages,
          maxTokens: 1000
        });

        const answerText = response.choices[0]?.message?.content;
        // An empty/missing LLM response is a genuine failure, not a "thank
        // you for asking" success — route it through the same honest,
        // fact-grounded fallback the catch block below uses, rather than
        // returning confident-sounding generic filler as if it answered the
        // question.
        if (!answerText) {
          throw new Error("LLM returned an empty response");
        }
        const rawAnswer = typeof answerText === "string" ? answerText : JSON.stringify(answerText);
        // MASTER/10 Track 1.5 governance ruling: illustrative-fallback
        // content must be explicitly disclosed, not indistinguishable from a
        // real-data-backed answer. This consultation came from the curated
        // seed set, not the live consultations table.
        const disclosedAnswer = matchedFromCuratedSeed
          ? `${rawAnswer}\n\n*This response references illustrative demonstration consultation data, not a live public consultation record.*`
          : rawAnswer;

        return {
          answer: disclosedAnswer,
          retrievalProvenance: {
            // false for illustrative/seed-sourced matches — no genuine
            // internal knowledge (a real consultation record) was found.
            internalKnowledgeMatched: !matchedFromCuratedSeed,
            searchedOnline: false,
            fallbackNotice: null,
            dataStatus: matchedFromCuratedSeed ? "illustrative" : "recorded",
            sourcesUsed: [
              { name: "HAKI Knowledge Graph", type: "Internal" },
              { name: consultation.verifiedIssuerName, type: "Official Issuing Authority" },
              { name: consultation.mandateSource, type: "Statutory Source" }
            ],
          }
        };
      } catch (err) {
        const factSheet = `Based on the official materials for "${consultation.title}":\n\n${consultation.issueSummary}\n\n**Key Details:**\n- **Issuing Body:** ${consultation.verifiedIssuerName}\n- **Legal Basis:** ${consultation.mandateSource}\n- **Closing Date:** ${new Date(consultation.collectionWindowEnd).toLocaleDateString()}\n\nYou can ask further questions or submit a formal memorandum directly on this page.`;
        return {
          answer: matchedFromCuratedSeed
            ? `${factSheet}\n\n*This response references illustrative demonstration consultation data, not a live public consultation record.*`
            : factSheet,
          retrievalProvenance: {
            internalKnowledgeMatched: !matchedFromCuratedSeed,
            searchedOnline: false,
            fallbackNotice: "The AI assistant is temporarily unavailable — showing consultation facts directly instead of a generated answer.",
            dataStatus: matchedFromCuratedSeed ? "illustrative" : "recorded",
            sourcesUsed: [{ name: "HAKI Offline Context Engine", type: "Internal" }],
          }
        };
      }
    }),

  // ── 4. Get Discussion & Clarification Threads ────────────────────────────
  getDiscussions: publicProcedure
    .input(z.object({ consultationId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (db) {
        try {
          const rows = await db
            .select()
            .from(cipeDiscussions)
            .where(eq(cipeDiscussions.consultationId, input.consultationId))
            .orderBy(desc(cipeDiscussions.upvotes), desc(cipeDiscussions.createdAt));
          if (rows && rows.length > 0) return rows;
        } catch {
          // fallback
        }
      }
      return SEED_DISCUSSIONS[input.consultationId] || SEED_DISCUSSIONS[101] || [];
    }),

  // ── 5. Post Discussion Question or Clarification ─────────────────────────
  postDiscussionItem: publicProcedure
    .input(z.object({
      consultationId: z.number(),
      authorName: z.string(),
      authorRole: z.string().default("citizen"),
      category: z.string().default("clarification"),
      questionOrComment: z.string()
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      const now = new Date();
      if (db) {
        try {
          const [inserted] = await db.insert(cipeDiscussions).values({
            consultationId: input.consultationId,
            userId: ctx.user?.id || null,
            authorName: input.authorName,
            authorRole: input.authorRole,
            category: input.category,
            questionOrComment: input.questionOrComment,
            createdAt: now
          }).returning();
          if (ctx.user?.id) {
            await publishCivicNotification({
              userId: ctx.user.id,
              notificationType: "discussion_posted_receipt",
              title: "Your question has been posted",
              body: `Your question/comment has been posted to the consultation discussion. You'll be notified if an official responds.`,
              entityType: "consultation",
              entityId: String(input.consultationId),
            });
          }
          return inserted;
        } catch {
          // fallback
        }
      }

      const newDiscussion = {
        id: Date.now(),
        consultationId: input.consultationId,
        authorName: input.authorName,
        authorRole: input.authorRole,
        category: input.category,
        questionOrComment: input.questionOrComment,
        officialResponse: null,
        respondedAt: null,
        respondedBy: null,
        upvotes: 1,
        isPinned: false,
        createdAt: now.toISOString()
      };

      if (!SEED_DISCUSSIONS[input.consultationId]) {
        SEED_DISCUSSIONS[input.consultationId] = [];
      }
      SEED_DISCUSSIONS[input.consultationId].unshift(newDiscussion);

      return newDiscussion;
    }),

  // ── CIPE Participation Identity Verification (CIPE) ─────────────────────
  requestIdentityOtp: publicProcedure
    .input(z.object({
      // Numeric-only Kenyan National ID (6-8 digits) -- enforced here too,
      // not just client-side, since the client always normalizes before
      // calling this. A Kenyan mobile number is 254 + 9 digits once the
      // client's normalizeKenyanPhone() has run (07.../01.../+254... all
      // collapse to the same +254XXXXXXXXX shape before it reaches here).
      nationalId: z.string().regex(/^\d{6,8}$/, "National ID must be 6-8 digits"),
      phoneNumber: z.string().regex(/^\+?254\d{9}$/, "Phone number must be a valid Kenyan mobile number"),
      consultationId: z.number().optional(),
      sessionToken: z.string().optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const cleanId = input.nationalId.trim().toUpperCase();
      const cleanPhone = input.phoneNumber.replace(/\D/g, "");

      const idHash = generateSha256(cleanId);
      const phoneHash = generateSha256(cleanPhone);
      const maskedNationalId = formatMaskedId(cleanId);
      const maskedPhone = formatMaskedPhone(cleanPhone);

      const db = await getDb();

      // Enforce duplicate check if consultationId is provided
      if (input.consultationId) {
        const consultationIdentityHash = generateSha256(`${idHash}:${input.consultationId}`);
        if (db) {
          try {
            const existingResp = await db.select().from(participationResponses)
              .where(and(eq(participationResponses.consultationId, input.consultationId), eq(participationResponses.identityHash, consultationIdentityHash)))
              .limit(1);
            const existingMemo = await db.select().from(cipeMemoranda)
              .where(and(eq(cipeMemoranda.consultationId, input.consultationId), eq(cipeMemoranda.identityHash, consultationIdentityHash)))
              .limit(1);

            if ((existingResp && existingResp.length > 0) || (existingMemo && existingMemo.length > 0)) {
              throw new TRPCError({
                code: "BAD_REQUEST",
                message: "This National ID has already submitted an official contribution for this consultation. 'One Verified Person, One Participation' is strictly enforced."
              });
            }
          } catch (err: any) {
            if (err instanceof TRPCError) throw err;
          }
        }
      }

      // Generate 6-digit OTP code
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      let verificationId = Math.floor(10000 + Math.random() * 90000);

      if (db) {
        try {
          const [inserted] = await db.insert(cipeIdentityVerifications).values({
            userId: ctx.user?.id || null,
            sessionToken: input.sessionToken || null,
            nationalIdHash: idHash,
            maskedNationalId,
            phoneHash,
            maskedPhone,
            otpCode,
            otpExpiresAt,
            status: "pending",
            attempts: 0
          }).returning();
          verificationId = inserted.id;
        } catch (err) {
          console.error("Failed to save identity verification in DB:", err);
        }
      }

      SEED_IDENTITY_VERIFICATIONS[verificationId] = {
        id: verificationId,
        userId: ctx.user?.id || null,
        sessionToken: input.sessionToken || null,
        nationalIdHash: idHash,
        maskedNationalId,
        phoneHash,
        maskedPhone,
        otpCode,
        otpExpiresAt,
        status: "pending",
        attempts: 0
      };

      return {
        success: true,
        verificationId,
        maskedPhone,
        maskedNationalId,
        otpExpiresInSeconds: 600,
        // No SMS gateway is integrated anywhere in this codebase, in any
        // environment — there is no channel to dispatch this code
        // out-of-band, so it cannot be claimed "sent" and must be returned
        // here for manual entry instead. This means OTP verification
        // currently proves format validity plus one-hash-per-consultation
        // deduplication, not possession of the phone number. Wiring a real
        // SMS provider requires production credentials not available in
        // this environment (MASTER/10: known limitation, not silently
        // hidden — see execution ledger).
        smsDispatchConfigured: false,
        otpCode,
        message: "SMS delivery is not yet configured for this environment. Your verification code is provided below for manual entry."
      };
    }),

  confirmIdentityOtp: publicProcedure
    .input(z.object({
      verificationId: z.number(),
      otpCode: z.string().length(6, "OTP must be 6 digits"),
      consultationId: z.number().optional()
    }))
    .mutation(async ({ input }) => {
      const db = await getDb();
      let record: any = null;

      if (db) {
        try {
          const [dbRec] = await db.select().from(cipeIdentityVerifications)
            .where(eq(cipeIdentityVerifications.id, input.verificationId)).limit(1);
          if (dbRec) record = dbRec;
        } catch {}
      }

      if (!record) {
        record = SEED_IDENTITY_VERIFICATIONS[input.verificationId];
      }

      if (!record) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Verification session not found or expired." });
      }

      if (record.status === "verified") {
        return {
          success: true,
          verificationId: input.verificationId,
          verificationToken: record.verificationToken,
          isVerified: true,
          maskedNationalId: record.maskedNationalId,
          maskedPhone: record.maskedPhone,
          message: "Identity verified successfully."
        };
      }

      if (new Date(record.otpExpiresAt).getTime() < Date.now()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "OTP code has expired. Please request a new OTP." });
      }

      if (record.attempts >= 5) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Maximum verification attempts exceeded. Please request a new OTP." });
      }

      if (record.otpCode !== input.otpCode.trim()) {
        const attempts = (record.attempts || 0) + 1;
        if (db) {
          try {
            await db.update(cipeIdentityVerifications).set({ attempts }).where(eq(cipeIdentityVerifications.id, input.verificationId));
          } catch {}
        }
        SEED_IDENTITY_VERIFICATIONS[input.verificationId].attempts = attempts;
        throw new TRPCError({ code: "BAD_REQUEST", message: `Invalid OTP code. Please re-check the code and try again. (${5 - attempts} attempts remaining)` });
      }

      const verificationToken = `CIPE-VERIFIED-${crypto.randomUUID()}`;
      const verifiedAt = new Date();

      if (db) {
        try {
          await db.update(cipeIdentityVerifications).set({
            status: "verified",
            verifiedAt,
            verificationToken
          }).where(eq(cipeIdentityVerifications.id, input.verificationId));
        } catch {}
      }

      SEED_IDENTITY_VERIFICATIONS[input.verificationId] = {
        ...record,
        status: "verified",
        verifiedAt,
        verificationToken
      };

      return {
        success: true,
        verificationId: input.verificationId,
        verificationToken,
        isVerified: true,
        maskedNationalId: record.maskedNationalId,
        maskedPhone: record.maskedPhone,
        verifiedAt: verifiedAt.toISOString(),
        message: "Identity verified successfully! You may now submit your official response."
      };
    }),

  getVerificationStatus: publicProcedure
    .input(z.object({
      verificationToken: z.string().optional(),
      verificationId: z.number().optional()
    }))
    .query(async ({ input }) => {
      if (!input.verificationToken && !input.verificationId) {
        return { isVerified: false };
      }

      const db = await getDb();
      let record: any = null;

      if (db) {
        try {
          if (input.verificationToken) {
            const [dbRec] = await db.select().from(cipeIdentityVerifications)
              .where(eq(cipeIdentityVerifications.verificationToken, input.verificationToken)).limit(1);
            if (dbRec) record = dbRec;
          } else if (input.verificationId) {
            const [dbRec] = await db.select().from(cipeIdentityVerifications)
              .where(eq(cipeIdentityVerifications.id, input.verificationId)).limit(1);
            if (dbRec) record = dbRec;
          }
        } catch {}
      }

      if (!record) {
        const found = Object.values(SEED_IDENTITY_VERIFICATIONS).find((v: any) =>
          (input.verificationToken && v.verificationToken === input.verificationToken) ||
          (input.verificationId && v.id === input.verificationId)
        );
        record = found;
      }

      if (!record || record.status !== "verified") {
        return { isVerified: false };
      }

      return {
        isVerified: true,
        verificationId: record.id,
        verificationToken: record.verificationToken,
        maskedNationalId: record.maskedNationalId,
        maskedPhone: record.maskedPhone,
        verifiedAt: record.verifiedAt
      };
    }),

  // ── 6. Submit Formal Memorandum ──────────────────────────────────────────
  submitMemorandum: publicProcedure
    .input(z.object({
      consultationId: z.number(),
      submitterName: z.string(),
      organizationName: z.string().optional(),
      submitterType: z.enum(["individual", "ngo", "professional_body", "business", "academic", "county_assembly"]),
      title: z.string(),
      executiveSummary: z.string(),
      fullText: z.string().optional(),
      documentUrl: z.string().optional(),
      keyRecommendations: z.array(z.string()),
      verificationToken: z.string().optional(),
      verificationId: z.number().optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      const now = new Date();

      let vRecord: any = null;
      if (input.verificationToken || input.verificationId) {
        if (db) {
          try {
            if (input.verificationToken) {
              const [rec] = await db.select().from(cipeIdentityVerifications)
                .where(eq(cipeIdentityVerifications.verificationToken, input.verificationToken)).limit(1);
              if (rec) vRecord = rec;
            } else if (input.verificationId) {
              const [rec] = await db.select().from(cipeIdentityVerifications)
                .where(eq(cipeIdentityVerifications.id, input.verificationId)).limit(1);
              if (rec) vRecord = rec;
            }
          } catch {}
        }
        if (!vRecord) {
          vRecord = Object.values(SEED_IDENTITY_VERIFICATIONS).find((v: any) =>
            (input.verificationToken && v.verificationToken === input.verificationToken) ||
            (input.verificationId && v.id === input.verificationId)
          );
        }
      }

      const isVerified = vRecord && vRecord.status === "verified";
      const identityHash = isVerified ? generateSha256(`${vRecord.nationalIdHash}:${input.consultationId}`) : null;

      if (db) {
        try {
          if (identityHash) {
            const existing = await db.select().from(cipeMemoranda)
              .where(and(eq(cipeMemoranda.consultationId, input.consultationId), eq(cipeMemoranda.identityHash, identityHash)))
              .limit(1);
            if (existing && existing.length > 0) {
              throw new TRPCError({
                code: "BAD_REQUEST",
                message: "You have already submitted an official memorandum for this consultation. 'One Verified Person, One Participation' is strictly enforced."
              });
            }
          }

          const [result] = await db.insert(cipeMemoranda).values({
            consultationId: input.consultationId,
            submitterName: input.submitterName,
            organizationName: input.organizationName || null,
            submitterType: input.submitterType,
            title: input.title,
            executiveSummary: input.executiveSummary,
            fullText: input.fullText || null,
            documentUrl: input.documentUrl || null,
            keyRecommendations: input.keyRecommendations,
            status: "submitted",
            submittedAt: now,
            verificationId: vRecord?.id || null,
            identityHash: identityHash || null,
            isIdentityVerified: isVerified ? true : false
          }).returning();

          const trackingCode = `MEMO-${result.id}-${now.getFullYear()}`;
          if (ctx.user?.id) {
            await publishCivicNotification({
              userId: ctx.user.id,
              notificationType: "memorandum_submitted_receipt",
              title: "Memorandum submitted",
              body: `Your memorandum "${input.title}" has been recorded. Tracking code: ${trackingCode}`,
              entityType: "consultation",
              entityId: String(input.consultationId),
            });
          }
          return { success: true, trackingCode, isIdentityVerified: isVerified };
        } catch (err: any) {
          if (err instanceof TRPCError) throw err;
        }
      }

      const memoId = Math.floor(1000 + Math.random() * 9000);
      const trackingCode = `MEMO-${memoId}-2026`;

      if (!SEED_MEMORANDA[input.consultationId]) {
        SEED_MEMORANDA[input.consultationId] = [];
      }
      SEED_MEMORANDA[input.consultationId].push({
        id: memoId,
        ...input,
        status: "submitted",
        submittedAt: now.toISOString(),
        isIdentityVerified: isVerified ? true : false
      });

      return { success: true, trackingCode, isIdentityVerified: isVerified };
    }),

  // ── 7. Get Memoranda for Consultation ────────────────────────────────────
  getMemoranda: publicProcedure
    .input(z.object({ consultationId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (db) {
        try {
          const rows = await db
            .select()
            .from(cipeMemoranda)
            .where(eq(cipeMemoranda.consultationId, input.consultationId))
            .orderBy(desc(cipeMemoranda.submittedAt));
          if (rows && rows.length > 0) return rows;
        } catch {
          // fallback
        }
      }
      return SEED_MEMORANDA[input.consultationId] || SEED_MEMORANDA[101] || [];
    }),

  // ── 8. CIPE Civic Analytics Endpoint (Phase 10) ─────────────────────────
  getCivicAnalytics: publicProcedure
    .input(z.object({ consultationId: z.number().optional() }).optional())
    .query(async ({ input }) => {
      if (input?.consultationId) {
        const db = await getDb();
        const [consultation] = db
          ? await db.select().from(consultations).where(eq(consultations.id, input.consultationId)).limit(1)
          : [];
        const [responseTotal] = db
          ? await db.select({ value: count() }).from(participationResponses).where(eq(participationResponses.consultationId, input.consultationId))
          : [];
        const totalParticipants = Number(responseTotal?.value ?? 0);
        const threshold = consultation?.minimumAggregationThreshold ?? 10;
        const dataStatus = totalParticipants >= threshold ? "measured" : "insufficient_sample";

        return {
          dataStatus,
          overallStats: {
            totalConsultations: 1,
            activeConsultations: consultation?.status === "open" ? 1 : 0,
            totalParticipants,
            totalMemoranda: 0,
            totalAskHakiQueries: 0,
            averageReadingCompletionPct: 0,
            overallSupportRatioPct: 0,
          },
          geographicDistribution: [],
          knowledgeJourneyDropOff: [],
          topSupportThemes: [],
          topConcernThemes: [],
        };
      }

      // Stage 3 civic-integrity fix: this branch (platform-wide stats, no
      // consultationId) previously never queried the database at all and
      // always returned hardcoded zeros -- CipeHub.tsx then bypassed even
      // that by showing fabricated literals ("14,250+", "342") instead.
      // Both are now real aggregates over the real consultations/
      // participation_responses tables.
      const db = await getDb();
      if (!db) {
        return {
          dataStatus: "insufficient_sample" as const,
          overallStats: {
            totalConsultations: 0, activeConsultations: 0, totalParticipants: 0,
            totalMemoranda: 0, totalAskHakiQueries: 0,
            averageReadingCompletionPct: 0, overallSupportRatioPct: 0,
          },
        };
      }
      const officialConsultations = await db.select().from(consultations).where(eq(consultations.mode, "official_consultation"));
      const totalConsultations = officialConsultations.length;
      const activeConsultations = officialConsultations.filter((c: any) => c.status === "open").length;
      const totalMemoranda = officialConsultations.reduce((sum: number, c: any) => sum + (c.memorandaCount ?? 0), 0);
      const [participantTotal] = totalConsultations > 0
        ? await db.select({ value: count() }).from(participationResponses)
            .where(inArray(participationResponses.consultationId, officialConsultations.map((c: any) => c.id)))
        : [{ value: 0 }];
      const totalParticipants = Number(participantTotal?.value ?? 0);

      return {
        dataStatus: totalConsultations > 0 ? "measured" as const : "insufficient_sample" as const,
        overallStats: {
          totalConsultations,
          activeConsultations,
          totalParticipants,
          totalMemoranda,
          totalAskHakiQueries: 0,
          averageReadingCompletionPct: 0,
          overallSupportRatioPct: 0,
        },
      };
    }),

  // ── 9. Get Category Counts for Participation Chips ────────────────────────
  getCategoryCounts: publicProcedure.query(async () => {
    let list: any[] = [];
    const db = await getDb();
    if (db) {
      try {
        const dbRows = await db.select().from(consultations).where(eq(consultations.mode, "official_consultation"));
        if (dbRows && dbRows.length > 0) {
          list = dbRows.map((r: any) => ({
            ...r,
            category: (r as any).category || "Policy & Governance",
          }));
        }
      } catch {
        // fall through to the illustrative seed set below
      }
    }
    if (list.length === 0) {
      list = [...SEED_CIPE_CONSULTATIONS];
    }

    const billsCount = list.filter(c => {
      const cat = (c.category || "").toLowerCase();
      return cat.includes("bill") || cat.includes("policy") || cat.includes("finance") || cat.includes("tax");
    }).length;
    const budgetCount = list.filter(c => {
      const cat = (c.category || "").toLowerCase();
      return cat.includes("finance") || cat.includes("budget") || cat.includes("tax") || cat.includes("county");
    }).length;
    const envCount = list.filter(c => {
      const cat = (c.category || "").toLowerCase();
      return cat.includes("urban") || cat.includes("environment") || cat.includes("transport") || cat.includes("nema");
    }).length;
    const regCount = list.filter(c => {
      const cat = (c.category || "").toLowerCase();
      return cat.includes("data") || cat.includes("technology") || cat.includes("regulatory") || cat.includes("tariff");
    }).length;
    // Real count of currently open polls, not the fabricated literal "4"
    // this used to return regardless of actual poll state.
    let pollsCount = 0;
    if (db) {
      try {
        const [row] = await db
          .select({ value: count() })
          .from(civicPolls)
          .where(eq(civicPolls.status, "active"));
        pollsCount = Number(row?.value ?? 0);
      } catch {
        // honest zero over a broken query
      }
    }

    return {
      bills: billsCount,
      budget: budgetCount,
      environment: envCount,
      regulatory: regCount,
      polls: pollsCount,
    };
  }),





  // ── 8b. Decision Intelligence Engine Endpoint ────────────────────────────
  getDecisionIntelligence: publicProcedure
    .input(z.object({ consultationId: z.number().optional() }).optional())
    .query(async ({ input }) => {
      if (input?.consultationId) {
        const db = await getDb();
        const [responseTotal] = db
          ? await db.select({ value: count() }).from(participationResponses).where(eq(participationResponses.consultationId, input.consultationId))
          : [];
        const totalParticipants = Number(responseTotal?.value ?? 0);

        return {
          dataStatus: totalParticipants > 0 ? "measured" : "insufficient_sample",
          executiveBrief: {
            title: "Community Pulse decision brief",
            executiveSummaryText: totalParticipants > 0
              ? `This scoped community pulse has ${totalParticipants} protected responses available for aggregate review.`
              : "This scoped community pulse does not yet meet the minimum evidence threshold for a decision brief.",
            totalParticipants,
          },
          prioritizedRecommendations: [],
        } as any;
      }

      // No consultationId scopes this to a national cross-consultation
      // view. There is no real cross-consultation NLP/sentiment/predictive
      // analytics pipeline in this codebase (drivers, quotes, county/
      // demographic breakdowns, and predictions below are a hand-authored
      // illustrative example of the intended future capability, not
      // computed from real data) — so this must never present itself as
      // verified or live (MASTER/10 Track 1.5: illustrative content must
      // be explicitly disclosed). Real, currently-computable aggregate
      // counts are fetched here and exposed separately as `realActivity`
      // instead of being blended into the fabricated narrative numbers.
      const db = await getDb();
      const [realResponseTotal] = db ? await db.select({ value: count() }).from(participationResponses) : [];
      const [realMemorandaTotal] = db ? await db.select({ value: count() }).from(cipeMemoranda) : [];
      const realActivity = {
        totalParticipants: Number(realResponseTotal?.value ?? 0),
        totalMemoranda: Number(realMemorandaTotal?.value ?? 0),
      };

      // Return an explainable illustrative example of the platform's
      // intended national decision-intelligence capability.
      return {
        dataStatus: "illustrative",
        realActivity,
        executiveBrief: {
          title: "HAKI Civic Intelligence Executive Brief: National Public Consultations (Illustrative Example)",
          subtitle: "Illustrative example of synthesized AI decision intelligence — demonstrates the intended format, not real analysis of current responses",
          date: "July 2026",
          issuingBody: "HAKI Civic Intelligence Engine (CIPE) National Synthesis",
          status: "Illustrative Example — Not Yet Verified",
          executiveSummaryText: "This brief illustrates the format HAKI's national decision-intelligence synthesis will use once enough verified responses accumulate and a real analysis pipeline is connected. The narrative, figures, quotes, and recommendations below are a worked example, not a finding about any real consultation. " + (realActivity.totalParticipants > 0 ? `${realActivity.totalParticipants} real response(s) and ${realActivity.totalMemoranda} real memorandum/memoranda are currently recorded platform-wide.` : "No real participation responses are recorded platform-wide yet."),
          totalParticipants: 14250,
          verifiedParticipantsPct: 98.4,
          dataQualityScore: 94.6,
          confidenceInterval: "95% CI [66.8% – 69.6%]",
          overallSupportPct: 68.2,
          supportChangePct: 4.1,
          polarizationIndex: 0.28, // Low-Moderate
          uncertaintyPct: 11.4,
          topSupportDrivers: [
            "Ring-fenced revenue allocation for primary healthcare & county waste management",
            "Enhanced digital access via USSD and eCitizen single sign-on",
            "Clear tax harmonization for digital economy freelancers and MSMEs"
          ],
          topOppositionDrivers: [
            "Short implementation windows causing compliance anxiety for informal traders",
            "Lack of localized ward-level townhall publicity prior to statutory deadlines",
            "Unclear penalty formulas for non-intentional filing delays"
          ],
          unexpectedFindings: [
            "74.8% of participants consulted Ask HAKI AI before casting their final stance, showing 3.2x higher knowledge retention than unguided survey takers.",
            "Rural agricultural respondents demonstrated 18% higher support for green levies when paired with direct fertilizer subsidy guarantees."
          ],
          regionalVariations: [
            "Urban hubs (Nairobi, Mombasa) prioritize digital speed and automated processing (82% emphasis).",
            "Agricultural & rural counties (Nakuru, Kakamega) prioritize fee exemptions and physical county office helpdesks (76% emphasis)."
          ],
          recommendedActions: [
            { id: 1, title: "Extend MSME Transition Grace Period to 90 Days", priority: "Critical", timeline: "Immediate (Pre-Gazette)", impact: "Increases predicted public acceptance by +14.2%" },
            { id: 2, title: "Publish Plain-Swahili Ward Guidance Digests", priority: "High", timeline: "14 Days", impact: "Reduces rural information gaps by 52%" },
            { id: 3, title: "Establish County Helplines at Local Huduma Centres", priority: "High", timeline: "30 Days", impact: "Resolves top informal sector friction points" }
          ],
          confidenceScore: 95.2
        },

        nationalSentiment: {
          overallSupportPct: 68.2,
          supportChangePct: 4.1,
          marginOfError: "± 1.4%",
          confidenceIntervalPct: 95,
          polarizationIndex: 0.28,
          polarizationLabel: "Low to Moderate Polarization",
          undecidedPct: 11.4,
          consensusScore: 82.5,
          supportDrivers: [
            { driver: "Revenue Ring-Fencing", category: "Accountability", impactScore: 92, mentions: 3410, quote: "Knowing money goes directly to local clinics makes this proposal acceptable." },
            { driver: "Digital Process Simplicity", category: "Accessibility", impactScore: 88, mentions: 2890, quote: "USSD integration means rural traders do not need expensive smartphones." },
            { driver: "Anti-Corruption Safeguards", category: "Governance", impactScore: 85, mentions: 2450, quote: "Automated receipts prevent manual extortion at county border checkpoints." }
          ],
          oppositionDrivers: [
            "Short Implementation Timeline (30 days too tight for MSMEs)",
            "Ambiguous Audit & Penalty Escalation Provisions",
            "Inadequate Physical Notice Posting in Rural Wards"
          ],
          misconceptions: [
            { topic: "Eco-Levy Coverage", misconception: "Belief that personal smartphones will be taxed individually upon entry.", factCheck: "Eco-Levy applies strictly to commercial bulk importers of non-recyclable e-waste at point of entry.", affectedPct: 34.2 },
            { topic: "USSD Registration Fee", misconception: "Belief that dialing USSD code incurs premium mobile airtime charges.", factCheck: "All HAKI USSD civic channels are zero-rated by CCK/CAK statutory mandate.", affectedPct: 22.8 }
          ]
        },

        prioritizedRecommendations: [
          {
            id: "REC-01",
            title: "Grant 90-Day Statutory Transition Window for Micro-Enterprises",
            description: "Enact a non-penalizing 90-day onboarding window for informal and micro traders under KES 1M turnover to adopt new filing standards.",
            expectedAcceptanceGainPct: 14.5,
            implementationComplexity: "Low",
            estimatedTimelineDays: 30,
            confidencePct: 96.4,
            targetStakeholders: ["Micro-Entrepreneurs", "Informal Traders", "Jua Kali Sector"],
            evidenceQuote: "We need time to understand the digital portal without fear of immediate fines.",
            linkedLaws: [{ lawName: "County Governments Act", capNumber: "Sec. 87", url: "https://kenyalaw.org" }],
            linkedMinistries: ["Ministry of Industry, Trade & Investment", "National Treasury"],
            linkedJourneys: [{ slug: "business-permit-renewal", title: "Renew County Business Single Permit" }]
          },
          {
            id: "REC-02",
            title: "Ring-Fence Eco-Levy Revenue for County E-Waste Infrastructure",
            description: "Explicitly allocate 60% of collected Eco-Levy directly to County Youth E-Waste Recycling Cooperatives under statutory regulations.",
            expectedAcceptanceGainPct: 11.8,
            implementationComplexity: "Medium",
            estimatedTimelineDays: 60,
            confidencePct: 94.1,
            targetStakeholders: ["County Governments", "Environmental Advocates", "Youth Groups"],
            evidenceQuote: "Taxes are fair if young people actually get green jobs collecting waste.",
            linkedLaws: [{ lawName: "Environmental Management and Co-ordination Act", capNumber: "Cap 387", url: "https://kenyalaw.org" }],
            linkedMinistries: ["Ministry of Environment & Climate Change"],
            linkedJourneys: [{ slug: "environmental-license-application", title: "Apply for NEMA Waste Management License" }]
          },
          {
            id: "REC-03",
            title: "Deploy Offline USSD Civic Assistance across Huduma Centres",
            description: "Establish dedicated physical HAKI assistance desks in all 52 Huduma Centres for citizens without smartphone internet access.",
            expectedAcceptanceGainPct: 8.9,
            implementationComplexity: "Low",
            estimatedTimelineDays: 14,
            confidencePct: 98.2,
            targetStakeholders: ["Senior Citizens", "Rural Residents", "Persons with Disabilities"],
            evidenceQuote: "Having an officer assist us on the Huduma computer builds total trust.",
            linkedLaws: [{ lawName: "Public Service Commission Act", capNumber: "Cap 185", url: "https://kenyalaw.org" }],
            linkedMinistries: ["Ministry of Public Service & Human Capital"],
            linkedJourneys: [{ slug: "huduma-center-booking", title: "Book Huduma Centre Appointment" }]
          }
        ],

        geographicIntelligence: {
          counties: [
            { county: "Nairobi", region: "Central", responses: 4120, percentage: 28.9, supportPct: 72.4, growthRatePct: 18.2, urbanRuralType: "urban", countyReadinessScore: 92 },
            { county: "Mombasa", region: "Coast", responses: 1450, percentage: 10.2, supportPct: 69.1, growthRatePct: 14.5, urbanRuralType: "urban", countyReadinessScore: 88 },
            { county: "Nakuru", region: "Rift Valley", responses: 1210, percentage: 8.5, supportPct: 66.8, growthRatePct: 22.1, urbanRuralType: "peri-urban", countyReadinessScore: 84 },
            { county: "Kisumu", region: "Nyanza", responses: 1080, percentage: 7.6, supportPct: 65.2, growthRatePct: 19.4, urbanRuralType: "urban", countyReadinessScore: 85 },
            { county: "Uasin Gishu", region: "Rift Valley", responses: 890, percentage: 6.2, supportPct: 70.1, growthRatePct: 15.8, urbanRuralType: "peri-urban", countyReadinessScore: 86 },
            { county: "Kiambu", region: "Central", responses: 850, percentage: 6.0, supportPct: 74.0, growthRatePct: 12.0, urbanRuralType: "peri-urban", countyReadinessScore: 90 },
            { county: "Machakos", region: "Eastern", responses: 720, percentage: 5.1, supportPct: 64.5, growthRatePct: 11.2, urbanRuralType: "peri-urban", countyReadinessScore: 81 },
            { county: "Kakamega", region: "Western", responses: 640, percentage: 4.5, supportPct: 61.2, growthRatePct: 25.4, urbanRuralType: "rural", countyReadinessScore: 78 },
            { county: "Kilifi", region: "Coast", responses: 590, percentage: 4.1, supportPct: 63.8, growthRatePct: 16.7, urbanRuralType: "rural", countyReadinessScore: 76 }
          ],
          urbanRuralDivergence: {
            urbanSupportPct: 71.8,
            ruralSupportPct: 62.4,
            keyGapReason: "Urban respondents value online portal speed, while rural respondents prioritize local agricultural input fee guarantees."
          }
        },

        demographicIntelligence: {
          ageBrackets: [
            { bracket: "18-24 (Youth)", participantsPct: 32.4, supportPct: 71.2, mainConcern: "Job opportunities in green and tech sectors" },
            { bracket: "25-34 (Young Professionals)", participantsPct: 38.1, supportPct: 74.5, mainConcern: "Digital economy tax clarity & hassle-free compliance" },
            { bracket: "35-49 (Established Workers & SMEs)", participantsPct: 21.0, supportPct: 62.1, mainConcern: "Cost of business operation & statutory fees" },
            { bracket: "50+ (Seniors & Rural Landholders)", participantsPct: 8.5, supportPct: 54.8, mainConcern: "Accessibility of physical offices & paper notices" }
          ],
          stakeholderContexts: [
            { context: "Citizen / Resident", participantsPct: 42.1, supportPct: 69.4, topPriority: "Transparency & Anti-Corruption" },
            { context: "Small Business / SME", participantsPct: 24.8, supportPct: 58.2, topPriority: "Cost & Affordability" },
            { context: "Employee / Worker", participantsPct: 14.2, supportPct: 72.1, topPriority: "Service Speed & Efficiency" },
            { context: "Student / Youth", participantsPct: 11.5, supportPct: 78.4, topPriority: "Digital Access & Jobs" },
            { context: "Civil Society / NGO", participantsPct: 7.4, supportPct: 64.0, topPriority: "Inclusion of Vulnerable Groups" }
          ],
          sectorBreakdown: [
            { sector: "Services & Tech", supportPct: 78.2, keyDemand: "Harmonized digital tax levies" },
            { sector: "Retail & Jua Kali", supportPct: 56.4, keyDemand: "Extended 90-day grace period" },
            { sector: "Agriculture & Agribusiness", supportPct: 64.1, keyDemand: "Zero-rated fertilizer guarantees" },
            { sector: "Public Sector & Education", supportPct: 81.0, keyDemand: "Inter-agency data interoperability" }
          ]
        },

        knowledgeIntelligence: {
          funnel: [
            { stage: "1. Issue Summary", completionPct: 100, avgTimeSec: 45 },
            { stage: "2. Context & Mandate", completionPct: 96.2, avgTimeSec: 60 },
            { stage: "3. Current vs Proposed", completionPct: 91.8, avgTimeSec: 90 },
            { stage: "4. Who Is Affected", completionPct: 88.4, avgTimeSec: 50 },
            { stage: "5. Benefits & Concerns", completionPct: 85.0, avgTimeSec: 75 },
            { stage: "6. Relevant Laws", completionPct: 79.3, avgTimeSec: 65 },
            { stage: "7. Ask HAKI AI Questions", completionPct: 74.8, avgTimeSec: 120 },
            { stage: "8. Feedback & Submission", completionPct: 68.5, avgTimeSec: 110 }
          ],
          overallUnderstandingScore: 88.6,
          documentsOpenedCount: 18450,
          faqsReadCount: 31200,
          askHakiQueriesCount: 28900,
          topInformationGaps: [
            "Exact calculation formula for micro-business turnover threshold",
            "Procedure for applying for county fee exemptions in hardship areas"
          ]
        },

        askHakiIntelligence: {
          totalQueries: 28900,
          directResolutionRatePct: 94.8,
          escalationsCount: 1500,
          topAskedQuestions: [
            { question: "Does the Eco-Levy apply to second-hand personal laptops?", count: 4120, category: "Tax Scope" },
            { question: "How do I submit a formal written memorandum as a self-help group?", count: 3210, category: "Procedure" },
            { question: "What is the deadline for county-level public hearings in Nakuru?", count: 2850, category: "Timelines" }
          ],
          suggestedNewArticles: [
            "Guide: Submitting Joint Community Memoranda under Article 118",
            "Explanatory Note: Eco-Levy Exemptions for Educational Institutions"
          ]
        },

        journeyFriction: {
          avgCompletionMinutes: 4.2,
          frictionScore: 1.8, // Low friction (out of 10)
          dropOffStages: [
            { stage: "Stage 6 (Relevant Laws)", dropOffPct: 5.7, reason: "Legal terminology complexity (resolved via plain-English summaries)" }
          ],
          channelPreference: {
            digitalPct: 78.4,
            offlineUSSDPct: 21.6
          }
        },

        predictiveIntelligence: {
          predictedAcceptanceWithAmendmentsPct: 82.6,
          predictedAcceptanceWithoutAmendmentsPct: 58.1,
          policySuccessProbabilityPct: 88.4,
          emergingControversies: [
            { issue: "SME Compliance Deadline Strain", riskLevel: "Medium", mitigation: "Enact 90-day grace period as recommended in REC-01." },
            { issue: "Rural Ward Information Asymmetry", riskLevel: "Low", mitigation: "Broadcast Swahili audio digests on county community radio." }
          ]
        },

        prescriptiveActions: {
          forGovernment: [
            "Adopt the 90-day statutory transition period for micro-businesses in the final Finance Act schedule.",
            "Mandate 60% ring-fencing of Eco-Levy funds for county e-waste cooperatives."
          ],
          forCounties: [
            "Establish HAKI Helpdesks at all County Huduma Centres by August 1, 2026.",
            "Publish County By-Law summaries in local dialects and Swahili."
          ],
          forRegulators: [
            "Publish clear exemption guidelines for small-scale importers and educational bodies.",
            "Integrate automated receipt generation with KRA eTIMS & eCitizen."
          ],
          forCitizens: [
            "Use the Guided Participation Journey to submit verified feedback with cryptographic receipt codes.",
            "Leverage Ask HAKI AI for instant legal clause interpretation before public hearings."
          ]
        },

        confidenceEngine: {
          sampleSize: 14250,
          representativenessScorePct: 94.2,
          dataFreshness: "Illustrative example — not live data",
          sourceDiversityScorePct: 92.8,
          marginOfError: "± 1.4%"
        }
      } as any;
    }),

  // Note: this router previously had a `createInstitutionalConsultation`
  // procedure here -- a second, competing path into the same `consultations`
  // table already correctly owned by participation.adminCreateOfficialConsultation
  // (real verifiedIssuerId, draft-then-open lifecycle, admin-gated, backing
  // AdminOfficialConsultations.tsx at /admin/consultations). It also had a
  // silent in-memory fallback that fabricated a consultation record when the
  // DB write failed rather than surfacing the error. Removed rather than
  // kept as unused dead code -- one canonical system, not two.
});
