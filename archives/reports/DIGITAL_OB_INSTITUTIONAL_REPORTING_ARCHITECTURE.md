# Digital OB / Institutional Reporting Architecture

Status: implemented, tested against PGlite, migration applied to production
(`lgrcqxsclmxgytifyrew`, migration `0052_institutional_reporting.sql`).
Production `institutional_reports` and `external_references` both have 0
rows — this document describes real, working, unused-so-far infrastructure,
not aspirational design.

## 1. What was actually investigated about the Kenyan OB process

Sourced from Kenyan NPS/DCI/legal-sector material before any schema was
written (see the migration's own header for the citation trail this session
worked from):

- An **OB (Occurrence Book) entry is a reporting/audit-anchor record kept at
  a specific police station**, not a national case-management ID. It exists
  to prove *that something was reported, when, and where* — it is not itself
  a criminal case, an investigation, a prosecution, or a verdict.
- **Jurisdiction is determined by where the incident occurred**, not by the
  reporter's location and not by distance to the nearest station. This is a
  real, sourced rule, not a HAKI convention — it drove the "route by
  location text, never by proximity" design in
  `server/institutionalReporting/simulatedPoliceAdapter.ts`.
- NPS's real OB digitization effort (**e-OB**, piloted at Kasarani, phased
  rollout per 2023–2025 government reporting) is **internal station
  tooling**. There is no citizen-facing or third-party-facing API to
  integrate against today.
- Assault-type reporting is linked to the **P3 form**, which itself requires
  a prior OB entry — this shaped `POLICE_REPORT_MATRIX`'s treatment of
  `physical_assault_or_threat`.
- Gender-based violence is handled through **NPS Gender Desks** — a distinct
  intake channel with extra privacy handling, reflected in the matrix's
  rationale strings for `domestic_violence`/`sexual_assault`, though HAKI
  does not yet model a separate Gender Desk adapter (see §16, Known
  Unknowns).
- Complaints **against police conduct itself** (unlawful arrest, torture,
  enforced disappearance, extrajudicial killing) are more appropriately
  routed to **IPOA** (Independent Policing Oversight Authority), not filed
  as an OB at a station — the matrix marks these `not_required` for the
  police-OB pathway specifically so HAKI never implies the same institution
  investigates itself.
- **Genuinely unconfirmed by any authoritative source found**: the real OB
  number format, amendment rules, duplicate-handling policy, and
  inter-station transfer mechanics. None of these were guessed at or
  hard-coded as if known — see §16.

## 2. Where the OB reference actually belongs

**There is no `Incident.obNumber` field anywhere in the schema, and there
must never be one.** An institutional report — police OB or otherwise —
belongs to the specific `incident_dimensions` row it concerns, via
`institutional_reports.dimensionId REFERENCES incident_dimensions(id)`.

Worked example ("robbed and stabbed"): one `incidents` row → one
`incident_subjects` row (the victim) → **two** `incident_dimensions` rows
(`criminal_security` for the robbery, `medical` for the stab wound). Only
the `criminal_security` dimension ever gets an `institutional_reports` row.
The medical dimension can be opened, treated, and closed entirely
independently — it never touches `institutional_reports` at all unless a
hospital-reference specialization is built for it later. This is enforced
in the primary acceptance test (`server/institutionalReporting.test.ts`),
not just asserted in prose: the test verifies a police report created on
the criminal dimension is invisible when listing the sibling medical
dimension, and that closing the medical dimension does not touch the
police report's `registered` status.

## 3. The generalized abstraction

**Institutional Reporting & Reference Layer** — two tables, deliberately
not five:

- **`institutional_reports`** — institution-agnostic outer shell. Holds the
  real shared lifecycle (`draft → submitted → acknowledged → registered →
  rejected/transferred → closed`, plus `offline_pending`), routing
  metadata, HAKI's own `eligibilityStatus` recommendation, and a
  `reportPackage` JSON column holding institution-specific structured
  fields (a police report's fields differ from a future hospital
  admission's, but the outer lifecycle both need is the same shape).
- **`external_references`** — any institution's returned reference (a
  police OB number today; a hospital admission reference, a
  child-protection case reference, a court case reference later), all
  sharing the same `authority` / `referenceType` / `referenceValue` /
  `isOfficial` / `environment` / `issuedAt` shape.

