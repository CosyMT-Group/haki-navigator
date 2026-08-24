# Emergency Architecture — Design Gate

Audit performed against a 43-section canonical architecture specification
for HAKI Emergency, per explicit instruction: inspect the existing HAKI
workflow/journey and Emergency implementation first, map the conceptual
model onto what already exists, identify genuine gaps, design the minimum
new entities, and stress-test against 3 scenarios — **before writing any
migration**. This document is that gate. Every claim below is sourced from
an actual file/line in this repository as it stood on 2026-08-23, not
inferred. No schema changes were made as part of this pass except the one
explicitly-confirmed small fix noted at the end.

## Part A — What Actually Exists Today

The current Emergency Architecture (built across this session, migrations
0034–0052) already implements a real subset of the target model well:

| Target concept | Existing HAKI equivalent | Fit |
|---|---|---|
| Incident | `incidents` (scenarioId, status, location, jurisdiction) | Good match |
| IncidentSubject | `incident_subjects` (individual\|population\|infrastructure, identification status, isMinor/guardian) | Good match — "animal" subtype not modeled, never requested until now |
| IncidentDimension | `incident_dimensions` (dimensionTypeId, status, severity, privacyClassification) | Good match — the load-bearing table the whole session's "OB belongs to a dimension, not the incident" rule already depends on |
| Response Requirement → Capability → Org/Resource | `capabilities`, `organization_capabilities`, `rankRespondersForDimension` (server/routers/emergency.ts) | Good match, but server-side/admin-only — see Finding 2 |
| Response Action | `response_actions` (assigned→dispatched→on_scene→completed/cancelled/declined, dimension-scoped) | Good match, missing `en_route`/`rejected`(vs declined)/`expired`/handoff states |
| Communication (separate from ResponseAction) | `communications` (created→queued→sent→delivered→acknowledged/failed/expired, dimension+responseAction-scoped) | Very close match — this exact separation already built |
| Escalation | `escalations` (dimension-scoped, trigger enum, target org/description, requiresAuthorization) | Good match, but triggers are a fixed enum baked into the column comment, not a configurable policy |
| Institutional Reporting / OB | `institutional_reports` + `external_references` (Task 7, this session) | Very close match — already implements "not Incident.obNumber" |
| Referral | *(none)* | Missing — no table, no pathway |
| Public Alert (public info derivative) | `public_alerts` (draft→published→revoked, no lat/lng, requires expiry) | Good match, GBV exclusion is hardcoded in router, not a Rule |
| Missing Person / Found Person / Matching / Reunification | `missing_person_cases`, `found_person_cases`, `missing_person_candidate_matches`, `reunifications` | Good match — human-verified only, no algorithmic matching |
| Question / dynamic branching intake | *(none)* | Missing entirely — see Finding 3 |
| Protocol / ProtocolStep (first aid) | `CATEGORY_GUIDANCE` object literal in `client/src/pages/Emergency.tsx` | Not a reusable entity — hardcoded per-category text, not a shared "Severe Bleeding" protocol reusable across scenarios |
| Checklist / ChecklistItem | *(none — `evidenceNote` is one hardcoded string per category)* | Missing |
| Rule / Condition engine | `POLICE_REPORT_MATRIX` (`server/institutionalReporting/eligibility.ts`) | One real, working example of exactly this pattern — but scoped to a single decision, not general-purpose |
| Pathway / PathwayBinding / PathwayStage / PathwayInstance / StageInstance | *(none in Emergency)* | Missing — see Finding 4 for the closest existing pattern elsewhere in the codebase |
| ClosurePolicy / unified Outcome model | Scattered per-table enums (`incidents.status` has `false_report`; `missing_person_cases.status` has `reunified`/`merged`; no shared vocabulary) | Missing as a unified concept |
| AuditEvent | *(none — no `audit_events` table anywhere in the schema)* | Missing |
| Offline (action/stage-level) | One enum value, `institutional_reports.status = 'offline_pending'`, never set or read by any client code | Placeholder only, not built |

## Part B — Critical Findings

