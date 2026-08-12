# HAKI Navigator — Functional Restoration Inventory and Ledger

**Audit date:** 12 August 2026  
**Scope:** Read-only codebase inventory of the current shared-project worktree at `70c76e2`. This document records existing evidence only. It does **not** introduce features, routes, database changes, or refactors.

> The purpose of this inventory is to preserve the codebase as evidence. A finding is classified as **confirmed** only where the chain from UI/action to route, handler, router, or data model is demonstrably broken. Components and routers that are merely unreferenced are recorded as candidates until their original parent or user journey is confirmed.

## 1. Inventory summary

The current project contains **68 page modules**, **118 component modules**, **42 feature-router modules**, and **30 test files**. The current Drizzle schema includes the core journey model, taxonomy, CKM knowledge entities, notices, participation, directory/business records, accessibility records, subscriptions, and user-archetype tables. A compiler-blocking schema/module mismatch is present in the poll seed module.

| Inventory area | Observed current state | Primary evidence |
|---|---|---|
| Route registry | `App.tsx` registers public, authenticated, administrative, civic, directory, accessibility, search, knowledge, and trust routes. | `client/src/App.tsx` |
| Global navigation | `AppLayout` owns desktop header, mobile sheet, bottom navigation, Browse drawer, global search, emergency modal, and desktop dock. Browse delegates to `TaxonomyNav`. | `client/src/components/AppLayout.tsx` |
| Data-driven navigation | Categories, pins, recents, icon names, colour tokens, and hierarchy are read through `taxonomy` procedures. | `client/src/components/TaxonomyNav.tsx`; `server/routers/taxonomy.ts` |
| Civic surfaces | CIPE, notices, polls, formal consultation, and Community Pulse have separate routes and router families. | `App.tsx`; `server/routers/{cipe,notices,polls,participation}.ts` |
| Directory surfaces | Directory listing, search/explore, business profile, business dashboard, administration, claims, feedback, inquiries, and moderation schema exist. | `App.tsx`; `server/routers/businesses.ts`; `drizzle/schema.ts` |
| Build health | TypeScript currently reports three missing schema exports referenced by `server/seeds/polls.ts`. | TypeScript watcher output; `server/seeds/polls.ts` |

## 2. Functional map

