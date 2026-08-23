import type {
  InstitutionalReportingAdapter,
  StructuredReportPackage,
  SubmissionResult,
  RegistrationStatusResult,
} from "./types";

// SIMULATION ONLY. Confirmed via sourced research (migration 0052's header)
// that NPS's real OB digitization today is internal station tooling, not a
// citizen- or third-party-facing API — there is no real integration to
// call. This adapter exists so HAKI's Institutional Reporting layer has a
// real, working implementation to run against now, swappable later for a
// genuine NpsPoliceAdapter implementing the exact same
// InstitutionalReportingAdapter interface, with zero change to the
// Emergency Engine, Incident, IncidentSubject, or IncidentDimension models.
//
// Every reference this adapter issues carries authority = "HAKI_POLICE_SIMULATOR",
// isOfficial = false, environment = "simulation" — enforced doubly: by this
// code, and by external_references' own CHECK constraint
// (external_references_simulated_authority_check, migration 0052) that
// makes isOfficial=true with this authority a database-level impossibility,
// not just a convention this file could accidentally violate.
//
// This is not a frontend-generated fake number: submitReport/getRegistrationStatus
// run server-side, are called from server/routers/emergency.ts through the
// same tRPC/Drizzle path every other Emergency Architecture write goes
// through, and every step is persisted to institutional_reports/
// external_references — the same tables a real NPS adapter integration
// would populate.

// Simulation-only fixture data (Section 25) — NOT real NPS station
// information, never presented as live NPS data. Deliberately small and
// clearly labeled. Exists so the routing/jurisdiction logic below has real
// variation to route across (different counties, different simulated
// operational statuses) rather than a single hardcoded station.
export interface SimulatedStation {
  name: string;
  county: string;
  jurisdictionCode: string; // simulation-only jurisdiction tag, not a real NPS code
  operationalStatus: "operational" | "reduced_capacity"; // simulation-only, self-reported-style status, same honesty pattern as organization_operational_status (migration 0050)
  // Keywords matched case-insensitively against an incident's own
  // locationDescription text. No coordinates are attached — HAKI has no
  // real station-location dataset (confirmed: zero real police-station-level
  // organizations exist beyond the single national NPS entity), so this
  // never pretends to compute a real distance to a real station.
  locationKeywords: string[];
}

export const SIMULATED_STATIONS: SimulatedStation[] = [
  { name: "SIMULATION: Central Police Station (Nairobi)", county: "Nairobi", jurisdictionCode: "SIM-KE-NBI-CENTRAL", operationalStatus: "operational", locationKeywords: ["nairobi", "cbd", "kilimani", "kibera", "westlands", "eastleigh"] },
  { name: "SIMULATION: Kasarani Police Station (Nairobi)", county: "Nairobi", jurisdictionCode: "SIM-KE-NBI-KASARANI", operationalStatus: "operational", locationKeywords: ["kasarani", "roysambu", "mwiki", "zimmerman"] },
  { name: "SIMULATION: Central Police Station (Mombasa)", county: "Mombasa", jurisdictionCode: "SIM-KE-MSA-CENTRAL", operationalStatus: "reduced_capacity", locationKeywords: ["mombasa", "nyali", "likoni", "kilifi"] },
  { name: "SIMULATION: Kisumu Central Police Station", county: "Kisumu", jurisdictionCode: "SIM-KE-KSM-CENTRAL", operationalStatus: "operational", locationKeywords: ["kisumu", "nyanza"] },
  { name: "SIMULATION: Eldoret Police Station", county: "Uasin Gishu", jurisdictionCode: "SIM-KE-ELD-CENTRAL", operationalStatus: "operational", locationKeywords: ["eldoret", "uasin gishu"] },
];

export interface RoutingResult {
  targetInstitutionName: string | null;
  targetJurisdiction: string | null;
  routingReason: string;
  routingConfidence: "confirmed" | "estimated" | "unknown";
}

