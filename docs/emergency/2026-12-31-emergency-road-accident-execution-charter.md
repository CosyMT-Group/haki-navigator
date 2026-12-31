# HAKI Emergency — Road Accident Execution Charter

**Date:** 2026-12-31  
**Repository:** `CosyMT-Group/haki-navigator`  
**Base:** `security/phase-1-hardening-2026-12-10` at `96200ea6e49fa421b831055278514adbe402db84`  
**Delivery branch:** `feat/emergency-road-accident-foundation-2026-12-31`  
**Canonical database:** Supabase project `lgrcqxsclmxgytifyrew` (`haki-navigator-application`)

## 1. Mission

Deliver a dependable, database-backed road-accident emergency journey for Kenya. The application must use one canonical Supabase PostgreSQL database in every deployed environment. It must never silently substitute an empty embedded database, another provider database, mock records, guessed emergency contacts, or simulated institutional acknowledgement.

This charter is an engineering execution plan. It does not claim that 922, the National Police Service, hospitals, ambulance providers, or online clinicians are already integrated.

## 2. Specialist workstreams (agent roles)

The work is divided into independently reviewable specialist assignments. Each workstream must produce code, tests, evidence and a handover. The roles are task owners, not claims that external autonomous agents have been launched.

### A. Principal Emergency Systems Architect
- Own the incident lifecycle and end-to-end road-accident service blueprint.
- Preserve one master incident with multiple response dimensions and individual casualty subjects.
- Define explicit state transitions and distinguish reported, acknowledged, assigned, dispatched, on-scene, treated, transported, received, referred and closed.
- Define service-level timestamps and evidence required for every transition.
- Review all other workstreams for safety and architectural consistency.

### B. Supabase Database Reliability Engineer
- Own canonical project validation, schema/Drizzle reconciliation, migration-ledger integrity, backup/restore evidence and connection-pool strategy.
- Reconcile existing location models before adding tables.
- Inspect all Emergency table columns, constraints, FK indexes, RLS, grants, policies and views.
- Produce migration SQL only after a verified backup/restore point and a local/staging rehearsal.
- Never replay historical migration files merely because their filenames are absent from the live ledger.

### C. Backend and Integration Engineer
- Own tRPC incident activation, GPS evidence, idempotency, casualty creation, facility matching, hospital pre-alert, 922 adapter and police OB adapter contracts.
- Integrations must use replaceable adapters with explicit configured / unavailable / submitted / acknowledged / rejected states.
- A telephone link is not a dispatch integration. A HAKI statement is not an official OB entry.
- Never represent a report as dispatched, accepted or received without an external acknowledgement record.

### D. Emergency UX and Accessibility Designer
- Own the mobile-first citizen and witness journeys.
- The first screen must prioritise “Call emergency services” and must not block a call behind forms, sign-in or GPS permission.
- Provide a separate “report for someone else” route.
- Use large touch targets, low-literacy language, multilingual-ready content and low-bandwidth patterns.
- Provide safe failure states when GPS, network, browser storage or external services are unavailable.

### E. Clinical Safety and Content Governance Lead
- Own the road-accident triage question set, first-aid content requirements and clinical review process.
- All first-aid instructions, images and clips require authoritative source, named reviewer, version, approval status and review date.
- The system must not diagnose or replace emergency dispatch.
- Clinical content must be conservative, scenario-specific and professionally reviewed before publication.

### F. Security, Privacy and Safeguarding Engineer
- Own authentication, authorization, data minimisation, encryption, evidence handling, retention, auditability and sensitive-case access.
- Define separate access for reporter, casualty, responder, facility, police liaison, clinician and HAKI administrator.
- Do not use user-editable JWT metadata for authorization.
- Ensure service-role and database credentials never enter browser bundles or logs.
- Review GBV, child, medical and location data for heightened safeguards.

### G. QA, SRE and Release Engineer
- Own unit, integration, contract, end-to-end, accessibility, resilience and deployment smoke tests.
- Add a database-backed readiness check and prove the deployed backend can query the canonical project.
- Test cold starts, transient network failures, database unavailability, retry/idempotency, offline recovery and concurrent reports.
- Block release on any failed CI check or unverified external integration.

## 3. Current implementation to preserve