The originally-sketched five-concept model
(`InstitutionalReport`/`PoliceReport`/`OBRegistration`/`ExternalReference`/`OBReference`)
was deliberately collapsed: `PoliceReport`'s institution-specific fields
live in `reportPackage`, keyed by `institutionType`; `OBRegistration`'s
lifecycle **is** `institutional_reports.status`, not a separate table;
`OBReference` **is** `external_references` with police as its first
populated specialization, not a police-only table.

## 4. Police as the first specialization, not the shape

`institutionType` is free text (`"police" | "hospital" | "child_protection"
| "gbv_referral" | "fire_rescue" | "disaster_authority"` at the TypeScript
level, unconstrained at the DB level) so that adding a real hospital or
child-protection specialization later is a new adapter and a new
`reportPackage` convention, never a schema migration. Only `police` has a
working adapter today (`SimulatedPoliceReportingAdapter`) — every other
`institutionType` value is accepted by the schema and rejected honestly by
`getInstitutionalReportingAdapter()` with "no adapter implemented yet,"
never silently faked.

## 5. Adapter architecture

`server/institutionalReporting/types.ts` defines the single contract:

```ts
interface InstitutionalReportingAdapter {
  readonly adapterName: string;
  readonly authority: string;
  readonly isOfficial: boolean;
  readonly environment: "simulation" | "production";
  submitReport(reportPackage, idempotencyKey): Promise<SubmissionResult>;
  getRegistrationStatus(externalSubmissionId): Promise<RegistrationStatusResult>;
}
```

`server/institutionalReporting/adapterFactory.ts`'s
`getInstitutionalReportingAdapter(institutionType)` is the **single call
site** the router uses — it never imports `SimulatedPoliceReportingAdapter`
directly. `server/routers/emergency.ts` (the Emergency Engine) contains zero
police-specific logic: no station lists, no OB number formats, nothing that
assumes "police" instead of treating `institutionType` as an opaque string
handed to the adapter factory.

## 6. Future NPS integration contract

When NPS opens a real integration, the only new code is an
`NpsPoliceReportingAdapter implements InstitutionalReportingAdapter` and one
new `case` in `adapterFactory.ts`'s switch statement. Nothing in
`incidents`, `incident_subjects`, `incident_dimensions`,
`response_actions`, or the router's authorization helpers
(`assertCanManageIncident`, `assertCanAccessDimension`) needs to change —
they only ever talk to `institutional_reports`/`external_references` through
the same generic procedures (`createInstitutionalReport`,
`submitInstitutionalReport`, `listInstitutionalReportsForDimension`, etc.),
never to a concrete adapter.

## 7. State machine

`institutional_reports.status`: `draft → offline_pending (optional) →
submitted → acknowledged → registered`, with `rejected` reachable from
`submitted` and `retryInstitutionalReport` resetting a `rejected` report
back to `draft` (capped at 3 retries, mirroring the existing
`retryCommunication` pattern from migration 0047). `transferred` is a
terminal-but-resubmittable state used only by
`transferInstitutionalReport` (admin-only) to correct a wrong-station
routing **on the same row** — never by creating a second report.
`eligibilityStatus` (`not_required | recommended | requested`) is a
separate, HAKI-owned axis: it is never conflated with NPS's own state and
never implies an official determination.

## 8. Data model (as actually applied — migration 0052)

```
institutional_reports
  id, dimensionId → incident_dimensions.id (CASCADE),
  institutionType, targetInstitutionName, targetJurisdiction,
  routingReason, routingConfidence ('confirmed'|'estimated'|'unknown'),
  eligibilityStatus ('not_required'|'recommended'|'requested'),
  status ('draft'|'offline_pending'|'submitted'|'acknowledged'|
          'registered'|'rejected'|'transferred'|'closed'),
  reportPackage json, adapterName, submittedByUserId → users.id (SET NULL),
  submittedAt, acknowledgedAt, closedAt, rejectionReason, retryCount,
  idempotencyKey, schemaVersion, createdAt, updatedAt
  UNIQUE (dimensionId, idempotencyKey) WHERE idempotencyKey IS NOT NULL
  INDEX (dimensionId)

external_references
  id, institutionalReportId → institutional_reports.id (CASCADE),
  authority, referenceType, referenceValue, isOfficial, environment,
  issuedAt, expiresAt, provenance, schemaVersion, createdAt
  INDEX (institutionalReportId)
  CHECK (NOT (isOfficial = true AND authority = 'HAKI_POLICE_SIMULATOR'))
```

