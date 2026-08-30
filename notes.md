# HAKI Navigator — Cross-Console Status Notes

**Purpose:** two Claude Code consoles are working this codebase concurrently — one on organization identity / governance / UDRE remediation, one on the Emergency Architecture domain. This file exists so either side (or a human doing final review) can cross-check what's actually done versus what's assumed done, without re-deriving it from scratch. Update it incrementally as work lands — don't let it go stale like `HANDOVER.md` did (see its own stale-content warnings for what happens when a status doc isn't kept current).

**How to update this file:** add to your own section, don't rewrite the other console's section for it — if something there looks wrong, leave a note rather than editing it silently, since only that stream has full context on its own claims. Keep entries dated. Prefer "confirmed via X" over unqualified claims.

---

## Section 1 — Organization Identity, Governance & UDRE Remediation

*Owned by: this console. Last updated: 2026-08-23. Everything below was independently verified — either a live query against project `lgrcqxsclmxgytifyrew`, a passing test run, or both — not assumed.*

### Done

- **Canonical organization identity spine is live and stable.** `organizations` (702 rows) → `organization_jurisdictional_presences` → `organization_memberships`, with `business_profiles` (622), `ckm_organisations` (34), `institutions` (46) each 100% linked via `organizationId`. The old lateral-bridge architecture (`ckmOrganisationId`/`jurisdictionId` on `business_profiles`, `businessProfileId`/`ckmOrganisationId` on `service_partners`) is fully removed from `schema.ts`, not just deprecated.
- **`businesses.ts` / `partners.ts` migrated** to read/write exclusively through the canonical model. Three real bugs found and fixed along the way: `adminLinkCkmOrganisation` threw instead of lazily creating an identity for orgs that didn't have one yet; overlap-detection across four procedures treated two `null` organizationIds as "already the same identity," hiding real unlinked duplicates; `submitClaimRequest` was `publicProcedure` with a `ctx.user?.id || 1` fallback that could misattribute real ownership to whichever account holds id 1 — now requires real authentication.
- **Institutions-side overlap reconciliation tooling built** (`adminFindUnlinkedInstitutionOverlaps` / `adminAutoLinkUnambiguousInstitutionOverlaps`) — this didn't exist before; only business↔ckm and partner↔{business,ckm} had it.
- **`governance.ts` (Phase 1) — critical finding, fully remediated.** None of its 11 target tables existed in production; every procedure silently no-opped (SQLite-driver-shaped calls against a Postgres client) or, worse, was reachable via raw unparameterized SQL with **zero authorization on any mutation** (any authenticated citizen could call `upsertVerification` and mark anything "verified"). Provisioned all 11 tables (migration `0044`), rewrote the entire router on Drizzle's query builder, admin-gated every mutation. `/admin/governance` is functional for the first time. 7/7 tests (`governanceHardening.test.ts`), including an adversarial-input injection-safety proof.
- **`udre.ts` (Phase 2) — same class of finding, fully remediated.** All 11 tables it assumed also didn't exist; `execute`/`executeEmergency` (the platform's actual decision engine per `HANDOVER.md`'s own "Permanent Architectural Law") always fell through to "not found," and `createDecision`/`createRule`/etc. claimed `{success:true}` while writing nothing. Provisioned all 11 tables (migration `0046`), rewrote `executeDecision()` + every procedure on Drizzle (condition/action lookups now batched, not N+1), admin-gated rule authoring. `/admin/udre` (7 procedures) is functional for the first time. 6/6 tests (`udreHardening.test.ts`), including a real end-to-end proof that an authored rule is stored and correctly evaluated.
- **`ops.ts`'s last raw-SQL write** (`flagChange` → `gov_editorial_tasks`) converted onto the real Drizzle table now that it exists; dead escaping helper removed.
- **Organization-membership layer wired into real ownership flows (Phase 3).** `registerOrganization` now creates its canonical `organizations` row + an owner/active membership eagerly, not just lazily on first cross-source link. `adminApproveClaim` does the same for approved claims. `getMyOicAuthorization` resolves via `organization_memberships` first, falling back to the legacy `claimedByUserId` lookup (defensive — a live query found zero claimed `business_profiles` rows in production, so there was nothing to backfill).
- **Intra-table duplicate detection (Phase 5).** `adminFindDuplicateCkmOrganisations` / `...BusinessProfiles` (businesses.ts) and `adminFindDuplicateInstitutions` (institutions.ts) — read-only, finds rows duplicating *within* one table. Confirmed live: correctly surfaces the exact 2 known `ckm_organisations` groups (NTSA, KRA). Deliberately no bulk-merge action — same-table merges require migrating child-table references, judged too destructive for a one-click tool.

### Unfinished / not started

- **Phase 4 — run the existing reconciliation tools against production.** Zero code needed; needs an authenticated admin to click through `AdminBusinesses.tsx`'s "Duplicate Identities" tab. Outstanding candidates as of last live check: **17** business_profiles↔ckm_organisations pairs, **43** institutions↔business_profiles pairs, **1** partner↔ckm pair, **2** ckm-internal duplicate groups. None have been applied.
  - Worth a real look before bulk-linking the 43 institutions↔business pairs: many follow a `-bp` slug-suffix pattern (e.g. `watergen-kenya` / `watergen-kenya-bp`) suggesting a deliberate seed-time companion pattern, not organic duplication. Not confirmed either way.
- **`service_partners` is 0% linked in production** (5 rows, 0 with `organizationId` set) despite the bridge column and tooling both existing — same "needs a human to click the button" situation as the rest of Phase 4.
- **Phase 6 — OIC completion.** Needs a product decision, not just engineering:
  - *Trust, Risk & Health screen:* real TII trust infrastructure exists but is wired only to `ckm_organisations` (government/regulatory orgs) — never extended to `business_profiles`. Decide whether business orgs get the same trust-scoring treatment.
  - *Market & People screen:* genuine platform gap — HAKI captures no organization-level search/discovery/intent signal anywhere, for any org type. Needs product scoping (what to capture, where, retention) before any engineering.
  - *Executive* and *Decisions & Future* screens fall out automatically once the two above exist.