The repository already contains:
- `server/routers/emergency.ts` with incident reporting, incident/subject/dimension operations, responder preview/ranking, response actions, escalations, communications, institutional reports and pathway procedures.
- `client/src/pages/Emergency.tsx` with the current emergency category and reporting experience.
- `client/src/lib/emergencyOfflineQueue.ts` with an idempotent local retry queue.
- Existing `incidents`, `incident_subjects`, `incident_dimensions`, `response_actions`, `escalations`, `handovers`, `communications`, `emergency_audit_events`, `emergency_contacts`, `emergency_dimension_types`, `emergency_scenarios`, `offline_response_records`, `institutional_reports`, `organization_capabilities`, `organization_operational_status`, `business_locations`, `capabilities`, `pathways`, `pathway_bindings`, `pathway_stages`, `protocols`, `questions`, `checklists` and related records.
- Existing institutional reporting adapter boundary. The currently inspected police adapter is simulated and must not be described as a live NPS connection.
- Existing single-canonical-database direction in `server/db.ts`.

Preserve existing data and functionality unless a documented, reviewed migration explicitly changes it.

## 4. Verified blockers to resolve

1. **Responder suitability:** current responder matching uses broad capability domain groups. This is insufficient for trauma-specific hospital selection and does not adequately enforce verified claims.
2. **Location readiness:** inspected `organization_locations` has 1,400 records but none with GPS; `business_locations` has 14 records but none with GPS; `geospatial.facility_coordinates` has zero rows. Backend matching currently bridges through `business_profiles` and `business_locations`.
3. **Capability verification:** inspected organisation capability claims are unverified; there are no operational-status records.
4. **Hospital contact readiness:** inspected hospital profile records lack a populated phone in the examined contact field.
5. **922:** frontend `tel:922` only opens the dialler. It does not transmit structured GPS/incident data.
6. **GPS evidence:** frontend capture needs accuracy, original fix timestamp, source, confidence, permission/fallback state and subsequent updates.
7. **Offline:** current browser `localStorage` queue needs hardened persistence, explicit write confirmation, retry recovery, data minimisation and secure handling.
8. **Multi-casualty:** reporting currently creates one incident subject; the accident flow needs individual casualty records under one master incident.
9. **First aid:** current guidance is primarily text/checklist-based; the protocol source metadata and clinical approval workflow need strengthening before multimedia content is published.
10. **Police OB:** current adapter is simulated; location routing is not a verified station-jurisdiction integration.
11. **Hospital pre-alert:** no live hospital acknowledgement integration is established.
12. **Online doctor:** no verified telemedicine/practitioner integration was established in the inspected schema.
13. **RLS/access:** Emergency tables inspected have RLS enabled but no policies and retain anon/authenticated grants. Default-deny currently limits direct row access, but a deliberate least-privilege access design is required.
14. **Release quality:** latest inspected CI run `48598621852` passed typecheck and production build but failed tests. Failures include stale source assertions and authorization/test fixture errors. Fix tests to reflect intended behaviour; do not weaken production authorization.
15. **Runtime deployment:** Render's deployed environment and database role are not yet verified. No Render deployment or environment mutation is authorised by this workstream.

## 5. Canonical database and deployed runtime contract

Every deployed server process must connect to exactly this project:
- `SUPABASE_PROJECT_REF=lgrcqxsclmxgytifyrew`
- `CANONICAL_DATABASE_URL=<server-only PostgreSQL connection string for this project>`

Requirements:
- Production and staging must reject a missing URL, non-PostgreSQL URL, or URL whose Supabase project reference does not match the configured project.
- Do not fall back to `DATABASE_URL`, PGlite, SQLite, MySQL, TiDB or any other database.
- PGlite is test-fixture-only and must be unreachable in a deployed process.
- `CANONICAL_DATABASE_URL` must be configured as a private Render environment secret, never a `VITE_` variable and never returned to the client.
- Use a Supabase pooler mode compatible with the app's workload. The app's Postgres LISTEN/NOTIFY event bus requires a session-capable connection; confirm its derived session endpoint is valid for the selected pooler credentials.
- Startup must fail closed when the database cannot be reached. Readiness must remain false until a real query succeeds.
- Add a non-sensitive readiness endpoint reporting only status, project-ref match, migration/schema compatibility and a correlation ID. Never return host, username, password, URL or raw database errors.
- A deployment smoke test must fetch a known non-sensitive database-backed tRPC resource through the actual deployed application origin and verify that it returns real Supabase-backed data.
- Do not use the Supabase service-role key in the browser. The current architecture uses server-side PostgreSQL access; keep privileged access server-only.

## 6. Road-accident target journey