| User surface | Existing path and visible entry points | Existing implementation chain | Intended result / status |
|---|---|---|---|
| Global shell and Browse | Header, mobile menu, edge swipe, mobile bottom nav, `Browse` | `AppLayout` → `TaxonomyNav` → `trpc.taxonomy.*` → taxonomy categories, recents, pins | **Connected in code.** Browse is database-driven; operational runtime validation remains pending because the current database connection has SSL failures in the server log. |
| Situation intake / Ask Haki | Home hero input, quick situations, global search, desktop dock | `Home` / `Navigate` / `DesktopWorkspaceDock` → `humanIntent`, `situation`, `journey`, `taxonomy` routers → journey/intent records | **Partially connected.** Canonical Home input targets `/navigate`; several business-profile links target the unregistered `/ask-haki` route. |
| Journeys | Home trail, My Journeys, template preview, resume code, action views | `Home`, `MyJourneys`, `JourneyView`, `ResumeJourney` → `journey` router → templates, nodes, active journeys, action completions | **Connected by declared routes.** Database query reliability requires follow-up because startup logs show SSL connection failures. |
| Knowledge and organisations | Knowledge index, entity sections, workflow and organisation detail, universal search | `KnowledgeBase`, `WorkflowDetail`, `OrganisationDetail`, `UniversalSearch` → `ckm` router → CKM entities | **Connected by declared routes.** Data-driven CKM rendering is present. |
| Civic consultation | Home participation panel and `/cipe` hub | `HomeCipePanel` / `CipeHub` / `CipeConsultationDetail` → `cipe` router → consultation feeds and participation artifacts | **Connected in the CIPE path.** The separate `/participation/:slug` workflow is unmounted and conflicts with a redirect. |
| Community Pulse | `/pulse`, Pulse cards, `/pulse/:slug` | `PulseInbox` / `PulseDetail` → `participation` router → consultations, questions, responses, receipts | **Partially connected.** Existing “Create a Pulse” controls target an unregistered `/pulse/create` route despite a `participation.createPulse` mutation. |
| Polls | Home/CIPE poll links, `/polls`, `/polls/:slug` | `PollsHub` / `IntelligentPollExperience` → `polls` router | **Route-connected but data-contract risk.** The router uses in-memory seed data and response state while a current seed file expects absent schema exports. |
| Notices | Home notice panel, `/notices`, `/notices/:slug` | `HomeNoticePanel` / `NoticeInbox` / `NoticeDetail` → `notices` and `notifications` routers → notice/source/read/save tables | **Mixed.** Notice save has a mutation; follow/reminder/helpful controls are local-only state. |
| Business directory | Header, `/directory`, explore/search, profile, dashboards | Directory pages → `businesses` router → business profile, claims, service, feedback, inquiry, response, moderation records | **Partially connected.** Profile-level Save and Follow are local-only; several business-profile navigation targets lack registered routes. |
| Accessibility and archetypes | `/accessibility`, `/archetypes`, matrices, admin accessibility | accessibility pages → `accessibility`, `userArchetypes`, capability/matrix routers → inclusion/archetype schema | **Data-authority mismatch.** The active archetype router serves a 30-entry in-memory catalog despite `user_archetypes` and mapping tables being present. |
| Governance and administration | `/admin/*`, trust dashboards, founder roadmap, institutional controls | Admin pages → `admin`, `governance`, `ops`, `udre`, `pcp`, `founder`, `institutions`, `analytics`, `psa` | **Route-connected.** Four registered diagnostic router families have no frontend reference and require intent tracing before any restoration decision. |

## 3. Complete page-module inventory

| Area | Existing page modules |
|---|---|
| Citizen core | `Home`, `Navigate`, `JourneyView`, `JourneyTemplatePreview`, `ResumeJourney`, `MyJourneys`, `Opportunities`, `Profile`, `Household`, `Emergency`, `PreventiveGuidance`, `NotFound` |
| Knowledge, search, and guidance | `KnowledgeBase`, `WorkflowDetail`, `OrganisationDetail`, `UniversalSearch`, `IdentityDomain`, `HumanIntentExplorer`, `NavigationEngineContract`, `SearchExperienceMatrix`, `PersonalWorkspaceContract`, `GuidanceModelMatrix`, `JourneyArchitectureMatrix`, `InteractionCapabilityMatrix` |
| Civic participation and notices | `CipeHub`, `CipeConsultationDetail`, `ParticipationDetail`, `PollsHub`, `PulseInbox`, `PulseDetail`, `OfficialConsultationDetail`, `NoticeInbox`, `NoticeDetail`, `AdminNotices`, `AdminOfficialConsultations` |
| Directory, institutions, partners, resources, support | `BusinessDirectory`, `BusinessDirectoryExplore`, `BusinessDirectorySearch`, `BusinessProfile`, `BusinessDashboard`, `AdminBusinesses`, `InstitutionDashboard`, `AdminInstitutions`, `PartnerDirectory`, `PartnerDetail`, `ResourceHub`, `ResourceDetail`, `SupportCenter`, `TicketDetail` |
| Accessibility and trust | `AccessibilityHub`, `UserArchetypeDirectory`, `OrganisationTrustProfilePage`, `TrustIntelligenceDashboardPage`, `AdminAccessibility` |
| Administration and governance | `AdminDashboard`, `AdminCKM`, `AdminGovernance`, `AdminArchitectureAudit`, `AdminOps`, `AdminUDRE`, `AdminControlPlane`, `AdminFounderRoadmap`, `AdminAnalytics`, `AdminFeedback` |
| Founder roadmap and orchestration | `FounderRoadmap`, `OrchestratorPage`, `ContextIntakePage` |