**Finding 1 — Theft and Robbery were citizen-selectable but dead-ended. Fixed as part of this pass.**
`client/src/pages/Emergency.tsx` has a `CATEGORY_TO_SCENARIO_KEY` map that is the *only* bridge from a citizen's category click to a real `reportIncident` call. `"theft"` and `"robbery"` are real, listed, clickable categories with contact-hint mappings, but were **absent from `CATEGORY_TO_SCENARIO_KEY`** — the map predates migration 0052 (which added the `theft`/`robbery` scenarios for the Institutional Reporting feature). A citizen selecting "Theft" saw static guidance and contacts but the flow never called `reportIncident`, so no `incidents`/`incident_subjects`/`incident_dimensions` row was ever created — meaning the entire Institutional Reporting / police-OB feature built in Task 7 this session, real and tested against production, was **unreachable by any real citizen** selecting "Theft" or "Robbery," only reachable via the test suite and direct API calls. Of the 29 listed categories, only 19 (14 in `CATEGORY_TO_SCENARIO_KEY` + 5 in `MISSING_PERSON_CATEGORIES`) could create a real incident at all before this fix; now 21 can.

**Finding 2 — Two parallel, disconnected "facility" realities.**
`rankRespondersForDimension` (server-side, admin/responder-facing) does real capability-based matching against the real `organizations`/`organization_capabilities` tables, honestly returning `"unknown"` when data is thin (this session's own established discipline). But the **citizen-facing** `CATEGORY_GUIDANCE` object in `Emergency.tsx` shows a hardcoded list of named hospitals with hardcoded phone numbers (e.g. "Kenyatta National Hospital... 020 2726300") with zero connection to the `organizations` table — it cannot reflect real capability/operational-status data and would silently go stale.

**Finding 3 — No dynamic Question/branching intake exists anywhere.** The entire citizen flow is: pick 1-of-29 static categories → see that category's hardcoded guidance → optionally submit. There is no "Is anyone unconscious?" branching logic anywhere in the codebase.

**Finding 4 — A reusable pathway-shaped pattern already exists elsewhere (`journey_templates`/`journey_nodes`/`active_journeys`, `drizzle/schema.ts:74-150`), but it is not directly reusable for Emergency.** It already has: a template (Pathway-equivalent), a node graph with branching (`isBranchPoint`, `branchCondition`, `nextNodeIds` — PathwayStage-equivalent), and an instance (`active_journeys` — PathwayInstance-equivalent). But `active_journeys` has a **single `currentNodeId` cursor per instance** — exactly the anti-pattern that must be avoided for Emergency (no single global step cursor for the whole incident; several pathways must coexist per incident). It is also field-shaped for bureaucratic journeys (`institution`, `requiredDocuments`, `fees`, `officeHours`), not emergency response (capability requirements, protocol references, question sets). Recommendation: reuse the *pattern* (template + branching node graph + separately-tracked instance), not the *table* — a new, leaner Pathway/PathwayStage pair, instantiated once per `incident_dimensions` row (not once per incident, not single-cursor).

**Finding 5 — Escalation triggers and public-alert GBV exclusion are both real but hardcoded in router code, not data-driven policy**, unlike `POLICE_REPORT_MATRIX` which already proves the config-driven pattern works well in this codebase.

## Part C — Proposed Minimal Entity Design (reuse-first)

Applying "prefer few canonical entities + reusable junctions + configuration + runtime instances, never one table per emergency type" strictly, cross-checked against Part A/B:

**Do NOT create** — already exist and fit: `EmergencyDimensionType`, `EmergencyScenario`, `IncidentSubject`/`IncidentDimension`, `ResponseAction` (needs new enum values, not new tables), `Communication`, `Escalation` (needs a policy table, not a new event table), `InstitutionalReport`/`ExternalReference`.

**Genuinely new, minimum set** (config-side unless marked runtime):
1. `response_requirements` — the layer between Dimension and Pathway. Small, static, seeded like `capabilities`/`emergency_dimension_types`.
2. `pathways` + `pathway_stages` (config) — reusable, not one-per-scenario. Stage graph reuses the branching shape already proven in `journey_nodes`, adapted with emergency-relevant fields (protocol/checklist/question references instead of institution/fees).
3. `pathway_bindings` (config) — the many-to-many junction between scenario/requirement and pathway: `required|optional|conditional`, `activationCondition`, `sequence`/`parallelGroup`, `severityThreshold`, `subjectScope|incidentScope`. This is what replaces "29 workflows."
4. `pathway_instances` (runtime) — **keyed to `incidentDimensions.id`, not `incidents.id`** (the fix for Finding 4). Multiple can be simultaneously active per incident.
5. `stage_instances` (runtime) — `pathwayInstanceId`, `stageId`, status (pending/active/blocked/completed/skipped/failed), timestamps.
6. `protocols` + `protocol_steps` (config) — reusable first-aid content, referenced by `pathway_stages`, replacing `CATEGORY_GUIDANCE`'s per-category duplication.
7. `checklists` + `checklist_items` (config) + `checklist_executions` (runtime) — structured evidence/information capture, replacing the single `evidenceNote` string.
8. `questions` (config) + `question_answers` (runtime) — with `branchCondition` feeding `pathway_bindings.activationCondition`.
9. `escalation_policies` (config) — the missing data-driven layer behind the already-real `escalations` table.
10. `audit_events` (runtime, cross-cutting) — genuinely absent anywhere in the schema today.

**Deliberately not creating**, even though the source spec lists them, because a smaller design already covers them: a separate unified `Outcome`/`ClosurePolicy` table (represented instead as an enum extension on `pathway_instances.status`/`incident_dimensions.status`, matching how `missing_person_cases.status` already encodes its own closure vocabulary); a bespoke `Referral` table (modeled instead as a `pathway_binding` with `activationCondition = "capacity_unavailable"` pointing at the same Pathway/ResponseAction machinery).

That is **10 new tables** against roughly 28 candidate concepts in the source spec — the rest already exist or are absorbed into existing tables' status/enum columns. **Correction made during actual implementation (migration 0055)**: `protocol_steps` and per-item checklist completions were absorbed as JSON columns (`protocols.stepsJson`, `checklist_executions.itemCompletions`) rather than separate tables, and `#10` was renamed `emergency_audit_events` — production already has an unrelated, platform-owned `audit_events` table (uuid keys, snake_case columns), confirmed via `information_schema` before applying anything. The real count is **14 tables**, not literally 10 — see Part E.

## Part D — Stress Tests

**Theft + Stabbing**: proven at the backend level (`server/institutionalReporting.test.ts`, 6/6 passing) — one incident, one subject, `criminal_security` dimension (theft) + `medical` dimension (stabbing) running independently, OB scoped only to the criminal dimension. Failed at the frontend until Finding 1's fix (below) — a real citizen could not reach this flow by selecting "Theft." **Now also proven at the pathway layer** (`server/pathwayEngine.test.ts`, PROOF 3): the `police_reporting` pathway on the criminal dimension and `medical_response`/`ambulance_transport` on the medical dimension activate independently, and `createInstitutionalReport` still works unchanged on the same dimension afterward — the pathway layer wraps institutional reporting, it does not replace it.

**Road Accident**: the backend already supports multi-subject/multi-dimension (6-victim fixture tested in `emergencyIncidentSubjectDimension.test.ts`). **Now proven end-to-end** (`server/pathwayEngine.test.ts`, PROOF 1): a `road_traffic_accident` report's `rescue` dimension auto-activates `immediate_safety`+`rescue`; adding a `medical` dimension independently auto-activates `medical_response`+`ambulance_transport`, with the rescue dimension's own pathways untouched.

**Missing Child**: closest to already working end-to-end (real `reportMissingPerson`, real matching/reunification, real guardian verification). **Now proven** (`server/pathwayEngine.test.ts`, PROOF 2): `missing_person_search` always activates on a `missing_person` dimension; `child_protection` activates only when `isMinor=true` — verified both ways (a real `isMinor=false` report does NOT get the child_protection pathway), proving the conditional-binding engine actually evaluates rather than always firing. Public Alert eligibility remains a hardcoded GBV-exclusion check, not yet a Rule engine — still open.

## What This Pass Actually Changed (initial gate pass)

Per explicit confirmation at the time: this document was the deliverable for that pass — no migrations, no new tables, beyond Finding 1 (`CATEGORY_TO_SCENARIO_KEY` gained `theft`/`robbery`, making the already-tested Institutional Reporting flow reachable by a real citizen for the first time).

## Part E — Implemented (migration 0055, follow-up pass)

Part C's design was built, with three refinements made during concrete implementation, each documented in the migration's own header and reasoned about above:

1. `pathway_bindings` binds on `dimensionTypeId` (not `scenarioId`) as its primary key — a dimension can be seeded from an incident's scenario or added later via `addDimension`, and only `dimensionTypeId` is guaranteed present either way.
2. `protocols.stepsJson` / `checklist_executions.itemCompletions` are JSON columns, not separate `protocol_steps`/`checklist_item_completions` tables — always read/written as one unit with their parent, matching `institutional_reports.reportPackage`'s own precedent.
3. The audit table is `emergency_audit_events`, not `audit_events` — production already had an unrelated, platform-owned `audit_events` table (uuid keys, snake_case columns) that a same-named `CREATE TABLE IF NOT EXISTS` would have silently no-op'd against, with every insert then failing at runtime against its real shape. Caught by checking `information_schema` before applying anything, not assumed. This also matches the repo's own existing convention of domain-scoped audit tables (`workspace_audit_events`, `consultation_audit_events`) rather than one universal table.

**Real count: 14 tables** (`response_requirements`, `pathways`, `pathway_stages`, `pathway_bindings`, `pathway_instances`, `stage_instances`, `protocols`, `checklists`, `checklist_items`, `checklist_executions`, `questions`, `question_answers`, `escalation_policies`, `emergency_audit_events`), applied to production (`emergency_pathway_layer`), seeded with real content for all three proof scenarios (7 pathways, 8 stages, 7 bindings, 2 protocols, 2 checklists, 8 checklist items, 1 question — verified via direct query, zero runtime rows since `incidents` is still 0 in production).

`activatePathwaysForDimension` is wired additively into `reportIncident`/`addDimension` (`server/routers/emergency.ts`), wrapped so a pathway-activation failure can never block incident/dimension creation itself. New procedures: `listPathways`, `listPathwayStages`, `listProtocols`, `getProtocol`, `listChecklists`, `getChecklist`, `listQuestions` (public, config reads), `listPathwaysForDimension`, `activateOptionalPathway`, `answerQuestion`, `advanceStage`, `executeChecklist` (protected, dimension-scoped via the existing `assertCanAccessDimension`).

Tests: `server/pathwayEngine.test.ts` (8/8 passing) — all three Design Gate stress tests plus question-branching and `evaluateCondition` unit coverage. Full existing Emergency suite re-verified passing in isolation (institutional reporting, incident foundation, response action, router integration, public alerts, missing persons, child protection — 40 tests across 8 files) under this session's documented concurrent-load-flakiness discipline. `pnpm check`/`pnpm build` clean.

**Now connected to the frontend** (follow-up pass): new shared `client/src/components/DimensionPathwaysPanel.tsx`, mounted in both `MyEmergencyReports.tsx` (citizen, read + answer questions + fill checklists) and `AdminEmergency.tsx` (admin/responder, same plus `advanceStage`). Shows the real, live pathway instances for a reported incident's dimension — active pathway, current stage, the stage's protocol steps / checklist items / question, all sourced from the actual engine, not static content. `listPathwaysForDimension` and `listChecklists` were extended server-side to include stage-definition and checklist-item joins so the client never needs a second round-trip per pathway.

**`Emergency.tsx` pre-report connection (follow-up pass)**: added `previewPathwaysForScenario({scenarioKey})` (public, config-side only -- no incident/dimension required) so the pre-report page can show real protocol/checklist content sourced from the same engine `reportIncident` actually activates. Resolves scenario→dimensionType→`pathway_bindings` (excluding `optional`), returns each bound pathway's stages with their protocol/checklist/question fully joined. Wired into Step 3 (Guidance) — shows real first-aid protocol steps above the existing static guidance — and Step 4 (Evidence) — shows real checklist items. **Additive by design, not a replacement**: only 6 dimension types have real seed content (Part E), so most of the 29 categories still show only the static `CATEGORY_GUIDANCE` fallback; nothing was removed, and an unconfigured scenario now honestly returns an empty preview rather than a guessed one (proven by test — `domestic_violence`, whose `gbv` dimension type has no seeded binding, returns `[]`). Fixing Finding 2's fake-facility-list itself (Facilities tab, Step 2) remains open — facility ranking is dimension-scoped (`rankRespondersForDimension`) and genuinely needs a real dimension to rank against, unlike protocols/checklists which are pure config.