1. **Immediate action:** user opens Emergency and can call 922 without account creation, form completion or location permission.
2. **Location capture:** HAKI requests GPS opportunistically, records latitude/longitude, accuracy, fix time, source and confidence; offers manual landmark/road/direction input. If offline, preserve an explicitly marked pending report and show the user exactly what was saved.
3. **Caller context:** casualty, witness, driver, passenger or helper; allow reporting on behalf of another person.
4. **Rapid incident report:** incident type, location, direction of travel, vehicle count, hazards, estimated casualty count and immediate risks. Never delay a phone call for these questions.
5. **Casualties:** create one subject per person when enough information is known; support unknown/unconscious/unidentified casualties without requiring identity.
6. **Guided safety:** show approved, scenario-specific first-aid guidance and clear warnings; do not diagnose or instruct dangerous movement.
7. **Ambulance coordination:** call 922; where an authorised integration exists, transmit a structured dispatch request and retain acknowledgement evidence. Otherwise label the channel as a phone call and allow the caller to share the HAKI reference verbally.
8. **Facility matching:** select only facilities with verified, case-relevant trauma/emergency capability, valid location, verified contact and known operational status. Separate nearest from clinically suitable and accepting.
9. **Hospital pre-alert:** show verified phone/contact actions; transmit structured pre-alert only through an authorised channel; capture delivery and acknowledgement timestamps.
10. **Escalation:** show appropriate specialist/referral facilities (e.g. tertiary trauma capability) with explicit reason, distance/time estimate and availability caveat.
11. **Police report:** prepare a structured witness/victim statement; route only against verified station jurisdiction; label HAKI reference separately from an official OB number. Allow later completion after hospital treatment.
12. **Timeline:** record all actions and external acknowledgements with source, actor, event time, received time and evidence.
13. **Aftercare:** provide status, referral, follow-up and safe closure.

## 7. Facility matching contract

A facility may be recommended only after it passes mandatory eligibility gates:
- Facility identity is verified and active.
- Its location is verified and geocoded, with accuracy/provenance.
- Its capability claim is verified, current and relevant to the incident requirements.
- Its emergency operational status is current enough for the configured freshness policy.
- Its contact route is verified and not expired.

Then rank eligible facilities by a transparent, explainable score considering:
- clinical capability fit and specialist level;
- current accepting/available status (when reliable);
- estimated travel time and route, not straight-line distance alone;
- distance as a secondary factor;
- referral network and escalation suitability.

Do not invent bed capacity, ambulance availability, response time or acceptance. Unknown is a separate state, not green.

## 8. Performance and institutional accountability

Capture event timestamps with provenance:
- incident occurred (if known);
- first report initiated;
- HAKI report received;
- GPS fix captured;
- call action initiated (device-side only);
- external dispatch request submitted;
- external dispatch acknowledged;
- unit assigned / en route / on scene;
- facility pre-alert submitted / acknowledged;
- patient arrival / handover;
- police statement submitted / official OB acknowledged;
- referral initiated / accepted;
- incident closed.

Separate measured operational performance from data completeness and external integration coverage. Green/amber/red thresholds must be defined from validated service standards and denominators. Insufficient evidence must show **Not enough evidence**, not red. Institutions must have correction/appeal and contextual explanation before public comparative scoring.

## 9. Delivery gates

- **Gate 0 — Backup and release safety:** verified recoverable backup/PITR and restore procedure; fix CI; verify canonical database env contract.
- **Gate 1 — Database foundation:** reconcile schema, migrations, location model, capability model, access policies and audit evidence; stage and test migrations.
- **Gate 2 — Real data readiness:** verify hospital, ambulance and police facilities/contacts/capabilities using authoritative sources and governance workflow.
- **Gate 3 — Road accident vertical slice:** implement call-first UX, GPS evidence, witness reporting, multi-casualty, first aid and safe offline recovery.
- **Gate 4 — External coordination:** implement only authorised integrations and prove acknowledgements end-to-end.
- **Gate 5 — Observability and accountability:** event ledger, performance calculations, institutional correction and public transparency controls.
- **Gate 6 — Staging certification:** functional, security, clinical, accessibility, resilience and database-backed deployment smoke tests.
- **Gate 7 — Production readiness:** credentials and integration agreements confirmed; operational ownership and incident support in place; explicit release approval.

## 10. Non-negotiable safety and release rules

- No production DDL or data correction before backup/restore evidence and reviewed migration plan.
- No merge to main or Render deployment while CI fails.
- No public claim that 922, police, ambulance providers, hospitals or clinicians are integrated until a real authorised integration has been tested.
- No emergency dispatch, hospital acceptance, clinical diagnosis or OB number may be fabricated.
- No facility recommendation from unverified capability/location/contact data.
- No red institutional rating where data is absent or not comparable.
- No silent fallback to an empty or alternate database.
- Keep all new work on this feature branch and submit as a draft PR for review.