### Route observations

The route registry imports all listed page modules; however, `ParticipationDetail` is imported without a matching route target. The registry redirects `/participation` to `/cipe` and `/participation/:slug` to `/cipe/:slug`, leaving the standalone community participation sequence unreachable. Route order also preserves explicit static directory routes before `/directory/:slug`.

## 4. Complete feature-router inventory

| Router module | Registered router | Approximate declared procedures |
|---|---|---:|
| `accessibility.ts` | `accessibility` | 7 |
| `acp.ts` | `acp` | 8 |
| `admin.ts` | `admin` | 12 |
| `analytics.ts` | `analytics` | 7 |
| `businesses.ts` | `businesses` | 14 |
| `cipe.ts` | `cipe` | 13 |
| `citizen.ts` | `citizen` | 4 |
| `ckm.ts` | `ckm` | 20 |
| `clcf.ts` | `clcf` | 7 |
| `emergency.ts` | `emergency` | 5 |
| `feedback.ts` | `feedback` | 1 |
| `founder.ts` | `founder` | 14 |
| `governance.ts` | `governance` | 28 |
| `guidanceModel.ts` | `guidanceModel` | 6 |
| `household.ts` | `household` | 6 |
| `humanIntent.ts` | `humanIntent` | 13 |
| `institutions.ts` | `institutions` | 10 |
| `interactionCapabilities.ts` | `interactionCapabilities` | 5 |
| `journey.ts` | `journey` | 14 |
| `journeyArchitecture.ts` | `journeyArchitecture` | 5 |
| `navigationEngine.ts` | `navigationEngine` | 5 |
| `notices.ts` | `notices` | 12 |
| `notifications.ts` | `notifications` | 10 |
| `offline.ts` | `offline` | 3 |
| `opportunity.ts` | `opportunity` | 2 |
| `ops.ts` | `ops` | 25 |
| `participation.ts` | `participation` | 19 |
| `partners.ts` | `partners` | 6 |
| `pcp.ts` | `pcp` | 18 |
| `pel.ts` | `pel` | 6 |
| `personalWorkspace.ts` | `personalWorkspace` | 5 |
| `polls.ts` | `polls` | 6 |
| `profile.ts` | `profile` | 2 |
| `psa.ts` | `psa` | 17 |
| `resources.ts` | `resources` | 5 |
| `searchExperience.ts` | `searchExperience` | 6 |
| `situation.ts` | `situation` | 14 |
| `support.ts` | `support` | 9 |
| `taxonomy.ts` | `taxonomy` | 10 |
| `udre.ts` | `udre` | 16 |
| `upr.ts` | `upr` | 12 |
| `userArchetypes.ts` | `userArchetypes` | 5 |

The application registry also exposes framework `system` and `auth` routers. Static frontend usage references 38 registered feature routers. The `acp`, `clcf`, `pel`, and `upr` routers have no frontend tRPC caller in `client/src`; they are therefore preserved as **unmounted capability candidates**, not deleted or declared obsolete.

## 5. Schema-driven UI inventory

