/**
 * HAKI Navigator — Phase 4: Citizen Action & Resolution Intelligence
 * Provides structured resolution pathways, evidence matrices, institution escalation hierarchies,
 * procedural guidance, decision support matrices, and AI action planning data for all canonical situations.
 */

export type ResolutionTimeframe = "immediate_0_24h" | "short_term_1_7d" | "long_term_7_30d";
export type EvidenceCategory = "physical" | "digital" | "documentary" | "testimonial";

export interface ResolutionStep {
  stepNumber: number;
  timeframe: ResolutionTimeframe;
  title: string;
  description: string;
  responsibleParty: string;
  prerequisites?: string[];
  expectedTimeline: string;
  fees: string;
  actionableTips: string[];
}

export interface EscalationLevel {
  levelNumber: number;
  levelName: string;
  institutionName: string;
  acronym?: string;
  role: string;
  contact: string;
  triggerCondition: string;
  actionRequired: string;
}

export interface OfficialFormRequirement {
  formName: string;
  formCode?: string;
  issuingBody: string;
  purpose: string;
  isMandatory: boolean;
  downloadOrSourceUrl?: string;
}

export interface EvidenceRequirement {
  category: EvidenceCategory;
  title: string;
  description: string;
  howToObtain: string;
  timeSensitivity?: string;
}

export interface DecisionOption {
  optionKey: string;
  title: string;
  suitability: string;
  advantages: string[];
  limitations: string[];
  typicalOutcome: string;
  estimatedDuration: string;
  statutoryCost: string;
}

export interface SituationResolution {
  situationSlug: string;
  title: string;
  emergencyProtocol?: {
    isEmergency: boolean;
    immediateHotline: string;
    emergencyActionText: string;
  };
  resolutionPathways: {
    immediateActions: ResolutionStep[];
    shortTermActions: ResolutionStep[];
    longTermActions: ResolutionStep[];
  };
  evidenceAndDocumentation: {
    evidenceItems: EvidenceRequirement[];
    officialForms: OfficialFormRequirement[];
    timeSensitiveRecords: { item: string; deadlineWindow: string; consequence: string }[];
    witnessInstructions: string[];
  };
  institutionNavigation: {
    escalationLevels: EscalationLevel[];
    jurisdictionNotes: string;
  };
  proceduralGuidance: {
    startingPoint: string;
    prerequisites: string[];
    expectedTimelines: string;
    statutoryFees: string;
    appealMechanisms: string;
    adrOptions: string;
  };
  decisionSupport: {
    options: DecisionOption[];
    legalDisclaimer: string;
  };
}

const DISCLAIMER_TEXT =
  "HAKI Navigator provides legal information, statutory guidance, and procedural decision support to empower citizen civic action. This information does not constitute formal legal representation or personalized attorney-client advice.";