The CHECK constraint is a **database-level** guarantee, not just a coding
convention: it is structurally impossible for a row issued by the
simulator's own authority name to ever be marked official, even if a future
code change forgot to set `isOfficial: false`.

## 9. Authorization model

Creation/submission/retry use `assertCanManageIncident` (owner, admin,
subject guardian, or a member of an org actively responding *anywhere on
the incident*) because creating a report requires the same standing as
managing the incident generally. **Reading** institutional reports uses a
narrower, new `assertCanAccessDimension` helper: owner/admin/guardian retain
full standing, but a responder org's access is re-checked against **that
specific dimension's own `response_actions` rows**, not the incident's as a
whole. This is the concrete mechanism behind "a medical responder must not
see a police report on a different dimension of the same incident" — proven
by a dedicated test (`a stranger cannot create or read...`) rather than left
as an assumption. `transferInstitutionalReport` is `adminProcedure`-gated,
deliberately stricter than the general dimension-access check.

## 10. Offline behavior

`institutional_reports.status` includes `offline_pending` precisely so a
structured report can be saved locally before connectivity returns; the
state machine treats it identically to `draft` for submission purposes
(`submitInstitutionalReport` accepts `draft | offline_pending |
transferred`). **A reference is only ever created inside
`submitInstitutionalReport`, after the adapter's own
`getRegistrationStatus()` call returns a result** — there is no code path
that generates a `SIM-OB-...` value client-side or before the server-side
submission step runs, so a provisional local `offline_pending` report can
never be mistaken for a registered one. A full offline queueing/sync UI
(detecting connectivity loss, queuing the mutation, retrying automatically
on reconnect) was **not built** in this pass — the state and status value
exist and are honored server-side, but the client-side offline queue itself
is flagged as outstanding, not silently claimed as done (see §16).

## 11. Duplicate / collision strategy

- **Same person retries the same submission** (Section 15 Scenario 1):
  `submitInstitutionalReport` checks `idempotencyKey` equality **before**
  the status guard, so a retried call with the same key returns the
  existing (already-registered) report instead of erroring or creating a
  duplicate. Backstopped at the database layer by
  `institutional_reports_idempotency_unique` on `(dimensionId,
  idempotencyKey)`. Verified by the primary acceptance test's step 11.
- **Two family members reporting the same theft independently**: each
  creates their own `incidentSubjects`/incident (HAKI has no cross-incident
  merge logic), so this becomes an operational admin-transfer/dedup
  decision, not an automatic one — deliberately not auto-merged, since HAKI
  has no reliable way to confirm two independent reports describe the same
  real-world event without human judgment.
- **One person reporting theft then later a stabbing**: exactly the primary
  acceptance test's shape — a second `incident_dimensions` row (`medical`)
  added to the same subject, with its own independent institutional-report
  eligibility, never merged into the theft's `criminal_security` report.
- **Wrong-station transfer** (Section 15 Scenario 4):
  `transferInstitutionalReport` updates `targetInstitutionName` /
  `targetJurisdiction` / `routingReason` / `status='transferred'` **on the
  existing row**. Verified by a dedicated test asserting exactly one
  `institutional_reports` row exists for the dimension after a transfer.

## 12. Eligibility / scenario matrix

`server/institutionalReporting/eligibility.ts`'s `POLICE_REPORT_MATRIX` is
the actual, committed decision table (not reproduced in full here — read
the file for the sourced rationale on each entry). Summary:

| Scenario key | Recommendation | Why |
|---|---|---|
| theft, robbery | recommended | standard OB-reportable property crime |
| physical_assault_or_threat | recommended | P3-form-linked, requires prior OB |
| domestic_violence, sexual_assault | recommended | Gender Desk pathway |
| femicide, abduction_kidnapping, human_trafficking | recommended | criminal-security |
| missing_person | recommended | distinct from HAKI's own missing-person-case workflow |
| road_traffic_accident | recommended | OB abstract used for insurance claims |
| child_abuse, fgm | recommended | police-reportable, child-safeguarding-governed |
| unlawful_arrest_detention, torture, enforced_disappearance, extrajudicial_killing | **not_required** | IPOA-appropriate, not a station-OB matter |
| any unlisted scenario (all medical/rescue scenarios) | not_required | no sourced basis to suggest one |

Every row still requires explicit human action to actually create a report
— `getPoliceReportGuidance()` never triggers `createInstitutionalReport`
itself.

## 13. Four end-to-end demonstrations (all passing, `server/institutionalReporting.test.ts`)