| UI component or surface | Active data contract | Existing schemas / router family | Current assessment |
|---|---|---|---|
| `TaxonomyNav`, `DomainBadge`, Home domain grid, Navigate quick situations | Category tree, icon/colour tokens, pins, recents | `taxonomyCategories`, `taxonomyUserRecents`, `taxonomyUserPins`; `taxonomy` | Active and database-driven, with documented fallback behavior. |
| `KnowledgeBase`, `WorkflowDetail`, `OrganisationDetail`, `EntityCard`, `WorkflowRenderer`, `OrganisationProfile`, `UniversalSearch`, `OfflinePacks` | CKM entity catalogue and relationships | `ckm*` entity tables; `ckm`, `offline` | Active data-driven knowledge surfaces. |
| `LocationFinder`, `InstitutionCard`, institution dashboards | Offices, institutions, service metrics | `institutionCountyOffices`, `institutions`, service/metric tables; `institutions`, `journey` | Existing data contract; runtime DB connectivity must be confirmed. |
| `EmergencyEngine`, `Emergency` | Emergency contacts and categories | `emergencyContacts`; `emergency` | Router-backed page exists; standalone `EmergencyEngine` import status requires tracing. |
| `HomeNoticePanel`, `NoticeInbox`, `NoticeDetail` | Sources, notices, reads, saves, versions, tags | `noticeSources`, `notices`, `noticeReads`, `noticeSaves`, `noticeSubscriptions`; `notices`, `notifications` | Active notice feed and save path; follow/reminder UI is not persisted. |
| `CipeHub`, `CipeConsultationDetail`, `OfficialConsultationDetail`, `PulseInbox`, `PulseDetail` | Consultations, questions, responses, receipts, aggregate publications | consultation/participation tables; `cipe`, `participation` | Civic model exists; Pulse creation route is missing. |
| `PollsHub`, `IntelligentPollExperience` | In-memory poll catalogue and response store | `polls` router; current seed file expects missing `civicPoll*` exports | Contract is internally inconsistent and blocks type checking. |
| Directory pages, `Business360IntelligencePanel`, profile panels | Profiles, claims, offerings, feedback, inquiries, responses, moderation | `businessProfiles` and related tables; `businesses` | Core directory pages are routed; `Business360IntelligencePanel` is currently unmounted. |
| `AccessibilityHub`, `UserArchetypeDirectory`, capability and matrix pages | Accessibility profiles, archetypes, intent mappings | `userArchetypes`, `userArchetypeJourneyMappings`, inclusion tables; `accessibility`, `userArchetypes` | UI currently draws archetypes from an in-memory canonical catalogue rather than these schema tables. |

## 6. Confirmed restoration ledger

