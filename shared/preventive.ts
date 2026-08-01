/**
 * HAKI Navigator — Phase 5: Preventive Guidance & Risk Intelligence Layer
 * Provides proactive legal guidance, multi-category risk intelligence, preparation checklists,
 * early warning alerts, and grounded AI preventive planning across 12 major life domains.
 */

export type DomainCategory =
  | "housing"
  | "employment"
  | "business"
  | "health"
  | "education"
  | "family"
  | "travel"
  | "finance"
  | "property"
  | "agriculture"
  | "digital_services"
  | "public_services";

export type RiskSeverity = "low" | "medium" | "high" | "critical";

export interface RiskItem {
  riskId: string;
  category: "legal" | "administrative" | "financial" | "fraud" | "compliance" | "documentation";
  title: string;
  description: string;
  severity: RiskSeverity;
  statutoryGrounding: string;
  preventiveMitigation: string;
}

export interface PreventiveChecklist {
  checklistId: string;
  title: string;
  purpose: string;
  requiredDocuments: string[];
  eligibilityCriteria: string[];
  feesAndCharges: { item: string; amount: string; statutoryRef: string }[];
  approvalsAndStamps: string[];
  timelines: string;
  responsibleInstitutions: string[];
  preparationSteps: { stepNumber: number; action: string; tip: string }[];
}

export interface EarlyWarningAlert {
  alertId: string;
  triggerCondition: string;
  alertType: "prerequisite" | "expiry" | "renewal" | "deadline" | "licensing" | "compliance";
  warningMessage: string;
  recommendedAction: string;
  consequenceOfDelay: string;
  timeframeWindow: string;
}

export interface DomainPreventiveGuidance {
  domainKey: DomainCategory;
  title: string;
  description: string;
  iconName: string;
  beforeYouBegin: {
    essentialRules: string[];
    constitutionalBasis: string;
    governingLaws: string[];
  };
  riskIntelligence: {
    legalRisks: RiskItem[];
    administrativeRisks: RiskItem[];
    financialRisks: RiskItem[];
    fraudRisks: RiskItem[];
    complianceRisks: RiskItem[];
    commonMistakes: string[];
    overlookedRights: string[];
  };
  preventiveChecklists: PreventiveChecklist[];
  earlyWarningIntelligence: EarlyWarningAlert[];
}

