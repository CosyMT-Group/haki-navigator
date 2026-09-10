// Institutional Reporting & Reference Layer — adapter contract.
//
// This is the seam the whole feature exists to protect: the Emergency
// Engine (server/routers/emergency.ts) only ever talks to this interface.
// It never imports SimulatedPoliceAdapter directly, and it never contains
// any institution-specific logic (no NPS station lists, no OB number
// formats, nothing police-specific at all). When NPS eventually opens a
// real integration, a new NpsPoliceAdapter implements this same interface
// and gets swapped in at the single call site that constructs an adapter —
// nothing in Incident/IncidentSubject/IncidentDimension/InstitutionalReport
// changes.
//
// Sourced from the real Kenyan OB investigation (see migration 0052's own
// header comment for citations): an OB number is a reporting/audit anchor
// at a specific station, never a case/investigation/verdict. This contract
// is deliberately institution-agnostic — "police" is the first
// specialization, not a police-only shape (Section 18/20 of the directive
// this was built against).

export type InstitutionType =
  | "police"
  // Future specializations reuse this exact contract, not a rewrite:
  | "hospital"
  | "child_protection"
  | "gbv_referral"
  | "fire_rescue"
  | "disaster_authority"
  // Added for the Emergency Architecture multi-case/reference model pass:
  // an ambulance/EMS transport reference is a distinct official reference
  // from the hospital admission it leads to (Section 10's own example --
  // Haki Case -> ambulance -> hospital are separate links, not one),
  // and a county government reference covers county-level disaster
  // management or public health authorities that are neither police nor
  // a specific hospital.
  | "ambulance"
  | "county_government";

export type InstitutionalReportStatus =
  | "draft"
  | "offline_pending"
  | "submitted"
  | "acknowledged"
  | "registered"
  | "rejected"
  | "transferred"
  | "closed";

// A structured report package built from data HAKI already has (Section 13:
// "do not duplicate the citizen's story"). Deliberately data-minimized —
// only what a real institutional report plausibly needs, not everything
// technically available (Section 12).
export interface StructuredReportPackage {
  incidentId: number;
  dimensionId: number;
  scenarioKey: string;
  reporterUserId: number | null;
  reporterRelationship?: string; // e.g. "self" | "guardian" | "bystander" | "witness"
  reporterContact?: string;
  incidentLocationDescription: string | null;
  incidentLatitude: number | null;
  incidentLongitude: number | null;
  occurredAt: string; // ISO timestamp
  reportedAt: string; // ISO timestamp — when HAKI's report was submitted, distinct from occurredAt
  natureOfOccurrence: string; // real free-text summary, from the incident/dimension, never fabricated
  affectedPersonDescription: string | null;
  isMinor: boolean;
  propertyInvolved?: string;
  injurySustained?: boolean;
  immediateDangerReported?: boolean;
  targetJurisdiction: string | null;
  targetInstitutionName: string | null;
}

export interface SubmissionResult {
  accepted: boolean;
  // The adapter's own tracking handle for this submission — distinct from
  // HAKI's institutionalReports.id, since a real NPS integration will have
  // its own submission-tracking identifier scheme.
  externalSubmissionId: string;
  status: "submitted" | "rejected";
  rejectionReason?: string;
}

export interface ExternalReferenceResult {
  authority: string;
  referenceType: string;
  referenceValue: string;
  isOfficial: boolean;
  environment: "simulation" | "production";
  issuedAt: string; // ISO timestamp
  provenance?: string;
}

export interface RegistrationStatusResult {
  status: InstitutionalReportStatus;
  reference?: ExternalReferenceResult;
  rejectionReason?: string;
  acknowledgedAt?: string;
}

// The full adapter contract (Section 7/20). Every method is async and
// idempotent-safe: calling submitReport twice with the same idempotencyKey
// must never create two registrations at the adapter's own side either —
// enforced here at the HAKI layer via institutional_reports' own unique
// index, but a real adapter should honor the same key on its side too.
export interface InstitutionalReportingAdapter {
  readonly adapterName: string; // e.g. "SIMULATED_POLICE" | "NPS"
  readonly authority: string; // e.g. "HAKI_POLICE_SIMULATOR" | "NPS"
  readonly isOfficial: boolean;
  readonly environment: "simulation" | "production";

  submitReport(
    reportPackage: StructuredReportPackage,
    idempotencyKey: string,
  ): Promise<SubmissionResult>;

  getRegistrationStatus(
    externalSubmissionId: string,
  ): Promise<RegistrationStatusResult>;
}
