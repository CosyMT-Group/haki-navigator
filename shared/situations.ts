/**
 * HAKI Navigator — Phase 3: Canonical Situation Library
 * Connects real-life citizen situations to Constitutional Provisions, Supporting Acts,
 * Responsible Institutions, Available Services, Evidence Checklists, Available Remedies,
 * and Journey Engine workflows.
 */

export type SituationCategory =
  | "tenancy-housing"
  | "police-criminal-justice"
  | "privacy-digital-rights"
  | "healthcare-emergencies"
  | "employment-labour"
  | "education-access"
  | "public-services-governance"
  | "discrimination-equality";

export type SituationSeverity =
  | "critical_emergency"
  | "urgent_rights_violation"
  | "routine_service_dispute"
  | "civic_advisory";

export interface ConstitutionalMapping {
  articleNumber: number;
  title: string;
  clause?: string;
  summary: string;
  whyRelevant: string;
}

export interface LegalMapping {
  title: string;
  citation: string;
  section?: string;
  summary: string;
}

export interface InstitutionMapping {
  name: string;
  acronym?: string;
  role: string;
  contact?: string;
  website?: string;
}

export interface ServiceMapping {
  name: string;
  slug: string;
  description: string;
}

export interface CanonicalSituation {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: SituationCategory;
  severityLevel: SituationSeverity;
  keywords: string[];
  alternativeCitizenWording: string[];
  commonSearchPhrases: string[];
  applicableLifeStage: string;
  applicableLifeEvent: string;
  humanIntentSlug: string;
  constitutionalArticles: ConstitutionalMapping[];
  supportingLaws: LegalMapping[];
  responsibleInstitutions: InstitutionMapping[];
  availableServices: ServiceMapping[];
  availableRemedies: string[];
  immediateActions: string[];
  recommendedEvidence: string[];
  journeySlug: string;
  plainLanguageSummary: string;
}