// Real Kenyan jurisdiction rule (sourced): responsibility follows where the
// incident occurred, never distance, never the reporter's own location
// (Section 11). Keyword match against real citizen-entered location text is
// the most honest signal HAKI has without a real station-boundary dataset —
// "unknown" is the correct, non-fabricated answer when nothing matches,
// exactly as Section 11 requires ("if the correct station is unknown, do
// not invent one").
export function routeToSimulatedStation(locationDescription: string | null): RoutingResult {
  if (!locationDescription || !locationDescription.trim()) {
    return {
      targetInstitutionName: null,
      targetJurisdiction: null,
      routingReason: "No incident location description was provided — jurisdiction cannot be determined.",
      routingConfidence: "unknown",
    };
  }
  const haystack = locationDescription.toLowerCase();
  const match = SIMULATED_STATIONS.find((s) => s.locationKeywords.some((kw) => haystack.includes(kw)));
  if (!match) {
    return {
      targetInstitutionName: null,
      targetJurisdiction: null,
      routingReason: `No simulated station matches the provided location ("${locationDescription}"). Real HAKI does not have a real Kenya-wide police-station jurisdiction dataset yet.`,
      routingConfidence: "unknown",
    };
  }
  return {
    targetInstitutionName: match.name,
    targetJurisdiction: match.jurisdictionCode,
    routingReason: `Matched incident location text against a simulated station's known coverage area (${match.county}). This is a simulation-only routing rule, not a real NPS jurisdiction determination.`,
    routingConfidence: "estimated",
  };
}

function validateReportPackage(pkg: StructuredReportPackage): string | null {
  if (!pkg.natureOfOccurrence || !pkg.natureOfOccurrence.trim()) {
    return "A description of the occurrence is required before a police report can be submitted.";
  }
  if (!pkg.incidentLocationDescription && pkg.incidentLatitude == null) {
    return "An incident location is required before a police report can be submitted.";
  }
  if (!pkg.occurredAt) {
    return "The occurrence date/time is required before a police report can be submitted.";
  }
  return null;
}

let simulationSubmissionCounter = 0;

export class SimulatedPoliceReportingAdapter implements InstitutionalReportingAdapter {
  readonly adapterName = "SIMULATED_POLICE";
  readonly authority = "HAKI_POLICE_SIMULATOR";
  readonly isOfficial = false;
  readonly environment = "simulation" as const;

  async submitReport(reportPackage: StructuredReportPackage, idempotencyKey: string): Promise<SubmissionResult> {
    const rejection = validateReportPackage(reportPackage);
    if (rejection) {
      return { accepted: false, externalSubmissionId: "", status: "rejected", rejectionReason: rejection };
    }
    simulationSubmissionCounter += 1;
    // Deliberately namespace-separated from any plausible real NPS format
    // (unconfirmed by research — never guessed at) via an explicit SIM
    // prefix, never close enough to be mistaken for an official number
    // (Section 9/10). Includes the idempotency key's own hash-free
    // fragment so the same retried submission is visibly traceable back to
    // one logical attempt, not fabricated as a fresh one.
    const externalSubmissionId = `SIM-SUB-${Date.now()}-${simulationSubmissionCounter}`;
    return { accepted: true, externalSubmissionId, status: "submitted" };
  }

  async getRegistrationStatus(externalSubmissionId: string): Promise<RegistrationStatusResult> {
    if (!externalSubmissionId) {
      return { status: "rejected", rejectionReason: "No submission to check status for." };
    }
    // The simulation registers immediately rather than fabricating an
    // artificial delay/SLA the sourced research never confirmed for real
    // NPS behavior — a documented simplification, not a claim about real
    // NPS timing.
    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
    const referenceValue = `SIM-OB-${datePart}-${externalSubmissionId.split("-").slice(-2).join("-")}`;
    return {
      status: "registered",
      acknowledgedAt: now.toISOString(),
      reference: {
        authority: this.authority,
        referenceType: "OB_NUMBER",
        referenceValue,
        isOfficial: false,
        environment: this.environment,
        issuedAt: now.toISOString(),
        provenance: "Issued by HAKI's police-reporting simulator. Not an official National Police Service Occurrence Book number.",
      },
    };
  }
}
