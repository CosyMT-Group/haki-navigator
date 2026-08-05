/**
 * Haki Navigator — Canonical Knowledge Platform (CKP) Specification
 * 
 * Version: 1.0 (Sprint 4)
 * Governed By:
 * - Frozen DAC v1.0 & Database Evolution Constitution
 * - Frozen PIC v1.0 & Platform Impact Rule (PIR)
 */

export interface CkpKnowledgeMapping {
  lifeEventId: string;
  ckmEntityIds: string[];
  governingLawCkmId?: string;
  primaryInstitutionCkmId?: string;
  requiredDocumentCkmIds: string[];
  intentSlugMatch: string;
  udreRuleSetId?: string;
}

export interface CkpAuditSummary {
  totalCkmEntities: number;
  verifiedEntitiesCount: number;
  unverifiedEntitiesCount: number;
  orphanEntitiesCount: number;
  mappedLifeEventsCount: number;
  canonicalCoverageRate: number; // percentage
}

/**
 * Mapping CKM Authoritative Knowledge to Citizen Life Events
 */
export const CKP_LIFE_EVENT_MAPPINGS: CkpKnowledgeMapping[] = [
  {
    lifeEventId: "le-birth-02",
    ckmEntityIds: ["ckm-law-cap149", "ckm-art-birth-cert", "ckm-faq-birth-01"],
    governingLawCkmId: "ckm-law-cap149",
    primaryInstitutionCkmId: "ckm-org-crs",
    requiredDocumentCkmIds: ["ckm-doc-birth-notification", "ckm-doc-parent-id"],
    intentSlugMatch: "birth-certificate",
    udreRuleSetId: "udre-birth-cert-eligibility",
  },
  {
    lifeEventId: "le-youth-01",
    ckmEntityIds: ["ckm-law-cap107", "ckm-art-national-id", "ckm-faq-id-01"],
    governingLawCkmId: "ckm-law-cap107",
    primaryInstitutionCkmId: "ckm-org-nrb",
    requiredDocumentCkmIds: ["ckm-doc-birth-cert", "ckm-doc-parent-id-copy"],
    intentSlugMatch: "lost-id",
    udreRuleSetId: "udre-national-id-rules",
  },
  {
    lifeEventId: "le-youth-02",
    ckmEntityIds: ["ckm-law-tax-proc", "ckm-art-kra-pin"],
    governingLawCkmId: "ckm-law-tax-proc",
    primaryInstitutionCkmId: "ckm-org-kra",
    requiredDocumentCkmIds: ["ckm-doc-national-id"],
    intentSlugMatch: "kra-pin-registration",
    udreRuleSetId: "udre-kra-pin-rules",
  },
  {
    lifeEventId: "le-emp-01",
    ckmEntityIds: ["ckm-law-nps-act", "ckm-art-good-conduct"],
    governingLawCkmId: "ckm-law-nps-act",
    primaryInstitutionCkmId: "ckm-org-dci",
    requiredDocumentCkmIds: ["ckm-doc-national-id"],
    intentSlugMatch: "good-conduct",
  },
  {
    lifeEventId: "le-biz-01",
    ckmEntityIds: ["ckm-law-companies-act", "ckm-art-business-reg"],
    governingLawCkmId: "ckm-law-companies-act",
    primaryInstitutionCkmId: "ckm-org-brs",
    requiredDocumentCkmIds: ["ckm-doc-national-id", "ckm-doc-kra-pin"],
    intentSlugMatch: "business-registration",
  },
  {
    lifeEventId: "le-land-01",
    ckmEntityIds: ["ckm-law-land-reg", "ckm-art-land-search"],
    governingLawCkmId: "ckm-law-land-reg",
    primaryInstitutionCkmId: "ckm-org-lands",
    requiredDocumentCkmIds: ["ckm-doc-national-id", "ckm-doc-kra-pin", "ckm-doc-title-deed-copy"],
    intentSlugMatch: "land-search",
  },
  {
    lifeEventId: "le-health-01",
    ckmEntityIds: ["ckm-law-sha-act-2023", "ckm-art-sha-enrolment"],
    governingLawCkmId: "ckm-law-sha-act-2023",
    primaryInstitutionCkmId: "ckm-org-sha",
    requiredDocumentCkmIds: ["ckm-doc-national-id"],
    intentSlugMatch: "sha-registration",
  },
  {
    lifeEventId: "le-travel-01",
    ckmEntityIds: ["ckm-law-immigration-act", "ckm-art-passport-app"],
    governingLawCkmId: "ckm-law-immigration-act",
    primaryInstitutionCkmId: "ckm-org-immigration",
    requiredDocumentCkmIds: ["ckm-doc-birth-cert", "ckm-doc-national-id", "ckm-doc-recommender-id"],
    intentSlugMatch: "passport-application",
  },
  {
    lifeEventId: "le-estate-01",
    ckmEntityIds: ["ckm-law-cap160", "ckm-art-probate-succession"],
    governingLawCkmId: "ckm-law-cap160",
    primaryInstitutionCkmId: "ckm-org-judiciary",
    requiredDocumentCkmIds: ["ckm-doc-death-cert", "ckm-doc-title-deeds", "ckm-doc-chief-letter"],
    intentSlugMatch: "succession-probate",
  },
];