export const PREVENTIVE_GUIDANCE_LIBRARY: Record<DomainCategory, DomainPreventiveGuidance> = {
  housing: {
    domainKey: "housing",
    title: "Housing & Tenancy Navigation",
    description: "Preventive legal rules, lease verification, rent deposit safeguards, and eviction prevention.",
    iconName: "Home",
    beforeYouBegin: {
      essentialRules: [
        "Always demand a written Tenancy Agreement before paying any deposit.",
        "Verify landlord ownership or estate agent registration with EARB (Estate Agents Registration Board).",
        "Inspect electrical and water meters personally before signing.",
      ],
      constitutionalBasis: "Article 43(1)(b) — Right to accessible and adequate housing, and reasonable standards of sanitation.",
      governingLaws: [
        "Rent Restriction Act (Cap 296)",
        "Landlord and Tenant (Shops, Hotels and Catering Establishments) Act (Cap 301)",
        "Distress for Rent Act (Cap 293)",
        "Registered Land Act / Land Registration Act 2012",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "hsg-risk-1",
          category: "legal",
          title: "Unlawful Distress for Rent Without Court Order",
          description: "Landlords seizing tenant property without utilizing licensed court bailiffs and valid court warrants.",
          severity: "high",
          statutoryGrounding: "Distress for Rent Act (Cap 293) Section 3 & Rent Restriction Act (Cap 296) Section 14",
          preventiveMitigation: "Ensure tenancy contract explicitly specifies dispute escalation to Rent Restriction Tribunal (RRT).",
        },
      ],
      administrativeRisks: [
        {
          riskId: "hsg-risk-2",
          category: "administrative",
          title: "Unrecorded Deposit Payments",
          description: "Paying security deposits via cash without official signed receipt or bank trace.",
          severity: "high",
          statutoryGrounding: "Law of Contract Act (Cap 23) Section 3(1)",
          preventiveMitigation: "Pay only via traceable bank transfer or M-Pesa merchant till, noting 'Tenancy Deposit' in reference.",
        },
      ],
      financialRisks: [
        {
          riskId: "hsg-risk-3",
          category: "financial",
          title: "Unilateral Rent Escalation Clauses",
          description: "Lease clauses permitting arbitrary rent increases without 90-day statutory notice.",
          severity: "medium",
          statutoryGrounding: "Rent Restriction Act (Cap 296) Section 9",
          preventiveMitigation: "Ensure lease mandates written 90-day notice for any rent adjustment.",
        },
      ],
      fraudRisks: [
        {
          riskId: "hsg-risk-4",
          category: "fraud",
          title: "Fake Estate Caretakers & Bogus Sub-Leases",
          description: "Fraudsters pretending to own or manage vacant residential apartments collecting advance rent.",
          severity: "critical",
          statutoryGrounding: "Penal Code (Cap 63) Section 313 (Obtaining Money by False Pretences)",
          preventiveMitigation: "Cross-check agent registration on EARB portal (estateagentsboard.or.ke) and verify land title copy.",
        },
      ],
      complianceRisks: [
        {
          riskId: "hsg-risk-5",
          category: "compliance",
          title: "Unregistered Commercial Leases Over 2 Years",
          description: "Commercial leases exceeding 2 years that are not formally registered at Lands Registry.",
          severity: "high",
          statutoryGrounding: "Land Registration Act 2012 Section 43",
          preventiveMitigation: "Register all long-term leases at County Land Registry to maintain legal enforceability against third parties.",
        },
      ],
      commonMistakes: [
        "Signing blank or unread tenancy contracts.",
        "Failing to conduct a joint move-in condition inventory audit with photo evidence.",
        "Paying rent into personal caretakers' M-Pesa accounts instead of verified property management accounts.",
      ],
      overlookedRights: [
        "Right to 30 days statutory notice before any peaceful eviction for non-payment under Cap 296.",
        "Right to essential utility restoration (water/electricity) regardless of rent status.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "hsg-check-1",
        title: "Pre-Lease Signing Verification Checklist",
        purpose: "Ensures tenant protection prior to committing funds to residential tenancy.",
        requiredDocuments: [
          "National ID Copy of Tenant & Landlord",
          "Draft Tenancy Agreement",
          "KRA PIN of Landlord/Property Management",
          "Utility Meter Verification Statements",
        ],
        eligibilityCriteria: ["Legal age of majority (18+ years)", "Valid Identification"],
        feesAndCharges: [
          { item: "Security Deposit", amount: "Max 1-2 Months Rent (negotiable)", statutoryRef: "Standard Lease Practice" },
          { item: "Lease Stamp Duty (if registered)", amount: "1% of annual rent", statutoryRef: "Stamp Duty Act (Cap 480)" },
        ],
        approvalsAndStamps: ["Landlord/Agent Signature", "Tenant Signature", "Witness Signatures (2)"],
        timelines: "2 to 3 days prior to move-in date.",
        responsibleInstitutions: ["Rent Restriction Tribunal (RRT)", "Estate Agents Registration Board (EARB)"],
        preparationSteps: [
          { stepNumber: 1, action: "Request draft lease contract", tip: "Read termination clauses and deposit refund timelines." },
          { stepNumber: 2, action: "Perform physical inspection with inventory sheet", tip: "Photograph pre-existing wall cracks or broken fittings." },
          { stepNumber: 3, action: "Verify water & power meter readings", tip: "Confirm previous tenant cleared utility debts." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "hsg-warn-1",
        triggerCondition: "Landlord issues verbal notice to vacate within 24-48 hours.",
        alertType: "deadline",
        warningMessage: "Verbal eviction notices are legally void under Kenyan Law. Landlords must give written statutory notice.",
        recommendedAction: "Issue written response citing Cap 296 / Cap 301 demanding statutory written notice.",
        consequenceOfDelay: "Risk of illegal forced lockout or distress.",
        timeframeWindow: "Immediate (0-24 hours)",
      },
    ],
  },

  employment: {
    domainKey: "employment",
    title: "Employment & Workplace Rights",
    description: "Workplace contracts, probation standards, statutory deductions (NSSF/SHIF/Housing Levy), and termination safeguards.",
    iconName: "Briefcase",
    beforeYouBegin: {
      essentialRules: [
        "Demand a written Contract of Service within 2 months of commencing employment.",
        "Verify that NSSF, SHIF, and PAYE deductions are remitted to statutory bodies monthly.",
        "Probationary period cannot exceed 6 months (renewable once to maximum 12 months).",
      ],
      constitutionalBasis: "Article 41 — Right to fair labour practices, reasonable working conditions, and trade union membership.",
      governingLaws: [
        "Employment Act 2007",
        "Labour Relations Act 2007",
        "Work Injury Benefits Act (WIBA) 2007",
        "Occupational Safety and Health Act (OSHA) 2007",
        "Social Health Insurance Act 2023",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "emp-risk-1",
          category: "legal",
          title: "Summary Dismissal Without Section 41 Hearing",
          description: "Employer terminating staff without written explanation and disciplinary hearing with representative.",
          severity: "high",
          statutoryGrounding: "Employment Act 2007 Section 41",
          preventiveMitigation: "Always request written notice of disciplinary allegations and attend hearing with co-worker or union rep.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "emp-risk-2",
          category: "administrative",
          title: "Unremitted Statutory Deductions (NSSF / SHIF)",
          description: "Employer deducting statutory amounts from payslip but failing to remit to NSSF/SHIF portals.",
          severity: "high",
          statutoryGrounding: "NSSF Act 2013 & Social Health Insurance Act 2023",
          preventiveMitigation: "Check NSSF and SHIF member portals quarterly to verify active remittances.",
        },
      ],
      financialRisks: [
        {
          riskId: "emp-risk-3",
          category: "financial",
          title: "Illegal Salary Deductions",
          description: "Deductions exceeding 2/3 of employee net salary or unapproved damage surcharges.",
          severity: "medium",
          statutoryGrounding: "Employment Act 2007 Section 19",
          preventiveMitigation: "Review monthly payslip against Section 19 permissible deduction limits.",
        },
      ],
      fraudRisks: [
        {
          riskId: "emp-risk-4",
          category: "fraud",
          title: "Recruitment Fee Scams & Overseas Job Extortion",
          description: "Unregistered recruitment agencies charging upfront 'medical/processing fees' for overseas jobs.",
          severity: "critical",
          statutoryGrounding: "Labour Institutions Act 2007 & NEA Registration Rules",
          preventiveMitigation: "Verify recruitment agency license on National Employment Authority (NEA) portal (nea.go.ke).",
        },
      ],
      complianceRisks: [
        {
          riskId: "emp-risk-5",
          category: "compliance",
          title: "Misclassifying Permanent Workers as Casuals Past 3 Months",
          description: "Keeping casual workers for over 3 continuous months without converting to term contract.",
          severity: "high",
          statutoryGrounding: "Employment Act 2007 Section 37",
          preventiveMitigation: "Track working days and demand statutory conversion under Section 37.",
        },
      ],
      commonMistakes: [
        "Working past 2 months without demanding a written contract of service.",
        "Resigning orally without submitting written 30-day notice or notice pay.",
        "Failing to retain monthly payslips as proof of employment history.",
      ],
      overlookedRights: [
        "Right to 21 working days annual leave with full pay after 12 consecutive months.",
        "Right to 3 months maternity leave / 2 weeks paternity leave with full pay.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "emp-check-1",
        title: "New Employment Onboarding Checklist",
        purpose: "Validates contractual compliance and statutory benefits upon employment.",
        requiredDocuments: [
          "Signed Contract of Service",
          "KRA PIN Certificate",
          "NSSF & SHIF Member Numbers",
          "National ID Copy",
          "Certificate of Good Conduct",
        ],
        eligibilityCriteria: ["Right to work in Kenya", "Minimum age 18 years"],
        feesAndCharges: [
          { item: "Statutory Medical Checkup (if required by OSHA)", amount: "Employer Expense", statutoryRef: "OSHA 2007" },
        ],
        approvalsAndStamps: ["Employer Authorized Signatory Stamp", "Employee Acceptance Signature"],
        timelines: "Contract must be provided within 60 days of start date.",
        responsibleInstitutions: ["Ministry of Labour", "National Employment Authority (NEA)", "ELRC Court"],
        preparationSteps: [
          { stepNumber: 1, action: "Verify job description and salary scale", tip: "Ensure remuneration meets statutory minimum wage order." },
          { stepNumber: 2, action: "Confirm NSSF and SHIF account activation", tip: "Ensure employer registers you on corporate portal." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "emp-warn-1",
        triggerCondition: "Employer issues invitation to 'show cause' disciplinary meeting.",
        alertType: "prerequisite",
        warningMessage: "You are entitled to at least 24-48 hours written notice and the right to be accompanied by a colleague or union official.",
        recommendedAction: "Request written charges immediately and prepare defense documentation.",
        consequenceOfDelay: "Risk of summary dismissal without proper record.",
        timeframeWindow: "24 to 48 hours prior to meeting",
      },
    ],
  },

  business: {
    domainKey: "business",
    title: "Business Setup & Regulatory Compliance",
    description: "eCitizen BRS registration, KRA tax compliance, Unified Business Permits, and NEMA/County licenses.",
    iconName: "Building",
    beforeYouBegin: {
      essentialRules: [
        "Register business name or company via eCitizen BRS portal before operating.",
        "Obtain KRA PIN and register for appropriate tax obligation (TOT / VAT / PAYE).",
        "Acquire County Unified Business Permit (UBP) prior to commercial opening.",
      ],
      constitutionalBasis: "Article 40 — Protection of right to property and economic investment.",
      governingLaws: [
        "Companies Act 2015",
        "Business Registration Service Act 2015",
        "Tax Procedures Act 2015",
        "County Government Act 2012 (Unified Business Permits)",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "biz-risk-1",
          category: "legal",
          title: "Operating Unregistered Business Entity",
          description: "Carrying on business under unregistered name risking personal liability and statutory fines.",
          severity: "high",
          statutoryGrounding: "Registration of Business Names Act (Cap 499) Section 13",
          preventiveMitigation: "Complete BRS name search and registration on eCitizen before printing branding.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "biz-risk-2",
          category: "administrative",
          title: "Default on Annual Company Returns (Form BN3 / C15)",
          description: "Failing to file annual returns on eCitizen resulting in company strike-off.",
          severity: "high",
          statutoryGrounding: "Companies Act 2015 Section 705",
          preventiveMitigation: "Set recurring annual reminder for BRS annual return filing every June.",
        },
      ],
      financialRisks: [
        {
          riskId: "biz-risk-3",
          category: "financial",
          title: "KRA Tax Penalties & Nil Return Accumulation",
          description: "Automatic KRA penalties (KES 10,000+ per month) for unfiled VAT or PAYE returns.",
          severity: "critical",
          statutoryGrounding: "Tax Procedures Act 2015 Section 83",
          preventiveMitigation: "File monthly tax returns on iTax before the 20th of every month.",
        },
      ],
      fraudRisks: [
        {
          riskId: "biz-risk-4",
          category: "fraud",
          title: "Fake County Inspector Licensing Scams",
          description: "Imposter county enforcement officers collecting fake cash fines for missing business permits.",
          severity: "high",
          statutoryGrounding: "Penal Code (Cap 63) Section 104 (Impersonating Public Officer)",
          preventiveMitigation: "Demand official County QR-coded receipt and pay only through official County eCitizen till.",
        },
      ],
      complianceRisks: [
        {
          riskId: "biz-risk-5",
          category: "compliance",
          title: "Missing Health / Fire Safety Inspection Certificates",
          description: "Food or industrial premises operating without County Health Certificate or Fire Clearance.",
          severity: "high",
          statutoryGrounding: "Public Health Act (Cap 242) & OSHA 2007",
          preventiveMitigation: "Apply for public health inspection during County UBP application.",
        },
      ],
      commonMistakes: [
        "Using personal KRA PIN for commercial transactions exceeding KES 5,000,000 turnover.",
        "Ignoring annual Fire Safety and Health inspections.",
        "Failing to maintain digital statutory books and registers.",
      ],
      overlookedRights: [
        "Right to written notice of inspection from regulatory bodies under Fair Administrative Action Act 2015.",
        "Right to appeal unreasonable permit fee assessments to County Revenue Appeals Committee.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "biz-check-1",
        title: "Business Formation & Licensing Checklist",
        purpose: "Ensures complete statutory compliance for new business startups.",
        requiredDocuments: [
          "National ID / Passport of Director(s)",
          "eCitizen Account Credentials",
          "KRA PIN Certificates",
          "Tenancy Agreement / Title of Premises",
        ],
        eligibilityCriteria: ["Adult registration (18+)", "Valid Identification"],
        feesAndCharges: [
          { item: "Name Search Fee", amount: "KES 150", statutoryRef: "BRS Tariff" },
          { item: "Business Name Registration", amount: "KES 850", statutoryRef: "BRS Tariff" },
          { item: "Company Registration (Private Ltd)", amount: "KES 10,650", statutoryRef: "Companies Regulations 2015" },
          { item: "County Business Permit", amount: "Varies (KES 5,000 - 50,000)", statutoryRef: "County Finance Act" },
        ],
        approvalsAndStamps: ["BRS Certificate of Incorporation", "KRA Tax Registration", "County UBP Permit"],
        timelines: "BRS Registration: 1 to 3 days. County UBP: 3 to 7 days.",
        responsibleInstitutions: ["Business Registration Service (BRS)", "Kenya Revenue Authority (KRA)", "County Government"],
        preparationSteps: [
          { stepNumber: 1, action: "Reserve business name on eCitizen BRS", tip: "Provide 3 alternative name choices." },
          { stepNumber: 2, action: "Register KRA Company PIN & iTax obligations", tip: "Select Turn Over Tax (TOT) if turnover is under KES 25M." },
          { stepNumber: 3, action: "Apply for County Single Business Permit", tip: "Schedule mandatory fire and health inspection." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "biz-warn-1",
        triggerCondition: "KRA Tax return deadline approaches (20th of every month).",
        alertType: "deadline",
        warningMessage: "iTax filing for VAT/PAYE/Withholding tax is due by the 20th. Late filing triggers automatic KES 10,000 monthly penalty.",
        recommendedAction: "Submit returns or nil returns on iTax portal immediately.",
        consequenceOfDelay: "Accumulated tax penalties and loss of Tax Compliance Certificate (TCC).",
        timeframeWindow: "Monthly before 20th",
      },
    ],
  },

  health: {
    domainKey: "health",
    title: "Health & Patient Rights",
    description: "SHA/SHIF universal coverage, emergency treatment rights under Art 43(2), medical consent, and KMPDC malpractice reporting.",
    iconName: "Activity",
    beforeYouBegin: {
      essentialRules: [
        "Register for Social Health Insurance Fund (SHIF / SHA) via *147# or afyayangu.go.ke.",
        "Emergency medical treatment cannot be refused by any public or private hospital (Article 43(2)).",
        "Patients have the right to full medical records and informed consent before procedures.",
      ],
      constitutionalBasis: "Article 43(1)(a) — Right to highest attainable standard of health & Article 43(2) — Emergency medical treatment.",
      governingLaws: [
        "Health Act 2017",
        "Social Health Insurance Act 2023",
        "Medical Practitioners and Dentists Act (Cap 253)",
        "Data Protection Act 2019 (Health Data Privacy)",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "hlt-risk-1",
          category: "legal",
          title: "Illegal Detention of Patients / Deceased Bodies Over Unpaid Bills",
          description: "Hospitals detaining discharged patients or withholding dead bodies for non-payment.",
          severity: "critical",
          statutoryGrounding: "Constitution of Kenya Article 29 & Health Act 2017 Section 13",
          preventiveMitigation: "Cite High Court precedent and lodge immediate complaint with KMPDC and High Court Habeas Corpus.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "hlt-risk-2",
          category: "administrative",
          title: "Inactive SHA / SHIF Premium Account Status",
          description: "Defaulting on monthly SHIF contributions leading to pre-authorization denial during hospital admission.",
          severity: "high",
          statutoryGrounding: "Social Health Insurance Regulations 2024",
          preventiveMitigation: "Maintain active monthly payments via M-Pesa to prevent beneficiary suspension.",
        },
      ],
      financialRisks: [
        {
          riskId: "hlt-risk-3",
          category: "financial",
          title: "Balance Billing Exceeding SHA Pre-Authorization Rates",
          description: "Hospitals demanding additional cash top-ups beyond agreed SHA tariff rates.",
          severity: "medium",
          statutoryGrounding: "Social Health Insurance Act 2023 Section 34",
          preventiveMitigation: "Verify hospital tier and pre-authorization limits on SHA afyayangu portal.",
        },
      ],
      fraudRisks: [
        {
          riskId: "hlt-risk-4",
          category: "fraud",
          title: "Unlicensed Medical Clinics & Fake Doctors",
          description: "Quack practitioners operating illegal clinics without KMPDC facility registration.",
          severity: "critical",
          statutoryGrounding: "Medical Practitioners and Dentists Act (Cap 253) Section 22",
          preventiveMitigation: "Verify practitioner registration via KMPDC SMS code 20547 or portal.",
        },
      ],
      complianceRisks: [
        {
          riskId: "hlt-risk-5",
          category: "compliance",
          title: "Failure to Secure Informed Written Medical Consent",
          description: "Surgical procedures performed without documented written consent explaining risks.",
          severity: "high",
          statutoryGrounding: "Health Act 2017 Section 9",
          preventiveMitigation: "Insist on thorough explanation of medical risks prior to signing consent form.",
        },
      ],
      commonMistakes: [
        "Assuming private hospitals can legally deny emergency stabilization without cash deposit.",
        "Failing to keep physical copies of medical reports and lab results.",
        "Delaying SHA registration until illness occurs.",
      ],
      overlookedRights: [
        "Right to a second medical opinion from an independent practitioner under Health Act Section 10.",
        "Right to confidential handling of medical diagnostic records under Data Protection Act.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "hlt-check-1",
        title: "SHA Registration & Hospital Admission Readiness",
        purpose: "Ensures seamless healthcare access under statutory universal insurance.",
        requiredDocuments: [
          "National ID Card",
          "SHA / SHIF Registration Number",
          "Dependant Birth Certificates (for children)",
          "Marriage Certificate (for spouse enrollment)",
        ],
        eligibilityCriteria: ["Kenyan citizen or resident alien", "Active SHA account"],
        feesAndCharges: [
          { item: "SHA Monthly Premium (Salaried)", amount: "2.75% of Gross Income", statutoryRef: "SHIA 2023" },
          { item: "SHA Monthly Premium (Non-Salaried)", amount: "KES 500 / Month", statutoryRef: "SHIA 2023" },
        ],
        approvalsAndStamps: ["SHA Pre-authorization Code (issued by hospital desk)"],
        timelines: "SHA Account Activation: Immediate upon payment.",
        responsibleInstitutions: ["Social Health Authority (SHA)", "KMPDC", "Ministry of Health"],
        preparationSteps: [
          { stepNumber: 1, action: "Register on afyayangu.go.ke or USSD *147#", tip: "Add all eligible dependants under profile." },
          { stepNumber: 2, action: "Verify empaneled facility status", tip: "Check if target hospital is contracted for SHA benefits." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "hlt-warn-1",
        triggerCondition: "Hospital requests cash deposit before emergency casualty stabilization.",
        alertType: "prerequisite",
        warningMessage: "Under Article 43(2) of the Constitution and Health Act Section 7, emergency stabilization CANNOT be denied due to lack of money.",
        recommendedAction: "Show Article 43(2) card and call KMPDC Emergency Line 0720 771411 immediately.",
        consequenceOfDelay: "Risk of delayed lifesaving intervention.",
        timeframeWindow: "Immediate",
      },
    ],
  },

  education: {
    domainKey: "education",
    title: "Education & Student Rights",
    description: "Basic Education Act compliance, fee guidelines, KCPE/KCSE certificate retention bans, and Higher Education Funding (HEF/HELB).",
    iconName: "GraduationCap",
    beforeYouBegin: {
      essentialRules: [
        "No public school principal can withhold KCPE or KCSE certificates over fee arrears (Section 35 Basic Education Act).",
        "Basic education (Primary & Junior Secondary) is free and compulsory in Kenya.",
        "Apply for Higher Education Funding (HEF/HELB) via hef.co.ke before university admission deadlines.",
      ],
      constitutionalBasis: "Article 53(1)(b) — Right of every child to free and compulsory basic education.",
      governingLaws: [
        "Basic Education Act 2013",
        "Universities Act 2012",
        "Higher Education Loans Board (HELB) Act (Cap 213A)",
        "KNEC Act 2012",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "edu-risk-1",
          category: "legal",
          title: "Unlawful Retention of National Examination Certificates",
          description: "School heads refusing to release original KNEC certificates due to pending fee balances.",
          severity: "high",
          statutoryGrounding: "Basic Education Act 2013 Section 35(1) & KNEC Act Section 40",
          preventiveMitigation: "Issue written demand letter citing Section 35 and escalate to Sub-County Director of Education (SCDE).",
        },
      ],
      administrativeRisks: [
        {
          riskId: "edu-risk-2",
          category: "administrative",
          title: "Unapproved School Extra Fees & PTA Levies",
          description: "School boards introducing unauthorized fees above Ministry of Education gazetted caps.",
          severity: "medium",
          statutoryGrounding: "Basic Education Act 2013 Section 29 & MoE Circulars",
          preventiveMitigation: "Demand Ministry of Education official fee structure approval circular from Principal.",
        },
      ],
      financialRisks: [
        {
          riskId: "edu-risk-3",
          category: "financial",
          title: "HELB Loan Penalties & Clearance Default",
          description: "Accumulated KES 5,000 monthly penalties for late repayment of university student loans.",
          severity: "medium",
          statutoryGrounding: "HELB Act Section 15",
          preventiveMitigation: "Apply for HELB compliance certificate or minimum monthly repayment schedule post-graduation.",
        },
      ],
      fraudRisks: [
        {
          riskId: "edu-risk-4",
          category: "fraud",
          title: "Unaccredited Universities & Illegal Degree Institutions",
          description: "Enrolling in tertiary colleges operating without Commission for University Education (CUE) accreditation.",
          severity: "critical",
          statutoryGrounding: "Universities Act 2012 Section 28",
          preventiveMitigation: "Verify course accreditation on CUE portal (cue.or.ke) or TVETA registry.",
        },
      ],
      complianceRisks: [
        {
          riskId: "edu-risk-5",
          category: "compliance",
          title: "Failure to Register Student on NEMIS / KUCCPS",
          description: "Students excluded from capitation funds due to missing National Education Management Information System (NEMIS) numbers.",
          severity: "high",
          statutoryGrounding: "Ministry of Education NEMIS Guidelines 2018",
          preventiveMitigation: "Verify student NEMIS UPI number on admission confirmation slip.",
        },
      ],
      commonMistakes: [
        "Paying cash to individual school bursars without official Ministry receipt.",
        "Missing HEF higher education funding application window deadlines.",
        "Leaving secondary school without obtaining stamped clearance certificate.",
      ],
      overlookedRights: [
        "Right of every child to protection from corporal punishment under Article 29(f) and Education Act Section 36.",
        "Right to non-discrimination in school admission regardless of religious attire (e.g., hijab) under Article 27.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "edu-check-1",
        title: "School Admission & Certificate Clearance Checklist",
        purpose: "Ensures compliance with basic education rights and certificate release regulations.",
        requiredDocuments: [
          "Birth Certificate of Student",
          "KNEC Result Slip / Certificate",
          "NEMIS Unique Personal Identifier (UPI)",
          "Parent / Guardian National ID",
        ],
        eligibilityCriteria: ["School age eligibility", "Completion of prerequisite grade"],
        feesAndCharges: [
          { item: "Public Secondary Tuition", amount: "Subsidized (Free Day Sec / MoE Cap)", statutoryRef: "MoE Gazetted Guidelines" },
        ],
        approvalsAndStamps: ["Ministry Placement Letter", "School Admission Stamp"],
        timelines: "Certificate Release: Immediate upon presentation of result slip.",
        responsibleInstitutions: ["Ministry of Education", "KNEC", "Commission on Administrative Justice (CAJ)"],
        preparationSteps: [
          { stepNumber: 1, action: "Confirm placement via KUCCPS or County Education Desk", tip: "Verify gazetted fee limits." },
          { stepNumber: 2, action: "Request written clearance upon completion of secondary school", tip: "Reference Section 35 if certificate is held." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "edu-warn-1",
        triggerCondition: "University placement announced by KUCCPS.",
        alertType: "deadline",
        warningMessage: "Apply for HEF (Higher Education Funding) student loan & scholarship on hef.co.ke immediately to prevent band misclassification.",
        recommendedAction: "Complete HEF means testing application with parent ID and KRA PIN.",
        consequenceOfDelay: "Self-sponsorship fee payment requirement.",
        timeframeWindow: "Within 30 days of placement",
      },
    ],
  },

  family: {
    domainKey: "family",
    title: "Family, Marriage & Succession",
    description: "Civil/Customary Marriage Act 2014, birth registration, child maintenance (Children Act 2022), and Succession Act inheritance.",
    iconName: "Users",
    beforeYouBegin: {
      essentialRules: [
        "Register all customary or civil marriages under Marriage Act 2014 via eCitizen BRS to obtain legal certificate.",
        "Register birth of child within 6 months to obtain official Birth Certificate.",
        "Draw up a valid written Will (Attested by 2 witnesses) to prevent succession disputes.",
      ],
      constitutionalBasis: "Article 45 — Family as natural unit of society & Article 53 — Rights of children to parental care.",
      governingLaws: [
        "Marriage Act 2014",
        "Children Act 2022",
        "Law of Succession Act (Cap 160)",
        "Matrimonial Property Act 2013",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "fam-risk-1",
          category: "legal",
          title: "Intermeddling with Deceased Person's Estate",
          description: "Selling or taking possession of property belonging to a deceased person before Grant of Probate or Letters of Administration.",
          severity: "critical",
          statutoryGrounding: "Law of Succession Act (Cap 160) Section 45",
          preventiveMitigation: "File Petition for Letters of Administration intestate in Magistrate Court or High Court before touching assets.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "fam-risk-2",
          category: "administrative",
          title: "Unregistered Customary Marriages",
          description: "Failing to register customary marriage within 3 months with Registrar of Marriages.",
          severity: "medium",
          statutoryGrounding: "Marriage Act 2014 Section 55 & Marriage Rules",
          preventiveMitigation: "Apply for Customary Marriage Registration on eCitizen with chief's letter.",
        },
      ],
      financialRisks: [
        {
          riskId: "fam-risk-3",
          category: "financial",
          title: "Child Maintenance Default & Parental Responsibility Orders",
          description: "Failing to provide equal parental responsibility leading to Children Court maintenance orders.",
          severity: "high",
          statutoryGrounding: "Children Act 2022 Section 31 & Section 91",
          preventiveMitigation: "Enter into a registered Parental Responsibility Agreement (PRA) filed at Children's Court.",
        },
      ],
      fraudRisks: [
        {
          riskId: "fam-risk-4",
          category: "fraud",
          title: "Fraudulent Succession Affidavits & Omission of Heirs",
          description: "Dishonest family members excluding surviving widows or children from Chief's Introduction Letter.",
          severity: "critical",
          statutoryGrounding: "Law of Succession Act Section 52 & Penal Code Section 347",
          preventiveMitigation: "Verify Chief's affidavit details and lodge Caveat (Form 108) at High Court Succession Registry.",
        },
      ],
      complianceRisks: [
        {
          riskId: "fam-risk-5",
          category: "compliance",
          title: "Invalid Oral Wills Without Prerequisite Witnesses",
          description: "Oral wills made when testator dies more than 3 months later or without 2 independent witnesses.",
          severity: "high",
          statutoryGrounding: "Law of Succession Act (Cap 160) Section 9 & 10",
          preventiveMitigation: "Execute a written Will signed by testator in presence of 2 independent witnesses who are not beneficiaries.",
        },
      ],
      commonMistakes: [
        "Assuming customary marriage is automatically registered without eCitizen certificate.",
        "Disposing of family property registered solely under one spouse without checking Matrimonial Property Act rights.",
        "Delaying birth certificate application past 6 months.",
      ],
      overlookedRights: [
        "Equal parental responsibility of both parents regardless of marital status under Children Act 2022.",
        "Right of surviving spouse to life interest in matrimonial home under Succession Act.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "fam-check-1",
        title: "Marriage Registration & Succession Readiness Checklist",
        purpose: "Protects family assets and legal rights of spouses and children.",
        requiredDocuments: [
          "National ID Cards of Both Spouses",
          "Passport Photos",
          "Affidavit of Marriage / Chief's Letter (Customary)",
          "Birth Certificates of Children",
        ],
        eligibilityCriteria: ["Minimum age 18 years", "Consent of both parties"],
        feesAndCharges: [
          { item: "Notice of Marriage Fee", amount: "KES 600", statutoryRef: "Marriage Tariff" },
          { item: "Civil Marriage Certificate Fee", amount: "KES 3,300", statutoryRef: "Marriage Tariff" },
        ],
        approvalsAndStamps: ["Registrar of Marriages Stamp", "Chief's Recommendation Letter"],
        timelines: "Notice Window: 21 days. Customary Registration: 14 days.",
        responsibleInstitutions: ["Registrar of Marriages (eCitizen BRS)", "Children's Court", "High Court Family Division"],
        preparationSteps: [
          { stepNumber: 1, action: "Submit Marriage Notice on eCitizen 21 days prior", tip: "Ensure no existing subsistence marriage exists." },
          { stepNumber: 2, action: "Draft written Will with advocate", tip: "Specify clear executors and independent witnesses." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "fam-warn-1",
        triggerCondition: "Death of a family property owner.",
        alertType: "prerequisite",
        warningMessage: "Do NOT attempt to sell, distribute, or transfer any land or vehicles before obtaining a Grant of Representation from Court.",
        recommendedAction: "Obtain Chief's Letter listing all beneficiaries and file Petition for Letters of Administration.",
        consequenceOfDelay: "Criminal charge of intermeddling under Succession Act Section 45.",
        timeframeWindow: "Within 6 months of death",
      },
    ],
  },

  travel: {
    domainKey: "travel",
    title: "Travel & Immigration Compliance",
    description: "Passport processing via eCitizen Directorate of Immigration, ETA clearances, and border cross-border regulations.",
    iconName: "Plane",
    beforeYouBegin: {
      essentialRules: [
        "Apply for Passport renewal at least 6 months before expiry date.",
        "Ensure foreign visitors obtain Electronic Travel Authorization (eTA) via etakenya.go.ke.",
        "Minors traveling outside Kenya require written notarized consent from both parents.",
      ],
      constitutionalBasis: "Article 39 — Right to freedom of movement and right to leave Kenya.",
      governingLaws: [
        "Kenya Citizenship and Immigration Act 2011",
        "Immigration Regulations 2012",
        "East African Community Customs Management Act",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "trv-risk-1",
          category: "legal",
          title: "Traveling on Passport with Less Than 6 Months Validity",
          description: "Airline boarding refusal due to passport validity falling under the 6-month international rule.",
          severity: "high",
          statutoryGrounding: "ICAO Annex 9 & Immigration Regulations 2012",
          preventiveMitigation: "Renew passport 6 to 9 months before expiration.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "trv-risk-2",
          category: "administrative",
          title: "Passport Application Biometric Tracking Delays",
          description: "Missing appointment schedules at Nyayo House or regional passport centers.",
          severity: "medium",
          statutoryGrounding: "Immigration Service Charter",
          preventiveMitigation: "Book eCitizen biometric capture appointment immediately after paying fee.",
        },
      ],
      financialRisks: [
        {
          riskId: "trv-risk-3",
          category: "financial",
          title: "Unapproved Immigration Broker Charges",
          description: "Paying middlemen KES 20,000+ for 'fast-track' passport processing.",
          severity: "high",
          statutoryGrounding: "Public Officer Ethics Act 2003",
          preventiveMitigation: "Pay official government fees exclusively through eCitizen till.",
        },
      ],
      fraudRisks: [
        {
          riskId: "trv-risk-4",
          category: "fraud",
          title: "Fake Visa & Work Permit Agencies",
          description: "Fraudulent recruitment agents selling fake Schengen/Gulf work visas.",
          severity: "critical",
          statutoryGrounding: "Penal Code Section 313 & Immigration Act Section 53",
          preventiveMitigation: "Cross-check visa authenticity with respective embassy consular section.",
        },
      ],
      complianceRisks: [
        {
          riskId: "trv-risk-5",
          category: "compliance",
          title: "Child Abduction / Missing Parental Consent for Minors",
          description: "Border police stopping minor traveling with one parent without written consent of second parent.",
          severity: "high",
          statutoryGrounding: "Children Act 2022 Section 105",
          preventiveMitigation: "Carry notarized parental consent letter and birth certificate copy for minor.",
        },
      ],
      commonMistakes: [
        "Booking non-refundable flight tickets before passport delivery.",
        "Failing to report lost passport to police for OB slip immediately.",
      ],
      overlookedRights: [
        "Right of every citizen to be issued a Kenyan passport under Article 39(3).",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "trv-check-1",
        title: "Passport Application & Travel Document Readiness Checklist",
        purpose: "Ensures complete statutory compliance for international travel.",
        requiredDocuments: [
          "Original National ID Card",
          "Birth Certificate Copy & Original",
          "Recommender National ID Copy",
          "Previous Passport (for renewal)",
          "Police OB Slip (if lost passport)",
        ],
        eligibilityCriteria: ["Kenyan Citizenship"],
        feesAndCharges: [
          { item: "Ordinary Passport (34 Pages)", amount: "KES 7,550", statutoryRef: "Immigration Gazette Tariff" },
          { item: "Ordinary Passport (50 Pages)", amount: "KES 9,550", statutoryRef: "Immigration Gazette Tariff" },
        ],
        approvalsAndStamps: ["Directorate of Immigration Approval", "Biometric Verification"],
        timelines: "Processing: 14 to 21 working days.",
        responsibleInstitutions: ["Directorate of Immigration Services", "National Police Service (OB)"],
        preparationSteps: [
          { stepNumber: 1, action: "Complete application on eCitizen Immigration Portal", tip: "Ensure recommender is not a close relative." },
          { stepNumber: 2, action: "Book biometric capture date", tip: "Carry printed eCitizen invoice and 3 prescribed photos." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "trv-warn-1",
        triggerCondition: "Passport expiration date within 6 months.",
        alertType: "expiry",
        warningMessage: "Your passport expires in under 6 months. Airlines will reject international departure.",
        recommendedAction: "Apply for eCitizen passport renewal immediately.",
        consequenceOfDelay: "Flight cancellation and boarding denial.",
        timeframeWindow: "6 months prior to expiry",
      },
    ],
  },

  finance: {
    domainKey: "finance",
    title: "Finance, Banking & Digital Loans",
    description: "Digital Credit Providers (DCP) regulation under CBK Act, CRB credit rating rights, SACCO societies, and interest rate caps.",
    iconName: "CreditCard",
    beforeYouBegin: {
      essentialRules: [
        "Verify that digital loan apps are licensed by Central Bank of Kenya (CBK DCP License).",
        "Read Annual Percentage Rate (APR) and total cost of credit before accepting mobile loans.",
        "You are entitled to one free Credit Reference Bureau (CRB) credit report per year.",
      ],
      constitutionalBasis: "Article 46 — Consumer protection rights to full information and fair trade practices.",
      governingLaws: [
        "Central Bank of Kenya (Digital Credit Providers) Regulations 2022",
        "Consumer Protection Act 2012",
        "Banking Act (Cap 488)",
        "Sacco Societies Act 2008",
        "Data Protection Act 2019",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "fin-risk-1",
          category: "legal",
          title: "Harassment & Debt Shaming by Unlicensed Loan Apps",
          description: "Digital lenders accessing phone contacts to send abusive debt shaming messages.",
          severity: "high",
          statutoryGrounding: "CBK DCP Regulations 2022 Reg 21 & Data Protection Act 2019 Section 41",
          preventiveMitigation: "File immediate complaint with ODPC and CBK; unlicensed lenders face immediate regulatory revocation.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "fin-risk-2",
          category: "administrative",
          title: "Wrongful Negative CRB Listing",
          description: "Lenders submitting false default data to Metropol/TransUnion/Creditinfo CRBs.",
          severity: "medium",
          statutoryGrounding: "CBK Credit Reference Bureau Regulations 2020",
          preventiveMitigation: "Issue Notice of Dispute to CRB within 30 days; CRB must flag record within 5 days.",
        },
      ],
      financialRisks: [
        {
          riskId: "fin-risk-3",
          category: "financial",
          title: "Exorbitant Rollover & Hidden Processing Fees",
          description: "Mobile loans charging hidden daily rollover fees exceeding CBK statutory limits.",
          severity: "high",
          statutoryGrounding: "Consumer Protection Act 2012 Section 12",
          preventiveMitigation: "Demand Key Facts Statement showing total APR percentage before clicking accept.",
        },
      ],
      fraudRisks: [
        {
          riskId: "fin-risk-4",
          category: "fraud",
          title: "Pyramid Schemes & Fake WhatsApp Investment Apps",
          description: "Unregulated investment platforms promising 30%+ monthly guaranteed returns.",
          severity: "critical",
          statutoryGrounding: "Capital Markets Act (Cap 485A) & Penal Code Section 313",
          preventiveMitigation: "Check license on Capital Markets Authority (CMA) portal (cma.or.ke).",
        },
      ],
      complianceRisks: [
        {
          riskId: "fin-risk-5",
          category: "compliance",
          title: "Unenforceable Loan Guarantees for SACCO Members",
          description: "Signing SACCO guarantor forms without knowing borrower's total outstanding debt exposure.",
          severity: "high",
          statutoryGrounding: "Law of Contract Act Section 3 & Sacco Societies Regulations",
          preventiveMitigation: "Demand written SACCO statement of borrower's existing loan balance before signing as guarantor.",
        },
      ],
      commonMistakes: [
        "Granting mobile apps permission to access contacts and SMS messages.",
        "Guaranteeing SACCO loans for casual acquaintances.",
        "Ignoring CRB clearance after settling disputed debts.",
      ],
      overlookedRights: [
        "Right to 1 free CRB report per year under CBK CRB Regulations.",
        "Right to written statement of loan account balances within 7 days of request.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "fin-check-1",
        title: "Digital Credit & CRB Clearance Verification Checklist",
        purpose: "Protects credit rating and prevents illegal financial harassment.",
        requiredDocuments: [
          "National ID Number",
          "KRA PIN",
          "Mobile Phone Number (Registered to ID)",
          "CRB Credit Report",
        ],
        eligibilityCriteria: ["Legal age (18+)", "Active SIM card registration"],
        feesAndCharges: [
          { item: "Annual CRB Self-Report", amount: "Free (KES 0) once per year", statutoryRef: "CBK CRB Regs 2020" },
          { item: "CRB Clearance Certificate", amount: "KES 500", statutoryRef: "CRB Tariff" },
        ],
        approvalsAndStamps: ["CBK Digital Credit Provider License Number"],
        timelines: "CRB Dispute Investigation: 14 days max.",
        responsibleInstitutions: ["Central Bank of Kenya (CBK)", "Office of the Data Protection Commissioner (ODPC)", "Metropol / TransUnion"],
        preparationSteps: [
          { stepNumber: 1, action: "Check CBK licensed DCP list on centralbank.go.ke", tip: "Never borrow from unlicensed APK downloads." },
          { stepNumber: 2, action: "Request free credit report from CRB via USSD code", tip: "Verify all listed default status entries." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "fin-warn-1",
        triggerCondition: "Loan default exceeds 90 days.",
        alertType: "deadline",
        warningMessage: "Lender will issue 30-day pre-listing notice before submitting default data to CRB.",
        recommendedAction: "Engage lender for restructured repayment plan or lodge dispute if charges are predatory.",
        consequenceOfDelay: "Negative CRB listing for 5 years.",
        timeframeWindow: "30-day pre-listing notice window",
      },
    ],
  },

  property: {
    domainKey: "property",
    title: "Land & Real Estate Property Transactions",
    description: "Official Land Registry searches, Title Deed verification (ArdhiSasa), Land Transfer Duty, and Land Control Board (LCB) consents.",
    iconName: "MapPin",
    beforeYouBegin: {
      essentialRules: [
        "Conduct an official Land Search on ArdhiSasa or County Land Registry before paying any commitment fee.",
        "Obtain Land Control Board (LCB) consent for all agricultural land sales within 6 months of contract.",
        "Use an independent Advocate of the High Court of Kenya to handle conveyancing and escrow.",
      ],
      constitutionalBasis: "Article 40 — Protection of right to property & Article 60 — Principles of land policy.",
      governingLaws: [
        "Land Registration Act 2012",
        "Land Act 2012",
        "Land Control Act (Cap 302)",
        "Stamp Duty Act (Cap 480)",
        "Sectional Properties Act 2020",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "prp-risk-1",
          category: "legal",
          title: "Void Land Sale Contracts Due to Missing Land Control Board (LCB) Consent",
          description: "Purchasing agricultural land without LCB consent within 6 months rendering transaction void.",
          severity: "critical",
          statutoryGrounding: "Land Control Act (Cap 302) Section 6",
          preventiveMitigation: "Make LCB consent a mandatory condition precedent in agreement for sale.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "prp-risk-2",
          category: "administrative",
          title: "Unpaid Land Rates & Land Rent Encumbrances",
          description: "Buying land with accumulated municipal land rate arrears leading to transfer blockages.",
          severity: "high",
          statutoryGrounding: "Land Valuation for Rating Act & Rating Act",
          preventiveMitigation: "Demand valid Rates Clearance Certificate and Rent Clearance Certificate prior to completion.",
        },
      ],
      financialRisks: [
        {
          riskId: "prp-risk-3",
          category: "financial",
          title: "Underdeclaring Property Value for Stamp Duty Evasion",
          description: "Misrepresenting property purchase price on transfer document to reduce 4% stamp duty.",
          severity: "critical",
          statutoryGrounding: "Stamp Duty Act (Cap 480) Section 112 & Tax Procedures Act",
          preventiveMitigation: "Pay official Government Valuer assessment amount to avoid criminal fraud prosecution.",
        },
      ],
      fraudRisks: [
        {
          riskId: "prp-risk-4",
          category: "fraud",
          title: "Forged Green Cards & Double Allocation Title Deeds",
          description: "Scammers selling land using fake title deeds matched with cloned registry green cards.",
          severity: "critical",
          statutoryGrounding: "Penal Code Section 347 & Land Registration Act Section 80",
          preventiveMitigation: "Perform digital ArdhiSasa search and physically inspect ground boundaries with surveyor.",
        },
      ],
      complianceRisks: [
        {
          riskId: "prp-risk-5",
          category: "compliance",
          title: "Buying Sectional Property Without Sub-Title Conversion",
          description: "Purchasing apartments registered under old long-term leases without Sectional Title conversion.",
          severity: "high",
          statutoryGrounding: "Sectional Properties Act 2020",
          preventiveMitigation: "Confirm developer has converted master title into individual Sectional Title Deeds.",
        },
      ],
      commonMistakes: [
        "Paying cash deposits directly to seller instead of advocate's professional escrow account.",
        "Failing to conduct a physical beacon boundary verification survey.",
        "Buying land along riparian reserves or road reserves.",
      ],
      overlookedRights: [
        "Spousal consent requirement under Matrimonial Property Act Section 12 before selling matrimonial land.",
        "Right to compensation in case of compulsory acquisition by government under Article 40(3).",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "prp-check-1",
        title: "Land Search & Purchase Due Diligence Checklist",
        purpose: "Guarantees secure land conveyancing and prevents fraudulent land loss.",
        requiredDocuments: [
          "Copy of Title Deed / Lease",
          "Official ArdhiSasa Land Search Certificate",
          "KRA PIN of Buyer & Seller",
          "Spousal Consent Affidavit",
          "Land Control Board (LCB) Consent Form",
          "Rates & Rent Clearance Certificates",
        ],
        eligibilityCriteria: ["Capacity to contract", "Legal age 18+"],
        feesAndCharges: [
          { item: "Official Land Search", amount: "KES 500", statutoryRef: "ArdhiSasa Tariff" },
          { item: "Stamp Duty (Urban)", amount: "4% of Market Value", statutoryRef: "Stamp Duty Act" },
          { item: "Stamp Duty (Rural)", amount: "2% of Market Value", statutoryRef: "Stamp Duty Act" },
          { item: "LCB Consent Application Fee", amount: "KES 1,000", statutoryRef: "Cap 302 Tariff" },
        ],
        approvalsAndStamps: ["Land Control Board Stamp", "Government Valuer Assessment Stamp", "Registrar of Titles Transfer Stamp"],
        timelines: "Search: 24-48 hours. Conveyancing completion: 30 to 90 days.",
        responsibleInstitutions: ["Ministry of Lands (ArdhiSasa)", "County Land Control Board", "Kenya Revenue Authority"],
        preparationSteps: [
          { stepNumber: 1, action: "Run official digital search on ArdhiSasa portal", tip: "Confirm registered owner matches seller ID exactly." },
          { stepNumber: 2, action: "Hire licensed surveyor to verify beacons", tip: "Ensure land does not encroach public road/riparian reserve." },
          { stepNumber: 3, action: "Obtain Land Control Board Consent & Spousal Consent", tip: "Must be obtained before signing final transfer." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "prp-warn-1",
        triggerCondition: "Agreement for Sale signed for agricultural land.",
        alertType: "deadline",
        warningMessage: "Land Control Board (LCB) consent MUST be obtained within 6 months of contract date.",
        recommendedAction: "Schedule LCB hearing date at Sub-County headquarters immediately.",
        consequenceOfDelay: "Contract becomes 100% void by law under Cap 302 Section 6.",
        timeframeWindow: "6 months from agreement date",
      },
    ],
  },

  agriculture: {
    domainKey: "agriculture",
    title: "Agriculture, Cooperatives & Produce Contracts",
    description: "Crops Act compliance, KEPHIS seed verification, Co-operative Societies Act governance, and contract farming safeguards.",
    iconName: "Wheat",
    beforeYouBegin: {
      essentialRules: [
        "Verify certified seeds and agrochemicals via KEPHIS / PCPB scratch-card code authentication.",
        "Ensure contract farming agreements comply with AFA (Agriculture and Food Authority) gazetted regulations.",
        "Check Co-operative Society audit returns before depositing capital or produce.",
      ],
      constitutionalBasis: "Article 43(1)(c) — Freedom from hunger and right to adequate food.",
      governingLaws: [
        "Crops Act 2013",
        "Agriculture and Food Authority (AFA) Act 2013",
        "Co-operative Societies Act (Cap 490)",
        "Seeds and Plant Varieties Act (Cap 326)",
        "Pest Control Products Act (Cap 346)",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "agr-risk-1",
          category: "legal",
          title: "Predatory Contract Farming Off-Take Terms",
          description: "Outgrower contracts allowing buyers to arbitrarily reject produce quality upon delivery without independent grading.",
          severity: "high",
          statutoryGrounding: "Crops Act 2013 Section 16 & AFA Regulations",
          preventiveMitigation: "Include mandatory AFA independent arbitrator clause in all produce off-take contracts.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "agr-risk-2",
          category: "administrative",
          title: "Delayed Co-operative Produce Payouts",
          description: "Coffee/Tea/Dairy co-ops withholding farmer payouts past statutory 30-day post-auction windows.",
          severity: "medium",
          statutoryGrounding: "Co-operative Societies Act (Cap 490) Section 48",
          preventiveMitigation: "Escalate delayed payments to Ethics Commission for Co-operative Societies (ECCOS) & County Co-op Officer.",
        },
      ],
      financialRisks: [
        {
          riskId: "agr-risk-3",
          category: "financial",
          title: "Unvetted Farm Land Leases",
          description: "Leasing agricultural acreage without checking soil rights, water extraction permits, or landlord mortgage burdens.",
          severity: "medium",
          statutoryGrounding: "Water Act 2016 & Land Act 2012",
          preventiveMitigation: "Verify landlord title deed and Water Resources Authority (WRA) extraction permit.",
        },
      ],
      fraudRisks: [
        {
          riskId: "agr-risk-4",
          category: "fraud",
          title: "Counterfeit Seeds & Fake Agrochemicals",
          description: "Unscrupulous agro-dealers selling uncertified seeds causing total crop failure.",
          severity: "critical",
          statutoryGrounding: "Seeds and Plant Varieties Act Section 18",
          preventiveMitigation: "Scratch KEPHIS sticker code on seed packet and SMS 1393 to verify genuine seed certification.",
        },
      ],
      complianceRisks: [
        {
          riskId: "agr-risk-5",
          category: "compliance",
          title: "Export Produce Rejection Due to Chemical Residue (MRL)",
          description: "Exporting horticultural produce exceeding EU/International Maximum Residue Limits.",
          severity: "high",
          statutoryGrounding: "Pest Control Products Act & KEPHIS Export Regulations",
          preventiveMitigation: "Adhere to pre-harvest interval (PHI) periods certified by KEPHIS inspectors.",
        },
      ],
      commonMistakes: [
        "Buying uncertified seeds from informal open-air markets.",
        "Delivering produce to middleman buyers without signed weighbridge tickets.",
      ],
      overlookedRights: [
        "Right of co-op members to inspect audited annual financial books under Co-operative Societies Act Section 25.",
        "Right to fair produce weighing standards enforced by Weights and Measures Department.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "agr-check-1",
        title: "Agribusiness & Farm Lease Compliance Checklist",
        purpose: "Ensures agricultural inputs, leases, and off-take contracts are legally sound.",
        requiredDocuments: [
          "Farm Lease Contract",
          "KEPHIS Seed Verification Code",
          "Water Resources Authority (WRA) Permit (for irrigation)",
          "AFA Produce Off-Take Agreement",
        ],
        eligibilityCriteria: ["Registered farmer / Agribusiness entity"],
        feesAndCharges: [
          { item: "KEPHIS SMS Verification", amount: "Free (KES 0)", statutoryRef: "KEPHIS Service Charter" },
          { item: "WRA Water Permit", amount: "Varies by volume", statutoryRef: "Water Act Tariff" },
        ],
        approvalsAndStamps: ["KEPHIS Certification Seal", "AFA Registration Stamp"],
        timelines: "Seed SMS Verification: Immediate.",
        responsibleInstitutions: ["Agriculture and Food Authority (AFA)", "KEPHIS", "County Co-operative Office"],
        preparationSteps: [
          { stepNumber: 1, action: "SMS KEPHIS code on seed bag to 1393", tip: "Verify instant response confirms certified variety." },
          { stepNumber: 2, action: "Review off-take agreement pricing formula", tip: "Ensure price floor is guaranteed." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "agr-warn-1",
        triggerCondition: "Co-operative society fails to hold Annual General Meeting (AGM) for 15 months.",
        alertType: "compliance",
        warningMessage: "Co-operative is in breach of statutory AGM rules under Cap 490 Section 27.",
        recommendedAction: "Petition County Director of Co-operatives to order inquiry and direct special AGM.",
        consequenceOfDelay: "Risk of unmonitored financial misappropriation.",
        timeframeWindow: "15 months post-previous AGM",
      },
    ],
  },

  digital_services: {
    domainKey: "digital_services",
    title: "Digital Services, Privacy & Data Protection",
    description: "Data Protection Act 2019 rights, ODPC personal data breach complaints, eCitizen account safety, and cybercrime laws.",
    iconName: "Lock",
    beforeYouBegin: {
      essentialRules: [
        "You have the statutory right to object to commercial direct marketing messages under Data Protection Act.",
        "Never share eCitizen, KRA, or Bank OTP (One-Time Passwords) with callers.",
        "Lodge personal data breaches with Office of the Data Protection Commissioner (ODPC) within 30 days.",
      ],
      constitutionalBasis: "Article 31(c) & (d) — Right to privacy, including not having information relating to family or private affairs unnecessarily required or revealed.",
      governingLaws: [
        "Data Protection Act 2019",
        "Computer Misuse and Cybercrimes Act 2018",
        "Kenya Information and Communications Act (KICA) 1998",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "dig-risk-1",
          category: "legal",
          title: "Unlawful Processing of Sensitive Personal Data Without Consent",
          description: "Companies sharing your national ID, phone numbers, or health records with third-party advertisers.",
          severity: "high",
          statutoryGrounding: "Data Protection Act 2019 Section 25 & 30",
          preventiveMitigation: "File formal complaint with ODPC (odpc.go.ke); ODPC can issue administrative penalties up to KES 5 Million.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "dig-risk-2",
          category: "administrative",
          title: "eCitizen Account Takeover via Outdated Phone Numbers",
          description: "Losing access to government services because eCitizen is tied to an inactive SIM card.",
          severity: "high",
          statutoryGrounding: "eCitizen Identity Guidelines & SIM Registration Regulations",
          preventiveMitigation: "Update eCitizen profile phone number immediately upon changing mobile SIM.",
        },
      ],
      financialRisks: [
        {
          riskId: "dig-risk-3",
          category: "financial",
          title: "SIM Swap Financial Fraud",
          description: "Fraudsters executing unauthorized SIM swaps at telecom shops to drain mobile money accounts.",
          severity: "critical",
          statutoryGrounding: "Computer Misuse and Cybercrimes Act 2018 Section 14",
          preventiveMitigation: "Set SIM card PIN lock on your mobile device and enable Safaricom SIM swap self-lock (*100*100#).",
        },
      ],
      fraudRisks: [
        {
          riskId: "dig-risk-4",
          category: "fraud",
          title: "Phishing Links & Impersonation of Public Officials",
          description: "SMS messages claiming your eCitizen / KRA / Bank account is locked requiring password reset link.",
          severity: "critical",
          statutoryGrounding: "Computer Misuse and Cybercrimes Act Section 28",
          preventiveMitigation: "Never click external links; log in directly to official .go.ke portals.",
        },
      ],
      complianceRisks: [
        {
          riskId: "dig-risk-5",
          category: "compliance",
          title: "Operating Digital Platform Without ODPC Data Controller Registration",
          description: "Businesses collecting customer data without registering as Data Controller with ODPC.",
          severity: "high",
          statutoryGrounding: "Data Protection (Registration of Data Controllers and Processors) Regulations 2021",
          preventiveMitigation: "Register entity on ODPC online portal if collecting user personal data in Kenya.",
        },
      ],
      commonMistakes: [
        "Reusing the same simple password across eCitizen, KRA, and personal email.",
        "Ignoring spam promotional SMS messages instead of opting out via *456*9*5#.",
      ],
      overlookedRights: [
        "Right to demand deletion ('Right to be Forgotten') of personal data under Data Protection Act Section 40.",
        "Right to obtain a copy of all personal data held by a company free of charge.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "dig-check-1",
        title: "Digital Privacy & Cyber Safety Safeguards Checklist",
        purpose: "Secures personal digital identity and protects statutory privacy rights.",
        requiredDocuments: [
          "National ID Card",
          "Registered Mobile SIM Card",
          "eCitizen Portal Profile",
        ],
        eligibilityCriteria: ["Kenyan digital service users"],
        feesAndCharges: [
          { item: "ODPC Data Breach Complaint Filing", amount: "Free (KES 0)", statutoryRef: "ODPC Tariff" },
        ],
        approvalsAndStamps: ["ODPC Data Controller Certificate (for businesses)"],
        timelines: "ODPC Complaint Resolution: 90 days max.",
        responsibleInstitutions: ["Office of the Data Protection Commissioner (ODPC)", "Communications Authority of Kenya (CA)", "National Computer and Cybercrimes Coordination Committee (NC4)"],
        preparationSteps: [
          { stepNumber: 1, action: "Activate Safaricom SIM Swap Protection (*100*100#)", tip: "Prevents unauthorized SIM swaps without visiting shop." },
          { stepNumber: 2, action: "Enable Two-Factor Authentication (2FA) on eCitizen", tip: "Protects land, business, and passport records." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "dig-warn-1",
        triggerCondition: "Personal data breach or unauthorized login notification received.",
        alertType: "prerequisite",
        warningMessage: "Report data breach to ODPC within 72 hours under Data Protection Act Section 43.",
        recommendedAction: "Change account passwords and lodge complaint at odpc.go.ke.",
        consequenceOfDelay: "Loss of administrative remedy and compromised financial credentials.",
        timeframeWindow: "Within 72 hours of breach",
      },
    ],
  },

  public_services: {
    domainKey: "public_services",
    title: "Public Services, Identity & Administrative Justice",
    description: "National ID (Maisha Namba), Certificate of Good Conduct (DCI Clearance), Huduma Centre services, and CAJ Ombudsman complaints.",
    iconName: "Shield",
    beforeYouBegin: {
      essentialRules: [
        "Apply for National ID within 3 months of reaching 18 years of age.",
        "All public services are bound by Fair Administrative Action Act 2015 to be prompt, efficient, and reasonable.",
        "Lodge complaints against public official delays/corruption with CAJ Ombudsman (0800 221349) or EACC.",
      ],
      constitutionalBasis: "Article 47 — Right to fair administrative action that is expeditious, efficient, lawful, reasonable and procedurally fair.",
      governingLaws: [
        "Registration of Persons Act (Cap 107)",
        "Fair Administrative Action Act 2015",
        "Commission on Administrative Justice Act 2011",
        "Anti-Corruption and Economic Crimes Act 2003",
      ],
    },
    riskIntelligence: {
      legalRisks: [
        {
          riskId: "pub-risk-1",
          category: "legal",
          title: "Unreasonable Delay or Refusal of Identity Card (Maisha Namba)",
          description: "Registration officers refusing to issue ID cards to eligible youth without written legal justification.",
          severity: "high",
          statutoryGrounding: "Registration of Persons Act (Cap 107) Section 6 & Fair Administrative Action Act 2015 Section 4",
          preventiveMitigation: "Demand written reasons for refusal under Section 4 of Fair Administrative Action Act and escalate to CAJ Ombudsman.",
        },
      ],
      administrativeRisks: [
        {
          riskId: "pub-risk-2",
          category: "administrative",
          title: "Mismatched Names on National ID and Birth Certificate",
          description: "Name spelling variations across Birth Certificate, ID, and KCSE slip creating service blocks.",
          severity: "medium",
          statutoryGrounding: "Registration of Persons Regulations & Registration of Births and Deaths Act",
          preventiveMitigation: "Execute a Deed Poll and Gazette Notice for official name alignment prior to university/job entry.",
        },
      ],
      financialRisks: [
        {
          riskId: "pub-risk-3",
          category: "financial",
          title: "Extortionate Bribery Solicitations for Routine Clearances",
          description: "Public officers demanding cash bribes to release Good Conduct certificates or birth certificates.",
          severity: "critical",
          statutoryGrounding: "Anti-Corruption and Economic Crimes Act 2003 Section 24",
          preventiveMitigation: "Report bribery solicitations to EACC Hotline (0722 207767 / 020 2717318) or CAJ Ombudsman.",
        },
      ],
      fraudRisks: [
        {
          riskId: "pub-risk-4",
          category: "fraud",
          title: "Fake Police Clearance Certificates (Good Conduct)",
          description: "Cybercafe agents printing fake DCI Police Clearance Certificates.",
          severity: "high",
          statutoryGrounding: "Penal Code Section 347 (Forgery) & DCI Clearance Rules",
          preventiveMitigation: "Apply exclusively on eCitizen DCI portal and verify QR code scan on final certificate.",
        },
      ],
      complianceRisks: [
        {
          riskId: "pub-risk-5",
          category: "compliance",
          title: "Failure to Replace Lost ID Card (Penalties)",
          description: "Carrying obsolete or damaged ID cards during law enforcement checks.",
          severity: "medium",
          statutoryGrounding: "Registration of Persons Act Section 14",
          preventiveMitigation: "Apply for ID replacement on eCitizen Huduma desk upon loss.",
        },
      ],
      commonMistakes: [
        "Paying cash to individuals around Huduma Centres instead of eCitizen paybills.",
        "Failing to request written reasons when a public service is denied.",
      ],
      overlookedRights: [
        "Right to written reasons for any administrative decision affecting your rights under Fair Administrative Action Act Section 4.",
        "Right to assistance for persons with disabilities at all public service desks under Article 54.",
      ],
    },
    preventiveChecklists: [
      {
        checklistId: "pub-check-1",
        title: "National ID & Police Clearance (Good Conduct) Application Checklist",
        purpose: "Ensures seamless issuance of core national identity and vetting documents.",
        requiredDocuments: [
          "Original Birth Certificate & Copy",
          "Parents National ID Copies",
          "School Leaving Certificate Copy",
          "eCitizen DCI Application Invoice (for Police Clearance)",
        ],
        eligibilityCriteria: ["Kenyan Citizen", "18+ years for ID application"],
        feesAndCharges: [
          { item: "First Time National ID Fee", amount: "KES 300", statutoryRef: "Registration of Persons Tariff" },
          { item: "ID Replacement Fee", amount: "KES 1,000", statutoryRef: "Registration of Persons Tariff" },
          { item: "Police Clearance (Good Conduct)", amount: "KES 1,050", statutoryRef: "DCI Gazette Tariff" },
        ],
        approvalsAndStamps: ["NRB Fingerprint Registration Stamp", "DCI Clearance Certificate QR Code"],
        timelines: "National ID: 14 to 30 days. Police Clearance: 7 to 14 days.",
        responsibleInstitutions: ["National Registration Bureau (NRB)", "Directorate of Criminal Investigations (DCI)", "Huduma Kenya"],
        preparationSteps: [
          { stepNumber: 1, action: "Book appointment at local Huduma Centre or NRB desk", tip: "Ensure birth certificate names match parent ID names exactly." },
          { stepNumber: 2, action: "Apply for Police Clearance on eCitizen DCI desk", tip: "Schedule fingerprint capture date." },
        ],
      },
    ],
    earlyWarningIntelligence: [
      {
        alertId: "pub-warn-1",
        triggerCondition: "Public office delays service past statutory service charter deadline without explanation.",
        alertType: "compliance",
        warningMessage: "Under Fair Administrative Action Act Section 4, you can demand written reasons within 7 days.",
        recommendedAction: "Submit formal written request for written reasons to the head of institution and copy CAJ Ombudsman.",
        consequenceOfDelay: "Indefinite administrative delay.",
        timeframeWindow: "Within 7 days of delay",
      },
    ],
  },
};

/**
 * Utility functions for Phase 5 Preventive Guidance & Risk Intelligence
 */

export function getPreventiveGuidanceByDomain(domain: DomainCategory): DomainPreventiveGuidance | undefined {
  return PREVENTIVE_GUIDANCE_LIBRARY[domain];
}

export function getAllPreventiveDomains(): DomainPreventiveGuidance[] {
  return Object.values(PREVENTIVE_GUIDANCE_LIBRARY);
}

export function searchPreventiveGuidance(query: string): { domain: DomainPreventiveGuidance; matchingRisks: RiskItem[] }[] {
  const lower = query.toLowerCase().trim();
  const results: { domain: DomainPreventiveGuidance; matchingRisks: RiskItem[] }[] = [];

  for (const domain of Object.values(PREVENTIVE_GUIDANCE_LIBRARY)) {
    const allRisks = [
      ...domain.riskIntelligence.legalRisks,
      ...domain.riskIntelligence.administrativeRisks,
      ...domain.riskIntelligence.financialRisks,
      ...domain.riskIntelligence.fraudRisks,
      ...domain.riskIntelligence.complianceRisks,
    ];

    const matchingRisks = allRisks.filter(
      (r) =>
        r.title.toLowerCase().includes(lower) ||
        r.description.toLowerCase().includes(lower) ||
        r.statutoryGrounding.toLowerCase().includes(lower) ||
        r.preventiveMitigation.toLowerCase().includes(lower)
    );

    const matchesDomain =
      domain.title.toLowerCase().includes(lower) ||
      domain.description.toLowerCase().includes(lower) ||
      domain.beforeYouBegin.essentialRules.some((rule) => rule.toLowerCase().includes(lower)) ||
      domain.beforeYouBegin.constitutionalBasis.toLowerCase().includes(lower);

    if (matchesDomain || matchingRisks.length > 0) {
      results.push({
        domain,
        matchingRisks: matchingRisks.length > 0 ? matchingRisks : allRisks.slice(0, 3),
      });
    }
  }

  return results;
}
