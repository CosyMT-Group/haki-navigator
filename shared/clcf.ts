/**
 * Haki Navigator — Citizen Life Coverage Framework (CLCF) v1.0
 * 
 * Governed By:
 * - Frozen DAC v1.0 & Database Evolution Constitution
 * - Frozen PIC v1.0 & Platform Impact Rule (PIR)
 * - Platform Execution Rule (PER)
 * - FROZEN_EXECUTION_BASELINE (Sprint 1, 2, 3)
 */

export type LifeStage =
  | "Birth"
  | "Childhood"
  | "Education"
  | "Youth"
  | "Employment"
  | "Business"
  | "Family"
  | "Housing"
  | "Health"
  | "Justice"
  | "Agriculture"
  | "Finance"
  | "Travel"
  | "Retirement"
  | "Death"
  | "Estate Administration";

export interface LifeEvent {
  id: string;
  stage: LifeStage;
  title: string;
  slug: string;
  description: string;
  isMandatoryNationalService: boolean;
  governingAuthority: string;
  primaryLaw: string;
  prerequisiteEventIds: string[];
}

export type CoverageDimension =
  | "Taxonomy"
  | "Intent"
  | "PEL"
  | "Journey"
  | "UDRE"
  | "CKM"
  | "Maps"
  | "Documents"
  | "Institutions"
  | "Notifications"
  | "Analytics";

export interface DimensionScore {
  dimension: CoverageDimension;
  supported: boolean;
  qualityScore: number; // 0 to 100
  notes: string;
}

export interface LifeEventCoverage {
  eventId: string;
  eventTitle: string;
  stage: LifeStage;
  dimensionScores: Record<CoverageDimension, DimensionScore>;
  overallCoveragePercentage: number;
  status: "COMPLETE" | "PARTIAL" | "GAP";
  missingGaps: string[];
}

export interface DomainReadiness {
  stage: LifeStage;
  readinessPercentage: number;
  totalEventsCount: number;
  completeEventsCount: number;
  partialEventsCount: number;
  gapEventsCount: number;
  status: "Supported" | "Ready-For-Expansion" | "In-Progress";
  keyMissingCapabilities: string[];
}

/**
 * 16-Stage National Citizen Life Event Catalogue (Kenya)
 */