| ID | Existing evidence | Broken link | Minimal restoration direction | Verification required | Status |
|---|---|---|---|---|---|
| R-01 | `ParticipationDetail.tsx` implements a complete question, consent, receipt, and `participation.submitResponse` flow. | The component is not routed; `/participation` and `/participation/:slug` redirect to CIPE. | Repository history confirms these redirects already existed in the preserved `67006d0` and `a1a63df` baselines, following an earlier CIPE route contract. Preserve the component and redirects; do not register a duplicate flow without a new product decision. | No restoration action; retain for future intent tracing. | **Intentional preservation candidate** |
| R-02 | `PulseInbox` exposes two “Create a Pulse” controls; `participation.createPulse` exists. | Both controls navigate to `/pulse/create`, which is not registered. | Locate the intended creation page or dialog before adding anything; reconnect the existing trigger only if evidence identifies the original target. | Button click, authentication guard, draft save, open/close lifecycle. | **Confirmed broken route/action** |
| R-03 | Business profile renders Ask HAKI, Workspace, News & Insights, Saved, and Dashboard links. | `/ask-haki`, `/workspace`, `/news`, `/saved`, and `/dashboard` are not in `App.tsx`. | The profile header’s Ask HAKI link has been reconnected to its already-rendered in-page `ask-haki` tab. The remaining sidebar/dropdown links lack a confirmed one-to-one historical destination and remain preserved for traceability. | Profile-header visual verification passed; no route change is triggered by the restored control. | **Partially restored; remaining links blocked pending intent evidence** |
| R-04 | Desktop workspace contextual actions linked business searches to `/business-directory`. | Registered routes use `/directory`, `/directory/explore`, `/directory/search`, and `/directory/:slug`. | Reconnected search guidance to `/directory/search` and directory guidance to `/directory`; no obsolete `/business-directory` reference remains. | Static route scan passed; both destination routes are registered. | **Restored and verified** |
| R-05 | `CivicCategoryRibbon` and the compatible notice-history contract existed in preserved repository history. | The current Home panels had reverted to the older unfiltered lists. | Restored the historical participation and notice ribbons, category/status metadata, category counts, and canonical detail navigation without changing panel dimensions or the three-row list limit. `CivicSearchBar`, `FilterTransition`, and `EmptyStateCard` remain unmounted candidates because no historical panel usage was found. | Focused `civicFilterRibbons` suite passed: 2 tests. Home visual verification passed. | **Restored and verified** |
| R-06 | `BusinessProfile` renders Save and Follow controls with success toasts. | Both change only local React state; no business save/follow mutation is invoked. | Trace existing business/notification/subscription procedures and tables before selecting the smallest existing persistence contract. | Save/follow persistence, refresh, cross-device state, unauthenticated behavior. | **Confirmed disconnected actions** |
| R-07 | `NoticeDetail` has `notice.toggleSave`, plus Follow, Reminder, and Helpful controls. | Save invokes a mutation, but Follow/Reminder/Helpful mutate only local state and show persistent-sounding toasts. | Establish whether notice subscriptions/reminders/feedback procedures already exist; reconnect only to proven intended contracts. | Refresh, notification delivery state, duplicate action handling. | **Confirmed local-only actions** |
| R-08 | `server/seeds/polls.ts` imports `civicPolls`, `civicPollResponses`, and `civicPollReceipts`. | No matching exports appear in the current `drizzle/schema.ts`; TypeScript reports three errors. | Compare prior migrations/schema revisions and restore the historical contract without duplicating tables or inventing a replacement schema. | `pnpm check`, seed invocation, poll list, response receipt, analytics. | **Confirmed build-blocking mismatch** |
| R-09 | `userArchetypes` and archetype-journey mapping tables exist and data was seeded previously. | `server/routers/userArchetypes.ts` explicitly serves the in-memory 30-entry shared catalogue. | Trace whether the database-backed router revision exists in another branch/history; reconnect the intended authoritative source only after schema/data validation. | List/detail/group filters, mapped journeys, accessibility profiles. | **Confirmed data-authority divergence** |
| R-10 | `AppLayout` focus header shows a Saved Searches icon button. | The button has no route, handler, or persistence call. | Find its original saved-search/bookmark feature and reattach only if an existing target exists. | Keyboard activation, saved search display, navigation. | **Confirmed no-op action** |
| R-11 | `drizzle/schema.ts` declares PostgreSQL `user_archetypes`; the database-backed restoration path requires that table. | The configured project database tool is connected to TiDB and reports that `user_archetypes` does not exist; server logs separately show Supabase SSL connection failures. | Do not replace the canonical contract or create a duplicate TiDB table. Restore the correct Supabase runtime connection and verify the existing canonical register before rewiring the router. | Successful PostgreSQL connection, row-count confirmation, router list/detail integration tests. | **Confirmed blocked dependency** |
| R-12 | `UserArchetypeDirectory` and `/archetypes` routes already existed, while the Accessibility hub had no entry point. | The public directory was unreachable from its intended accessibility surface. | Added one existing-route link from `AccessibilityHub` to `/archetypes`; no new page, data model, or workflow was introduced. | Desktop visual verification of `/accessibility` and `/archetypes`; direct route opens the existing directory. | **Restored and visually verified** |
| R-13 | Accessibility hub exposes “File Barrier Report”; `accessibility.submitReport` and `accessibilityReports` already exist. | The visible button has no handler. The existing mutation requires target type, numeric target ID, accessibility type, and description, but the hub contains no established capture contract for those required values. | Do not invent a sentinel target ID, reporting dialog, or workflow. Recover the original report-form parent/contract from history before reconnecting the button. | Authentic user report submission, validation, admin review listing, refresh. | **Confirmed blocked by missing UI contract** |

## 7. Preserved candidates requiring further evidence