export const CANONICAL_SITUATIONS: CanonicalSituation[] = [
  {
    id: "sit-001",
    slug: "landlord-unlawful-eviction",
    title: "Unlawful Eviction or Landlord Tenant Lockout",
    description: "Your landlord is attempting to evict you without a valid court order, locking your premises, removing doors, or confiscating personal belongings over rent disputes.",
    category: "tenancy-housing",
    severityLevel: "urgent_rights_violation",
    keywords: [
      "landlord", "eviction", "rent dispute", "locked out", "tenancy", "unlawful eviction",
      "confiscate property", "rent tribunal", "rrt", "evict me", "house locked"
    ],
    alternativeCitizenWording: [
      "My landlord is trying to evict me",
      "Landlord threw out my belongings",
      "Landlord locked my house without notice",
      "Landlord removed the roof or door",
      "Landlord doubled rent without notice"
    ],
    commonSearchPhrases: [
      "can a landlord evict me without notice kenya",
      "rights when landlord locks house nairobi",
      "rent restriction tribunal complaint procedure",
      "distress for rent law kenya"
    ],
    applicableLifeStage: "adulthood",
    applicableLifeEvent: "renting-home",
    humanIntentSlug: "resolve-unlawful-eviction",
    constitutionalArticles: [
      {
        articleNumber: 43,
        title: "Economic and Social Rights — Accessible & Adequate Housing",
        clause: "Article 43(1)(b)",
        summary: "Every person has the right to accessible and adequate housing, and to reasonable standards of sanitation.",
        whyRelevant: "Unlawful forced eviction without due legal procedure directly infringes upon your constitutional right to adequate housing and dignity."
      },
      {
        articleNumber: 40,
        title: "Protection of Right to Property",
        clause: "Article 40(1)",
        summary: "Subject to Article 65, every person has the right, either individually or in association with others, to acquire and own property.",
        whyRelevant: "A landlord cannot arbitrarily seize or auction tenant belongings without a distress for rent order issued by a recognized tribunal or court."
      },
      {
        articleNumber: 47,
        title: "Fair Administrative Action",
        clause: "Article 47(1)",
        summary: "Every person has the right to administrative action that is expeditious, efficient, lawful, reasonable and procedurally fair.",
        whyRelevant: "Eviction notices must strictly follow statutory timelines (minimum 1 to 3 months notice depending on tenancy type) and due process."
      }
    ],
    supportingLaws: [
      {
        title: "Rent Restriction Act (Cap 296)",
        citation: "Cap 296 Laws of Kenya",
        section: "Section 14 & 15",
        summary: "Protects tenants of residential premises with rent under KES 2,500/month (or as adjusted) against arbitrary rent increases and unlawful evictions without Rent Restriction Tribunal approval."
      },
      {
        title: "Landlord and Tenant (Shops, Hotels and Catering Establishments) Act (Cap 301)",
        citation: "Cap 301 Laws of Kenya",
        section: "Section 4",
        summary: "Regulates controlled commercial tenancies, requiring formal notice of termination and reference to the Business Premises Rent Tribunal (BPRT)."
      },
      {
        title: "Distress for Rent Act (Cap 293)",
        citation: "Cap 293 Laws of Kenya",
        summary: "Mandates that seizure of goods for rent arrears must be executed strictly by a licensed court bailiff possessing a valid warrant."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Rent Restriction Tribunal (RRT)",
        acronym: "RRT",
        role: "Adjudicates residential tenancy disputes, issues status quo orders, and resolves unlawful lockout complaints.",
        contact: "020 2715000",
        website: "https://housingandurban.go.ke"
      },
      {
        name: "Environment and Land Court",
        acronym: "ELC",
        role: "Specialized High Court division handling urgent injunction applications against illegal demolitions or forced evictions.",
        contact: "0730 181600",
        website: "https://judiciary.go.ke"
      },
      {
        name: "National Police Service",
        acronym: "NPS",
        role: "Enforces law and order; police officers cannot assist a landlord in executing a self-help eviction without a valid court order.",
        contact: "999 / 112",
        website: "https://nationalpolice.go.ke"
      }
    ],
    availableServices: [
      {
        name: "RRT Emergency Injunction & Assessment",
        slug: "rrt-tenant-protection-filing",
        description: "File an urgent reference at the Rent Restriction Tribunal to obtain restraining orders prohibiting lockout or harassment."
      }
    ],
    availableRemedies: [
      "Urgent Restraining Order / Status Quo Order prohibiting lockout",
      "Court Order compelling landlord to restore water/electricity and return seized property",
      "General and punitive damages for illegal eviction and distress caused",
      "Refund of security deposit and unearned rent"
    ],
    immediateActions: [
      "Do NOT use physical violence or break locks forcibly without law enforcement presence.",
      "Immediately report the illegal lockout at the nearest police station and obtain an Occurrence Book (OB) Number.",
      "Take clear photographic and video evidence of locked doors, thrown belongings, or disconnected utilities.",
      "File an urgent Reference Form at the Rent Restriction Tribunal (RRT) or Environment and Land Court."
    ],
    recommendedEvidence: [
      "Copy of Tenancy Agreement or Lease Contract",
      "M-Pesa / Bank Rent Payment Receipts for the last 6 months",
      "Written eviction notices, WhatsApp messages, or SMS threats from landlord",
      "Police Occurrence Book (OB) Number slip",
      "Photographs/videos of blocked entry, damaged goods, or changed padlocks",
      "Witness statements from neighbors or estate caretaker"
    ],
    journeySlug: "landlord-eviction-dispute",
    plainLanguageSummary: "In Kenya, a landlord CANNOT legally lock your house, remove your doors, disconnect water/electricity, or throw out your belongings without an official court or tribunal order. Report the incident immediately to the police for an OB number and file an urgent injunction at the Rent Restriction Tribunal."
  },
  {
    id: "sit-002",
    slug: "police-arbitrary-arrest-detention",
    title: "Arbitrary Police Arrest or Unlawful Detention",
    description: "You or a loved one have been arrested by police officers without being informed of the reasons, held past 24 hours without court arraignment, or subjected to extortion.",
    category: "police-criminal-justice",
    severityLevel: "critical_emergency",
    keywords: [
      "arrested", "police station", "detention", "held in cells", "24 hour rule", "bribe",
      "police brutality", "cash bail", "police abstract", "ipoa", "lsk legal aid"
    ],
    alternativeCitizenWording: [
      "I was arrested",
      "Police locked me up without giving reason",
      "Arrested without warrant",
      "Police demanding bribe to release me",
      "My brother was taken by police and we cannot find him"
    ],
    commonSearchPhrases: [
      "constitutional rights when arrested in kenya",
      "how long can police hold you before court kenya",
      "police demanding cash bail without receipt",
      "how to file ipoa police complaint"
    ],
    applicableLifeStage: "adulthood",
    applicableLifeEvent: "arrest-detention",
    humanIntentSlug: "enforce-arrest-rights",
    constitutionalArticles: [
      {
        articleNumber: 49,
        title: "Rights of Arrested Persons",
        clause: "Article 49(1)",
        summary: "An arrested person has the right to be informed promptly of the reason for arrest, to remain silent, to communicate with an advocate/family, and to be brought to court within 24 hours.",
        whyRelevant: "guarantees explicit, non-negotiable legal protections immediately upon police apprehension."
      },
      {
        articleNumber: 29,
        title: "Freedom and Security of the Person",
        clause: "Article 29(a)(f)",
        summary: "Every person has the right to freedom and security of the person, which includes the right not to be deprived of freedom arbitrarily or without just cause, and not to be treated in a cruel, inhuman or degrading manner.",
        whyRelevant: "Arbitrary sweeps, trumped-up charges, or physical abuse in police cells violate core constitutional security."
      },
      {
        articleNumber: 51,
        title: "Rights of Persons Detained, Held in Custody or Imprisoned",
        clause: "Article 51(1)",
        summary: "A person who is detained or held in custody retains all fundamental rights and freedoms, except to the extent that a restriction is strictly necessary.",
        whyRelevant: "Detainees are entitled to clean water, medical access, and humane sanitary conditions in custody."
      }
    ],
    supportingLaws: [
      {
        title: "Criminal Procedure Code (Cap 75)",
        citation: "Cap 75 Laws of Kenya",
        section: "Section 21 - 36",
        summary: "Outlines lawful arrest procedures, entitlement to police cash bail/bond at the station prior to court arraignment."
      },
      {
        title: "Independent Policing Oversight Authority Act (No. 35 of 2011)",
        citation: "Act No. 35 of 2011",
        section: "Section 6",
        summary: "Empowers IPOA to investigate police misconduct, illegal detentions, extortion, and custodial deaths or injuries."
      },
      {
        title: "National Police Service Act (No. 11A of 2011)",
        citation: "Act No. 11A of 2011",
        summary: "Mandates professional policing standards, compulsory recording of OB entries, and bans arbitrary harassment."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Independent Policing Oversight Authority (IPOA)",
        acronym: "IPOA",
        role: "Independent statutory body receiving and investigating public complaints against police abuse and illegal detention.",
        contact: "1559 (Toll Free) / 020 4906000",
        website: "https://ipoa.go.ke"
      },
      {
        name: "Kenya National Commission on Human Rights (KNCHR)",
        acronym: "KNCHR",
        role: "Monitors human rights violations, conducts police station inspections, and offers emergency legal intervention.",
        contact: "0800 720627 (Toll Free)",
        website: "https://knchr.org"
      },
      {
        name: "National Legal Aid Service (NLAS)",
        acronym: "NLAS",
        role: "Provides free legal assistance and advocate representation for indigent arrested citizens.",
        contact: "0800 720640",
        website: "https://nlas.go.ke"
      }
    ],
    availableServices: [
      {
        name: "Station Cash Bail / Bond Application",
        slug: "arrest-rights-navigation",
        description: "Official procedure to apply for reasonable police cash bail or free bond at the station desk before 24 hours elapse."
      }
    ],
    availableRemedies: [
      "Immediate release on Police Station Cash Bail or Free Personal Bond",
      "Habeas Corpus application in High Court compelling police to produce detained person",
      "Dismissal of unconstitutional charges in Magistrate Court",
      "IPOA investigation and criminal prosecution of rogue officers",
      "Civil suit against National Police Service for unlawful arrest and false imprisonment compensation"
    ],
    immediateActions: [
      "State clearly: 'I am exercising my Article 49 constitutional right to remain silent until I consult my advocate.'",
      "Demand to immediately phone your family member, advocate, or legal aid organization.",
      "Ask for the arresting officer's name, service number, and police station base.",
      "Verify that your arrest details and personal items are recorded correctly in the station Occurrence Book (OB).",
      "If held past 24 hours (excluding weekends/public holidays), have an advocate file an urgent Habeas Corpus application."
    ],
    recommendedEvidence: [
      "Police Occurrence Book (OB) Number and Date",
      "Arresting officers' badge numbers, names, or vehicle registration details",
      "M-Pesa statement if coerced into paying uncertified cash bail or bribe",
      "P3 Medical Examination Form if physically assaulted in custody",
      "Names and phone numbers of cellmates or eyewitnesses present during arrest"
    ],
    journeySlug: "arrest-rights-navigation",
    plainLanguageSummary: "Under Article 49 of the Kenyan Constitution, you have the right to remain silent, to call a lawyer or family immediately, and to be produced in court within 24 hours. Police cannot detain you indefinitely or demand unreceipted bribes for release."
  },
  {
    id: "sit-003",
    slug: "police-unlawful-phone-search",
    title: "Unlawful Search of Phone or Digital Device",
    description: "Police officers or security agents have seized your mobile phone, laptop, or digital device and demanded passcodes, or searched your private messages without a valid search warrant.",
    category: "privacy-digital-rights",
    severityLevel: "urgent_rights_violation",
    keywords: [
      "phone search", "police took my phone", "privacy", "data protection", "odpc",
      "search warrant", "passcode", "whatsapp messages", "article 31", "digital rights"
    ],
    alternativeCitizenWording: [
      "Police took my phone",
      "Police forced me to open my WhatsApp",
      "Karao took my phone at a roadblock",
      "Police reading my private messages without warrant"
    ],
    commonSearchPhrases: [
      "can police search my phone without warrant kenya",
      "article 31 constitution phone search",
      "odpc complaint illegal phone search",
      "rights when police take your phone kenya"
    ],
    applicableLifeStage: "adulthood",
    applicableLifeEvent: "digital-privacy-breach",
    humanIntentSlug: "protect-digital-privacy",
    constitutionalArticles: [
      {
        articleNumber: 31,
        title: "Right to Privacy",
        clause: "Article 31(c)(d)",
        summary: "Every person has the right to privacy, which includes the right not to have their possessions seized, or the privacy of their communications infringed.",
        whyRelevant: "Searching private text messages, photos, financial apps, or emails without a judicial search warrant directly violates Article 31."
      },
      {
        articleNumber: 24,
        title: "Limitation of Rights and Fundamental Freedoms",
        clause: "Article 24(1)",
        summary: "A right or fundamental freedom in the Bill of Rights shall not be limited except by law, and then only to the extent that the limitation is reasonable and justifiable in an open and democratic society.",
        whyRelevant: "Random routine searches of citizen phones at roadblocks or on streets are unconstitutional and legally unjustifiable."
      }
    ],
    supportingLaws: [
      {
        title: "Data Protection Act (No. 24 of 2019)",
        citation: "Act No. 24 of 2019",
        section: "Section 26 & 72",
        summary: "Protects personal data privacy and penalizes unlawful access, processing, or disclosure of private personal data."
      },
      {
        title: "Computer Misuse and Cybercrimes Act (No. 5 of 2018)",
        citation: "Act No. 5 of 2018",
        summary: "Requires formal law enforcement warrants issued by a Magistrate court to inspect digital subscriber data or seize computer systems."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Office of the Data Protection Commissioner (ODPC)",
        acronym: "ODPC",
        role: "National data privacy regulator enforcing individual privacy rights and investigating illegal data seizures.",
        contact: "0703 039000 / info@odpc.go.ke",
        website: "https://odpc.go.ke"
      },
      {
        name: "IPOA",
        acronym: "IPOA",
        role: "Investigates illegal property confiscation and power abuse by police officers.",
        contact: "1559",
        website: "https://ipoa.go.ke"
      }
    ],
    availableServices: [
      {
        name: "ODPC Data Breach & Privacy Complaint Filing",
        slug: "odpc-complaint-filing",
        description: "Submit a formal data privacy complaint to the Data Commissioner against unlawful device search or data extraction."
      }
    ],
    availableRemedies: [
      "Immediate order for unconditional return of seized device",
      "Inadmissibility of evidence unlawfully obtained from device in court (Article 50(4))",
      "Compensation for breach of constitutional privacy rights",
      "ODPC administrative fine against violating body"
    ],
    immediateActions: [
      "State politely but firmly: 'Under Article 31 of the Constitution, my phone communications are private. Do you have a court search warrant?'",
      "Refuse to voluntarily unlock your passcode unless presented with a written court warrant or under formal arrest for a specific felony.",
      "If the device is forcibly confiscated, demand that the seizure be documented in the station Property Register with an official inventory slip.",
      "File a complaint with the Office of the Data Protection Commissioner (ODPC) and IPOA."
    ],
    recommendedEvidence: [
      "Police station Property Register / Inventory Receipt showing seized device details",
      "Date, time, and location of phone seizure",
      "Badge numbers and names of officers involved",
      "Screenshot or record of unauthorized access if phone was returned"
    ],
    journeySlug: "caj-ombudsman-maladministration",
    plainLanguageSummary: "Under Article 31 of the Kenyan Constitution, your phone and private communications are protected. Police CANNOT force you to unlock your phone or browse your WhatsApp messages during routine stops without a valid court search warrant."
  },
  {
    id: "sit-004",
    slug: "hospital-refusal-emergency-treatment",
    title: "Refusal of Emergency Medical Treatment or Hospital Detention",
    description: "A public or private hospital has refused to administer emergency medical treatment to a patient due to lack of money/deposit, or is illegally detaining a discharged patient over unpaid medical bills.",
    category: "healthcare-emergencies",
    severityLevel: "critical_emergency",
    keywords: [
      "hospital refused treatment", "emergency care", "shif", "sha", "hospital detention",
      "unpaid medical bill", "article 43(2)", "kmpdc", "health act", "medical deposit"
    ],
    alternativeCitizenWording: [
      "The hospital refused treatment",
      "Hospital demanding cash deposit before emergency surgery",
      "Detained in hospital over unpaid medical bill",
      "Hospital won't release body of deceased"
    ],
    commonSearchPhrases: [
      "can hospital refuse emergency treatment in kenya",
      "article 43 2 emergency treatment constitution",
      "illegal hospital detention kenya complaint",
      "kmpdc emergency helpline"
    ],
    applicableLifeStage: "all",
    applicableLifeEvent: "healthcare-emergencies",
    humanIntentSlug: "access-emergency-healthcare",
    constitutionalArticles: [
      {
        articleNumber: 43,
        title: "Right to Emergency Medical Treatment",
        clause: "Article 43(2)",
        summary: "A person shall not be denied emergency medical treatment.",
        whyRelevant: "Imposes a direct, non-derogable obligation on both public and private healthcare providers to stabilize emergency patients without requiring advance financial deposit."
      },
      {
        articleNumber: 26,
        title: "Right to Life",
        clause: "Article 26(1)",
        summary: "Every person has the right to life.",
        whyRelevant: "Denying emergency care directly endangers human life and constitutes actionable medical negligence."
      },
      {
        articleNumber: 29,
        title: "Freedom from Inhumane Treatment",
        clause: "Article 29(f)",
        summary: "Protects individuals from being treated in a cruel, inhuman or degrading manner.",
        whyRelevant: "Detaining patients or bodies in hospitals as debt-recovery collateral has been declared unconstitutional by the High Court of Kenya."
      }
    ],
    supportingLaws: [
      {
        title: "Health Act (No. 21 of 2017)",
        citation: "Act No. 21 of 2017",
        section: "Section 7",
        summary: "Mandates that all health facilities (public and private) MUST provide emergency medical treatment. Failure to do so constitutes an offence punishable by fine or license revocation."
      },
      {
        title: "Social Health Insurance Act (No. 16 of 2023)",
        citation: "Act No. 16 of 2023",
        summary: "Establishes the Emergency, Chronic and Critical Illness Fund to cover emergency treatment costs for uninsured patients."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Kenya Medical Practitioners and Dentists Council (KMPDC)",
        acronym: "KMPDC",
        role: "Regulates doctors and health facilities, investigating emergency treatment refusals and illegal detentions.",
        contact: "0720 771411 / emergency@kmpdc.go.ke",
        website: "https://kmpdc.go.ke"
      },
      {
        name: "Ministry of Health (MoH)",
        acronym: "MoH",
        role: "Oversees national healthcare policy and Emergency Fund operations.",
        contact: "0800 720601 (Toll Free)",
        website: "https://health.go.ke"
      },
      {
        name: "Social Health Authority (SHA)",
        acronym: "SHA",
        role: "Manages Emergency Fund reimbursement for hospitals.",
        contact: "0800 720601",
        website: "https://sha.go.ke"
      }
    ],
    availableServices: [
      {
        name: "KMPDC Medical Negligence & Access Complaint",
        slug: "kmpdc-complaint-submission",
        description: "Submit urgent report to KMPDC for hospital non-compliance with emergency treatment mandates."
      }
    ],
    availableRemedies: [
      "Immediate High Court order compelling hospital to release patient or deceased body unconditionally",
      "KMPDC disciplinary sanctions or license suspension against offending health facility",
      "Compensatory damages for pain, suffering, or wrongful death resulting from care denial",
      "Reimbursement of emergency expenses via SHA Emergency Fund"
    ],
    immediateActions: [
      "Remind hospital administration: 'Under Article 43(2) of the Constitution and Section 7 of the Health Act 2017, emergency treatment CANNOT be denied due to payment.'",
      "Request to speak directly with the Medical Superintendent or Chief Medical Officer on duty.",
      "Contact KMPDC Emergency Desk or Ministry of Health Hotline immediately.",
      "If patient/body is detained, instruct an advocate to file an urgent High Court Habeas Corpus / Injunction application."
    ],
    recommendedEvidence: [
      "Hospital admission/triage notes or written refusal letter",
      "Audio/video/SMS record of staff demanding deposit before care",
      "Names of receiving nurses, clinical officers, or doctors on shift",
      "SHA / SHIF member details or payment receipts",
      "Official death certificate or discharge summary if detained"
    ],
    journeySlug: "emergency-health-refusal-recourse",
    plainLanguageSummary: "Article 43(2) of the Kenyan Constitution and Section 7 of the Health Act 2017 strictly prohibit ANY hospital from denying emergency medical care over money. Furthermore, holding patients hostage over unpaid bills is illegal and unconstitutional."
  },
  {
    id: "sit-005",
    slug: "employer-unpaid-wages-unfair-termination",
    title: "Unpaid Salary, Wage Theft or Unfair Dismissal",
    description: "Your employer has withheld your salary for months, terminated your employment contract without written notice/reasons, or dismissed you unfairly due to pregnancy, illness, or reporting grievances.",
    category: "employment-labour",
    severityLevel: "urgent_rights_violation",
    keywords: [
      "unpaid salary", "employer not paying", "unfair dismissal", "terminated without pay",
      "labour office", "elrc", "employment act", "article 41", "severance pay", "notice pay"
    ],
    alternativeCitizenWording: [
      "My employer has not paid me",
      "Unfairly dismissed without reason",
      "Fired while pregnant",
      "Employer refused to pay final dues",
      "Boss locked me out of work without pay"
    ],
    commonSearchPhrases: [
      "how to report employer for unpaid salary kenya",
      "unfair dismissal compensation calculation kenya",
      "county labour office complaint process",
      "employment act section 45 termination"
    ],
    applicableLifeStage: "adulthood",
    applicableLifeEvent: "employment-dispute",
    humanIntentSlug: "resolve-labour-dispute",
    constitutionalArticles: [
      {
        articleNumber: 41,
        title: "Labour Relations — Fair Labour Practices",
        clause: "Article 41(1)(2)",
        summary: "Every person has the right to fair labour practices, reasonable working conditions, and fair remuneration.",
        whyRelevant: "Withholding earned wages or terminating employment without procedural fairness directly violates constitutional labour standards."
      },
      {
        articleNumber: 27,
        title: "Equality and Freedom from Discrimination",
        clause: "Article 27(4)",
        summary: "Prohibits discrimination on grounds including race, sex, pregnancy, marital status, or disability.",
        whyRelevant: "Sacking an employee due to pregnancy or medical sick leave is unconstitutional and invalid."
      }
    ],
    supportingLaws: [
      {
        title: "Employment Act (No. 11 of 2007)",
        citation: "Act No. 11 of 2007",
        section: "Section 17, 35, 41, 45",
        summary: "Mandates timely payment of wages, procedural fairness prior to termination (notice + hearing), and up to 12 months salary compensation for unfair dismissal."
      },
      {
        title: "Labour Relations Act (No. 14 of 2007)",
        citation: "Act No. 14 of 2007",
        summary: "Provides mechanisms for trade union representation, collective bargaining, and dispute conciliation."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Ministry of Labour — County Labour Offices",
        acronym: "Labour Office",
        role: "State conciliation body where workers file claims for unpaid wages, statutory dues, and illegal termination.",
        contact: "020 2729800",
        website: "https://labour.go.ke"
      },
      {
        name: "Employment and Labour Relations Court (ELRC)",
        acronym: "ELRC",
        role: "Specialized court with High Court status adjudicating employment disputes, wage recoveries, and wrongful termination suits.",
        contact: "0730 181600",
        website: "https://judiciary.go.ke"
      }
    ],
    availableServices: [
      {
        name: "County Labour Office Dispute Filing",
        slug: "county-labour-office-filing",
        description: "File official labor grievance for conciliation and recovery of arrears."
      }
    ],
    availableRemedies: [
      "Recovery of all accrued wage arrears, overtime, and accrued leave pay",
      "Statutory notice pay (1 month) and severance pay (15 days per year served)",
      "Up to 12 months gross salary compensation for unfair termination (Section 49)",
      "Order of reinstatement to position without loss of benefits"
    ],
    immediateActions: [
      "Issue a formal written demand letter to your employer detailing all unpaid amounts and requesting settlement within 7-14 days.",
      "Gather all employment evidence (contracts, payslips, bank statements, work emails).",
      "Visit your local Sub-County or County Labour Office to lodge a formal Labour Grievance Form.",
      "If conciliation fails at the Labour Office, file a statement of claim at the Employment and Labour Relations Court (ELRC)."
    ],
    recommendedEvidence: [
      "Appointment Letter or Employment Contract",
      "Recent Payslips and Bank/M-Pesa statements showing missing payments",
      "Termination Letter or dismissal emails/WhatsApp messages",
      "Staff Badge, job description, or work roster logs",
      "Demand letter copy sent to employer"
    ],
    journeySlug: "labour-dispute-resolution",
    plainLanguageSummary: "Under Article 41 of the Constitution and the Employment Act 2007, your employer MUST pay your wages on time and cannot fire you without giving written notice and a fair hearing. You can recover all unpaid salaries and up to 12 months extra pay for unfair termination."
  },
  {
    id: "sit-006",
    slug: "school-admission-denial-certificate-withholding",
    title: "Denial of School Admission or Certificate Withholding",
    description: "A public primary or secondary school has refused to admit a child, or a national examination council/school is unlawfully withholding KCPE/KCSE certificates over fee arrears.",
    category: "education-access",
    severityLevel: "routine_service_dispute",
    keywords: [
      "school admission denied", "withholding certificate", "kcpe certificate", "kcse certificate",
      "free primary education", "article 53", "basic education act", "knec", "ombudsman"
    ],
    alternativeCitizenWording: [
      "My child was denied admission",
      "School holding KCSE certificate over fee balance",
      "Headmaster refused to release result slip",
      "Child sent away from public school"
    ],
    commonSearchPhrases: [
      "is holding kcse certificate illegal in kenya",
      "basic education act free compulsory education",
      "how to report headmaster for withholding certificate",
      "sub county director of education complaint"
    ],
    applicableLifeStage: "childhood",
    applicableLifeEvent: "education-access",
    humanIntentSlug: "enforce-education-rights",
    constitutionalArticles: [
      {
        articleNumber: 53,
        title: "Rights of Children — Basic Education",
        clause: "Article 53(1)(b)",
        summary: "Every child has the right to free and compulsory basic education.",
        whyRelevant: "Denying a child school admission in public basic education institutions violates a fundamental constitutional right."
      },
      {
        articleNumber: 43,
        title: "Economic and Social Rights — Education",
        clause: "Article 43(1)(f)",
        summary: "Every person has the right to education.",
        whyRelevant: "Educational opportunities cannot be barred by administrative arbitrariness."
      }
    ],
    supportingLaws: [
      {
        title: "Basic Education Act (No. 14 of 2013)",
        citation: "Act No. 14 of 2013",
        section: "Section 28, 35 & 39",
        summary: "Outlines compulsory basic education, prohibition of pupil exclusion from public school, and explicitly bans withholding examination certificates over fee balances."
      },
      {
        title: "Children Act (No. 29 of 2022)",
        citation: "Act No. 29 of 2022",
        summary: "Enforces child protection, welfare, and non-discrimination in access to civic and social services."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Ministry of Education — Sub-County Education Office",
        acronym: "MoE",
        role: "Supervises public schools, enforces 100% transition policy, and orders certificate releases.",
        contact: "020 318581",
        website: "https://education.go.ke"
      },
      {
        name: "Commission on Administrative Justice (CAJ / Ombudsman)",
        acronym: "CAJ",
        role: "Investigates public school maladministration, including illegal certificate retention.",
        contact: "0800 221349 (Toll Free)",
        website: "https://ombudsman.go.ke"
      },
      {
        name: "Kenya National Examinations Council (KNEC)",
        acronym: "KNEC",
        role: "National examining body issuing official result slips and certificates.",
        contact: "0800 724900",
        website: "https://knec.ac.ke"
      }
    ],
    availableServices: [
      {
        name: "CAJ Certificate Retention Complaint",
        slug: "caj-ombudsman-complaint",
        description: "File administrative complaint with Ombudsman to compel school principal to release withheld certificates."
      }
    ],
    availableRemedies: [
      "Direct order from Sub-County Director of Education mandating immediate student admission",
      "Unconditional release of withheld KCPE / KCSE certificates",
      "CAJ Ombudsman administrative determination and warning against school management"
    ],
    immediateActions: [
      "Write a formal letter to the School Principal referencing Section 35 of the Basic Education Act 2013 regarding certificate release.",
      "If refused, escalate to the Sub-County Director of Education (SCDE) in your area.",
      "Submit a complaint to the Commission on Administrative Justice (CAJ / Ombudsman) online or via toll-free number."
    ],
    recommendedEvidence: [
      "Copy of Birth Certificate and National ID of parent/guardian",
      "KNEC Index Number and Year of Examination",
      "Written communication or clearance form showing reason for withholding certificate",
      "Proof of attempt to seek SCDE intervention"
    ],
    journeySlug: "caj-ombudsman-maladministration",
    plainLanguageSummary: "Under Section 35 of the Basic Education Act and Article 53 of the Constitution, withholding KCPE or KCSE certificates over fee balances is ILLEGAL. Schools cannot block a child's education or future employment over historical fee debts."
  },
  {
    id: "sit-007",
    slug: "government-service-refusal-delay",
    title: "Arbitrary Refusal or Undue Delay of Public Services",
    description: "A government office (Huduma, Immigration, Lands, KRA, County Registry) has refused your application for ID, passport, permit, or title deed without giving written reasons, or delayed service beyond reasonable limits.",
    category: "public-services-governance",
    severityLevel: "routine_service_dispute",
    keywords: [
      "refused service", "huduma delay", "passport delayed", "written reasons", "article 47",
      "fair administrative action", "caj", "ombudsman", "maladministration", "bribe demanded"
    ],
    alternativeCitizenWording: [
      "I was refused a government service",
      "Immigration refused my passport without explanation",
      "County officer ignoring my business permit",
      "Public office refusing to give me written reasons"
    ],
    commonSearchPhrases: [
      "fair administrative action act written reasons kenya",
      "how to file complaint against government department caj",
      "passport delayed beyond 14 days rights",
      "caj ombudsman toll free number"
    ],
    applicableLifeStage: "adulthood",
    applicableLifeEvent: "civic-service-access",
    humanIntentSlug: "enforce-fair-administration",
    constitutionalArticles: [
      {
        articleNumber: 47,
        title: "Fair Administrative Action",
        clause: "Article 47(1)(2)",
        summary: "Every person has the right to administrative action that is expeditious, efficient, lawful, reasonable and procedurally fair. If a right or fundamental freedom has been or is likely to be adversely affected, the person has the right to be given written reasons for the action.",
        whyRelevant: "Guarantees that public officers cannot arbitrarily reject applications or ignore citizen requests without providing formal written explanations."
      },
      {
        articleNumber: 35,
        title: "Access to Information",
        clause: "Article 35(1)",
        summary: "Every citizen has the right of access to information held by the State.",
        whyRelevant: "Public service charters and application status records must be accessible upon citizen request."
      }
    ],
    supportingLaws: [
      {
        title: "Fair Administrative Action Act (No. 4 of 2015)",
        citation: "Act No. 4 of 2015",
        section: "Section 4 & 6",
        summary: "Requires public administrators to process requests within 90 days (or published service charter timeline) and supply written reasons for any adverse decision within 30 days."
      },
      {
        title: "Commission on Administrative Justice Act (No. 23 of 2011)",
        citation: "Act No. 23 of 2011",
        summary: "Establishes the Ombudsman to investigate public sector administrative injustice, delay, discourtesy, corruption, and abuse of power."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Commission on Administrative Justice (CAJ / Ombudsman)",
        acronym: "CAJ",
        role: "Primary oversight agency handling public service complaints, maladministration, and delays.",
        contact: "0800 221349 (Toll Free) / complain@ombudsman.go.ke",
        website: "https://ombudsman.go.ke"
      },
      {
        name: "Huduma Kenya Secretariat",
        acronym: "HUDUMA",
        role: "Monitors service delivery timelines across all government desks.",
        contact: "020 6900000",
        website: "https://hudumakenya.go.ke"
      }
    ],
    availableServices: [
      {
        name: "FAAA Article 47 Request for Written Reasons",
        slug: "fair-administrative-action-request",
        description: "Generate formal legal request to public officer demanding written reasons for service rejection or delay."
      }
    ],
    availableRemedies: [
      "Formal written statement of reasons from the head of department",
      "CAJ Ombudsman determination ordering immediate processing of delayed application",
      "High Court Judicial Review Order (Order of Mandamus) compelling the public officer to issue document"
    ],
    immediateActions: [
      "Submit a formal written letter invoking Article 47 of the Constitution and Section 6 of the Fair Administrative Action Act 2015 requesting written reasons for service denial.",
      "Check the institution's official Service Delivery Charter for stipulated turnaround times.",
      "If unresolved within 14 days, file an online complaint with the Commission on Administrative Justice (CAJ / Ombudsman)."
    ],
    recommendedEvidence: [
      "Copy of original service application / eCitizen tracking reference",
      "Payment receipts for service fees",
      "Copy of written request for reasons sent under Article 47",
      "Correspondences, emails, or notes of visits to government office"
    ],
    journeySlug: "caj-ombudsman-maladministration",
    plainLanguageSummary: "Under Article 47 of the Constitution and the Fair Administrative Action Act, government officers CANNOT silently ignore your application or reject it without providing formal written reasons. You have the right to demand written explanations and report delays to the Ombudsman."
  },
  {
    id: "sit-008",
    slug: "unlawful-discrimination-harassment",
    title: "Unlawful Discrimination or Harassment",
    description: "You have experienced unfair treatment or harassment in employment, housing, financial services, or public places based on your ethnicity/tribe, gender, disability, religion, or social status.",
    category: "discrimination-equality",
    severityLevel: "urgent_rights_violation",
    keywords: [
      "discrimination", "discriminated against", "tribalism", "gender bias", "disability rights",
      "article 27", "ngec", "knchr", "pwd", "harassment", "equal rights"
    ],
    alternativeCitizenWording: [
      "Someone discriminated against me",
      "Denied job because of my tribe",
      "Refused entrance due to disability",
      "Landlord won't rent to me because of my background"
    ],
    commonSearchPhrases: [
      "article 27 non discrimination constitution kenya",
      "how to file complaint with ngec gender equality",
      "disability rights violation ncpwd complaint"
    ],
    applicableLifeStage: "all",
    applicableLifeEvent: "social-equality-dispute",
    humanIntentSlug: "seek-equality-redress",
    constitutionalArticles: [
      {
        articleNumber: 27,
        title: "Equality and Freedom from Discrimination",
        clause: "Article 27(4)(5)",
        summary: "The State or any person shall not discriminate directly or indirectly against any person on any ground, including race, sex, pregnancy, marital status, health status, ethnic or social origin, colour, age, disability, religion, conscience, belief, culture, dress, language or birth.",
        whyRelevant: "Guarantees absolute equality of treatment for all citizens across both public and private spheres."
      },
      {
        articleNumber: 28,
        title: "Human Dignity",
        clause: "Article 28",
        summary: "Every person has inherent dignity and the right to have that dignity respected and protected.",
        whyRelevant: "Harassment or discriminatory exclusion undermines fundamental human dignity."
      },
      {
        articleNumber: 54,
        title: "Rights of Persons with Disabilities",
        clause: "Article 54(1)",
        summary: "A person with any disability is entitled to be treated with dignity and respect, and to access public places, utilities, and services.",
        whyRelevant: "Building accessibility and reasonable accommodation in services are constitutionally mandatory."
      }
    ],
    supportingLaws: [
      {
        title: "National Gender and Equality Commission Act (No. 15 of 2011)",
        citation: "Act No. 15 of 2011",
        summary: "Establishes NGEC to promote gender equality, non-discrimination, and protection of marginalized groups."
      },
      {
        title: "Persons with Disabilities Act (Cap 133)",
        citation: "Cap 133 Laws of Kenya",
        summary: "Provides rights, rehabilitation, and equal opportunities for persons with disabilities, prohibiting discrimination in employment and public accommodation."
      }
    ],
    responsibleInstitutions: [
      {
        name: "National Gender and Equality Commission (NGEC)",
        acronym: "NGEC",
        role: "Investigates gender, disability, and inclusion discrimination complaints.",
        contact: "0800 720187 (Toll Free)",
        website: "https://ngec.go.ke"
      },
      {
        name: "Kenya National Commission on Human Rights (KNCHR)",
        acronym: "KNCHR",
        role: "Investigates constitutional rights violations and provides legal intervention.",
        contact: "0800 720627",
        website: "https://knchr.org"
      },
      {
        name: "National Council for Persons with Disabilities (NCPWD)",
        acronym: "NCPWD",
        role: "Promotes and protects disability rights across Kenya.",
        contact: "0800 724300",
        website: "https://ncpwd.go.ke"
      }
    ],
    availableServices: [
      {
        name: "NGEC Equality & Discrimination Complaint",
        slug: "ngec-equality-complaint",
        description: "File formal complaint with National Gender and Equality Commission for investigation and mediation."
      }
    ],
    availableRemedies: [
      "Public apology and systemic corrective measures by discriminating entity",
      "High Court declaration of constitutional violation and award of general damages",
      "Restoration of denied employment, housing, or educational opportunity"
    ],
    immediateActions: [
      "Document exact details of the discriminatory incident (date, location, remarks, perpetrators).",
      "Identify witnesses who observed the discriminatory act.",
      "File a formal complaint with the National Gender and Equality Commission (NGEC) or KNCHR."
    ],
    recommendedEvidence: [
      "Emails, letters, or job rejection notices containing discriminatory language",
      "Witness contact details and written statements",
      "Audio or video recordings where legally captured",
      "Disability registration card (NCPWD) if applicable"
    ],
    journeySlug: "caj-ombudsman-maladministration",
    plainLanguageSummary: "Article 27 of the Constitution forbids ANY person, employer, landlord, or government official from discriminating against you because of your tribe, gender, disability, religion, or social background. You can report discrimination to NGEC or KNCHR for action."
  },
  {
    id: "sit-009",
    slug: "forced-eviction-land-grabbing",
    title: "Forced Land Demolition or Illegal Property Grabbing",
    description: "Government agencies or private developers are attempting to demolish your home, seize your ancestral land, or execute forced mass evictions without statutory notice or compensation.",
    category: "tenancy-housing",
    severityLevel: "critical_emergency",
    keywords: [
      "demolition", "land grabbing", "forced eviction", "ancestral land", "nlc",
      "environment and land court", "article 40", "ardhisasa", "title deed"
    ],
    alternativeCitizenWording: [
      "Government demolishing my home without notice",
      "Land grabber taking my plot",
      "BULLDOZERS at my property",
      "Evicted from informal settlement without compensation"
    ],
    commonSearchPhrases: [
      "land act eviction notice requirements kenya",
      "how to get emergency injunction land court",
      "nlc land grabbing complaint process"
    ],
    applicableLifeStage: "adulthood",
    applicableLifeEvent: "land-property-dispute",
    humanIntentSlug: "protect-land-ownership",
    constitutionalArticles: [
      {
        articleNumber: 40,
        title: "Protection of Right to Property",
        clause: "Article 40(3)",
        summary: "The State shall not deprive a person of property of any description, or of any interest in, or right over, property of any description unless the deprivation is for a public purpose and subject to prompt payment of full and just compensation.",
        whyRelevant: "Guarantees that land acquisitions or demolitions require mandatory statutory notice and fair prior compensation."
      },
      {
        articleNumber: 60,
        title: "Principles of Land Policy",
        clause: "Article 60(1)",
        summary: "Land in Kenya shall be held, used and managed in a manner that is equitable, efficient, productive and sustainable.",
        whyRelevant: "Encourages secure land tenure and transparent land administration."
      }
    ],
    supportingLaws: [
      {
        title: "Land Act (No. 6 of 2012)",
        citation: "Act No. 6 of 2012",
        section: "Section 152A - 152G",
        summary: "Sets out strict unlawful occupation eviction procedures: mandatory written notice (at least 3 months), public announcements, prohibition of night/bad weather demolitions, and presence of government observers."
      },
      {
        title: "National Land Commission Act (No. 5 of 2012)",
        citation: "Act No. 5 of 2012",
        summary: "Empowers NLC to investigate historical land injustices and public land grabbing."
      }
    ],
    responsibleInstitutions: [
      {
        name: "National Land Commission (NLC)",
        acronym: "NLC",
        role: "Manages public land and investigates illegal titles and historical land grievances.",
        contact: "020 2718050",
        website: "https://landcommission.go.ke"
      },
      {
        name: "Environment and Land Court (ELC)",
        acronym: "ELC",
        role: "Specialized court with High Court jurisdiction trying land title disputes and issuing stay orders against demolitions.",
        contact: "0730 181600",
        website: "https://judiciary.go.ke"
      }
    ],
    availableServices: [
      {
        name: "ELC Injunction & Land Injustice Search",
        slug: "ardhisasa-land-official-search",
        description: "Official search and court injunction filing to halt illegal property takeover."
      }
    ],
    availableRemedies: [
      "Emergency Court Injunction (Status Quo Order) halting demolition",
      "Cancellation of fraudulent title deeds by ELC",
      "Full monetary compensation for demolished structures and land value"
    ],
    immediateActions: [
      "Instruct an advocate immediately to file an urgent Ex-Parte Application at the Environment and Land Court for a temporary injunction.",
      "Verify land registration records on Ardhisasa portal.",
      "Lodge a land dispute notice with the National Land Commission."
    ],
    recommendedEvidence: [
      "Official Title Deed, Allotment Letter, or Share Certificate",
      "Official Ardhisasa Land Search Report",
      "Land Rates payment receipts from County Government",
      "Photographs/videos of bulldozers, notices, or damaged property"
    ],
    journeySlug: "landlord-eviction-dispute",
    plainLanguageSummary: "Under Sections 152A-152G of the Land Act 2012 and Article 40 of the Constitution, evictions and demolitions require mandatory written notice (at least 90 days) and compensation. Night demolitions and unnotified evictions are strictly illegal."
  },
  {
    id: "sit-010",
    slug: "protest-assembly-interference",
    title: "Interference with Peaceful Assembly, Protest, or Petition",
    description: "Police officers have teargassed, blocked, or arrested citizens participating in a peaceful, unarmed public demonstration, picket, or presentation of a civic petition.",
    category: "police-criminal-justice",
    severityLevel: "urgent_rights_violation",
    keywords: [
      "protest", "peaceful assembly", "teargas", "picket", "article 37", "public order act",
      "petition governor", "police teargas", "lsk legal aid"
    ],
    alternativeCitizenWording: [
      "Police disrupted peaceful protest",
      "Arrested for picketing outside governor office",
      "Blocked from presenting petition to MP",
      "Teargassed during peaceful march"
    ],
    commonSearchPhrases: [
      "article 37 constitution peaceful assembly kenya",
      "do you need permit to protest in kenya",
      "public order act notification requirements",
      "ipoa complaint police teargas protest"
    ],
    applicableLifeStage: "adulthood",
    applicableLifeEvent: "civic-participation",
    humanIntentSlug: "protect-assembly-rights",
    constitutionalArticles: [
      {
        articleNumber: 37,
        title: "Assembly, Demonstration, Picketing and Petition",
        clause: "Article 37",
        summary: "Every person has the right, peaceably and unarmed, to assemble, to demonstrate, to picket, and to present petitions to public authorities.",
        whyRelevant: "Establishes a fundamental democratic right that police cannot prohibit or disperse unless assembly turns violent or armed."
      }
    ],
    supportingLaws: [
      {
        title: "Public Order Act (Cap 56)",
        citation: "Cap 56 Laws of Kenya",
        section: "Section 5",
        summary: "Requires organizers to give 3 days NOTIFICATION (not request permission) to the Regulating Officer prior to a public meeting."
      }
    ],
    responsibleInstitutions: [
      {
        name: "IPOA",
        acronym: "IPOA",
        role: "Investigates excessive force by police officers against demonstrators.",
        contact: "1559",
        website: "https://ipoa.go.ke"
      },
      {
        name: "Law Society of Kenya (LSK)",
        acronym: "LSK",
        role: "Provides emergency legal assistance for arrested peaceful demonstrators.",
        contact: "0800 720434",
        website: "https://lsk.or.ke"
      }
    ],
    availableServices: [
      {
        name: "IPOA Misconduct Reporting",
        slug: "ipoa-police-misconduct-complaint",
        description: "Submit complaint regarding unlawful police teargassing or force during peaceful assembly."
      }
    ],
    availableRemedies: [
      "Immediate release of arrested peaceful demonstrators on free bond",
      "High Court declaration affirming constitutional right to assemble",
      "IPOA investigation and prosecution of commanders issuing illegal dispersal orders"
    ],
    immediateActions: [
      "Ensure you have a copy of the 3-day Police Notification letter with the official station receiving stamp.",
      "If teargassed or arrested, contact LSK Emergency Legal Aid Helpline immediately.",
      "File a misconduct complaint with IPOA detailing the police station and officer commands."
    ],
    recommendedEvidence: [
      "Stamped copy of Public Order Act Notification letter",
      "Video/photographic footage showing peaceful nature of assembly",
      "Police station OB number if arrested",
      "Medical P3 Form if injured by teargas canisters or batons"
    ],
    journeySlug: "arrest-rights-navigation",
    plainLanguageSummary: "Article 37 of the Constitution guarantees your right to assemble peacefully and present petitions. In Kenya, you only need to NOTIFY police 3 days prior — you do NOT need police permission to hold a peaceful protest."
  },
  {
    id: "sit-011",
    slug: "police-brutality-torture-in-custody",
    title: "Police Brutality, Excessive Force, or Custodial Torture",
    description: "You or a relative have been physically assaulted, beaten, subjected to electric shocks, or tortured by police or security agents while under arrest or in custody.",
    category: "police-criminal-justice",
    severityLevel: "critical_emergency",
    keywords: [
      "police brutality", "beaten by police", "torture", "article 29", "protection from torture act",
      "imlu", "ipoa", "p3 form", "custodial violence"
    ],
    alternativeCitizenWording: [
      "Beaten by police officer in cells",
      "Subjected to inhumane treatment at police station",
      "Police injured me during arrest",
      "Police officer shot/assaulted relative"
    ],
    commonSearchPhrases: [
      "how to report police brutality kenya ipoa",
      "protection from torture act 2017 rights",
      "imlu free legal medical helpline police assault",
      "how to fill p3 form police station"
    ],
    applicableLifeStage: "all",
    applicableLifeEvent: "custodial-violence",
    humanIntentSlug: "report-police-brutality",
    constitutionalArticles: [
      {
        articleNumber: 29,
        title: "Freedom and Security of the Person",
        clause: "Article 29(c)(d)(f)",
        summary: "Every person has the right not to be subjected to any form of violence from either public or private sources, not to be subjected to torture in any manner, whether physical or psychological, or treated in a cruel, inhuman or degrading manner.",
        whyRelevant: "Absolute non-derogable constitutional ban on police torture or excessive force under any circumstances."
      },
      {
        articleNumber: 25,
        title: "Fundamental Rights That May Not Be Limited",
        clause: "Article 25(a)",
        summary: "Freedom from torture and cruel, inhuman or degrading treatment or punishment shall not be limited.",
        whyRelevant: "Even during emergency states or security operations, torture is strictly illegal."
      }
    ],
    supportingLaws: [
      {
        title: "Protection from Torture Act (No. 12 of 2017)",
        citation: "Act No. 12 of 2017",
        section: "Section 4 - 9",
        summary: "Criminalizes torture committed by public officers, carrying sentences up to 25 years or life imprisonment if death results."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Independent Policing Oversight Authority (IPOA)",
        acronym: "IPOA",
        role: "Primary statutory investigator of police brutal deaths and injuries.",
        contact: "1559",
        website: "https://ipoa.go.ke"
      },
      {
        name: "Independent Medical Legal Unit (IMLU)",
        acronym: "IMLU",
        role: "NGO providing free medical forensic examination, doctor P3 assessments, and legal representation for torture victims.",
        contact: "0800 721401 (Toll Free)",
        website: "https://imlu.org"
      }
    ],
    availableServices: [
      {
        name: "IPOA Misconduct & Torture Complaint",
        slug: "ipoa-police-misconduct-complaint",
        description: "Submit urgent complaint for police brutality and custodial torture investigation."
      }
    ],
    availableRemedies: [
      "Criminal prosecution of individual police officers under Protection from Torture Act",
      "High Court financial compensation for injuries, medical expenses, and emotional distress",
      "Mandatory medical treatment and rehabilitation funded by State"
    ],
    immediateActions: [
      "Seek medical attention immediately and request an independent doctor to record all physical injuries.",
      "Obtain an official P3 Form from a Police Station or IMLU medical doctor.",
      "File a detailed report with IPOA (Toll-Free 1559) and IMLU (Toll-Free 0800 721401)."
    ],
    recommendedEvidence: [
      "Medical P3 Form stamped by a certified medical practitioner",
      "Photographs of bodily injuries, bruises, or hospital discharge records",
      "Names, badge numbers, police unit (DCI/GSU/Regular), and vehicles used by officers",
      "Witness statements from bystanders or cellmates"
    ],
    journeySlug: "arrest-rights-navigation",
    plainLanguageSummary: "Under Article 25 and 29 of the Constitution and the Protection from Torture Act 2017, police torture and physical beatings are STRICTLY ILLEGAL and carry up to 25 years imprisonment for officers. You should seek medical care, get a P3 form, and contact IMLU / IPOA."
  },
  {
    id: "sit-012",
    slug: "public-information-refusal-denial",
    title: "Denial of Access to Public Records or Budget Documents",
    description: "A county government, ministry, or public entity has ignored or denied your written request for public procurement contracts, budget allocations, or administrative policies.",
    category: "public-services-governance",
    severityLevel: "routine_service_dispute",
    keywords: [
      "access to information", "public records", "ati act", "article 35", "county budget",
      "procurement records", "caj", "information officer", "transparency"
    ],
    alternativeCitizenWording: [
      "County office refused to give me public procurement records",
      "Public officer hiding budget document",
      "Denied access to government policy records"
    ],
    commonSearchPhrases: [
      "how to write access to information request kenya",
      "access to information act 2016 statutory deadline",
      "caj access to information oversight appeal"
    ],
    applicableLifeStage: "adulthood",
    applicableLifeEvent: "civic-transparency",
    humanIntentSlug: "request-public-information",
    constitutionalArticles: [
      {
        articleNumber: 35,
        title: "Access to Information",
        clause: "Article 35(1)(a)",
        summary: "Every citizen has the right of access to information held by the State.",
        whyRelevant: "Grants citizens constitutional entitlement to inspect public records, procurement documents, and county budgets."
      }
    ],
    supportingLaws: [
      {
        title: "Access to Information Act (No. 31 of 2016)",
        citation: "Act No. 31 of 2016",
        section: "Section 4, 8, 14",
        summary: "Mandates public entities to respond to citizen information requests within 21 working days (or 48 hours if concerning life/liberty), creating criminal liability for information destruction."
      }
    ],
    responsibleInstitutions: [
      {
        name: "Commission on Administrative Justice (CAJ — ATI Oversight)",
        acronym: "CAJ",
        role: "Appellate and enforcement body oversight for Access to Information compliance.",
        contact: "0800 221349",
        website: "https://ombudsman.go.ke"
      }
    ],
    availableServices: [
      {
        name: "ATI Formal Information Request Generator",
        slug: "access-to-information-request",
        description: "Generate compliant written Access to Information request under Act No. 31 of 2016."
      }
    ],
    availableRemedies: [
      "CAJ Order directing immediate release of requested public records",
      "High Court order compelling public officer to supply records and pay court costs"
    ],
    immediateActions: [
      "Draft a formal ATI Request Letter addressed to the Designated Information Officer / County Secretary citing Section 8 of ATI Act 2016.",
      "Wait 21 working days for response.",
      "If denied or ignored, lodge an Appeal with the CAJ Ombudsman within 30 days."
    ],
    recommendedEvidence: [
      "Copy of original ATI Request Letter with official receiving stamp",
      "Postal or email delivery receipts",
      "Written refusal notice if received"
    ],
    journeySlug: "caj-ombudsman-maladministration",
    plainLanguageSummary: "Under Article 35 of the Constitution and the Access to Information Act 2016, you have the legal right to request public procurement, budget, or policy records from any government office. Public officers MUST respond within 21 working days."
  }
];

export function getAllSituations(): CanonicalSituation[] {
  return CANONICAL_SITUATIONS;
}

export function getSituationBySlug(slug: string): CanonicalSituation | undefined {
  return CANONICAL_SITUATIONS.find(
    (s) => s.slug === slug || s.humanIntentSlug === slug
  );
}

export function findSituationsByCategory(category: SituationCategory): CanonicalSituation[] {
  return CANONICAL_SITUATIONS.filter((s) => s.category === category);
}

export function matchSituationsByQuery(query: string): CanonicalSituation[] {
  const q = query.toLowerCase().trim();
  if (!q) return CANONICAL_SITUATIONS;

  return CANONICAL_SITUATIONS.filter((s) => {
    if (s.title.toLowerCase().includes(q)) return true;
    if (s.description.toLowerCase().includes(q)) return true;
    if (s.keywords.some((k) => k.toLowerCase().includes(q))) return true;
    if (s.alternativeCitizenWording.some((w) => w.toLowerCase().includes(q))) return true;
    if (s.commonSearchPhrases.some((p) => p.toLowerCase().includes(q))) return true;
    return false;
  });
}