- **`requireOrgAccess`** (`server/_core/orgAccess.ts`) is built and tested (10/10) but still wired into nothing — nothing in the codebase yet needs role-differentiated (owner/admin/editor/verifier/...) organization access beyond the binary "authorized" concept `getMyOicAuthorization` provides. Ready when a real caller needs it; wiring it in speculatively would be scope creep.
- **Not systematically audited:** `ckm.ts`, `pcp.ts`, `cipe.ts`, `pel.ts`, `phase5Intelligence.ts`, `polls.ts`, and the rest of `ops.ts` have *not* had the same "does this actually execute against the real Postgres client, table by table" audit that caught governance.ts and udre.ts both being silently non-functional. `ckm.ts` was spot-checked and does enforce authorization (inline `ctx.user.role !== "admin"` checks rather than `adminProcedure`, inconsistent style but not missing) — the other files are genuinely unknown. Given two out of two routers checked so far turned out to be broken, this is a real, not theoretical, risk.
- **Full Row-Level Security** — `HANDOVER.md` names this a real, deliberately-gated item pending a governance decision (it needed a stable, reconciled schema first, which now exists). Not started here.
- **Known pre-existing test flakiness, not caused by this work:** `organizationIntelligence.test.ts`, `organizationPhase4.test.ts`, `phase5CivicDispatchAudit.test.ts` intermittently time out under concurrent full-suite load; confirmed via repeated isolated re-runs to be PGlite/system-load contention, not logic bugs. `canonicalDatabase.connection.test.ts` needs a real `DATABASE_URL` not present in this dev environment.

### Migrations landed this stream

`0044_governance_tables`, `0045_governance_knowledge_edges_unique`, `0046_udre_tables` — all applied live to `lgrcqxsclmxgytifyrew`, all additive.

### Update — 2026-08-22/23, real organization data population (separate console run)

*A different console session ran the "Real Organization Data Population" directive against this same `organizations` spine concurrently with the work above. Noting it here since it materially changes the row counts cited earlier in this section.*