1. **Theft + stabbing (primary, 12-step)** — one incident/subject, two
   dimensions, one police report scoped to the criminal dimension only,
   dimension-scoped invisibility to the medical dimension, idempotent
   resubmission, independent closure of the medical dimension.
2. **Medical-only** — `medical_emergency` scenario: guidance is
   `not_required`, zero institutional reports exist, none is suggested.
3. **Theft-only** — `theft` scenario with no injury: exactly one dimension
   is ever created (no medical dimension fabricated), and its police report
   submits/registers normally.
4. **Missing-child** — `child_abuse` scenario, `isMinor: true`: guidance is
   `recommended`, but zero institutional reports exist at intake; one only
   appears after an explicit `createInstitutionalReport` call
   (`eligibilityStatus: "requested"`), demonstrating reporting emerging at
   the correct later stage rather than being forced into initial intake.

Two additional tests cover cross-cutting concerns not in the original four:
dimension-scoped authorization (stranger denied, admin allowed) and
retry/transfer mechanics.

## 14. Production database changes

Migration `0052_institutional_reporting.sql`, applied via Supabase MCP as
`emergency_institutional_reporting`. Verified live on
`lgrcqxsclmxgytifyrew` after this pass: `institutional_reports` (21
columns), `external_references` (12 columns), both with 0 rows;
`external_references_simulated_authority_check` constraint present;
`theft`/`robbery` scenario keys present under `criminal_security`. Zero
existing rows were touched — purely additive, same discipline as every
prior Emergency Architecture migration this session.

## 15. Tests

- `server/institutionalReporting.test.ts` (new, 6 tests, all passing against
  PGlite): the four required demonstrations plus authorization and
  retry/transfer coverage.
- Full existing Emergency Architecture suite (17 files, 71 tests) re-run
  after these changes — all still passing, confirming no regression from
  the new tables, router procedures, or the `assertCanAccessDimension`
  helper.
- `pnpm check` (tsc --noEmit) and `pnpm build` both clean after the client
  UI additions.

## 16. Known unknowns / explicitly not built this pass

- **Real NPS reference format, amendment rules, duplicate policy, and
  inter-station transfer mechanics** were not found in any authoritative
  source and are not guessed at anywhere in this codebase — the simulator's
  `SIM-SUB-...` / `SIM-OB-...` formats are HAKI's own, deliberately
  namespace-separated, never presented as a prediction of the real format.
- **Gender Desk as its own adapter/routing path** — the eligibility matrix
  documents the real-world distinction for GBV scenarios, but routing still
  goes through the same generic `routeToSimulatedStation`; a dedicated
  Gender Desk specialization was not built.
- **Client-side offline queueing** (detect-offline → queue mutation →
  auto-retry on reconnect) — the `offline_pending` status and its
  server-side handling exist; the client UI does not yet implement an
  offline queue. Flagged here rather than silently left out.
- **Real police-station jurisdiction data for Kenya** does not exist in
  HAKI's database (confirmed: only one national-level "National Police
  Service" organization row exists). `SIMULATED_STATIONS` in
  `simulatedPoliceAdapter.ts` is a small, explicitly `"SIMULATION:"`-prefixed
  fixture used only for routing demonstration — never inserted into the
  canonical `organizations` table, so it cannot be mistaken for a real
  directory listing (see the Business Directory canonical-source work
  earlier this session for why that boundary matters).
- **Hospital/child-protection/GBV-referral/fire-rescue/disaster-authority
  adapters** are schema-ready (`institutionType` accepts all six values,
  `reportPackage` is institution-agnostic JSON) but have no concrete adapter
  implementation — `getInstitutionalReportingAdapter()` honestly throws for
  all of them except `"police"`.

## 17. What remains outside HAKI's authority

HAKI cannot register a real OB, cannot verify a real NPS reference, cannot
confirm receipt at a real station, and cannot influence real
investigation/prosecution outcomes. Every reference this system issues
today is generated, validated, and persisted entirely within HAKI's own
infrastructure by `SimulatedPoliceReportingAdapter`, carries `isOfficial:
false` / `authority: "HAKI_POLICE_SIMULATOR"` / `environment: "simulation"`
on every row, and is displayed to citizens and admins alike as "Simulated
Police Reference" — never as an official NPS Occurrence Book number. Real
institutional integration is a future NPS partnership decision, not
something this architecture can substitute for; this system's job is to be
ready for that integration without requiring a rebuild, not to pretend the
integration already exists.