export const SITUATION_RESOLUTIONS: Record<string, SituationResolution> = {
  "landlord-unlawful-eviction": {
    situationSlug: "landlord-unlawful-eviction",
    title: "Unlawful Eviction or Landlord Tenant Lockout",
    emergencyProtocol: {
      isEmergency: true,
      immediateHotline: "999 / 112 (National Police) or Rent Restriction Tribunal Registry (020 2715000)",
      emergencyActionText: "Do NOT use physical force. Call police to prevent breach of peace, obtain OB number immediately, and file an urgent RRT ex-parte status quo application.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Secure Police Occurrence Book (OB) Entry",
          description: "Visit the nearest Police Station. Report illegal lockout, property damage, or utility disconnection to the OB officer.",
          responsibleParty: "National Police Service (Sub-County Desk)",
          prerequisites: ["National ID", "Proof of Residence"],
          expectedTimeline: "1 to 2 hours",
          fees: "Free of charge (KES 0)",
          actionableTips: [
            "Ensure police write exact details of padlocks, removed doors, or thrown belongings.",
            "Ask specifically for the OB Number (e.g., OB 24/15/03/2026).",
          ],
        },
        {
          stepNumber: 2,
          timeframe: "immediate_0_24h",
          title: "Capture Digital Visual Evidence",
          description: "Take high-resolution photos and videos showing locked padlocks, removed roof sheets, damaged property, or disconnected electricity/water meters.",
          responsibleParty: "Citizen / Tenant",
          expectedTimeline: "30 minutes",
          fees: "Free (KES 0)",
          actionableTips: [
            "Enable timestamp and location tags on your mobile camera.",
            "Include neighboring houses or landmarks in photos for proof of location.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "File Urgent Injunction at Rent Restriction Tribunal (RRT)",
          description: "Submit Reference Form at RRT registry under Rent Restriction Act (Cap 296). Request an immediate restraining order.",
          responsibleParty: "Rent Restriction Tribunal (RRT)",
          prerequisites: ["OB Slip", "Tenancy Agreement Copy", "Rent Receipts"],
          expectedTimeline: "1 to 3 days",
          fees: "KES 500 filing fee",
          actionableTips: [
            "Apply for an 'ex-parte status quo order' to compel the landlord to restore entry before full hearing.",
          ],
        },
        {
          stepNumber: 4,
          timeframe: "short_term_1_7d",
          title: "Issue Statutory Notice to Landlord",
          description: "Serve a formal written letter detailing unlawful eviction actions and attach copy of RRT tribunal reference.",
          responsibleParty: "Tenant / Legal Aid Advocate",
          expectedTimeline: "24 hours",
          fees: "KES 0 (or postal fee KES 200)",
          actionableTips: [
            "Send via registered mail or demand a signed/stamped receiving copy from caretaker or landlord.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 5,
          timeframe: "long_term_7_30d",
          title: "Attend RRT Inter-Partes Hearing & Award Execution",
          description: "Appear before RRT Chairman for full hearing to present rent receipts and evidence of illegal distress.",
          responsibleParty: "Rent Restriction Tribunal / Environment and Land Court",
          expectedTimeline: "14 to 30 days",
          fees: "Court process costs",
          actionableTips: [
            "Request general damages for mental anguish, destroyed property, and unlawful eviction.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "physical",
          title: "Broken Locks & Damaged Property",
          description: "Physical padlocks, broken doors, or damaged furniture resulting from forced eviction.",
          howToObtain: "Retain physical items or preserve scene until police/tribunal inspection.",
          timeSensitivity: "Immediate — within 24 hours.",
        },
        {
          category: "digital",
          title: "M-Pesa Rent Statements & Written Threats",
          description: "Full M-Pesa statements showing monthly rent transfers and WhatsApp/SMS eviction threats from landlord.",
          howToObtain: "Export M-Pesa statement from Safaricom app/portal and screenshot text messages.",
        },
        {
          category: "documentary",
          title: "Tenancy Agreement & Police OB Slip",
          description: "Original or copy of signed tenancy contract and police OB paper slip.",
          howToObtain: "Obtain OB slip from police station desk upon filing report.",
        },
        {
          category: "testimonial",
          title: "Neighbor & Caretaker Witness Statements",
          description: "Written statements from estate neighbors confirming lock out date and landlord actions.",
          howToObtain: "Request neighbors to write brief signed statements with ID numbers.",
        },
      ],
      officialForms: [
        {
          formName: "RRT Reference Form (Complaint of Unlawful Lockout)",
          formCode: "RRT Form 1",
          issuingBody: "Rent Restriction Tribunal",
          purpose: "Initiates formal tribunal proceedings against landlord.",
          isMandatory: true,
        },
        {
          formName: "Police Occurrence Book (OB) Entry Slip",
          formCode: "P.36 OB",
          issuingBody: "National Police Service",
          purpose: "Provides official law enforcement record of illegal lockout/breach of peace.",
          isMandatory: true,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "Police OB Report",
          deadlineWindow: "Within 24 hours of lockout",
          consequence: "Delay weakens credibility during emergency RRT injunction application.",
        },
        {
          item: "RRT Restraining Order Service",
          deadlineWindow: "Within 48 hours of order issuance",
          consequence: "Landlord must be legally served before police can enforce status quo.",
        },
      ],
      witnessInstructions: [
        "Ask witnesses to record exact time landlord or auctioneer arrived.",
        "Ensure witness confirms if police officers accompanied landlord without a valid court bailiff warrant.",
      ],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Frontline Intervention",
          institutionName: "National Police Service (Sub-County Station)",
          acronym: "NPS",
          role: "Maintains peace, records OB, prevents illegal self-help violence.",
          contact: "999 / 112 / Station OCS Desk",
          triggerCondition: "Active lockout, physical harassment, or removal of doors.",
          actionRequired: "Issue OB number and prevent landlord from using violence.",
        },
        {
          levelNumber: 2,
          levelName: "Regulatory Tribunal",
          institutionName: "Rent Restriction Tribunal",
          acronym: "RRT",
          role: "Adjudicates residential tenancy disputes, issues status quo orders, assesses damages.",
          contact: "020 2715000 / Ministry of Housing Registry",
          triggerCondition: "Unlawful rent increase, illegal eviction notice, or lock out.",
          actionRequired: "Issue emergency status quo order and summon landlord.",
        },
        {
          levelNumber: 3,
          levelName: "Appellate & Injunction Court",
          institutionName: "Environment and Land Court",
          acronym: "ELC",
          role: "High Court level division handling commercial leases and major eviction injunctions.",
          contact: "0730 181600 / Judiciary Registry",
          triggerCondition: "High-value commercial tenancies (Cap 301) or refusal to honor RRT orders.",
          actionRequired: "Issue High Court injunction and award damages.",
        },
      ],
      jurisdictionNotes: "Residential premises under KES 2,500/mo fall strictly under RRT. High-value residential or commercial tenancies are handled by BPRT or Environment and Land Court.",
    },
    proceduralGuidance: {
      startingPoint: "Nearest Police Station OB desk, followed by Rent Restriction Tribunal Registry.",
      prerequisites: ["Copy of Tenancy Agreement", "Rent Payment Statements", "Police OB Slip"],
      expectedTimelines: "Emergency injunction: 24-72 hours. Full hearing: 14-30 days.",
      statutoryFees: "RRT filing fee: KES 500. Court process server fee: KES 1,000.",
      appealMechanisms: "Appeals against RRT rulings lie to the Environment and Land Court (ELC) within 30 days.",
      adrOptions: "RRT Registry Conciliation session before formal tribunal bench hearing.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "rrt-tribunal-filing",
          title: "Option A: Urgent Filing at Rent Restriction Tribunal (Recommended)",
          suitability: "Best for residential tenants facing immediate lockout or harassment.",
          advantages: ["Fast emergency status quo orders (24-48 hrs)", "Affordable filing fees (KES 500)", "No mandatory lawyer required"],
          limitations: ["Jurisdiction limited by monthly rent ceiling in certain regions"],
          typicalOutcome: "Restraining order restoring tenant occupation + landlord summoned.",
          estimatedDuration: "1 to 3 days for temporary order",
          statutoryCost: "KES 500",
        },
        {
          optionKey: "police-conciliation",
          title: "Option B: Police Station OCS Conciliation",
          suitability: "Suitable for immediate temporary compromise while rent arrears are reconciled.",
          advantages: ["Immediate resolution on same day", "Free of charge"],
          limitations: ["Police cannot grant permanent legal injunctions or award monetary damages"],
          typicalOutcome: "Temporary 14-day standstill agreement signed at station.",
          estimatedDuration: "Same day (2 to 4 hours)",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "police-arbitrary-arrest-detention": {
    situationSlug: "police-arbitrary-arrest-detention",
    title: "Arbitrary Police Arrest or Unlawful Detention",
    emergencyProtocol: {
      isEmergency: true,
      immediateHotline: "IPOA 1559 / KNCHR 0800 720627 / NLAS 0800 720640",
      emergencyActionText: "State Article 49 rights immediately. Demand phone call to advocate or family. If held past 24 hours, file urgent High Court Habeas Corpus.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Invoke Article 49 Right to Silence & Advocate Phone Call",
          description: "Inform arresting officers clearly: 'Under Article 49, I remain silent and demand to phone my advocate or family member immediately.'",
          responsibleParty: "Arrested Person / Next of Kin",
          expectedTimeline: "Immediate upon arrest",
          fees: "KES 0",
          actionableTips: [
            "Do not sign police statements without reading or having legal counsel present.",
            "Ask for the arresting officer's name, service number, and station base.",
          ],
        },
        {
          stepNumber: 2,
          timeframe: "immediate_0_24h",
          title: "Apply for Police Station Cash Bail or Free Bond",
          description: "Request station cash bail from OCS under Section 36 Criminal Procedure Code prior to 24 hours expiring.",
          responsibleParty: "Station Commander (OCS) / Duty Officer",
          prerequisites: ["Bail Guarantor with National ID"],
          expectedTimeline: "2 to 6 hours",
          fees: "Refundable Cash Bail (Must obtain official Form P8 receipt)",
          actionableTips: [
            "Never pay unreceipted cash to individual officers. Demand official Form P8 receipt.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "File High Court Habeas Corpus (If Detained > 24 Hours)",
          description: "If police refuse release after 24 hours without court arraignment, file urgent Habeas Corpus application in High Court.",
          responsibleParty: "High Court of Kenya (Constitutional Division)",
          prerequisites: ["Affidavit from Family / Advocate"],
          expectedTimeline: "24 hours",
          fees: "Court filing fee (or waived under legal aid)",
          actionableTips: [
            "Compels police commander to physically produce detainee in court immediately.",
          ],
        },
        {
          stepNumber: 4,
          timeframe: "short_term_1_7d",
          title: "File IPOA Police Misconduct Complaint",
          description: "Report arbitrary arrest, extortion, or custodial harassment to Independent Policing Oversight Authority.",
          responsibleParty: "Independent Policing Oversight Authority (IPOA)",
          prerequisites: ["OB Number", "Officer Details"],
          expectedTimeline: "1 to 3 days",
          fees: "Free (KES 0)",
          actionableTips: [
            "Call IPOA toll-free 1559 or lodge complaint online at ipoa.go.ke.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 5,
          timeframe: "long_term_7_30d",
          title: "Civil Suit for Unlawful Arrest & False Imprisonment",
          description: "File civil suit against Attorney General and Inspector General of Police claiming constitutional damages.",
          responsibleParty: "High Court / Magistrate Court",
          expectedTimeline: "30+ days",
          fees: "Legal representation fees",
          actionableTips: [
            "High Court routinely awards KES 200,000 to KES 2,000,000+ for illegal detention.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Police Occurrence Book (OB) Entry Number",
          description: "Official entry details including timestamp of arrest and charge details.",
          howToObtain: "Request OB slip or note number from station desk officer.",
          timeSensitivity: "Immediate upon arrival at police station.",
        },
        {
          category: "digital",
          title: "M-Pesa Cash Bail Statements & Phone Records",
          description: "Financial logs of cash bail sent or call records showing phone requests made.",
          howToObtain: "Export M-Pesa statement from Safaricom portal.",
        },
        {
          category: "testimonial",
          title: "Witness & Cellmate Statements",
          description: "Names and phone numbers of eyewitnesses present during arrest or cellmates.",
          howToObtain: "Record names and contact numbers of individuals in station lockup.",
        },
      ],
      officialForms: [
        {
          formName: "Police Cash Bail Receipt",
          formCode: "Form P8",
          issuingBody: "National Police Service",
          purpose: "Official proof of cash bail paid for release pending court.",
          isMandatory: true,
        },
        {
          formName: "IPOA Misconduct Complaint Form",
          formCode: "IPOA Form 1",
          issuingBody: "Independent Policing Oversight Authority",
          purpose: "Lodge formal investigation into rogue police officers.",
          isMandatory: false,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "24-Hour Constitutional Detention Clock",
          deadlineWindow: "24 hours from time of arrest",
          consequence: "Continued detention past 24 hours makes imprisonment unconstitutional.",
        },
      ],
      witnessInstructions: [
        "Note exact badge numbers and vehicle registration numbers of arresting squad.",
      ],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Frontline Command",
          institutionName: "Police Station Commander (OCS)",
          acronym: "OCS",
          role: "Primary custodian of station cells and station cash bail authority.",
          contact: "Station Desk / OCS Office",
          triggerCondition: "Arrest and detention at station.",
          actionRequired: "Grant police cash bail or release on free bond within 24 hours.",
        },
        {
          levelNumber: 2,
          levelName: "Oversight Body",
          institutionName: "Independent Policing Oversight Authority",
          acronym: "IPOA",
          role: "Investigates police abuse, illegal detention, and corruption.",
          contact: "1559 (Toll Free) / info@ipoa.go.ke",
          triggerCondition: "Refusal of bail, extortion, abuse, or detention past 24 hours.",
          actionRequired: "Inspect police station cells and initiate officer prosecution.",
        },
        {
          levelNumber: 3,
          levelName: "Constitutional Court",
          institutionName: "High Court of Kenya (Constitutional Division)",
          acronym: "High Court",
          role: "Issues Habeas Corpus orders and enforces Bill of Rights.",
          contact: "Judiciary Urgent Applications Registry",
          triggerCondition: "Unlawful detention past 24 hours or enforced disappearance.",
          actionRequired: "Order immediate physical production and release of detainee.",
        },
      ],
      jurisdictionNotes: "High Court holds exclusive constitutional jurisdiction for Habeas Corpus applications.",
    },
    proceduralGuidance: {
      startingPoint: "Police Station OCS Desk -> IPOA Toll-Free Line 1559 -> High Court Duty Judge.",
      prerequisites: ["Guarantor ID", "Bail Money / Bond Details"],
      expectedTimelines: "Bail release: 2 to 6 hours. Habeas Corpus: 24 hours.",
      statutoryFees: "Police Cash Bail: Refundable. IPOA Filing: KES 0.",
      appealMechanisms: "Bail refusal review before Senior Principal Magistrate or High Court Judge.",
      adrOptions: "Legal Aid Mediator intervention via National Legal Aid Service (NLAS).",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "station-cash-bail",
          title: "Option A: Apply for Police Station Cash Bail (Fastest)",
          suitability: "Recommended for minor offences prior to 24-hour court deadline.",
          advantages: ["Immediate release same day", "Avoids spending night in cells"],
          limitations: ["Requires cash deposit and guarantor"],
          typicalOutcome: "Release with court attendance date slip.",
          estimatedDuration: "2 to 4 hours",
          statutoryCost: "Varies (Refundable upon court appearance)",
        },
        {
          optionKey: "ipoa-nlas-intervention",
          title: "Option B: Escalate to IPOA & National Legal Aid Service",
          suitability: "Best when police refuse bail, demand bribes, or physically abuse detainee.",
          advantages: ["Free statutory intervention", "Protects against police retaliation"],
          limitations: ["Depends on duty officer dispatch availability"],
          typicalOutcome: "IPOA officer arrives at station to enforce compliance.",
          estimatedDuration: "4 to 12 hours",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "police-unlawful-phone-search": {
    situationSlug: "police-unlawful-phone-search",
    title: "Unlawful Search of Phone or Digital Device",
    emergencyProtocol: {
      isEmergency: false,
      immediateHotline: "ODPC 0703 039000 / IPOA 1559",
      emergencyActionText: "Refuse voluntary passcode entry politely citing Article 31. Demand court search warrant. If phone is seized, demand Property Register inventory receipt.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Politely Assert Article 31 Privacy Rights",
          description: "Inform officers: 'Under Article 31 of the Constitution, my digital communications are private. Do you have a court search warrant?'",
          responsibleParty: "Citizen / Device Owner",
          expectedTimeline: "Immediate during stop",
          fees: "KES 0",
          actionableTips: [
            "Do not give passcodes voluntarily unless under formal arrest with a judicial warrant.",
          ],
        },
        {
          stepNumber: 2,
          timeframe: "immediate_0_24h",
          title: "Demand Property Register Inventory Entry",
          description: "If police forcibly confiscate phone, demand that the make, serial number, and condition be recorded in station Property Register (Form P.22).",
          responsibleParty: "Station Property Custodian / OCS",
          expectedTimeline: "1 hour",
          fees: "KES 0",
          actionableTips: [
            "Ensure you receive a written property receipt signed by the exhibit officer.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "Lodge Data Privacy Complaint with Data Commissioner (ODPC)",
          description: "File formal complaint against police department under Data Protection Act 2019 for unlawful device search.",
          responsibleParty: "Office of the Data Protection Commissioner (ODPC)",
          prerequisites: ["Property Receipt", "Details of Incident"],
          expectedTimeline: "2 to 5 days",
          fees: "KES 0",
          actionableTips: [
            "ODPC can issue administrative enforcement notices against rogue police units.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 4,
          timeframe: "long_term_7_30d",
          title: "Object to Evidence Inadmissibility under Article 50(4)",
          description: "If trial arises, instruct advocate to object to any digital evidence obtained without search warrant.",
          responsibleParty: "Trial Court (Magistrate)",
          expectedTimeline: "During trial stage",
          fees: "Legal defense fees",
          actionableTips: [
            "Article 50(4) renders evidence obtained in violation of Bill of Rights strictly inadmissible.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Station Property Register Receipt (Form P.22)",
          description: "Official receipt acknowledging phone confiscation.",
          howToObtain: "Demand from station exhibit officer upon phone seizure.",
        },
        {
          category: "digital",
          title: "Google / Apple Account Security Access Logs",
          description: "Logs showing unauthorized account logins or location history during police custody.",
          howToObtain: "Download security log activity from Google Account or iCloud dashboard.",
        },
      ],
      officialForms: [
        {
          formName: "Police Property Receipt Form",
          formCode: "Form P.22",
          issuingBody: "National Police Service",
          purpose: "Confirms device seizure details.",
          isMandatory: true,
        },
        {
          formName: "ODPC Personal Data Breach Complaint Form",
          formCode: "ODPC Form 1",
          issuingBody: "Office of the Data Protection Commissioner",
          purpose: "Initiates regulatory investigation into privacy breach.",
          isMandatory: false,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "Device Security Logs",
          deadlineWindow: "Within 7 days of device recovery",
          consequence: "System logs may overwrite older security audit entries.",
        },
      ],
      witnessInstructions: [
        "Obtain statements from bystanders who witnessed police forcing passcode disclosure.",
      ],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Frontline Command",
          institutionName: "Police Station OCS / DCI Desk",
          acronym: "NPS/DCI",
          role: "Must produce valid court search warrant before device inspection.",
          contact: "Station Command Desk",
          triggerCondition: "Roadblock stop or illegal device seizure.",
          actionRequired: "Return device unconditionally if no warrant exists.",
        },
        {
          levelNumber: 2,
          levelName: "Privacy Regulator",
          institutionName: "Office of the Data Protection Commissioner",
          acronym: "ODPC",
          role: "Enforces Data Protection Act 2019 and investigates illegal search.",
          contact: "0703 039000 / info@odpc.go.ke",
          triggerCondition: "Forced device search or data extraction without warrant.",
          actionRequired: "Issue administrative fine and order deletion of extracted data.",
        },
      ],
      jurisdictionNotes: "ODPC regulates personal data privacy across all public and private entities in Kenya.",
    },
    proceduralGuidance: {
      startingPoint: "Assert Article 31 rights on site -> ODPC Complaint Portal.",
      prerequisites: ["Proof of Ownership", "Property Slip"],
      expectedTimelines: "ODPC investigation: 14 to 30 days.",
      statutoryFees: "ODPC Complaint: KES 0.",
      appealMechanisms: "Appeals against ODPC determinations lie to the High Court within 30 days.",
      adrOptions: "Conciliation mediated by Data Protection Officer.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "odpc-regulatory-complaint",
          title: "Option A: File Complaint with ODPC (Recommended)",
          suitability: "Best for holding police accountable for privacy violations.",
          advantages: ["Free administrative process", "Establishes regulatory finding of illegal search"],
          limitations: ["Does not grant immediate financial compensation"],
          typicalOutcome: "ODPC enforcement notice issued to Police Service.",
          estimatedDuration: "14 to 30 days",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "hospital-refusal-emergency-treatment": {
    situationSlug: "hospital-refusal-emergency-treatment",
    title: "Refusal of Emergency Medical Treatment or Hospital Detention",
    emergencyProtocol: {
      isEmergency: true,
      immediateHotline: "KMPDC Emergency Desk 0720 771411 / MoH Helpline 0800 720601",
      emergencyActionText: "Cite Article 43(2) and Health Act Section 7. Demand immediate stabilization. If detained over unpaid bill, file urgent High Court Habeas Corpus.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Demand Emergency Care under Article 43(2) & Health Act",
          description: "Inform receiving doctor / administrator: 'Under Article 43(2) and Section 7 of Health Act 2017, emergency treatment CANNOT be denied due to lack of deposit.'",
          responsibleParty: "Hospital Administration / Emergency Unit Desk",
          expectedTimeline: "Immediate (0 to 15 minutes)",
          fees: "Emergency Stabilization (Funded via SHA Emergency Fund)",
          actionableTips: [
            "Request to speak directly with the Medical Superintendent or Casualty Doctor on shift.",
          ],
        },
        {
          stepNumber: 2,
          timeframe: "immediate_0_24h",
          title: "Call KMPDC Emergency Intervention Desk",
          description: "If hospital refuses, immediately phone KMPDC emergency line (0720 771411) or Ministry of Health Hotline (0800 720601).",
          responsibleParty: "Kenya Medical Practitioners and Dentists Council (KMPDC)",
          expectedTimeline: "30 minutes to 1 hour",
          fees: "Free (KES 0)",
          actionableTips: [
            "Provide hospital name, casualty nurse/doctor names, and location.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "File High Court Habeas Corpus for Illegal Hospital Detention",
          description: "If patient or deceased body is detained over unpaid medical bill, instruct advocate to file urgent Habeas Corpus petition.",
          responsibleParty: "High Court of Kenya (Human Rights Division)",
          prerequisites: ["Discharge Summary", "Detention Notice"],
          expectedTimeline: "24 to 48 hours",
          fees: "Court process fees (or legal aid waived)",
          actionableTips: [
            "High Court of Kenya has repeatedly ruled hospital detention over debt unconstitutional.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 4,
          timeframe: "long_term_7_30d",
          title: "KMPDC Disciplinary Complaint & Medical Malpractice Suit",
          description: "Lodge formal complaint with KMPDC disciplinary committee for license revocation and file civil medical negligence suit.",
          responsibleParty: "KMPDC Disciplinary Committee / High Court",
          expectedTimeline: "30+ days",
          fees: "Legal representation fees",
          actionableTips: [
            "KMPDC can suspend hospital operational license for non-compliance with emergency care.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Triage Notes & Written Refusal / Deposit Demands",
          description: "Casualty admission notes, deposit quotation slips, or written refusal to admit.",
          howToObtain: "Request copy of triage assessment record from hospital records desk.",
          timeSensitivity: "Immediate.",
        },
        {
          category: "digital",
          title: "Audio / Video / SMS Records of Staff Refusal",
          description: "Recordings of hospital staff demanding upfront payment before emergency intervention.",
          howToObtain: "Record audio or retain SMS payment demands.",
        },
      ],
      officialForms: [
        {
          formName: "KMPDC Medical Negligence & Maladministration Form",
          formCode: "KMPDC Form A",
          issuingBody: "Kenya Medical Practitioners and Dentists Council",
          purpose: "Lodge formal regulatory complaint against hospital.",
          isMandatory: true,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "Emergency Triage Timestamp",
          deadlineWindow: "Immediate upon arrival",
          consequence: "Critical for establishing delay causing organ damage or wrongful death.",
        },
      ],
      witnessInstructions: [
        "Obtain witness contact details of ambulance crew or bystanders in casualty queue.",
      ],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Hospital Management",
          institutionName: "Medical Superintendent / Chief Executive",
          role: "First-line decision maker for emergency admissions.",
          contact: "Hospital Executive Office",
          triggerCondition: "Refusal of casualty care or deposit demand.",
          actionRequired: "Authorize immediate emergency stabilization.",
        },
        {
          levelNumber: 2,
          levelName: "Medical Regulator",
          institutionName: "Kenya Medical Practitioners & Dentists Council",
          acronym: "KMPDC",
          role: "Regulates healthcare facilities and disciplines negligent doctors.",
          contact: "0720 771411 / emergency@kmpdc.go.ke",
          triggerCondition: "Hospital refusal or illegal patient/body detention.",
          actionRequired: "Dispatch inspector and order immediate patient release.",
        },
        {
          levelNumber: 3,
          levelName: "High Court Division",
          institutionName: "High Court of Kenya (Constitutional & Human Rights Division)",
          acronym: "High Court",
          role: "Issues mandatory injunctions compelling release of detained patients.",
          contact: "High Court Duty Registry",
          triggerCondition: "Continued illegal detention past 24 hours.",
          actionRequired: "Issue Habeas Corpus order commanding immediate release.",
        },
      ],
      jurisdictionNotes: "All public and private health facilities operating in Kenya fall under KMPDC and Health Act 2017 jurisdiction.",
    },
    proceduralGuidance: {
      startingPoint: "Casualty Desk -> KMPDC Emergency Line 0720 771411 -> High Court Duty Judge.",
      prerequisites: ["Patient Identification", "SHA / SHIF Membership details (if available)"],
      expectedTimelines: "Emergency care: Immediate. Habeas Corpus release: 24 to 48 hours.",
      statutoryFees: "Emergency care stabilization: Free under SHA Emergency Fund. KMPDC Complaint: KES 0.",
      appealMechanisms: "KMPDC Appeals Board -> High Court Judicial Review.",
      adrOptions: "KMPDC Medical Mediation Desk for billing settlement schedules.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "kmpdc-emergency-hotline",
          title: "Option A: KMPDC Emergency Hotline Escalation (Fastest)",
          suitability: "Recommended during active emergency refusal at hospital reception.",
          advantages: ["Immediate regulator intervention", "Free of charge"],
          limitations: ["Requires phone access and active regulator call dispatch"],
          typicalOutcome: "KMPDC officer calls hospital CEO compelling admission.",
          estimatedDuration: "30 minutes to 2 hours",
          statutoryCost: "KES 0",
        },
        {
          optionKey: "high-court-injunction",
          title: "Option B: Urgent High Court Petition (For Hospital Detention)",
          suitability: "Best when hospital refuses to release discharged patient or deceased body over debt.",
          advantages: ["Binding judicial order", "Awards constitutional damages"],
          limitations: ["Requires advocate drafting"],
          typicalOutcome: "Court orders immediate unconditional release of patient or body.",
          estimatedDuration: "24 to 48 hours",
          statutoryCost: "Court filing fees (waived for indigent)",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "employer-unpaid-wages-unfair-termination": {
    situationSlug: "employer-unpaid-wages-unfair-termination",
    title: "Unpaid Salary, Wage Theft or Unfair Dismissal",
    emergencyProtocol: {
      isEmergency: false,
      immediateHotline: "Ministry of Labour Grievance Desk 020 2729800",
      emergencyActionText: "Issue 7-day written demand letter to employer. Gather contract and payslips. File free labor grievance at County Labour Office.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Compile Employment Records & Payment Statements",
          description: "Gather appointment letter, employment contract, monthly payslips, bank/M-Pesa statements, and termination letter.",
          responsibleParty: "Employee",
          expectedTimeline: "1 day",
          fees: "KES 0",
          actionableTips: [
            "Download full bank/M-Pesa statements highlighting missing salary credits.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 2,
          timeframe: "short_term_1_7d",
          title: "Serve Formal 7-Day Statutory Demand Letter",
          description: "Send formal written notice detailing outstanding wage arrears, notice pay, severance, and accrued leave pay.",
          responsibleParty: "Employee / Legal Advocate",
          expectedTimeline: "7 days response window",
          fees: "KES 0 (or advocate fee if retained)",
          actionableTips: [
            "Send via registered mail or demand receiving stamp on employer's copy.",
          ],
        },
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "Lodge Labour Grievance at County Labour Office",
          description: "File formal labor complaint at local County Labour Office under Employment Act 2007 for conciliation.",
          responsibleParty: "County Labour Officer",
          prerequisites: ["Demand Letter Copy", "Contract", "Payslips"],
          expectedTimeline: "7 to 14 days",
          fees: "Free of charge (KES 0)",
          actionableTips: [
            "County Labour Conciliation is completely free and legally binding upon agreement.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 4,
          timeframe: "long_term_7_30d",
          title: "File Statement of Claim at ELRC Court",
          description: "If employer fails to attend conciliation or pay, file formal suit at Employment and Labour Relations Court (ELRC).",
          responsibleParty: "Employment & Labour Relations Court (ELRC)",
          prerequisites: ["Certificate of Disagreement from Labour Officer"],
          expectedTimeline: "30+ days",
          fees: "Court filing fee",
          actionableTips: [
            "Claim up to 12 months gross salary compensation for unfair termination under Section 49.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Employment Contract & Payslips",
          description: "Written contract of service, job description, and previous monthly payslips.",
          howToObtain: "Retrieve from personal records or request HR copy.",
        },
        {
          category: "digital",
          title: "Work Emails & Termination WhatsApp Messages",
          description: "Digital correspondence demonstrating employment relationship, work assignments, or sudden dismissal.",
          howToObtain: "Export email threads and screenshot WhatsApp communications.",
        },
      ],
      officialForms: [
        {
          formName: "County Labour Office Grievance Form",
          formCode: "Form LAB 1",
          issuingBody: "Ministry of Labour",
          purpose: "Initiates statutory labor conciliation.",
          isMandatory: true,
        },
        {
          formName: "ELRC Statement of Claim",
          formCode: "ELRC Form 1",
          issuingBody: "Employment and Labour Relations Court",
          purpose: "Formal lawsuit for wage recovery and compensation.",
          isMandatory: false,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "Statutory Limitation Period for Unfair Dismissal",
          deadlineWindow: "Within 3 years of termination (Section 90)",
          consequence: "Claims filed after 3 years are legally barred by limitation.",
        },
      ],
      witnessInstructions: [
        "Obtain co-worker contact info to corroborate working hours and termination circumstances.",
      ],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Employer HR",
          institutionName: "Employer Internal Management",
          role: "First opportunity for voluntary payment and amicable settlement.",
          contact: "Company HR / Management",
          triggerCondition: "Non-payment of salary or dismissal.",
          actionRequired: "Respond to formal 7-day demand letter.",
        },
        {
          levelNumber: 2,
          levelName: "State Conciliator",
          institutionName: "County Labour Office",
          acronym: "Labour Office",
          role: "State agency offering free labor conciliation and wage recovery.",
          contact: "020 2729800 / County Labour Registry",
          triggerCondition: "Employer ignores demand letter or refuses payment.",
          actionRequired: "Summon employer for mandatory conciliation meeting.",
        },
        {
          levelNumber: 3,
          levelName: "Specialized Court",
          institutionName: "Employment and Labour Relations Court",
          acronym: "ELRC",
          role: "Specialized High Court status tribunal for labor litigation.",
          contact: "0730 181600 / ELRC Registry",
          triggerCondition: "Failed conciliation or high-value wage claim.",
          actionRequired: "Issue judgment awarding arrears and up to 12 months compensation.",
        },
      ],
      jurisdictionNotes: "County Labour Officers handle conciliation across all 47 counties. Unresolved claims proceed to ELRC.",
    },
    proceduralGuidance: {
      startingPoint: "7-Day Written Demand Letter -> County Labour Office -> ELRC Registry.",
      prerequisites: ["Contract / Proof of Work", "Payslips", "Demand Letter Copy"],
      expectedTimelines: "Labour Conciliation: 7 to 14 days. ELRC Court trial: 3 to 6 months.",
      statutoryFees: "Labour Office Conciliation: KES 0. ELRC Court Filing Fee: Approx KES 1,000.",
      appealMechanisms: "Appeals against ELRC judgments lie to the Court of Appeal on matters of law.",
      adrOptions: "Court-Annexed Mediation at ELRC prior to formal trial.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "county-labour-conciliation",
          title: "Option A: Conciliation at County Labour Office (Recommended First Step)",
          suitability: "Ideal for fast, cost-free recovery of salary arrears without court litigation.",
          advantages: ["100% free of charge", "Fast resolution (1 to 2 weeks)", "No lawyer required"],
          limitations: ["Requires employer willing to attend meeting"],
          typicalOutcome: "Signed Binding Conciliation Agreement setting payment schedule.",
          estimatedDuration: "7 to 14 days",
          statutoryCost: "KES 0",
        },
        {
          optionKey: "elrc-court-suit",
          title: "Option B: Direct Lawsuit at ELRC Court",
          suitability: "Recommended for high-value claims or where employer refuses conciliation.",
          advantages: ["Can award up to 12 months extra pay for unfair termination", "Enforceable court decree"],
          limitations: ["Takes longer (months)", "May require legal advocate representation"],
          typicalOutcome: "Court judgment for full wages + compensation + interest.",
          estimatedDuration: "3 to 6 months",
          statutoryCost: "Court filing fees",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "school-admission-denial-certificate-withholding": {
    situationSlug: "school-admission-denial-certificate-withholding",
    title: "Denial of School Admission or Certificate Withholding",
    emergencyProtocol: {
      isEmergency: false,
      immediateHotline: "Ministry of Education 020 318581 / CAJ Ombudsman 0800 221349",
      emergencyActionText: "Cite Basic Education Act Section 35. Issue written demand to Principal. Escalate to Sub-County Education Officer and CAJ Ombudsman.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Issue Written Demand Letter referencing Section 35",
          description: "Write formal letter to School Principal citing Section 35 of Basic Education Act 2013 prohibiting certificate retention over fee arrears.",
          responsibleParty: "Parent / Student / Guardian",
          expectedTimeline: "1 day",
          fees: "KES 0",
          actionableTips: [
            "Attach copy of KNEC result slip and student ID details.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 2,
          timeframe: "short_term_1_7d",
          title: "Report to Sub-County Director of Education (SCDE)",
          description: "Submit written complaint to the local Sub-County Director of Education for administrative directive to school principal.",
          responsibleParty: "Sub-County Director of Education",
          prerequisites: ["Copy of Demand Letter", "School Clearance Form"],
          expectedTimeline: "3 to 5 days",
          fees: "KES 0",
          actionableTips: [
            "SCDE has statutory power to order immediate release of KCPE/KCSE certificates.",
          ],
        },
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "Lodge Complaint with CAJ Ombudsman",
          description: "File administrative maladministration complaint with Commission on Administrative Justice.",
          responsibleParty: "Commission on Administrative Justice (CAJ / Ombudsman)",
          expectedTimeline: "7 to 14 days",
          fees: "Free (KES 0)",
          actionableTips: [
            "Call CAJ toll-free 0800 221349 or email complain@ombudsman.go.ke.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 4,
          timeframe: "long_term_7_30d",
          title: "High Court Judicial Review (Order of Mandamus)",
          description: "File Judicial Review application for Order of Mandamus compelling Principal to release certificate.",
          responsibleParty: "High Court of Kenya (Judicial Review Division)",
          expectedTimeline: "30 days",
          fees: "Court filing fees",
          actionableTips: [
            "High Court regularly penalizes principals who unlawfully retain national examination certificates.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "KNEC Result Slip & School Clearance Form",
          description: "Copy of official KNEC result slip and school clearance form indicating fee balance.",
          howToObtain: "Retrieve from school records or KNEC online portal.",
        },
      ],
      officialForms: [
        {
          formName: "CAJ Public Maladministration Complaint Form",
          formCode: "CAJ Form 1",
          issuingBody: "Commission on Administrative Justice",
          purpose: "Compels public school principal to release withheld document.",
          isMandatory: true,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "University / Job Application Deadlines",
          deadlineWindow: "Varies per university/employer intake",
          consequence: "Certificate retention causes loss of tertiary admission or employment opportunity.",
        },
      ],
      witnessInstructions: [],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "School Principal",
          institutionName: "Public School Principal / Board of Management",
          role: "First-line custodian of student certificates.",
          contact: "School Principal Office",
          triggerCondition: "Refusal to release certificate or admit pupil.",
          actionRequired: "Release certificate unconditionally per Basic Education Act.",
        },
        {
          levelNumber: 2,
          levelName: "Education Supervisor",
          institutionName: "Sub-County Director of Education",
          acronym: "SCDE",
          role: "County level Ministry of Education administrator supervising public schools.",
          contact: "Sub-County Education Office",
          triggerCondition: "Principal refuses written demand letter.",
          actionRequired: "Issue administrative directive to school principal.",
        },
        {
          levelNumber: 3,
          levelName: "National Ombudsman",
          institutionName: "Commission on Administrative Justice (CAJ / Ombudsman)",
          acronym: "CAJ",
          role: "Investigates public school maladministration and illegal document retention.",
          contact: "0800 221349 / complain@ombudsman.go.ke",
          triggerCondition: "Continued refusal by school management.",
          actionRequired: "Issue official determination ordering immediate surrender of certificate.",
        },
      ],
      jurisdictionNotes: "Basic Education Act 2013 applies to all public primary and secondary schools in Kenya.",
    },
    proceduralGuidance: {
      startingPoint: "Demand Letter to Principal -> Sub-County Education Office -> CAJ Ombudsman.",
      prerequisites: ["KNEC Index Number", "Student ID / Birth Certificate"],
      expectedTimelines: "SCDE directive: 3 to 5 days. CAJ Ombudsman determination: 14 days.",
      statutoryFees: "SCDE & CAJ Services: Free (KES 0).",
      appealMechanisms: "Appeals to Cabinet Secretary Education or High Court Judicial Review.",
      adrOptions: "Parent-Teacher Association (PTA) mediation for fee settlement plan.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "caj-ombudsman-complaint",
          title: "Option A: Escalate to CAJ Ombudsman & SCDE (Recommended)",
          suitability: "Best for fast, free administrative resolution compelling principal compliance.",
          advantages: ["100% free of charge", "High success rate without court fees"],
          limitations: ["Takes 1 to 2 weeks for formal determination"],
          typicalOutcome: "CAJ orders principal to hand over certificate immediately.",
          estimatedDuration: "7 to 14 days",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "government-service-refusal-delay": {
    situationSlug: "government-service-refusal-delay",
    title: "Arbitrary Refusal or Undue Delay of Public Services",
    emergencyProtocol: {
      isEmergency: false,
      immediateHotline: "CAJ Ombudsman 0800 221349 / Huduma Secretariat 020 6900000",
      emergencyActionText: "Serve formal Article 47 request for written reasons under Fair Administrative Action Act 2015. Escalate to Ombudsman if ignored.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Draft Article 47 Request for Written Reasons",
          description: "Submit formal written letter to Head of Department citing Section 6 Fair Administrative Action Act 2015 requesting written reasons for service delay/refusal.",
          responsibleParty: "Citizen / Applicant",
          expectedTimeline: "1 day",
          fees: "KES 0",
          actionableTips: [
            "Reference your eCitizen application number or receipt tracking ID.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 2,
          timeframe: "short_term_1_7d",
          title: "Wait Statutory 14-Day Response Window",
          description: "Allow 14 days for public officer to supply formal written reasons or issue requested document.",
          responsibleParty: "Public Service Entity (Immigration/KRA/County)",
          expectedTimeline: "14 days",
          fees: "KES 0",
          actionableTips: [
            "Keep stamped copy of original request letter.",
          ],
        },
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "Lodge Maladministration Complaint with CAJ Ombudsman",
          description: "If no response after 14 days, file official complaint with Ombudsman under CAJ Act No. 23 of 2011.",
          responsibleParty: "Commission on Administrative Justice (CAJ)",
          prerequisites: ["Copy of Article 47 Letter", "eCitizen Receipt"],
          expectedTimeline: "7 to 14 days",
          fees: "Free (KES 0)",
          actionableTips: [
            "CAJ will issue a formal inquiry notice to the Principal Secretary or County Executive.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 4,
          timeframe: "long_term_7_30d",
          title: "High Court Judicial Review (Order of Mandamus)",
          description: "File Judicial Review in High Court seeking Order of Mandamus forcing public entity to issue document.",
          responsibleParty: "High Court of Kenya (Judicial Review Division)",
          expectedTimeline: "30+ days",
          fees: "Court filing fees",
          actionableTips: [
            "Court can award damages against non-compliant public officers.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "eCitizen Application & Payment Receipts",
          description: "Copy of original service application and official fee payment receipts.",
          howToObtain: "Export from eCitizen portal or bank receipt slip.",
        },
        {
          category: "documentary",
          title: "Article 47 Request for Reasons Letter",
          description: "Stamped copy of formal letter sent under Fair Administrative Action Act 2015.",
          howToObtain: "Retain receiving stamped copy from government registry.",
        },
      ],
      officialForms: [
        {
          formName: "Article 47 Written Request Form",
          formCode: "FAAA Form 1",
          issuingBody: "Government Registry",
          purpose: "Demands formal reasons for administrative delay or rejection.",
          isMandatory: true,
        },
        {
          formName: "CAJ Administrative Maladministration Complaint",
          formCode: "CAJ Form A",
          issuingBody: "Commission on Administrative Justice",
          purpose: "Triggers Ombudsman inquiry into service delay.",
          isMandatory: false,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "Statutory Response Deadline under FAAA 2015",
          deadlineWindow: "30 days for written reasons (Section 6)",
          consequence: "Failure to provide reasons creates legal presumption of arbitrary action.",
        },
      ],
      witnessInstructions: [],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Department Registry",
          institutionName: "Government Department / County Registry",
          role: "First-line processing agency responsible for service delivery.",
          contact: "Department Registry Desk",
          triggerCondition: "Service delay past Service Delivery Charter timeline.",
          actionRequired: "Process application or issue written reasons under Article 47.",
        },
        {
          levelNumber: 2,
          levelName: "Public Ombudsman",
          institutionName: "Commission on Administrative Justice (CAJ / Ombudsman)",
          acronym: "CAJ",
          role: "National oversight body for administrative justice and service delivery.",
          contact: "0800 221349 / complain@ombudsman.go.ke",
          triggerCondition: "Department fails to respond to Article 47 request within 14 days.",
          actionRequired: "Issue official inquiry and mandate department compliance.",
        },
        {
          levelNumber: 3,
          levelName: "High Court Division",
          institutionName: "High Court of Kenya (Judicial Review Division)",
          acronym: "High Court JR",
          role: "Issues Order of Mandamus forcing public officers to act.",
          contact: "Judiciary Registry",
          triggerCondition: "Continued administrative refusal or Ombudsman non-compliance.",
          actionRequired: "Issue Order of Mandamus compelling document issuance.",
        },
      ],
      jurisdictionNotes: "FAAA 2015 applies to all public officers, ministries, commissions, and county governments in Kenya.",
    },
    proceduralGuidance: {
      startingPoint: "Article 47 Request Letter to Department -> CAJ Ombudsman Portal.",
      prerequisites: ["eCitizen Tracking Reference", "Payment Receipt"],
      expectedTimelines: "Article 47 Window: 14 days. CAJ Determination: 14 to 30 days.",
      statutoryFees: "Article 47 Letter: KES 0. CAJ Complaint: KES 0.",
      appealMechanisms: "Appeals to High Court Judicial Review within 6 months.",
      adrOptions: "CAJ Administrative Conciliation hearing.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "caj-ombudsman-escalation",
          title: "Option A: Escalate to CAJ Ombudsman (Recommended)",
          suitability: "Best for resolving delayed passports, permits, IDs, or title deeds.",
          advantages: ["100% free of charge", "High compliance rate from public officers"],
          limitations: ["Takes 14 to 30 days for full enforcement"],
          typicalOutcome: "Department releases delayed document to clear Ombudsman query.",
          estimatedDuration: "14 to 30 days",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "unlawful-discrimination-harassment": {
    situationSlug: "unlawful-discrimination-harassment",
    title: "Unlawful Discrimination or Harassment",
    emergencyProtocol: {
      isEmergency: false,
      immediateHotline: "NGEC 0800 720187 / KNCHR 0800 720627",
      emergencyActionText: "Document exact incidents and witnesses. File complaint with National Gender and Equality Commission (NGEC) or KNCHR.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Record Detailed Incident Log & Witness Contacts",
          description: "Write down exact date, time, location, discriminatory remarks, names of perpetrators, and witness contacts.",
          responsibleParty: "Complainant",
          expectedTimeline: "1 hour",
          fees: "KES 0",
          actionableTips: [
            "Be specific regarding grounds of discrimination (tribe, gender, disability, religion).",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 2,
          timeframe: "short_term_1_7d",
          title: "Lodge Complaint with NGEC or KNCHR",
          description: "Submit formal complaint to National Gender and Equality Commission or Kenya National Commission on Human Rights.",
          responsibleParty: "National Gender & Equality Commission (NGEC)",
          prerequisites: ["Incident Log", "Witness Details"],
          expectedTimeline: "7 to 14 days",
          fees: "Free (KES 0)",
          actionableTips: [
            "Call NGEC toll-free 0800 720187 or email complaints@ngec.go.ke.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 3,
          timeframe: "long_term_7_30d",
          title: "Constitutional Petition in High Court for Article 27 Violation",
          description: "File Constitutional Petition claiming declaration of violation of fundamental rights and general damages.",
          responsibleParty: "High Court of Kenya (Constitutional Division)",
          expectedTimeline: "30+ days",
          fees: "Court filing fees",
          actionableTips: [
            "High Court can award monetary damages and issue systemic reform orders.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Discriminatory Letters, Rejection Notices, or Emails",
          description: "Written correspondence containing discriminatory bias or exclusion.",
          howToObtain: "Retain copies of job rejections, tenancy refusals, or notices.",
        },
      ],
      officialForms: [
        {
          formName: "NGEC Discrimination Complaint Form",
          formCode: "NGEC Form 1",
          issuingBody: "National Gender and Equality Commission",
          purpose: "Triggers statutory investigation into equality violation.",
          isMandatory: true,
        },
      ],
      timeSensitiveRecords: [],
      witnessInstructions: [
        "Obtain written signed statements from co-workers or bystanders who witnessed harassment.",
      ],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Equality Regulator",
          institutionName: "National Gender and Equality Commission",
          acronym: "NGEC",
          role: "Investigates gender, disability, ethnic, and social status discrimination.",
          contact: "0800 720187 / complaints@ngec.go.ke",
          triggerCondition: "Discriminatory exclusion or harassment.",
          actionRequired: "Conduct investigation and mediate resolution.",
        },
        {
          levelNumber: 2,
          levelName: "Human Rights Commission",
          institutionName: "Kenya National Commission on Human Rights",
          acronym: "KNCHR",
          role: "National human rights watchdog conducting public inquiries.",
          contact: "0800 720627 / complaint@knchr.org",
          triggerCondition: "Systemic human rights violations.",
          actionRequired: "Issue human rights determination and support legal petition.",
        },
      ],
      jurisdictionNotes: "Article 27 applies universally to both state and private entities in Kenya.",
    },
    proceduralGuidance: {
      startingPoint: "Document Incident Log -> NGEC / KNCHR Complaint Desk.",
      prerequisites: ["Incident Log", "Witness Details"],
      expectedTimelines: "NGEC Investigation: 14 to 30 days.",
      statutoryFees: "NGEC & KNCHR: Free (KES 0).",
      appealMechanisms: "Appeals to High Court Constitutional Division.",
      adrOptions: "NGEC Conciliation and Mediation Sessions.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "ngec-complaint-filing",
          title: "Option A: File Complaint with NGEC (Recommended)",
          suitability: "Best for accessible, free mediation and regulatory corrective action.",
          advantages: ["100% free", "Focuses on systemic reform and official apology"],
          limitations: ["Relies on voluntary conciliation before court escalation"],
          typicalOutcome: "Mediated settlement + policy reform by offending entity.",
          estimatedDuration: "14 to 30 days",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "forced-eviction-land-grabbing": {
    situationSlug: "forced-eviction-land-grabbing",
    title: "Forced Land Demolition or Illegal Property Grabbing",
    emergencyProtocol: {
      isEmergency: true,
      immediateHotline: "Environment & Land Court Emergency Registry 0730 181600 / NLC 020 2718050",
      emergencyActionText: "Do NOT physically battle bulldozers. File urgent ex-parte application at Environment & Land Court for interim injunction. Report illegal demolition to police.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "File Urgent Ex-Parte Injunction at ELC Court",
          description: "Instruct advocate to file urgent certificate of urgency application at Environment & Land Court seeking restraining order against demolition.",
          responsibleParty: "Environment and Land Court (ELC)",
          prerequisites: ["Title Deed / Allotment Letter", "Photos of Demolition Threat"],
          expectedTimeline: "2 to 6 hours",
          fees: "Court filing fee",
          actionableTips: [
            "ELC duty judge can issue emergency stay order on the same day.",
          ],
        },
        {
          stepNumber: 2,
          timeframe: "immediate_0_24h",
          title: "Serve Injunction Order on Police Commander & Demolition Crew",
          description: "Serve stamped court order on local Sub-County Police Commander (SCPC) to withdraw police protection from demolition crew.",
          responsibleParty: "Court Process Server / Tenant Advocate",
          expectedTimeline: "Immediate upon issuance",
          fees: "Process server fee",
          actionableTips: [
            "Police are legally bound to enforce court injunction orders immediately.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "Lodge Land Grabbing Dispute with National Land Commission (NLC)",
          description: "Submit complaint to NLC for review of illegal land allocations and title revocations under Land Act 2012.",
          responsibleParty: "National Land Commission (NLC)",
          prerequisites: ["Title Documents", "Historical Search Record"],
          expectedTimeline: "14 to 30 days",
          fees: "KES 0",
          actionableTips: [
            "NLC holds statutory authority to investigate historical land grabbing and revoke fraudulent titles.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 4,
          timeframe: "long_term_7_30d",
          title: "ELC Full Suit for Mandatory Compensation & Title Cancellation",
          description: "Prosecute full land ownership trial to cancel fraudulent titles and recover full replacement value for demolished structures.",
          responsibleParty: "Environment and Land Court",
          expectedTimeline: "3 to 12 months",
          fees: "Court trial fees",
          actionableTips: [
            "Article 40 mandates prompt payment of full and just compensation prior to land taking.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Title Deed, Allotment Letter, & Official Search Record",
          description: "Certified land registry search showing registered ownership and encumbrance status.",
          howToObtain: "Conduct official search on Ardhisasa portal or Ministry of Lands registry.",
          timeSensitivity: "Immediate.",
        },
        {
          category: "digital",
          title: "Photos / Drone / Video of Bulldozers & Demolition Damage",
          description: "High-resolution media capturing equipment, heavy machinery registration plates, and damaged buildings.",
          howToObtain: "Capture photos from a safe distance.",
        },
      ],
      officialForms: [
        {
          formName: "ELC Certificate of Urgency & Notice of Motion",
          formCode: "ELC Form 1",
          issuingBody: "Environment and Land Court",
          purpose: "Obtain same-day emergency restraining order against demolition.",
          isMandatory: true,
        },
        {
          formName: "NLC Historical Land Injustice Complaint Form",
          formCode: "NLC Form A",
          issuingBody: "National Land Commission",
          purpose: "Triggers statutory investigation into illegal title issuance.",
          isMandatory: false,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "Land Act Section 152G Notice Period",
          deadlineWindow: "3 months statutory notice required before public land eviction",
          consequence: "Demolitions conducted without 3-month written notice are illegal.",
        },
      ],
      witnessInstructions: [],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Emergency Land Court",
          institutionName: "Environment and Land Court (ELC)",
          acronym: "ELC",
          role: "Specialized High Court division for emergency land injunctions.",
          contact: "0730 181600 / Judiciary ELC Registry",
          triggerCondition: "Active demolition threat or land grabbing.",
          actionRequired: "Issue emergency status quo order barring demolition.",
        },
        {
          levelNumber: 2,
          levelName: "Land Commission",
          institutionName: "National Land Commission",
          acronym: "NLC",
          role: "Constitutional commission investigating public land grabbing and title validity.",
          contact: "020 2718050 / info@landcommission.go.ke",
          triggerCondition: "Fraudulent title deeds issued over community/public land.",
          actionRequired: "Review title validity and order revocation.",
        },
      ],
      jurisdictionNotes: "ELC holds exclusive jurisdiction under Article 162(2)(b) for all land and environment disputes in Kenya.",
    },
    proceduralGuidance: {
      startingPoint: "Urgent Certificate of Urgency at ELC Registry -> Ardhisasa Official Search.",
      prerequisites: ["Title Deed / Allotment Letter", "Ardhisasa Official Search"],
      expectedTimelines: "Emergency Injunction: 2 to 6 hours. Full Trial: 6 to 12 months.",
      statutoryFees: "ELC Filing Fee: Approx KES 2,500. Ardhisasa Search Fee: KES 500.",
      appealMechanisms: "Appeals to Court of Appeal within 14 days.",
      adrOptions: "NLC Alternative Dispute Resolution Mechanism.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "elc-emergency-injunction",
          title: "Option A: Urgent Injunction at ELC Court (Crucial First Step)",
          suitability: "Essential when bulldozers or land grabbers threaten physical destruction.",
          advantages: ["Same-day restraining order", "Police obligated to enforce stay"],
          limitations: ["Requires advocate drafting"],
          typicalOutcome: "Interim injunction stopping demolition pending full hearing.",
          estimatedDuration: "2 to 6 hours",
          statutoryCost: "Court filing fees",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "protest-assembly-interference": {
    situationSlug: "protest-assembly-interference",
    title: "Interference with Peaceful Assembly, Protest, or Petition",
    emergencyProtocol: {
      isEmergency: true,
      immediateHotline: "LSK Emergency Helpline 0800 720434 / IPOA 1559 / KNCHR 0800 720627",
      emergencyActionText: "Cite Article 37. Display stamped Public Order Act 3-day notification letter. Contact LSK Legal Aid helpline if teargassed or arrested.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Produce Stamped Public Order Act 3-Day Notification Letter",
          description: "Show police officers the official station receiving stamp confirming 3 days prior notification under Section 5 Public Order Act (Cap 56).",
          responsibleParty: "Protest Organizer / Citizen",
          expectedTimeline: "Immediate",
          fees: "KES 0",
          actionableTips: [
            "In Kenya, citizens only need to NOTIFY police 3 days prior — you do NOT need police permission.",
          ],
        },
        {
          stepNumber: 2,
          timeframe: "immediate_0_24h",
          title: "Call LSK Emergency Legal Aid Hotline",
          description: "If teargassed, blocked, or arrested, phone Law Society of Kenya emergency line (0800 720434) for rapid advocate dispatch.",
          responsibleParty: "Law Society of Kenya (LSK)",
          expectedTimeline: "30 minutes to 2 hours",
          fees: "Free (KES 0)",
          actionableTips: [
            "LSK dispatches volunteer advocates to police stations to secure free bond for peaceful marchers.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "Lodge Misconduct Complaint with IPOA",
          description: "Report unlawful police dispersal, teargassing, or assault to Independent Policing Oversight Authority.",
          responsibleParty: "IPOA",
          prerequisites: ["Police Notification Stamp", "Officer Names / Station"],
          expectedTimeline: "1 to 3 days",
          fees: "Free (KES 0)",
          actionableTips: [
            "IPOA can prosecute police commanders who issue illegal dispersal orders against peaceful picketers.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 4,
          timeframe: "long_term_7_30d",
          title: "High Court Constitutional Petition for Article 37 Rights",
          description: "File petition seeking High Court declaration that police interference was unconstitutional and claiming damages.",
          responsibleParty: "High Court of Kenya (Constitutional Division)",
          expectedTimeline: "30+ days",
          fees: "Court process fees (covered by public interest advocate)",
          actionableTips: [
            "High Court routinely strikes down illegal police bans on peaceful demonstrations.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Stamped Public Order Act 3-Day Notification Letter",
          description: "Official written notification submitted to Regulating Officer 3 days prior.",
          howToObtain: "Retain stamped duplicate from station desk.",
          timeSensitivity: "3 days prior to assembly.",
        },
        {
          category: "digital",
          title: "Video / Photographic Evidence of Peaceful March",
          description: "Footage demonstrating peaceful, unarmed assembly prior to police teargassing.",
          howToObtain: "Capture video footage showing marchers holding placards without weapons.",
        },
      ],
      officialForms: [
        {
          formName: "Public Order Act Section 5 Notification Form",
          formCode: "POA Form 1",
          issuingBody: "National Police Service / Sub-County Commander",
          purpose: "Statutory notice to police of intended public march or petition.",
          isMandatory: true,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "3-Day Statutory Notification Period",
          deadlineWindow: "At least 3 days before public meeting",
          consequence: "Notice delivered under 3 days allows police to cite statutory non-compliance.",
        },
      ],
      witnessInstructions: [
        "Obtain statements from civil society observers or journalists monitoring the protest.",
      ],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Legal Aid First Responders",
          institutionName: "Law Society of Kenya (LSK)",
          acronym: "LSK",
          role: "Dispatches rapid response advocates to police stations to represent arrested protesters.",
          contact: "0800 720434 / info@lsk.or.ke",
          triggerCondition: "Arrest, teargassing, or blockading of peaceful march.",
          actionRequired: "Dispatch advocate to station and secure release on free bond.",
        },
        {
          levelNumber: 2,
          levelName: "Police Oversight Authority",
          institutionName: "Independent Policing Oversight Authority",
          acronym: "IPOA",
          role: "Investigates illegal police dispersal orders and brutality.",
          contact: "1559 / info@ipoa.go.ke",
          triggerCondition: "Teargassing or violence used against peaceful demonstrators.",
          actionRequired: "Investigate station commanders and recommend criminal charges.",
        },
        {
          levelNumber: 3,
          levelName: "Constitutional High Court",
          institutionName: "High Court of Kenya (Constitutional Division)",
          acronym: "High Court",
          role: "Protects Article 37 fundamental freedoms and awards constitutional damages.",
          contact: "Judiciary Constitutional Division Registry",
          triggerCondition: "Systemic police bans or unlawful assembly prosecutions.",
          actionRequired: "Issue constitutional declarations affirming right to assemble.",
        },
      ],
      jurisdictionNotes: "Article 37 rights are fundamental and cannot be restricted by police administrative discretion.",
    },
    proceduralGuidance: {
      startingPoint: "Public Order Act Notification -> LSK Emergency Line 0800 720434 -> IPOA Complaint.",
      prerequisites: ["Stamped Notification Copy", "National ID"],
      expectedTimelines: "LSK advocate dispatch: 30-60 mins. IPOA Inquiry: 14 to 30 days.",
      statutoryFees: "LSK & IPOA Services: Free (KES 0).",
      appealMechanisms: "Appeals to High Court Constitutional Division.",
      adrOptions: "Stakeholder Dialogue between Protest Organizers and County Police Commander.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "lsk-rapid-legal-dispatch",
          title: "Option A: Call LSK Emergency Legal Aid Hotline (Recommended First Step)",
          suitability: "Best for immediate legal protection during active protest dispersals or arrests.",
          advantages: ["100% free legal representation", "Immediate advocate arrival at police station"],
          limitations: ["Depends on regional LSK chapter volunteer availability"],
          typicalOutcome: "Protesters released on free police bond within hours.",
          estimatedDuration: "1 to 4 hours",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "police-brutality-torture-in-custody": {
    situationSlug: "police-brutality-torture-in-custody",
    title: "Police Torture, Assault or Brutality in Custody",
    emergencyProtocol: {
      isEmergency: true,
      immediateHotline: "IMLU 0800 721401 / IPOA 1559 / KNCHR 0800 720627",
      emergencyActionText: "Seek medical care immediately. Request official Medical P3 Form stamped by doctor. File urgent complaint with IPOA and IMLU for forensic documentation.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Obtain Urgent Medical Care & Independent Examination",
          description: "Visit hospital immediately for emergency treatment and independent recording of bodily injuries, bruises, or fractures.",
          responsibleParty: "Medical Doctor / Hospital Emergency Unit",
          expectedTimeline: "Immediate",
          fees: "Medical treatment costs",
          actionableTips: [
            "Ensure doctor notes exact cause of trauma and preserves medical discharge summary.",
          ],
        },
        {
          stepNumber: 2,
          timeframe: "immediate_0_24h",
          title: "Secure Stamped Police Medical P3 Form",
          description: "Obtain official Medical Examination Form P3 from police station desk or IMLU medical doctor.",
          responsibleParty: "Police Station Desk / Independent Medico-Legal Unit (IMLU)",
          expectedTimeline: "1 day",
          fees: "Free (KES 0)",
          actionableTips: [
            "Form P3 must be completed and stamped by a certified medical doctor for court admissibility.",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "Report to IPOA & IMLU Forensic Desk",
          description: "Submit formal criminal complaint under Protection from Torture Act 2017 to IPOA and Independent Medico-Legal Unit.",
          responsibleParty: "IPOA / IMLU Forensic Desk",
          prerequisites: ["P3 Form", "Hospital Notes", "Officer Details"],
          expectedTimeline: "1 to 3 days",
          fees: "Free (KES 0)",
          actionableTips: [
            "Call IMLU toll-free 0800 721401 for free legal representation and forensic medical documentation.",
          ],
        },
      ],
      longTermActions: [
        {
          stepNumber: 4,
          timeframe: "long_term_7_30d",
          title: "Criminal Prosecution of Officers & High Court Damage Petition",
          description: "Prosecute individual officers under Protection from Torture Act (up to 25 yrs prison) and file High Court petition for monetary compensation.",
          responsibleParty: "Director of Public Prosecutions (ODPP) / High Court",
          expectedTimeline: "30+ days",
          fees: "Legal representation fees (covered by IMLU/KNCHR for indigent)",
          actionableTips: [
            "High Court regularly awards millions in damages for custodial torture.",
          ],
        },
      ],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Medical Examination Form P3 & Hospital Records",
          description: "Official stamped P3 Form detailing physical injuries and hospital treatment receipts.",
          howToObtain: "Obtain from police station or IMLU doctor.",
          timeSensitivity: "Crucial within 48 hours before physical bruises fade.",
        },
        {
          category: "digital",
          title: "High-Resolution Injury Photographs",
          description: "Timestamped photos showing physical wounds, lacerations, or swelling.",
          howToObtain: "Photograph wounds under good lighting with timestamp enabled.",
        },
      ],
      officialForms: [
        {
          formName: "Kenya Police Medical Examination Form",
          formCode: "Form P3",
          issuingBody: "National Police Service / Ministry of Health",
          purpose: "Primary statutory medical evidence of bodily assault.",
          isMandatory: true,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "P3 Medical Examination Window",
          deadlineWindow: "As soon as possible (ideally within 24-48 hours)",
          consequence: "Fading bruises or healed tissue weaken forensic medical proof.",
        },
      ],
      witnessInstructions: [
        "Record names of cellmates or bystanders who witnessed officers administering beatings.",
      ],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Forensic Medical Unit",
          institutionName: "Independent Medico-Legal Unit (IMLU)",
          acronym: "IMLU",
          role: "Specialized NGO providing free forensic medical documentation and legal aid for torture victims.",
          contact: "0800 721401 (Toll Free) / info@imlu.org",
          triggerCondition: "Custodial violence, torture, or police shooting.",
          actionRequired: "Conduct forensic examination and provide free legal representation.",
        },
        {
          levelNumber: 2,
          levelName: "Policing Oversight",
          institutionName: "Independent Policing Oversight Authority",
          acronym: "IPOA",
          role: "Statutory authority investigating police brutality and recommending officer criminal prosecution.",
          contact: "1559 / info@ipoa.go.ke",
          triggerCondition: "Assault or injury inflicted by police officer.",
          actionRequired: "Investigate and forward file to ODPP for prosecution.",
        },
        {
          levelNumber: 3,
          levelName: "Constitutional Court",
          institutionName: "High Court of Kenya (Human Rights Division)",
          acronym: "High Court",
          role: "Awards constitutional damages against the State for torture.",
          contact: "Judiciary Human Rights Division",
          triggerCondition: "Violation of Article 25 (Freedom from Torture).",
          actionRequired: "Award monetary compensation and order state-funded rehabilitation.",
        },
      ],
      jurisdictionNotes: "Article 25(a) freedom from torture is absolute and non-derogable under the Constitution of Kenya.",
    },
    proceduralGuidance: {
      startingPoint: "Hospital Casualty -> P3 Form -> IMLU Hotline 0800 721401 -> IPOA.",
      prerequisites: ["Medical P3 Form", "Hospital Discharge Notes"],
      expectedTimelines: "IPOA Investigation: 30 to 60 days. High Court Petition: 3 to 12 months.",
      statutoryFees: "P3 Form: KES 0. IMLU & IPOA Assistance: KES 0.",
      appealMechanisms: "Appeals to High Court / Court of Appeal.",
      adrOptions: "None — Torture is a non-compoundable serious criminal offense.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "imlu-ipoa-forensic-route",
          title: "Option A: Escalate via IMLU & IPOA Forensic Legal Aid (Recommended)",
          suitability: "Essential for all victims of police assault or custodial torture.",
          advantages: ["100% free legal and medical aid", "Independent forensic documentation"],
          limitations: ["Criminal investigations take time"],
          typicalOutcome: "Criminal prosecution of officer + High Court damage award.",
          estimatedDuration: "1 to 3 months",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },

  "public-information-refusal-denial": {
    situationSlug: "public-information-refusal-denial",
    title: "Denial of Access to Public Records or Budget Documents",
    emergencyProtocol: {
      isEmergency: false,
      immediateHotline: "CAJ ATI Unit 0800 221349",
      emergencyActionText: "Draft formal Access to Information request under Act 31 of 2016. If ignored after 21 working days, lodge appeal with CAJ Ombudsman.",
    },
    resolutionPathways: {
      immediateActions: [
        {
          stepNumber: 1,
          timeframe: "immediate_0_24h",
          title: "Draft & Serve Formal ATI Request Letter",
          description: "Submit formal written request addressed to Designated Information Officer under Section 8 of Access to Information Act 2016.",
          responsibleParty: "Citizen / Applicant",
          expectedTimeline: "1 day",
          fees: "KES 0",
          actionableTips: [
            "Specify requested public records clearly (e.g., County Procurement Tender Awards 2025/2026).",
          ],
        },
      ],
      shortTermActions: [
        {
          stepNumber: 2,
          timeframe: "short_term_1_7d",
          title: "Track 21 Working Days Statutory Deadline",
          description: "Under Section 9 of ATI Act 2016, public entity MUST respond within 21 working days (or 48 hours if life/liberty involved).",
          responsibleParty: "Public Entity Information Officer",
          expectedTimeline: "21 working days",
          fees: "Reasonable reproduction cost only (e.g. printing fee KES 5/page)",
          actionableTips: [
            "Retain stamped receiving copy of ATI request.",
          ],
        },
        {
          stepNumber: 3,
          timeframe: "short_term_1_7d",
          title: "Lodge Review Appeal with CAJ Ombudsman",
          description: "If request is refused or ignored after 21 working days, lodge formal appeal with CAJ Ombudsman under Section 14 ATI Act 2016.",
          responsibleParty: "Commission on Administrative Justice (CAJ — ATI Oversight)",
          prerequisites: ["Copy of Stamped ATI Request Letter"],
          expectedTimeline: "14 to 30 days",
          fees: "Free (KES 0)",
          actionableTips: [
            "CAJ orders carry statutory weight equivalent to an order of the High Court.",
          ],
        },
      ],
      longTermActions: [],
    },
    evidenceAndDocumentation: {
      evidenceItems: [
        {
          category: "documentary",
          title: "Stamped ATI Request Letter & Delivery Receipt",
          description: "Copy of original information request letter showing official receiving stamp.",
          howToObtain: "Retain receiving copy from public registry.",
        },
      ],
      officialForms: [
        {
          formName: "ATI Formal Information Application Form",
          formCode: "ATI Form 1",
          issuingBody: "Commission on Administrative Justice / Public Entity",
          purpose: "Statutory application for public record access under ATI Act 2016.",
          isMandatory: true,
        },
      ],
      timeSensitiveRecords: [
        {
          item: "21 Working Days Statutory Window",
          deadlineWindow: "21 working days from receipt",
          consequence: "Failure to respond constitutes statutory refusal, opening immediate right of CAJ appeal.",
        },
      ],
      witnessInstructions: [],
    },
    institutionNavigation: {
      escalationLevels: [
        {
          levelNumber: 1,
          levelName: "Information Officer",
          institutionName: "Public Entity Designated Information Officer",
          role: "Statutory custodian responsible for releasing public records.",
          contact: "Public Entity Registry / CEO Office",
          triggerCondition: "Citizen request for public procurement, budget, or policy records.",
          actionRequired: "Release information or provide statutory grounds for redaction within 21 days.",
        },
        {
          levelNumber: 2,
          levelName: "Appellate Ombudsman",
          institutionName: "Commission on Administrative Justice (CAJ — ATI Unit)",
          acronym: "CAJ",
          role: "National oversight and enforcement body for Access to Information Act.",
          contact: "0800 221349 / ati@ombudsman.go.ke",
          triggerCondition: "Information request ignored or unjustifiably refused.",
          actionRequired: "Issue binding order commanding immediate disclosure of public records.",
        },
      ],
      jurisdictionNotes: "Access to Information Act 2016 binds all national and county government bodies.",
    },
    proceduralGuidance: {
      startingPoint: "ATI Request Letter to Entity -> 21 Days Waiting Window -> CAJ ATI Appeal Desk.",
      prerequisites: ["National ID", "Clear Description of Requested Records"],
      expectedTimelines: "Entity response: 21 working days. CAJ Appeal order: 30 days.",
      statutoryFees: "Application Fee: KES 0. Copying Costs: KES 5 per page max.",
      appealMechanisms: "Appeals against CAJ orders lie to the High Court within 30 days.",
      adrOptions: "CAJ Information Officer Mediation.",
    },
    decisionSupport: {
      options: [
        {
          optionKey: "caj-ati-appeal",
          title: "Option A: Escalate to CAJ ATI Oversight Unit (Recommended)",
          suitability: "Best for citizens, journalists, and CBOs seeking public records.",
          advantages: ["100% free statutory enforcement", "Binding legal order issued"],
          limitations: ["Requires waiting for 21-day initial period to elapse"],
          typicalOutcome: "CAJ orders public entity to release records unconditionally.",
          estimatedDuration: "21 to 45 days total",
          statutoryCost: "KES 0",
        },
      ],
      legalDisclaimer: DISCLAIMER_TEXT,
    },
  },
};

/**
 * Get full Situation Resolution for a given slug.
 */
export function getSituationResolution(slug: string): SituationResolution | undefined {
  return SITUATION_RESOLUTIONS[slug];
}

/**
 * Helper to get all resolutions.
 */
export function getAllResolutions(): SituationResolution[] {
  return Object.values(SITUATION_RESOLUTIONS);
}
