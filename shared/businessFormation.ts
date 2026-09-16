/**
 * Transport types for database-backed business-formation content.
 * Real-world values are deliberately stored in CKM records, never here.
 */
export interface BusinessEntityType {
  key: string;
  label: string;
  summary: string;
  liability: string;
  ownership: string;
  governance: string;
  registrationRoute: string;
  sourceUrl: string;
  sourceName: string;
  lastVerifiedAt: Date | string | null;
  journeyTemplateSlug: string | null;
  hasJourney: boolean;
}

export interface BusinessFormationQuestion {
  id: string;
  question: string;
  options: { label: string; value: string }[];
}