These modules have no detected import or JSX mount outside their own files in the current static scan. They are preserved as potential lost functionality, not classified as dead code: `AIChatBox`, `Business360IntelligencePanel`, `EmergencyEngine`, `ManusDialog`, `OpsEntityPanel`, `UDREResultRenderer`, `UnifiedJourneyCard`, `UnifiedKnowledgeCard`, `UnifiedOrgCard`, and `UnifiedServiceCard`.

The `acp`, `clcf`, `pel`, and `upr` router families are registered server capabilities without a frontend tRPC caller. Their names and contents indicate platform-architecture, lifecycle, execution, and registry auditing functions. They require caller/history inspection before any route or action should be restored.

## 8. Build and runtime constraints discovered during inventory

The development TypeScript watcher reports the missing `civicPoll*` exports described in R-08. Server logs also contain PostgreSQL SSL connection failures. A read-only database check confirmed that the project database tool is presently connected to the legacy TiDB database, where `user_archetypes` does not exist. The latter means that route declaration and component wiring can be audited statically, but data-dependent workflows cannot yet be certified by live user-path testing. No database mutation was performed in this audit.

## 9. Restoration sequencing

The evidence supports the following order without altering architecture: first resolve the compiler-blocking poll schema contract; then restore global and secondary navigation targets; then reconnect the unmounted civic ribbon set; then repair visible local-only actions only where existing persistence procedures are found; finally perform authenticated desktop/mobile workflow verification against a healthy database connection.

## 10. Targeted verification completed in this session

The existing `server/userArchetypes.test.ts` suite completed successfully with **24 passing tests**. It validates the 30-entry public catalog, all seven groups, accessibility flags, pagination, list/detail behavior, supported-intent lookup, and the non-inferential router contract. The restored `AccessibilityHub` entry point and the existing `/archetypes` directory were visually verified on desktop. The focused `server/civicFilterRibbons.test.ts` suite also completed successfully with **2 passing tests**, including the backward-compatible default notice query and history-mode board metadata. The project-wide TypeScript check remains blocked by the unrelated `civicPoll*` schema-export errors described in R-08.

The Chapter 4 implementation inventory also confirmed the additive `0002_volume_i_user_archetypes.sql` migration, its 30-archetype register seed, the corresponding `userArchetypes` and `userArchetypeJourneyMappings` schema declarations, and a gated `userArchetypes.db.integration.ts` suite. Actual deployed-register verification remains blocked until the intended PostgreSQL/Supabase runtime connection is restored; the project database tool is currently pointed at legacy TiDB.

## 11. Evidence references

| Reference | Evidence file |
|---|---|
| Route and provider registry | `client/src/App.tsx` |
| Global navigation and action registry | `client/src/components/AppLayout.tsx` |
| Schema-driven Browse control | `client/src/components/TaxonomyNav.tsx` |
| Civic Home panels | `client/src/components/HomeCipePanel.tsx`; `client/src/components/HomeNoticePanel.tsx` |
| Unmounted civic enhancements | `client/src/components/CivicCategoryRibbon.tsx`; `CivicSearchBar.tsx`; `FilterTransition.tsx`; `EmptyStateCard.tsx` |
| Community participation workflow | `client/src/pages/ParticipationDetail.tsx`; `server/routers/participation.ts` |
| Pulse creation mismatch | `client/src/pages/PulseInbox.tsx`; `client/src/App.tsx`; `server/routers/participation.ts` |
| Business navigation/actions | `client/src/pages/BusinessProfile.tsx`; `client/src/components/DesktopWorkspaceDock.tsx` |
| Notice persistence distinction | `client/src/pages/NoticeDetail.tsx`; `drizzle/schema.ts` |
| Poll mismatch | `server/seeds/polls.ts`; `server/routers/polls.ts`; `drizzle/schema.ts` |
| Archetype data authority | `server/routers/userArchetypes.ts`; `drizzle/schema.ts` |
| Prior recorded civic restoration intent | `audit/civic_filter_ribbon_completion.md`; `audit/phase9_forensic_audit.md` |
