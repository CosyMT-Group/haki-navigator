/**
 * Haki Navigator — Citizen Digital Twin Projection Model
 * 
 * Version: 1.0 (Sprint 4)
 * Governed By:
 * - Frozen DAC v1.0 & Database Evolution Constitution
 * - Frozen PIC v1.0 & Platform Impact Rule (PIR)
 */

export interface CitizenDocumentStatus {
  documentType: string;
  documentNumber?: string;
  isVerified: boolean;
  issuedDate?: string;
  expiryDate?: string;
  issuingAuthority: string;
}

export interface DigitalTwinAction {
  actionId: string;
  title: string;
  category: "PENDING" | "RECOMMENDED" | "UPCOMING_DEADLINE" | "ALERT";
  description: string;
  targetEventId: string;
  targetIntentSlug: string;
  urgency: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  dueDate?: string;
}

export interface CitizenDigitalTwinProfile {
  citizenId: string;
  nationalIdNumber?: string;
  kraPinNumber?: string;
  shaNumber?: string;
  currentLifeStage: string;
  completedLifeEvents: {
    eventId: string;
    eventTitle: string;
    completedAt: string;
    verificationStatus: "VERIFIED" | "SELF_REPORTED";
  }[];
  activeDocuments: CitizenDocumentStatus[];
  pendingActions: DigitalTwinAction[];
  recommendedActions: DigitalTwinAction[];
  upcomingDeadlines: DigitalTwinAction[];
  systemAlerts: DigitalTwinAction[];
  emergencyProfile: {
    bloodGroup?: string;
    emergencyContactsCount: number;
    preferredCounty: string;
    isShaActive: boolean;
  };
  journeyHistorySummary: {
    totalJourneysStarted: number;
    totalJourneysCompleted: number;
    lastActiveJourneyTitle?: string;
    lastActiveTimestamp?: string;
  };
}

/**
 * Generates a structured Citizen Digital Twin Projection
 */
export function buildSampleCitizenDigitalTwinProfile(
  citizenId: string = "citizen-sample-001"
): CitizenDigitalTwinProfile {
  return {
    citizenId,
    nationalIdNumber: "28475920",
    kraPinNumber: "A019284752Z",
    shaNumber: "SHA-KE-8492019",
    currentLifeStage: "Youth",
    completedLifeEvents: [
      {
        eventId: "le-birth-02",
        eventTitle: "Birth Certificate Application",
        completedAt: "2010-05-12T00:00:00Z",
        verificationStatus: "VERIFIED",
      },
      {
        eventId: "le-youth-01",
        eventTitle: "National ID Card Application (Maisha Namba)",
        completedAt: "2018-09-20T00:00:00Z",
        verificationStatus: "VERIFIED",
      },
      {
        eventId: "le-youth-02",
        eventTitle: "KRA PIN Registration",
        completedAt: "2019-01-15T00:00:00Z",
        verificationStatus: "VERIFIED",
      },
      {
        eventId: "le-health-01",
        eventTitle: "SHA Taifa Care Contribution & Benefit Claim",
        completedAt: "2024-03-01T00:00:00Z",
        verificationStatus: "VERIFIED",
      },
    ],
    activeDocuments: [
      {
        documentType: "National ID",
        documentNumber: "28475920",
        isVerified: true,
        issuedDate: "2018-09-20",
        issuingAuthority: "National Registration Bureau",
      },
      {
        documentType: "KRA PIN Certificate",
        documentNumber: "A019284752Z",
        isVerified: true,
        issuedDate: "2019-01-15",
        issuingAuthority: "Kenya Revenue Authority",
      },
      {
        documentType: "SHA Health Registration",
        documentNumber: "SHA-KE-8492019",
        isVerified: true,
        issuedDate: "2024-03-01",
        issuingAuthority: "Social Health Authority",
      },
    ],
    pendingActions: [
      {
        actionId: "act-01",
        title: "Complete Passport Application Biometrics",
        category: "PENDING",
        description: "Visit Nyayo House Immigration counter for finger biometric capture",
        targetEventId: "le-travel-01",
        targetIntentSlug: "passport-application",
        urgency: "HIGH",
        dueDate: "2026-08-15",
      },
    ],
    recommendedActions: [
      {
        actionId: "act-rec-01",
        title: "Register Business Name on BRS Portal",
        category: "RECOMMENDED",
        description: "Official sole proprietorship or company registration",
        targetEventId: "le-biz-01",
        targetIntentSlug: "business-registration",
        urgency: "MEDIUM",
      },
      {
        actionId: "act-rec-02",
        title: "Conduct Official Land Title Search",
        category: "RECOMMENDED",
        description: "Verify property details on Ardhisasa platform before purchase",
        targetEventId: "le-land-01",
        targetIntentSlug: "land-search",
        urgency: "LOW",
      },
    ],
    upcomingDeadlines: [
      {
        actionId: "act-dead-01",
        title: "Annual KRA Tax Return Filing",
        category: "UPCOMING_DEADLINE",
        description: "File annual individual income tax or Nil return on iTax",
        targetEventId: "le-fin-01",
        targetIntentSlug: "annual-tax-return",
        urgency: "CRITICAL",
        dueDate: "2026-06-30",
      },
    ],
    systemAlerts: [
      {
        actionId: "act-alert-01",
        title: "Monthly SHA Taifa Care Contribution Due",
        category: "ALERT",
        description: "Pay KES 300 monthly contribution to maintain full hospital cover",
        targetEventId: "le-health-01",
        targetIntentSlug: "sha-registration",
        urgency: "HIGH",
      },
    ],
    emergencyProfile: {
      bloodGroup: "O+",
      emergencyContactsCount: 3,
      preferredCounty: "Nairobi",
      isShaActive: true,
    },
    journeyHistorySummary: {
      totalJourneysStarted: 6,
      totalJourneysCompleted: 4,
      lastActiveJourneyTitle: "Passport Application Guidance",
      lastActiveTimestamp: "2026-07-25T14:30:00Z",
    },
  };
}