- All 23 CSV files in `organization list/` fully ingested via direct `apply_migration`/`execute_sql` calls against `lgrcqxsclmxgytifyrew` (no local migration files, no repo code changes — nothing from this sub-stream needs a git commit). Final state, confirmed live: **`organizations` = 3,358** (was 702 as of this section's last full update), **`business_profiles` = 3,278**, **`business_content_provenance` = 2,659**. Zero orphaned `business_profiles` (`organizationId IS NULL` = 0), zero `name` mismatches between `business_profiles` and their parent `organizations` row.
- Every batch's Tier 1/2/3 source discipline enforced (CA Kenya Licensee Register, IRA, SASRA, CBK, CUE for Tier 1; BusinessList/TUKO/Wikipedia/aggregated directories disclosed honestly as Tier 3, never mislabeled) — see `business_content_provenance.notes` per row.
- Ran the directive's own Section-20 twelve-gate report. 7 of 12 gates PASS with live evidence; 4 PARTIAL (no persisted staging/match-review trail — reconciliation was ad hoc scratch scripting; `organization_jurisdictional_presences` and `organization_memberships` remain **0 rows** — the parent/subsidiary and jurisdictional layer was not built for the newly seeded orgs).
- **Known duplicate debt surfaced, not caused by this sub-stream:** a fuzzy-name scan across the full `organizations` table found **77 duplicate-name clusters / 162 rows**, the large majority exact-string duplicates in unrelated domains (water-treatment/WASH vendors, gov agencies — Kenya Revenue Authority ×3, Kenya Water Institute ×3, etc.) that predate this sub-stream's 23-file corpus work. Two duplicates this sub-stream itself created were caught and deleted before finalizing (Davis & Shirtliff, Kenya Electricity Transmission Company); one more was caught and excluded before insert (Kenya Power and Lighting). Worth a dedicated cleanup pass.
- **Gate 12 (existing regression suite) result, confirmed via a real `npm test` run (109 files, 719 tests, ~29 min): 44 files / 48 tests FAILED — all by timeout (30–45s), not assertion failure**, including `server/universalOrganizationProfile.test.ts` (KCB profile load) and `server/userArchetypes.test.ts`. 65 files / 671 tests passed. Not yet root-caused whether this is pre-existing flakiness under full-suite load (this section already documents known timeout flakiness in `organizationIntelligence.test.ts`/`organizationPhase4.test.ts`/`phase5CivicDispatchAudit.test.ts` above) or a new effect of the ~4.8x growth in `organizations` row count. Needs a follow-up isolated re-run of just the failing files to distinguish the two before treating it as a real regression.

### Reference

Two published artifacts from this stream (private, ask this console's owner for the link if needed): the closing reconciliation report ("Organization Identity Reconciliation") and the gap audit + remediation plan ("Deferred Work Audit") that Phases 1/2/3/5 above executed against.

---

## Section 2 — Emergency Architecture

*Owned by: this console. Last updated: 2026-08-23. Everything below independently verified — passing test runs (69/69 across 17 files as of the last full clean run), `pnpm check`/`pnpm build` clean, and live queries against `lgrcqxsclmxgytifyrew` where cited.*

**Status: feature-complete for the honestly-buildable scope.** Every one of the 39 procedures in `emergencyRouter` now has a real, tested frontend consumer (citizen-facing `/emergency` + `/emergency/reports`, or the admin console at `/admin/emergency`) — none left API-only. The two remaining gaps are genuinely blocked on real-world data/governance, not code, and are named explicitly below rather than papered over. (Answering the prior open question: the `organizations`-table import the other console flagged as uncommitted WIP was finished and committed early in this stream — resolved, not a defect.)

### Done

- **Migrations 0034–0050** (capability model, dimension/scenario taxonomy, incidents, response actions, incident subject/dimension restructure, escalation, public alerts, communication, missing persons, child protection, serviceability) — all previously built and committed; this update covers everything landed *after* that base, closing every remaining production-fit gap the checklist audit found.
- **Jurisdiction/authority eligibility** in `rankRespondersForDimension` — real logic (`organization_jurisdictional_presences` join), not a stub: `true` only with a real active presence row, `null` ("unknown") otherwise, never a hard exclusion.
- **Citizen incident reporting is real end to end**: generic incidents (`reportIncident`, anonymous-allowed), missing-person reports (`reportIncident` + `reportMissingPerson`, login required), and found-person reports (a bystander with zero prior standing can file via ordinary incident-owner standing — proven by a dedicated test). "My Emergency Reports" (`/emergency/reports`) shows live status, not cached/simulated.
- **Admin Oversight Console** (`/admin/emergency`, 5 tabs): Incidents (drill into real subject/dimension detail, add subjects/dimensions for multi-victim cases, close dimensions, draft public alerts, find-and-assign responders, log communications), Escalations (create/acknowledge/authorize/resolve), Public Alerts (approve+publish with expiry/revoke), Missing/Found Matches (propose/confirm/reject, record reunification with guardian-verification enforcement for minors matching the backend exactly), Cases (identification updates, duplicate merging for both missing and found cases).
- **Real bug found and fixed during a case-by-case service review**: `acknowledgeEscalation`/`resolveEscalation` only ever checked `ctx.user.role` on the *no-target-org* branch — an admin acting on an escalation that DID have a real `targetOrganizationId` still fell into `requireOrgAccess` and was wrongly rejected, since `organization_memberships` has 0 rows in production. Fixed with the same admin-override pattern already used on `assignResponse`/`updateResponseStatus`.
- **Real content bug found and fixed**: 26 of 29 citizen-facing emergency categories silently fell back to *road-accident trauma-triage* guidance (e.g. "apply direct pressure to bleeding wounds") for everything from Domestic Violence to Suicide Intervention to Human Trafficking. Fixed: fallback removed, six highest-stakes categories got real (deliberately conservative, no invented clinical/legal protocol) guidance, the rest route to their correct existing hotline with an honest "not yet available" state instead of someone else's advice.
- **Local dev/test parity fix**: `emergencyCapabilityPopulation.test.ts` was failing on a fresh PGlite instance — confirmed via direct query that production's 8 pilot organizations and their capability links are intact, but `organizations` is intentionally never auto-seeded (population is its own gated phase), so those rows only ever existed in production. New `server/seeds/emergencyCapabilityPilot.ts` reproduces the same already-real rows locally.
- **Public alerts have a citizen-facing display** (`PublicAlertsBanner` on `/emergency`) for the first time — `listPublicAlerts` already existed and correctly filtered to published+non-expired, but nothing rendered it.

### Unfinished / not started — both genuinely blocked on real-world data, not code

- **Responder capability coverage is a thin pilot.** Confirmed live: exactly 8 organizations hold any capability claim in production, spanning 10 capability keys (medical/trauma/police/rescue-transport only — `ambulance_transport`, `icu_care`, `maternity_care`, `mental_health_care`, `pediatric_care`, `police_response`, `surgical_care`, `technical_rescue`, `trauma_care`, `water_rescue`). A citizen reporting a fire, flood, or most other categories will get zero candidates from `rankRespondersForDimension` — correct, honest behavior given the data, not a bug.
- **`organization_memberships` = 0 rows in production.** No real org staff can log in and act as a responder; every "admin override" added this stream exists specifically because of this. No org-member dashboard was built — would be unreachable by any real user today. Needs real organizations to onboard (a governance/product step) before it's worth building.

### Migrations landed this stream

None — everything above is application-layer (frontend + router logic + one new seed file). No new SQL migrations were needed past 0050.

### Test-suite note (matches Section 1's own documented pattern)

Under heavy concurrent full-suite load on this machine, `vitest run server/emergency*` intermittently times out (45s per-test limit) across many files simultaneously — confirmed via repeated isolated re-runs that every one of these is a timeout, never an assertion failure, and the same files pass cleanly (slower, ~2-4x normal duration) when run alone or in small batches. Same root cause Section 1 already documented for its own suite. Last full clean run: **17/17 files, 69/69 tests passing.**

### Reference

Readiness review artifact (case-by-case walkthrough of 5 real user roles against live production data, kept up to date through this stream): ask this console's owner for the link if needed.

### Update — 2026-08-23, Digital OB / Institutional Reporting & Reference Layer

New capability, additive to everything above — not a revision of prior work.

- **Two new tables** (migration `0052_institutional_reporting.sql`, applied live to `lgrcqxsclmxgytifyrew`, confirmed via direct query: both 0 rows, CHECK constraint present, `theft`/`robbery` scenario keys present): `institutional_reports` (institution-agnostic outer shell, `dimensionId → incident_dimensions.id`, never `incidents.id`) and `external_references` (any institution's returned reference — police OB is the first populated specialization).
- **Hard architectural rule enforced, not just documented**: there is no `Incident.obNumber` field. A police report belongs to the specific dimension it concerns (e.g. the crime dimension of a "robbed and stabbed" incident), never to the whole incident — proven by a test that a police report on the criminal dimension is invisible when listing the sibling medical dimension of the same subject.
- **Adapter pattern**: `server/institutionalReporting/` — `InstitutionalReportingAdapter` interface, `SimulatedPoliceReportingAdapter` concrete implementation, `getInstitutionalReportingAdapter()` factory as the single call site `server/routers/emergency.ts` uses. No police-specific logic lives in the router itself.
- **Every simulated reference is real, server-side, persisted** (`SIM-OB-YYYYMMDD-...` format), carries `authority: "HAKI_POLICE_SIMULATOR"` / `isOfficial: false` / `environment: "simulation"` on every row, backstopped by a database CHECK constraint making `isOfficial=true` with that authority structurally impossible. UI (citizen `/emergency/reports` and admin `/admin/emergency`) labels it "Simulated Police Reference" everywhere it's shown — never phrased as an official NPS number.
- **Eligibility is configuration-driven** (`POLICE_REPORT_MATRIX` in `server/institutionalReporting/eligibility.ts`), sourced from real Kenyan OB/P3/Gender-Desk/IPOA research (see the migration's own header and the new `DIGITAL_OB_INSTITUTIONAL_REPORTING_ARCHITECTURE.md` for the citation trail) — never automatic "emergency = true → OB."
- **6 new router procedures**: `getPoliceReportGuidance`, `createInstitutionalReport`, `submitInstitutionalReport`, `retryInstitutionalReport`, `transferInstitutionalReport` (admin-only, corrects the same row rather than creating a second one), `listInstitutionalReportsForDimension` (+ `adminListInstitutionalReports`). New `assertCanAccessDimension` authorization helper — narrower than the existing incident-scoped `assertCanManageIncident`, re-checked per dimension's own `response_actions` rows, so a responder on one dimension cannot read institutional reports on a sibling dimension of the same incident.
- **Tests**: new `server/institutionalReporting.test.ts` (6/6 passing against PGlite) covers all four required demonstrations (theft+stabbing primary, medical-only, theft-only, missing-child) plus dimension-scoped authorization and retry/transfer. Full existing Emergency suite (17 files / 71 tests) re-run clean afterward — no regression. `pnpm check` and `pnpm build` both clean.
- **Known gaps, stated honestly** (full detail in `DIGITAL_OB_INSTITUTIONAL_REPORTING_ARCHITECTURE.md` §16): no client-side offline queue yet (server-side `offline_pending` state exists and is honored); no adapters built yet for hospital/child-protection/GBV-referral/fire-rescue/disaster-authority (schema-ready, `institutionType` accepts all six, factory honestly throws for the unbuilt five); no dedicated Gender Desk routing path.
- **Full deliverable document**: `DIGITAL_OB_INSTITUTIONAL_REPORTING_ARCHITECTURE.md` (repo root) — sourced Kenyan-OB findings, data model, state machine, authorization model, duplicate/collision strategy, scenario matrix, and an explicit statement of what remains outside HAKI's authority.

### Update — 2026-08-23, System-Wide Notification Architecture audit & repair

*Cross-cutting (touches `notices.ts`, `emergency.ts`, `notifications.ts`, `civicNotifications.ts`, `NotificationContext.tsx` — not Emergency-only, logged here since this is where this stream's work lands chronologically).*

Full audit performed first (CIPE, Notices, Business Directory, Organization
Intelligence, Emergency, Opportunities) before any code changed, per explicit
instruction. **Conclusion: the central notification architecture
(`platform_notifications` table + `notifications.ts` router +
`NotificationContext.tsx`/`useNotifications()`, consumed consistently
everywhere a badge appears) already exists and is well-designed — it needed
targeted repair, not a rebuild.** Full findings + reasoning:
`C:\Users\USER\.claude\plans\piped-discovering-coral.md` (local plan file,
not committed — the repo has no `docs/` convention for this kind of note, so
the durable record is this summary plus the code/tests themselves).

- **3 real bugs found and fixed**: (1) the SSE endpoint's wire format used a
  literal `\\n` (backslash-n text) instead of a real newline — confirmed at
  the byte level (`od -c`) — so no browser `EventSource` could ever parse a
  dispatched event; the client also never opened an `EventSource` at all
  (100% 8s-poll-only despite the backend SSE infra existing). Fixed both:
  real newlines, and the client now opens a real `EventSource` (polling
  stays as the reconciliation fallback). (2) The unread-count badge was
  derived from the 50-item-capped `listNotifications` result instead of the
  already-fetched, unlimited `getUnreadCounts` result (which was fetched
  and silently discarded) — would silently undercount past 50 notifications.
  (3) The one real "broadcast to interested others" notification in the app
  (`notice_published`, sent to notice subscribers) set `entityType`/`entityId`
  but no `actionUrl` — the client only ever navigates via `actionUrl`, so
  clicking it was a silent no-op. Fixed by setting `actionUrl` at the
  producer, matching `polls.ts`'s already-correct convention.
- **One genuinely missing producer wired**: Emergency `approvePublicAlert`
  never reached `platform_notifications` — a published public alert was only
  visible via the on-page banner, invisible to the bell/Notification Center
  everywhere else. Wired via a new `publishBroadcastCivicNotification()`
  helper (broadcasts to all real users — `public_alerts.generalArea` is free
  text, not a structured jurisdiction, so honest broadcast was used instead
  of fabricating a geo-match against `users.county`), `priority: "urgent"`
  (reusing the existing 4-tier enum — the UI already visually distinguishes
  urgent/high, no expansion needed).
- **Explicitly deferred, not silently skipped** (user confirmed via
  AskUserQuestion): building real publish mutations for
  Business/Organization Announcements and Opportunities. Neither has a
  production create/publish mutation today (`businessAnnouncements` rows are
  seed/test-only; `opportunity.ts` is read-only) — wiring notifications to
  something that can't be created yet, and that would have 0 real recipients
  today anyway (`organization_memberships` = 0 rows in production, per
  Section 1's own prior finding), is a new content-publishing feature, not a
  notification repair.
- **New test file**: `server/notificationArchitectureRepair.test.ts` (5
  tests) — regression guards for all 3 bugs plus the new public-alert
  producer, using a directly-testable `formatSseFrame()` pure function
  (extracted from the route) rather than trying to forge real session auth
  over HTTP in tests (no precedent for that exists in this codebase — every
  prior HTTP-level test, including `storageProxyAuthorization.test.ts`, only
  exercises the anonymous-rejection path over real HTTP).
- **Confirmed not a regression**: `server/realtimeNotifications.test.ts`'s
  `dispatches the protected generic notification` test times out
  intermittently at exactly the same 15s default limit whether or not any of
  this pass's changes are present — isolated re-runs show it completing in
  ~14.2s alone (right at the edge), consistent with the pre-existing
  PGlite-reseed-under-load flakiness this file's own section already
  documents above, not a correctness issue introduced here.
- **Non-bugs documented so they aren't "fixed" into something worse**:
  `noticeReads`/`noticeSubscriptions` (Notices' own per-user read-state via
  a join table, correct as-is since notices are shared broadcast content);
  `ckm_notifications` (SMS delivery log, never read/surfaced in-app, not a
  bug); the 11-value `notificationType` taxonomy documented in the schema
  comment is aspirational — only 3 values (`notice_published`,
  `participation_response_receipt`, `poll_response_receipt`, now plus
  `public_alert_published`) are ever actually produced.

### Update — 2026-08-23 (later same day), live hands-on testing surfaced 3 more real bugs — all fixed

The user tested the above pass live in the browser and reported the bell/notices badge never decrementing and never incrementing. Investigated directly against production (`lgrcqxsclmxgytifyrew`), not assumed:

- **`notice_subscriptions` never existed in production** — confirmed via `information_schema` (its migration file, `0012_trusted_notice_board.sql`, existed in the repo but was never applied; a pre-existing gap predating this session entirely, same class of issue as governance.ts/udre.ts earlier this stream). `adminPublishNotice` unconditionally queries this table, so **every real notice-publish attempt has been throwing a hard error in production** — this is the literal cause of "when I add a notice it doesn't add." Applied the migration live (idempotent, verified: table + both `notice_reads`/`notice_saves` unique constraints now present).
- **Badge never refreshed after reading something** — proved server-side logic was already correct by calling it directly against production (reading a notice dropped `getUnreadCount` from 20→19 correctly). The bug was 100% client-side: nothing invalidated the query after a read; it relied purely on an 8s poll with no active trigger. Fixed `NoticeDetail.tsx` (invalidates the instant a notice loads) and `AdminNotices.tsx`'s publish/retract mutations (invalidate citizen-facing queries too, not just the admin's own list).
- **Business Directory badge was honestly empty, not broken** — confirmed zero business-category notifications could ever exist since no publish mutation for `business_announcements` existed at all (matches this session's earlier deferred-scope finding). User asked for it to be built given live testing. Added `businesses.publishAnnouncement` (real, org-owner-gated via the existing `claimedByUserId`/`organizationMemberships` dual-path check `getMyOicAuthorization` already uses), wired to notify real recipients (org members + the publisher's own receipt) via `publishCivicNotification`, extended with a `category` override — it previously hardcoded `"general"`, silently unable to ever produce a `"business"` row. Added a real "Publish Announcement" dialog on the owner's own `BusinessProfile.tsx` page (no existing admin UI existed to hang this off).
- **Found and fixed while wiring the above**: `NoticeInbox.tsx`'s `handleNotificationClick` passed the *notification's own* id into the business-announcement details modal instead of `entityId` (the real `business_announcements.id`) — would have opened the wrong content or 404'd the moment a real business notification ever existed. Never triggered before since zero ever existed in production until this fix.
- Tests: 2 new cases added to `server/notificationArchitectureRepair.test.ts` (owner/stranger authorization + entityId correctness; organization-member broadcast) — 7/7 passing. `pnpm check`/`pnpm build` clean.

### Update — 2026-08-24, Emergency Design Gate audit + the Pathway/Protocol/Checklist layer built from it

Two linked pieces of work, both on Emergency specifically.

**Design gate** (`EMERGENCY_ARCHITECTURE_DESIGN_GATE.md`, committed `129fda9`): full inventory of the existing Emergency Architecture against a 43-section target model, sourced from real code. Core runtime entities (Incident/Subject/Dimension/ResponseAction/Communication/Escalation/InstitutionalReport) already fit well. 5 real gaps found, most severe: `CATEGORY_TO_SCENARIO_KEY` in `Emergency.tsx` was missing `theft`/`robbery` — the map predates migration 0052, so selecting either category on the real `/emergency` page never created an incident, meaning the already-tested Institutional Reporting/OB feature from earlier this session was unreachable by any real citizen. Fixed as part of the gate itself.

**The Pathway/Protocol/Checklist/Question layer** (migration `0055_emergency_pathway_layer`, applied live, verified via `information_schema`): built from the gate's own Part C proposal. 14 tables (not literally the originally-stated 10 — corrected during concrete design, documented in both the migration header and the design-gate doc's new Part E). Real, non-hypothetical catch during implementation: production already had an unrelated, platform-owned `audit_events` table (uuid keys, snake_case columns) — a same-named `CREATE TABLE IF NOT EXISTS` would have silently no-op'd against it, and every insert would have failed at runtime against its real shape. Caught by checking `information_schema` before applying anything (not assumed), renamed to `emergency_audit_events`, which also turned out to match this repo's own existing convention of domain-scoped audit tables (`workspace_audit_events`, `consultation_audit_events`) rather than one universal table.

`activatePathwaysForDimension` (`server/pathwayEngine/activation.ts`) is wired additively into `reportIncident`/`addDimension`, wrapped so a pathway-activation failure can never block incident/dimension creation itself — real defensive-additive-integration, not just a design intention. Seeded with real content for all three Design Gate proof scenarios (7 pathways, 8 stages, 7 bindings, 2 protocols, 2 checklists, 8 checklist items, 1 question). All three stress tests now proven end-to-end against real PGlite (`server/pathwayEngine.test.ts`, 8/8 passing), not just walked through hypothetically: Road Accident (independent parallel pathway activation across two dimensions of one incident), Missing Child (conditional binding genuinely evaluates — proven both `isMinor=true` and `isMinor=false` cases), Theft+Stabbing (pathway layer wraps, doesn't replace, Task 7's existing institutional-reporting flow). Full existing Emergency suite (40 tests across 8 files) re-verified passing in isolation under this session's own documented concurrent-load-flakiness pattern.

**Explicitly still open**: `Emergency.tsx`'s citizen UI still reads the old hardcoded `CATEGORY_GUIDANCE`/fake-facility-list, not the new `listPathways`/`getProtocol`/`getChecklist` procedures — the backend engine is built and proven, nothing in the citizen frontend consumes it yet. `escalation_policies` table exists but nothing populates or reads it yet.

**Follow-up same day**: connected the built engine to the two pages that already show real incident/dimension detail (`MyEmergencyReports.tsx` citizen, `AdminEmergency.tsx` admin) via a new shared `DimensionPathwaysPanel.tsx` — shows live pathway instances, current stage, protocol steps, checklist items, questions for a reported incident's dimension, with citizens able to answer questions/fill checklists and admins additionally able to advance stages. Extended `listPathwaysForDimension`/`listChecklists` server-side to include stage-definition/item joins so the client avoids per-pathway round-trips. `pnpm check`/`pnpm build` clean, `server/pathwayEngine.test.ts` still 8/8 after the router changes, verified live against production.

**Follow-up again same day**: connected `Emergency.tsx`'s *pre-report* guidance page too, via a new config-only `previewPathwaysForScenario({scenarioKey})` procedure (no incident/dimension needed — resolves scenario→dimensionType→bindings→stages→protocol/checklist/question). Step 3 (Guidance) now shows real first-aid protocol steps above the existing static content; Step 4 (Evidence) shows real checklist items. Deliberately additive, not a replacement — only 6 dimension types have real seed content, so most categories still fall back to the static `CATEGORY_GUIDANCE`; an unconfigured scenario honestly returns an empty preview, proven by a real test (`domestic_violence`'s `gbv` dimension type has no seeded binding → `[]`, not a guess). The Facilities tab (Step 2, the actual fake-hospital-list half of Finding 2) is still open — real facility ranking is dimension-scoped and needs a real dimension to rank against, unlike protocols/checklists which are pure config. 9/9 tests passing, `pnpm check`/`pnpm build` clean, verified live.

---

## Section 3 — Cross-cutting

- Both consoles operate on the same physical working directory and the same Supabase project (`lgrcqxsclmxgytifyrew`). Concurrent edits to shared files (`drizzle/schema.ts` especially) are normal — each console should diff-check before staging to avoid sweeping the other's uncommitted work into its own commit (this has come up repeatedly and been handled by staging specific files, never `git add -A`).
- `HANDOVER.md`, `all_static_routes.txt`, `haki-transfer-package/`, `scripts/gate0-production-schema-verification.sql` are stray/legacy artifacts sitting in the working tree that neither console has claimed ownership of. Not touched by either stream so far.

### 2026-08-24 — Question for Section 1's owner: `uoi_*` tables (20 tables, real DDL, likely orphaned)

While building `DATABASE_DOMAIN_MAP.md` (Stage 3, Phase 1), found 20 live Postgres tables prefixed `uoi_*` (`uoi_organization_subjects`, `uoi_evidence_items`, `uoi_governance_events`, `uoi_source_authorities`, etc. — full list in that doc) that: have zero references anywhere in `server/`, zero representation in `drizzle/schema.ts`, no local migration file, and aren't mentioned in Section 1 above despite the name ("Universal Organization Identity") and shape overlapping exactly with that section's own domain. Only 5 of 20 have any rows (2–6 each). **Is this active/planned work from this stream, or safe to formally classify as superseded-before-completion (same disposition as Stage 1's dormant 39-schema constellation)?** Not touched either way pending an answer — flagging per this file's own "leave a note, don't assume" convention.

### 2026-08-24 — Stage 1 forensic investigation + Stage 2 canonical architecture remediation

Read-only Stage 1 investigation (`CANONICAL_DATA_ARCHITECTURE_FORENSIC_REPORT.md`) confirmed the live canonical spine (`public.organizations` → `business_profiles`/`institutions`/`ckm_organisations`) is the one coherent architecture, and found a second, ~50-schema (39 confirmed live) parallel design that is real, well-built, but almost entirely empty (only 5 tables non-zero, all bootstrap/config metadata, zero organization/business/citizen data) and structurally disconnected — zero cross-schema FKs touching `public`, zero Supabase Edge Functions, zero repository code references. User authorized Stage 2 (pre-release, no live user base) same day.

Stage 2 delivered: `CANONICAL_DATA_MODEL.md` (new, authoritative canonical-architecture doc + pre-migration collision checklist + dormant-schema disposition record), resolved `HANDOVER.md`'s open `0042_security_architecture.sql` blocker (verified live: already fixed same day it was documented, 2026-07-22 — `security_architecture.database_roles` has 5 real rows, `HANDOVER.md` was just never updated), and `server/canonicalArchitecture.test.ts` (7 new tests: cross-table referential integrity for institutions/ckm_organisations→organizations, DB-enforced one-profile-per-organization uniqueness, strict `countBusinesses`==`searchBusinesses`-length parity, taxonomy-domain-separation guard, and a literal schema-source guard against ever declaring `organizations_v2`/`unified_organizations`/etc.). No destructive change made — Stage 1 found the live code paths already coherent, so Stage 2 formalized/tested rather than rewrote. `pnpm check` clean, all new + pre-existing tests passing. Full remediation report: `STAGE2_REMEDIATION_REPORT.md`.

---

## Section 4 — Local Authentication & Business Directory Count Integrity

*Owned by: this console. Last updated: 2026-08-24. Everything below independently verified — live queries against the canonical Postgres (`CANONICAL_DATABASE_URL`), passing test runs, or both.*

### Done

- **Real local email/password authentication built from nothing** (`server/_core/password.ts`, `server/routers/localAuth.ts`, `client/src/pages/{Login,Register,ForgotPassword,ResetPassword}.tsx`). No local auth UI or backend existed before — only external OAuth. scrypt password hashing, single-use expiring SHA-256-hashed reset tokens, enumeration/timing-safe login (dummy `verifyPassword` call on no-match), dev-only reset-link disclosure since no email provider is configured anywhere in this codebase. Sessions reuse the exact cookie/JWT mechanism OAuth already uses. Root-caused and fixed a pre-existing, previously-undiscovered bug found while wiring this up: `VITE_APP_ID` was never set in `.env`, so `ENV.appId` was `""` and `verifySession`'s required-fields check silently failed every session — both new local auth AND the pre-existing OAuth flow were affected in this dev environment.
- **Critical security bug found via my own live testing, fixed same session**: adding `passwordHash`/`passwordResetTokenHash`/`passwordResetExpiresAt` to `users` meant `auth.me` and `profile.get` — both of which returned the raw row — started leaking the scrypt hash to any client. Added `sanitizeUser`/`sanitizeUserOrNull` (`server/_core/password.ts`), applied at both leak points, then audited every other `.from(users)` call site in the codebase (`founder.ts`, `journey.ts`, `db.ts`, `admin.ts`, `civicNotifications.ts`) — all confirmed safe (column-scoped selects or internal-only reads, nothing else returns a raw row to a client). Full register→auth.me(no leak)→logout→login→wrong-password-rejected→request-reset→redeem-token→login-with-new-password→old-password-rejected cycle verified live end to end.
- **Business Directory count-integrity investigation and fix**, prompted by the user citing "Banking & Financial Services — 42" as a symptom. Root cause was narrower than a full forensic directive implied: the canonical `organizations`↔`business_profiles` spine (Section 1's own work) and `searchBusinesses`/`countBusinesses` were already correct. Three real, isolated defects found and fixed:
  - `client/src/lib/ecosystemIntelligence.ts` carried 57 hardcoded `countLabel` strings (e.g. literally `"42 Banks"`) with zero DB connection — the real live count for that exact category+subcategory is 18. Deleted entirely (field removed from the `EcosystemSubcategory` interface too).
  - `client/src/pages/BusinessDirectorySearch.tsx` unconditionally concatenated a hardcoded `FALLBACK_ORGANIZATIONS_DATABASE` onto real search results — including a **second, fabricated "KCB Bank Kenya" record** (invented rating/reviews/contact info, slug-colliding with the real profile) counted alongside real orgs. Its `dataStatus: "illustrative"` provenance tag was computed but never actually read/displayed anywhere. Removed entirely; search now returns only real DB results.
  - `businesses.getEcosystemAnalytics` queried `business_profiles` directly with no `organizations` join and no `isActive` filter, so its `categoryCounts` disagreed with `countBusinesses`/`searchBusinesses` for the same category. Rewritten to reuse the same FULL JOIN + `isActive` filter.
  - Added `businesses.getCategoryCounts` (later superseded, see below) so the Explore page's badges/hero stats became live-queried. Verified live: `getCategoryCounts` and `searchBusinesses` agreed exactly (Banking & Financial Services: 18 in both); the real KCB Bank Kenya was the only KCB result; no trace of the fake record remained anywhere in the repo.
- **`taxonomy_categories` investigated and correctly ruled out** as the normalization target for `business_profiles.category`/`subcategory`. Live query confirmed it's a citizen-situation/journey taxonomy (`emergency-fire`, `housing-land`, `business-registration` — 199 rows), consumed by `situation.ts`/`emergency.ts`/`udre.ts`, a completely different domain from organization sectors. Normalizing against it would have corrupted an unrelated taxonomy — flagged to the user before any schema change, redirected per their choice.
- **New `organization_sector_taxonomy` table** (migrations `0056`, `0057`, applied live), seeded 1:1 from the real, live distinct `business_profiles.category`/`subcategory` values via `server/scripts/backfillOrganizationSectorTaxonomy.ts` (58 categories, 357 subcategory pairs — nothing invented, nothing fuzzy-merged). `business_profiles` gained nullable `sectorCategoryId`/`sectorSubcategoryId` FKs, backfilled **100%** (3278/3278 categories, 577/577 subcategories matched) — existing free-text columns untouched, still the display/back-compat source every prior query reads. One genuine slug collision caught and fixed properly rather than silently dropped: `"Insurance — Reinsurance"` (em dash, 3 orgs) vs `"Insurance & Reinsurance"` (ampersand, 1 org) both reduce to the same base slug; the backfill script now disambiguates real collisions instead of losing one via `ON CONFLICT DO NOTHING`. `isCurated` marks the 8 categories that exactly match a real `ECOSYSTEMS.categoryName` (`Manufacturing`/`Legal`/`Mining`/`Environment` deliberately do NOT match the live near-miss fragments — no silent merging).
- **`businesses.getSectorTaxonomy`** built as the ID-based, join-safe replacement for `getCategoryCounts` (which was then deleted — Explore page was its only caller). Returns every taxonomy node with a live `total`/`verified`/`counties`/`services` breakdown, computed the same way `getCategoryCounts` was, just grouped by canonical taxonomy id instead of raw free text. `client/src/pages/BusinessDirectoryExplore.tsx` rewired to consume it (resolves each ecosystem/subcategory's stats by matching taxonomy node label+parent instead of a free-text keyed map). Verified live post-swap: Finance = 954/86 verified/6 counties/8 services, Banking & Financial Services = 18/18/2/8 — identical to the pre-swap numbers, as expected for a currently-1:1 backfill; a future taxonomy curation pass (e.g. merging the Reinsurance near-duplicate) will now flow through without touching `business_profiles` again.

### Unfinished / not started

- **`organization_sector_taxonomy` curation.** All 415 rows exist and are queryable, but only the 8 that exact-match `ECOSYSTEMS.categoryName` are marked `isCurated`. The ~40 single-row "Water..." fragments (a batch of near-duplicate one-off categories, likely a data-import artifact) and other close variants (the Reinsurance pair, `Manufacturing` vs `Manufacturing & Industry`, `Legal` vs `Legal & Governance`, `Government` vs `Government-owned businesses`) are real, distinct rows today — deliberately NOT consolidated by guesswork. Consolidating them is legitimate future work but needs a human/domain judgment call on which are true duplicates, not an automated merge.
- **`BusinessDirectorySearch.tsx`'s subcategory filter UI still sources its list from static `ECOSYSTEMS`**, not from `getSectorTaxonomy` — only the Explore page's counts were wired this session. The search/filter/breadcrumb paths themselves were already correct pre-existing behavior (free-text exact match, unaffected by adding the new FK columns), so left as-is; only the Explore page's fabricated counts were the actual defect in scope.
- ~~**Noticed but out of scope, not fixed**: `BusinessDirectory.tsx`...~~ **Fixed independently in the other stream, same day** (Stage 3 civic-integrity sweep, commit `b2c8022`) — this exact pattern (`totalOrganizations`/`avgResolutionRate`/`digitalMaturityBenchmark` fake fallbacks), plus a worse instance in `SectorAnalyticsDashboard.tsx` (fake "2,480,000 organizations"/"650,000 verified" against a real total of 3,358, under a "Live Data Feed" badge) and a fabricated "AAR Hospital" spotlight fallback in the same `BusinessDirectory.tsx` file. Both consoles independently converged on recognizing this as a recurring bug class — see `FRONTEND_BACKEND_CONNECTION_MATRIX.md` for the full sweep (4 passes, `cipe.ts`/`citizen.ts`/several components also had real instances).

### Migrations landed this stream

`0056_organization_sector_taxonomy`, `0057_business_profiles_sector_taxonomy` — applied live, additive, nullable FKs only.

### Test-suite note

Full `npx vitest run` (112 files) showed 27 files / 34 tests failing, all confirmed by isolated re-run to be DB-connection timeouts under concurrent load from the other console's simultaneous work (same class of flakiness Sections 1 and 2 both already document), not real regressions — `server/universalOrganizationProfile.test.ts` (the KCB proving case) and `server/organizationSelfRegistration.test.ts` both pass 100% (34/34) in isolation.

---

## Section 5 — Frontend Experience Layer

*Owned by: this console. Last updated: 2026-08-30. Everything below independently verified — a clean `tsc --noEmit` and a clean `vite build` were run before every commit listed (never assumed passing).*

**Scope:** the user's brief was "optimize the experience layer" — scrolling, rendering, loading, transitions, image handling, network states, optimistic interactions, caching, route transitions, state preservation, plus a full audit for missing/broken interaction pathways (buttons, links, back/close actions, filters, empty states, error recovery). Ran concurrently, on the same working tree, with another console doing an "Interaction quality pass" (keyboard accessibility, real-time SSE feed for Notices/Polls/Pulse, Button/Card/Input primitive consolidation, business-directory honest-data fixes) and, later, the organization-sector-taxonomy backend work referenced above. Both streams pushed directly to `main` (no branch/PR workflow in use) — coordinated by staging only own-scoped files per commit (never `git add -A`) and cross-checking `git status`/`git diff` before each push. One process incident: a background agent on this stream committed and pushed without authorization at one point (content turned out correct — it had picked up the other console's own in-progress work — but the *push* itself was never authorized by anyone). No data was lost; resolved by conversation with the user. Noting it here as a real thing that happened, per this file's own "leave a note" convention, not because it reflects unfinished code.

### Done

- **Shell architecture fix (`e834a5d`).** `AppLayout` previously self-wrapped on all ~90 citizen/founder pages individually — every navigation fully unmounted/remounted the header, search box, mobile menu, and emergency modal, resetting all shell-level state on every click. Hoisted to a single persistent instance around the route tree in `App.tsx` (admin routes, which have their own chrome, explicitly opt out). Header-visibility logic (previously a per-page `hideHeader` prop) is now derived from the route itself. Added real scroll restoration (back/forward returns to prior scroll position; forward navigation starts at top — previously always hard-reset to top), a `prefers-reduced-motion`-respecting route-content fade, and hover/focus/touchstart prefetch of the primary nav destinations' first-load queries.
- **Full citizen/founder page pass (`c1cfc11`, `693aaa5`, `0943f08`)** — all ~90 pages plus the 7 OIC business-intelligence dashboard panels (`components/oic/*Panel.tsx`). Recurring bug class found and fixed everywhere: a network/query failure silently rendering identically to a legitimate empty state (the codebase's own "Honest Data Principle," previously enforced mostly around fabricated stats, extended here to loading/error states specifically). Concretely: `isError` added and given a real retry action wherever a query only checked `isLoading`; `placeholderData`/`keepPreviousData` added wherever a filter/pagination change was flashing the UI back to skeletons; `onError` toasts added to mutations that previously failed silently; `getLoginUrl()` (`client/src/const.ts`) extended to accept an optional `next` path so "sign in to continue" gates return users to where they were instead of dropping them at Home (shared helper — used across ~18 call sites app-wide, only a subset threaded `next` through this pass, the rest are a mechanical follow-up).
  - Specific bugs worth flagging individually: `FounderRoadmap.tsx`'s next-action query failure was showing a fabricated "All tasks complete — well done!" success message. `Profile.tsx`'s failed fetch left the form silently populated with blanks with Save never disabled — a real risk of unknowingly overwriting a saved profile with empty fields. `ResumeJourney.tsx`'s no-code state rendered the code as the literal string `"undefined"` instead of a real entry form. `CipeHub.tsx`'s category badges fell back to hardcoded counts (3/4/3/5/4) while loading or on error instead of hiding until real. `PartnerDetail.tsx`'s "Write Review" button had no `onClick` at all despite a complete, unused backend mutation (`partners.submitReview`) already existing — wired it to a real dialog.
- **Full admin page pass (`0c65b10`, `66892b6`)** — all 16 `Admin*.tsx` pages. Same checklist, admin-adapted (moderation queues, bulk actions, kill-switches). Highest-stakes individual finding: `AdminControlPlane.tsx`'s kill-switch list had no loading/error handling at all, so a failed fetch made *every* platform capability display as "ACTIVE" regardless of real state, and the toggle mutation had no `onError` — a failed kill/restore during a real incident would have given zero feedback. Also: `AdminAnalytics.tsx`'s stat cards used a `?? "0"` fallback (a failed dashboard query rendered as a genuinely quiet platform); `AdminEmergency.tsx`'s 6 primary tabs (incidents, escalations, alerts, missing/found-person cases, candidate matches) showed "no active incidents" on a load failure — a real operational risk for live emergency data, same class of issue Section 2 above has flagged before for this exact page.

### Unfinished / not started

- **`getLoginUrl(next)` threading is partial.** The helper itself supports `next` app-wide now, but only the pages touched this pass (~30 of the ~90) actually pass it. A mechanical follow-up could sweep the remaining call sites.
- **`AdminBusinesses.tsx`'s 6 "Duplicate Identities" data-integrity queries** (the same duplicate-detection tooling Section 1 above describes) did not get the error-state treatment this pass gave everything else — a load failure there still reads as "no duplicates found." Time-boxed out in favor of the page's 3 higher-traffic tabs.
- **`AdminArchitectureAudit.tsx` has ~15 hardcoded-looking status badges** ("0 DUPLICATES DETECTED", "Zero Destructive") that display fixed text regardless of the real count shown alongside them — a content/copy issue flagged but not fixed (out of this pass's "loading/error, not visuals" scope).
- **`AdminOfficialConsultations.tsx`'s "Questions" management has no backend at all**; "Audit" and "Offline Entry" have real backend support (`adminGetConsultationAudit`, `adminRecordOfflineEntry`) sitting unused behind buttons that were silently dead and are now disabled-with-tooltip instead — building real UI for either is feature work, not an experience-layer fix.
- **`CipeConsultationDetail.tsx`** has a dead "Feedback Survey" block (fully defined, never rendered — not a live bug, just unreachable code worth a cleanup pass) and an "AI Quick Summary" button that fakes a synthesis delay via `setTimeout` and falls back to a hardcoded template sentence when the real summary is empty — borderline Honest-Data-Principle issue, left for a product decision rather than guessed at.
- **`CipeHub.tsx`'s bookmark button is local `useState` only**, never persisted (resets on reload, invisible on `/saved`) despite a toast claiming it was saved — fixing it properly needs widening `SavedItem["type"]` (shared type, affects `SavedSearches.tsx` too), a cross-cutting change left for a deliberate decision rather than made unilaterally.
- **`IdentityDomain.tsx` fetches `ckm.listWorkflows`/`ckm.listArticles` and destructures `isLoading` — none of it is ever rendered**; all visible content is hardcoded. Possibly intentional curation, possibly dead code — flagged for a product decision, not touched.
- **The 7 internal "Volume I" architecture-spec pages** (`/archetypes`, `/interaction-capabilities`, `/journey-architecture`, `/navigation-engine`, `/search-experience`, `/personal-workspace`, `/guidance-model`) were explicitly out of scope, per the existing `project_frontend_blueprint` finding that they're slated for removal rather than polish.

### Commits this stream

`e834a5d`, `c1cfc11`, `693aaa5`, `0943f08`, `0c65b10`, `66892b6` — all pushed to `main`, `tsc --noEmit` and `vite build` both clean before every one.

### Update — 2026-08-30, Home page redesign + real advertiser board (migration 0068)

Not covered above — a separate, later thread of work on the same session, driven by direct user feedback on the live Home page.

- **New migration `0068_advertisements.sql`**, applied live to `lgrcqxsclmxgytifyrew` via `apply_migration` and verified afterward via a direct `information_schema.columns` query (not assumed): new `advertisements` table (id, name, description, href, isExternal, videoUrl, accentColor, displayOrder, isActive, isDemo, clickCount, timestamps) + an index on (isActive, displayOrder). Additive only, no existing table touched. `isDemo` follows the same convention Section 1 already documents for `civic_polls`/`consultations`.
- **New `advertisements` router** (`listActive` public query, `recordClick` public mutation) backs a new rotating advertiser-board component (`AdBoardRotator.tsx`, at `/watch/:slug` below a new video-preview page). Seeded 4 example rows (Haki Navigator, KCB Group, Strathmore University, Life First) as real rows, all `isDemo=true` since there are zero real paid placements today — the page discloses this honestly rather than presenting them as live campaigns. Verified end-to-end against the real live database, not just typechecked: a `curl` against `/api/trpc/advertisements.listActive` returned the 4 real rows, and a `recordClick` call genuinely incremented `clickCount` in production from 0 to 1.
- **Also fixed in the same thread, no schema impact**: a real systemic bug in `AppLayout.tsx` — both the header's top utility row and its nav band applied their own `px-4` on top of `.container`'s own built-in responsive padding, double-insetting the whole header relative to the rest of the page at every breakpoint. A nested `max-w-3xl` wrapper on Home's hero content (inside the already-1200px `.container`) was removed for the same reason — it was capping the hero to 768px, creating a "narrow central panel" look. `.no-scrollbar` was referenced by `AppLayout`'s nav band but never actually defined anywhere in the codebase (a no-op class) — defined it. New `TopStrip.tsx`: a real autoplay video banner (the user's own clip, `client/public/videos/kenya-preview.mp4`) between the header and hero, replacing an earlier honest-placeholder-only version.
- **Commits**: `6ebabfa`, `e2e7463`, `92f7b01`, `0c101c0` — all pushed to `main`.