export const NATIONAL_LIFE_EVENT_CATALOGUE: LifeEvent[] = [
  // 1. Birth
  {
    id: "le-birth-01",
    stage: "Birth",
    title: "Birth Notification & Record",
    slug: "birth-notification",
    description: "Official hospital or assistant county commissioner notification of birth",
    isMandatoryNationalService: true,
    governingAuthority: "Civil Registration Services (CRS)",
    primaryLaw: "Births and Deaths Registration Act (Cap 149)",
    prerequisiteEventIds: [],
  },
  {
    id: "le-birth-02",
    stage: "Birth",
    title: "Birth Certificate Application",
    slug: "birth-certificate",
    description: "Official issuance of citizen birth certificate via eCitizen or CRS office",
    isMandatoryNationalService: true,
    governingAuthority: "Civil Registration Services (CRS)",
    primaryLaw: "Births and Deaths Registration Act (Cap 149)",
    prerequisiteEventIds: ["le-birth-01"],
  },
  {
    id: "le-birth-03",
    stage: "Birth",
    title: "Child Immunization & Child Clinic Enrolment",
    slug: "child-immunization",
    description: "KEPI national immunization schedule enrolment at public/private health facility",
    isMandatoryNationalService: true,
    governingAuthority: "Ministry of Health (MOH)",
    primaryLaw: "Health Act 2017",
    prerequisiteEventIds: ["le-birth-01"],
  },
  {
    id: "le-birth-04",
    stage: "Birth",
    title: "SHA / Taifa Care Newborn Registration",
    slug: "sha-newborn-registration",
    description: "Registering newborn under household Social Health Authority (SHA) coverage",
    isMandatoryNationalService: true,
    governingAuthority: "Social Health Authority (SHA)",
    primaryLaw: "Social Health Insurance Act 2023",
    prerequisiteEventIds: ["le-birth-02"],
  },

  // 2. Childhood
  {
    id: "le-childhood-01",
    stage: "Childhood",
    title: "Child Protection & Support Services",
    slug: "child-protection",
    description: "Reporting child rights violations, neglect, or emergency rescue (Helpline 116)",
    isMandatoryNationalService: true,
    governingAuthority: "Directorate of Children Services",
    primaryLaw: "Children Act 2022",
    prerequisiteEventIds: [],
  },

  // 3. Education
  {
    id: "le-edu-01",
    stage: "Education",
    title: "ECDE & Primary School Admission (CBC)",
    slug: "primary-school-admission",
    description: "Enrolling child into Early Childhood or Primary School under CBC NEMIS",
    isMandatoryNationalService: true,
    governingAuthority: "Ministry of Education",
    primaryLaw: "Basic Education Act 2013",
    prerequisiteEventIds: ["le-birth-02"],
  },
  {
    id: "le-edu-02",
    stage: "Education",
    title: "Junior & Senior Secondary Placement",
    slug: "secondary-school-placement",
    description: "NEMIS automated transition and placement to Junior/Senior Secondary School",
    isMandatoryNationalService: true,
    governingAuthority: "Ministry of Education / KNEC",
    primaryLaw: "Basic Education Act 2013",
    prerequisiteEventIds: ["le-edu-01"],
  },
  {
    id: "le-edu-03",
    stage: "Education",
    title: "KUCCPS University & TVET Placement",
    slug: "kuccps-placement",
    description: "Higher education degree and diploma course placement portal application",
    isMandatoryNationalService: false,
    governingAuthority: "KUCCPS",
    primaryLaw: "Universities Act 2012",
    prerequisiteEventIds: ["le-edu-02"],
  },
  {
    id: "le-edu-04",
    stage: "Education",
    title: "HELB Higher Education Financing & Loans",
    slug: "helb-loan-application",
    description: "Applying for government higher education loans, bursaries, and scholarships",
    isMandatoryNationalService: false,
    governingAuthority: "HELB / Higher Education Financing",
    primaryLaw: "Higher Education Loans Board Act",
    prerequisiteEventIds: ["le-edu-03"],
  },

  // 4. Youth & Identity
  {
    id: "le-youth-01",
    stage: "Youth",
    title: "National ID Card Application (Maisha Namba)",
    slug: "national-id-application",
    description: "First-time application for 18+ citizen identity card",
    isMandatoryNationalService: true,
    governingAuthority: "National Registration Bureau (NRB)",
    primaryLaw: "Registration of Persons Act (Cap 107)",
    prerequisiteEventIds: ["le-birth-02"],
  },
  {
    id: "le-youth-02",
    stage: "Youth",
    title: "KRA PIN Registration",
    slug: "kra-pin-registration",
    description: "Individual iTax KRA PIN registration for taxation and formal service access",
    isMandatoryNationalService: true,
    governingAuthority: "Kenya Revenue Authority (KRA)",
    primaryLaw: "Tax Procedures Act 2015",
    prerequisiteEventIds: ["le-youth-01"],
  },

  // 5. Employment
  {
    id: "le-emp-01",
    stage: "Employment",
    title: "DCI Certificate of Good Conduct",
    slug: "certificate-good-conduct",
    description: "Police clearance certificate application via eCitizen",
    isMandatoryNationalService: false,
    governingAuthority: "Directorate of Criminal Investigations (DCI)",
    primaryLaw: "National Police Service Act",
    prerequisiteEventIds: ["le-youth-01"],
  },
  {
    id: "le-emp-02",
    stage: "Employment",
    title: "NSSF Employee Enrolment",
    slug: "nssf-enrolment",
    description: "Social security pension fund registration for formal and informal workers",
    isMandatoryNationalService: true,
    governingAuthority: "National Social Security Fund (NSSF)",
    primaryLaw: "NSSF Act 2013",
    prerequisiteEventIds: ["le-youth-01", "le-youth-02"],
  },
  {
    id: "le-emp-03",
    stage: "Employment",
    title: "Labour Dispute & Rights Grievance",
    slug: "labour-dispute-rights",
    description: "Reporting unfair dismissal, wage theft, or occupational safety violation",
    isMandatoryNationalService: false,
    governingAuthority: "Ministry of Labour / Employment Court",
    primaryLaw: "Employment Act 2007",
    prerequisiteEventIds: ["le-youth-01"],
  },

  // 6. Business
  {
    id: "le-biz-01",
    stage: "Business",
    title: "Business Name Search & Registration",
    slug: "business-registration",
    description: "Sole proprietorship, partnership, or limited company registration on BRS",
    isMandatoryNationalService: false,
    governingAuthority: "Business Registration Service (BRS)",
    primaryLaw: "Companies Act 2015 / Registration of Business Names Act",
    prerequisiteEventIds: ["le-youth-01", "le-youth-02"],
  },
  {
    id: "le-biz-02",
    stage: "Business",
    title: "County Single Business Permit (SBP)",
    slug: "county-business-permit",
    description: "Annual trading license application from relevant County Government",
    isMandatoryNationalService: true,
    governingAuthority: "County Government Revenues",
    primaryLaw: "County Government Act 2012",
    prerequisiteEventIds: ["le-biz-01"],
  },

  // 7. Family
  {
    id: "le-family-01",
    stage: "Family",
    title: "Civil / Customary Marriage Registration",
    slug: "marriage-registration",
    description: "Notice of marriage, civil ceremony booking, and marriage certificate issuance",
    isMandatoryNationalService: false,
    governingAuthority: "Office of the Registrar General",
    primaryLaw: "Marriage Act 2014",
    prerequisiteEventIds: ["le-youth-01"],
  },

  // 8. Housing & Land
  {
    id: "le-land-01",
    stage: "Housing",
    title: "Official Land Search (Ardhisasa)",
    slug: "official-land-search",
    description: "Verifying land title ownership, size, encumbrances, and status online",
    isMandatoryNationalService: false,
    governingAuthority: "Ministry of Lands / Ardhisasa",
    primaryLaw: "Land Registration Act 2012",
    prerequisiteEventIds: ["le-youth-01", "le-youth-02"],
  },
  {
    id: "le-land-02",
    stage: "Housing",
    title: "Land Title Transfer & Stamp Duty",
    slug: "land-title-transfer",
    description: "Official property ownership transfer and KRA stamp duty valuation",
    isMandatoryNationalService: false,
    governingAuthority: "Ministry of Lands / KRA",
    primaryLaw: "Land Registration Act 2012",
    prerequisiteEventIds: ["le-land-01"],
  },

  // 9. Health
  {
    id: "le-health-01",
    stage: "Health",
    title: "SHA Taifa Care Contribution & Benefit Claim",
    slug: "sha-taifa-care",
    description: "Accessing outpatient, inpatient, and specialized emergency care under SHA",
    isMandatoryNationalService: true,
    governingAuthority: "Social Health Authority (SHA)",
    primaryLaw: "Social Health Insurance Act 2023",
    prerequisiteEventIds: ["le-youth-01"],
  },

  // 10. Justice
  {
    id: "le-justice-01",
    stage: "Justice",
    title: "National Legal Aid Application",
    slug: "national-legal-aid",
    description: "State-sponsored advocate assignment for indigent or vulnerable citizens",
    isMandatoryNationalService: false,
    governingAuthority: "National Legal Aid Service (NLAS)",
    primaryLaw: "Legal Aid Act 2016",
    prerequisiteEventIds: ["le-youth-01"],
  },

  // 11. Agriculture
  {
    id: "le-agri-01",
    stage: "Agriculture",
    title: "E-Subsidy Fertilizer & Farmer Registration",
    slug: "farmer-registration-subsidy",
    description: "County and national farmer registration for subsidized fertilizer and seeds",
    isMandatoryNationalService: false,
    governingAuthority: "Ministry of Agriculture & Livestock Development",
    primaryLaw: "Crops Act 2013",
    prerequisiteEventIds: ["le-youth-01"],
  },

  // 12. Finance
  {
    id: "le-fin-01",
    stage: "Finance",
    title: "Annual Individual Tax Return Filing",
    slug: "annual-tax-return",
    description: "Filing income tax return or Nil return on iTax before June 30",
    isMandatoryNationalService: true,
    governingAuthority: "Kenya Revenue Authority (KRA)",
    primaryLaw: "Tax Procedures Act 2015",
    prerequisiteEventIds: ["le-youth-02"],
  },

  // 13. Travel
  {
    id: "le-travel-01",
    stage: "Travel",
    title: "Kenyan Passport Application & Biometrics",
    slug: "passport-application",
    description: "Applying for 32/50/66 page e-Passport via eCitizen and Immigration booking",
    isMandatoryNationalService: false,
    governingAuthority: "Directorate of Immigration Services",
    primaryLaw: "Kenya Citizenship and Immigration Act 2011",
    prerequisiteEventIds: ["le-birth-02", "le-youth-01"],
  },

  // 14. Retirement
  {
    id: "le-ret-01",
    stage: "Retirement",
    title: "NSSF Pension Claim & Retirement Benefit",
    slug: "nssf-pension-claim",
    description: "Claiming lump sum or monthly annuity upon reaching age 60",
    isMandatoryNationalService: false,
    governingAuthority: "NSSF / Retirement Benefits Authority (RBA)",
    primaryLaw: "NSSF Act 2013 / RBA Act",
    prerequisiteEventIds: ["le-emp-02"],
  },

  // 15. Death
  {
    id: "le-death-01",
    stage: "Death",
    title: "Death Notification & Burial Permit",
    slug: "death-notification-permit",
    description: "Official hospital/chief notification of death and burial permit issuance",
    isMandatoryNationalService: true,
    governingAuthority: "Civil Registration Services (CRS)",
    primaryLaw: "Births and Deaths Registration Act (Cap 149)",
    prerequisiteEventIds: [],
  },

  // 16. Estate Administration
  {
    id: "le-estate-01",
    stage: "Estate Administration",
    title: "Letter of Administration & Grant of Probate",
    slug: "grant-of-probate-succession",
    description: "Court petition for succession, estate distribution, and Public Trustee support",
    isMandatoryNationalService: true,
    governingAuthority: "High Court Family Division / Public Trustee",
    primaryLaw: "Law of Succession Act (Cap 160)",
    prerequisiteEventIds: ["le-death-01"],
  },
];
