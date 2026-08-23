import type { InstitutionalReportingAdapter, InstitutionType } from "./types";
import { SimulatedPoliceReportingAdapter } from "./simulatedPoliceAdapter";

// The single call site the whole architecture exists to protect (Section 7
// of the Institutional Reporting directive): the Emergency Engine
// (server/routers/emergency.ts) calls getInstitutionalReportingAdapter and
// never imports a concrete adapter class directly. When NPS eventually
// opens a real integration, an NpsPoliceReportingAdapter gets added here
// and this one function's police branch changes -- nothing in
// Incident/IncidentSubject/IncidentDimension/InstitutionalReport, and
// nothing in the router code that calls this function, needs to change.
export function getInstitutionalReportingAdapter(institutionType: InstitutionType): InstitutionalReportingAdapter {
  switch (institutionType) {
    case "police":
      return new SimulatedPoliceReportingAdapter();
    default:
      // Real, honest limitation, not a silent fallback: no simulator (or
      // real adapter) exists yet for other institution types. The schema
      // (institutional_reports.institutionType) and the interface both
      // already support them; only the concrete adapters remain to be
      // built, same as the police one was built here.
      throw new Error(`No institutional reporting adapter is implemented for institutionType "${institutionType}" yet.`);
  }
}
