# HAKI Navigator File and Symbol Ledger

## Inventory convention

This ledger records every **platform-specific** page, feature router, top-level component, schema/migration/configuration boundary, and runnable support script discovered in the repository. Generated shadcn UI primitives (`client/src/components/ui/*.tsx`, 53 files), package-managed files, `node_modules`, generated runtime data, and historical reference documents are intentionally excluded from symbol tracing; they are recorded as exclusions because they are not Haki-specific application logic.

| Status | Meaning |
|---|---|
| Registered | Centrally imported and referenced by `App.tsx` route configuration. |
| Routed candidate | Imported or present but needs route/use trace. |
| Registered router | Mounted on `appRouter`; direct frontend caller count is static evidence only. |
| Evidence-only | Schema, migration, seed, config, test, or document artifact not executed by the audit. |
| Candidate | No static external consumer found; dynamic or indirect consumption remains possible. |

## Application and infrastructure boundaries

| Path | Type / responsibility | Exports or dependency boundary | Consumer / exposure | Status |
|---|---|---|---|---|
| `client/src/App.tsx` | Router and provider composition | `Router`, default `App` | Browser app entry; 80 route/redirect expressions | Registered |
| `client/src/main.tsx` | React bootstrap | default mount | Browser entry | Registered |
| `client/src/index.css` | Global tokens and styles | CSS | All frontend surfaces | Registered |
| `client/src/lib/trpc.ts` | tRPC client | `trpc` | Pages/components with remote procedures | Registered |
| `client/src/contexts/ThemeContext.tsx` | Theme state | `ThemeProvider` | `App.tsx` | Registered |
| `client/src/contexts/UserPlatformContext.tsx` | User platform state | provider/hooks | `App.tsx` and feature UI | Registered |
| `client/src/contexts/NotificationContext.tsx` | Notification state | provider/hooks | `App.tsx` and notification UI | Registered |
| `server/_core/index.ts` | Express/tRPC/SSE bootstrap | `startServer` side effect | `pnpm dev` / production start | Registered |
| `server/routers.ts` | Root tRPC registry | `appRouter` | `/api/trpc` | Registered |
| `server/_core/context.ts` | Request/user context | `createContext` | tRPC and SSE | Registered |
| `server/_core/trpc.ts` | Procedure guards | `router`, `publicProcedure`, `protectedProcedure`, `adminProcedure` | All feature routers | Registered; access-control risk |
| `server/db.ts` | Database connection and PGlite fallback | `getDb`, `db`, user helpers | Most routers | Registered; reliability risk |
| `server/db/autoMigrate.ts` | Connection-time migration coordinator | `autoMigrateDatabase` | Dynamic import from `server/db.ts` | Registered |
| `drizzle/schema.ts` | Canonical Drizzle schema | 102 `pgTable` declarations | Routers, db helpers, migrations | Evidence-only |
| `drizzle.config.ts` | Drizzle CLI settings | default config | `db:push` | Evidence-only |
| `package.json` | Script/dependency manifest | dev/test/check/build/db commands | Tooling | Evidence-only |
| `vite.config.ts` | Vite/dev instrumentation | default config | dev/build toolchain | Evidence-only |
| `vitest.config.ts` | Test inclusion | default config | Vitest | Evidence-only |

## Page-module ledger

| Page file | Primary responsibility / direct procedure family | Route status |
|---|---|---|
| `AccessibilityHub.tsx` | Inclusion controls and barrier actions | Registered `/accessibility` |
| `AdminAccessibility.tsx` | Admin accessibility review | Registered `/admin/accessibility` |
| `AdminAnalytics.tsx` | Admin analytics | Registered `/admin/analytics` |
| `AdminArchitectureAudit.tsx` | Architecture audit administration | Registered `/admin/architecture-audit` |
| `AdminBusinesses.tsx` | Business administration | Registered `/admin/businesses` |
| `AdminCKM.tsx` | CKM administration | Registered `/admin/ckm` |
| `AdminControlPlane.tsx` | PCP administration | Registered `/admin/pcp` |
| `AdminDashboard.tsx` | Admin overview | Registered `/admin` |
| `AdminFeedback.tsx` | Feedback administration | Registered `/admin/feedback` |
| `AdminFounderRoadmap.tsx` | Founder-roadmap administration | Registered `/admin/founder-roadmap` |
| `AdminGovernance.tsx` | Governance administration | Registered `/admin/governance` |
| `AdminInstitutions.tsx` | Institution administration | Registered `/admin/institutions` |
| `AdminNotices.tsx` | Notice administration | Registered `/admin/notices` |
| `AdminOfficialConsultations.tsx` | Official-consultation administration | Registered `/admin/consultations` |
| `AdminOps.tsx` | Operations administration | Registered `/admin/ops` |
| `AdminUDRE.tsx` | UDRE administration | Registered `/admin/udre` |
| `BusinessDashboard.tsx` | Business owner dashboard | Registered `/business/dashboard` |
| `BusinessDirectory.tsx` | Organization-intelligence landing | Registered `/directory` |
| `BusinessDirectoryExplore.tsx` | Directory exploration | Registered `/directory/explore` |
| `BusinessDirectorySearch.tsx` | Directory search | Registered `/directory/search` |
| `BusinessProfile.tsx` | Directory profile/action surface | Registered `/directory/:slug` |
| `CipeConsultationDetail.tsx` | CIPE consultation detail | Registered `/cipe/:slug` |
| `CipeHub.tsx` | Public participation hub | Registered `/cipe` |
| `ContextIntakePage.tsx` | Orchestration pre-intake | Registered `/intake/:workflowSlug` |
| `Emergency.tsx` | Emergency guidance | Registered `/emergency` |
| `FounderRoadmap.tsx` | Founder roadmap | Registered `/roadmap/*` |
| `GuidanceModelMatrix.tsx` | Guidance-model contract | Registered `/guidance-model` |
| `Home.tsx` | Landing and dashboard composition | Registered `/` |
| `Household.tsx` | Household management | Registered `/household` |
| `HumanIntentExplorer.tsx` | Intent explorer | Registered `/intents*` |
| `IdentityDomain.tsx` | Identity knowledge domain | Registered `/knowledge/identity` |
| `InstitutionDashboard.tsx` | Institution dashboard | Registered `/institution/dashboard` |
| `InteractionCapabilityMatrix.tsx` | Interaction capability contract | Registered `/interaction-capabilities` |
| `JourneyArchitectureMatrix.tsx` | Journey architecture contract | Registered `/journey-architecture` |
| `JourneyTemplatePreview.tsx` | Template preview/start | Registered `/journey/template/:id` |
| `JourneyView.tsx` | Active journey execution | Registered `/journey/:id` |
| `KnowledgeBase.tsx` | Knowledge browsing | Registered `/knowledge*` |
| `MyJourneys.tsx` | User journey list/archive | Registered `/my-journeys` |
| `Navigate.tsx` | Situation/intent navigation | Registered `/navigate` |
| `NavigationEngineContract.tsx` | Navigation-engine contract | Registered `/navigation-engine` |
| `NotFound.tsx` | Fallback | Registered fallback and `/404` |
| `NoticeDetail.tsx` | Notice detail/save | Registered `/notices/:slug` |
| `NoticeInbox.tsx` | Notice inbox | Registered `/notices` |
| `OfficialConsultationDetail.tsx` | Official consultation response | Registered `/consultation/:slug` |
| `OfflinePacks.tsx` | Offline packs | Registered `/offline` |
| `Opportunities.tsx` | Opportunity list | Registered `/opportunities` |
| `OrchestratorPage.tsx` | UDRE workflow orchestration | Registered `/orchestrate/:workflowSlug` |
| `OrganisationDetail.tsx` | Organization detail | Registered `/knowledge/organisations/:slug` |
| `OrganisationTrustProfilePage.tsx` | Organization trust profile | Registered `/trust/organisations/:slug` |
| `ParticipationDetail.tsx` | Legacy multistep response workflow | **Imported but no route reference** |
| `PartnerDetail.tsx` | Partner detail | Registered `/partners/:slug` |
| `PartnerDirectory.tsx` | Partner directory | Registered `/partners` |
| `PersonalWorkspaceContract.tsx` | Workspace contract | Registered `/personal-workspace` |
| `PollsHub.tsx` | Civic polls | Registered `/polls*` |
| `PreventiveGuidance.tsx` | Preventive guidance | Registered `/preventive` |
| `Profile.tsx` | User profile | Registered `/profile` |
| `PulseDetail.tsx` | Community pulse detail | Registered `/pulse/:slug` |
| `PulseInbox.tsx` | Community pulse inbox | Registered `/pulse` |
| `ResourceDetail.tsx` | Resource detail/download tracking | Registered `/resources/:slug` |
| `ResourceHub.tsx` | Resources list | Registered `/resources` |
| `ResumeJourney.tsx` | Resume-by-code | Registered `/resume*` |
| `SearchExperienceMatrix.tsx` | Search experience contract | Registered `/search-experience` |
| `SupportCenter.tsx` | Support ticket list/create | Registered `/support` |
| `TicketDetail.tsx` | Support ticket detail | Registered `/support/tickets/:id` |
| `TrustIntelligenceDashboardPage.tsx` | Organization trust dashboard | Registered `/trust/organisations/:slug/dashboard` |
| `UniversalSearch.tsx` | Universal search | Registered `/search` |
| `UserArchetypeDirectory.tsx` | Public archetype directory | Registered `/archetypes*` |
| `WorkflowDetail.tsx` | Workflow detail | Registered `/knowledge/workflows/:slug` |

## Feature-router ledger

| Router file | Root key | Direct static frontend callers | Status |
|---|---|---:|---|
| `accessibility.ts` | `accessibility` | 5 | Registered |
| `acp.ts` | `acp` | 0 | Registered; indirect/hidden candidate |
| `admin.ts` | `admin` | 0 | Registered; admin-surface candidate |
| `analytics.ts` | `analytics` | 6 | Registered |
| `businesses.ts` | `businesses` | 12 | Registered |
| `cipe.ts` | `cipe` | 12 | Registered |
| `citizen.ts` | `citizen` | 2 | Registered |
| `ckm.ts` | `ckm` | 11 | Registered |
| `clcf.ts` | `clcf` | 0 | Registered; indirect/hidden candidate |
| `emergency.ts` | `emergency` | 2 | Registered |
| `feedback.ts` | `feedback` | 1 | Registered |
| `founder.ts` | `founder` | 14 | Registered |
| `governance.ts` | `governance` | 15 | Registered |
| `guidanceModel.ts` | `guidanceModel` | 2 | Registered |
| `household.ts` | `household` | 3 | Registered |
| `humanIntent.ts` | `humanIntent` | 5 | Registered |
| `institutions.ts` | `institutions` | 3 | Registered |
| `interactionCapabilities.ts` | `interactionCapabilities` | 2 | Registered |
| `journey.ts` | `journey` | 11 | Registered |
| `journeyArchitecture.ts` | `journeyArchitecture` | 2 | Registered |
| `navigationEngine.ts` | `navigationEngine` | 2 | Registered |
| `notices.ts` | `notices` | 9 | Registered |
| `notifications.ts` | `notifications` | 10 | Registered |
| `offline.ts` | `offline` | 2 | Registered |
| `opportunity.ts` | `opportunity` | 1 | Registered |
| `ops.ts` | `ops` | 14 | Registered |
| `participation.ts` | `participation` | 8 | Registered |
| `partners.ts` | `partners` | 2 | Registered |
| `pcp.ts` | `pcp` | 13 | Registered |
| `pel.ts` | `pel` | 0 | Registered; indirect/hidden candidate |
| `personalWorkspace.ts` | `personalWorkspace` | 2 | Registered |
| `polls.ts` | `polls` | 6 | Registered |
| `profile.ts` | `profile` | 2 | Registered |
| `psa.ts` | `psa` | 2 | Registered |
| `resources.ts` | `resources` | 4 | Registered |
| `searchExperience.ts` | `searchExperience` | 3 | Registered |
| `situation.ts` | `situation` | 4 | Registered |
| `support.ts` | `support` | 7 | Registered |
| `taxonomy.ts` | `taxonomy` | 7 | Registered |
| `udre.ts` | `udre` | 9 | Registered |
| `upr.ts` | `upr` | 0 | Registered; indirect/hidden candidate |
| `userArchetypes.ts` | `userArchetypes` | 3 | Registered |

## Top-level component catalog

| Classification | Files | Audit status |
|---|---|---|
| Layout/navigation | `AppLayout`, `DashboardLayout`, `DashboardLayoutSkeleton`, `DesktopWorkspaceDock`, `NavigationUtilityBar`, `TaxonomyNav`, `CKMBreadcrumb`, `ContextualBackButton` | Active or trace-required surfaces. |
| Civic/public participation | `CipeDecisionIntelligence`, `CipeIdentityVerificationModal`, `CivicCategoryRibbon`, `CivicSearchBar`, `GuidedParticipationJourney`, `HomeCipePanel`, `HomeNoticePanel`, `IntelligentPollExperience`, `PulseCard`, `StructuredFeedbackModal` | Ribbon/panels active; search/empty/transition candidates require trace. |
| Business/organization | `AdaptiveProductsServicesCatalogue`, `Business360IntelligencePanel`, `BusinessCard`, `CategoryFilterBar`, `InstitutionCard`, `OrganisationProfile`, `OrganisationTrustProfile`, `OrganizationAnalyticsDashboard`, `OrganizationDocumentsRepository`, `OrganizationLocationsNetwork`, `OrganizationWorkspacePanel` | Mixed active/candidate; no static reference alone is not dead proof. |
| Guidance/journey | `AIChatBox`, `DecisionExplainer`, `EmergencyEngine`, `EmergencyModal`, `GuidanceDisclosure`, `JourneyOrchestrator`, `JourneyStateChip`, `UnifiedJourneyCard`, `WorkflowRenderer` | Candidate/active mixed; needs workflow trace. |
| Trust/operations | `EvidencePanel`, `OpsEntityPanel`, `OpsStatusBadge`, `ProvenanceChip`, `TrustGovernanceDashboard`, `TrustIntelligenceDashboard`, `UDREResultRenderer`, `WorkspaceAuditTrail` | Advanced capability/conditional candidate. |
| Shared/support | `AIDraftModal`, `AnnouncementDetailsModal`, `DomainBadge`, `EmptyStateCard`, `EntityCard`, `ErrorBoundary`, `ExportRoadmap`, `FilterTransition`, `InviteCollaborator`, `LocationFinder`, `ManusDialog`, `Map`, `NoticeCard`, `UnifiedKnowledgeCard`, `UnifiedOrgCard`, `UnifiedServiceCard` | Mixed; generated UI primitive catalog excluded separately. |
| Citizen-specific | `citizen/CitizenChoiceMatrix`, `citizen/JourneyFrictionAlert` | Conditionally exposed candidate. |

### Individual platform-component paths

| File | Apparent responsibility | Static audit status |
|---|---|---|
| `AIChatBox.tsx` | General chat interface | Candidate: no static external reference found. |
| `AIDraftModal.tsx` | AI drafting modal | Requires caller trace. |
| `AdaptiveProductsServicesCatalogue.tsx` | Product/service catalogue | Requires caller trace. |
| `AnnouncementDetailsModal.tsx` | Announcement detail modal | Requires caller trace. |
| `AppLayout.tsx` | Shared application shell | Active layout dependency. |
| `Business360IntelligencePanel.tsx` | Business intelligence panel | Candidate: no static external reference found. |
| `BusinessCard.tsx` | Directory business card | Requires caller trace. |
| `CKMBreadcrumb.tsx` | CKM breadcrumb | Requires caller trace. |
| `CategoryFilterBar.tsx` | Category filtering | Requires caller trace. |
| `CipeDecisionIntelligence.tsx` | Civic decision intelligence | Requires caller trace. |
| `CipeIdentityVerificationModal.tsx` | Civic identity modal | Requires caller trace. |
| `CivicCategoryRibbon.tsx` | Civic category ribbon | Active on restored Home civic panels. |
| `CivicSearchBar.tsx` | Civic text search | Candidate: no static external reference found. |
| `ContextualBackButton.tsx` | Contextual back control | Active page dependency. |
| `DashboardLayout.tsx` | Dashboard shell | Candidate: no static external reference found. |
| `DashboardLayoutSkeleton.tsx` | Dashboard loading shell | Requires caller trace. |
| `DecisionExplainer.tsx` | Decision explanation | Requires caller trace. |
| `DesktopWorkspaceDock.tsx` | Contextual workspace actions | Active/route-restored component. |
| `DomainBadge.tsx` | Domain labeling | Requires caller trace. |
| `EmergencyEngine.tsx` | Emergency engine presentation | Candidate: no static external reference found. |
| `EmergencyModal.tsx` | Emergency modal | Requires caller trace. |
| `EmptyStateCard.tsx` | Empty-state presentation | Candidate: no static external reference found. |
| `EntityCard.tsx` | Generic entity card | Requires caller trace. |
| `ErrorBoundary.tsx` | App error boundary | Active through `App.tsx`. |
| `EvidencePanel.tsx` | Evidence presentation | Requires caller trace. |
| `ExportRoadmap.tsx` | Roadmap export | Requires caller trace. |
| `FilterTransition.tsx` | Filter transition presentation | Candidate: no static external reference found. |
| `GuidanceDisclosure.tsx` | Guidance disclaimer | Requires caller trace. |
| `GuidedParticipationJourney.tsx` | Guided civic journey | Requires caller trace. |
| `HomeCipePanel.tsx` | Home participation panel | Active through Home composition. |
| `HomeNoticePanel.tsx` | Home notice panel | Active through Home composition. |
| `InstitutionCard.tsx` | Institution card | Requires caller trace. |
| `IntelligentPollExperience.tsx` | Poll interaction presentation | Requires caller trace. |
| `InviteCollaborator.tsx` | Collaboration invite | Requires caller trace. |
| `JourneyOrchestrator.tsx` | Journey orchestration presentation | Candidate: no static external reference found. |
| `JourneyStateChip.tsx` | Journey state label | Requires caller trace. |
| `LocationFinder.tsx` | Location finder | Requires caller trace. |
| `ManusDialog.tsx` | Dialog wrapper | Candidate: no static external reference found. |
| `Map.tsx` | Maps integration wrapper | Requires caller trace. |
| `NavigationUtilityBar.tsx` | Navigation utility controls | Requires caller trace. |
| `NoticeCard.tsx` | Notice card | Requires caller trace. |
| `OpsEntityPanel.tsx` | Operations entity panel | Candidate: no static external reference found. |
| `OpsStatusBadge.tsx` | Operations status label | Requires caller trace. |
| `OrganisationProfile.tsx` | Organization profile | Requires caller trace. |
| `OrganisationTrustProfile.tsx` | Trust-profile presentation | Requires caller trace. |
| `OrganizationAnalyticsDashboard.tsx` | Organization analytics | Requires caller trace. |
| `OrganizationDocumentsRepository.tsx` | Organization documents | Requires caller trace. |
| `OrganizationLocationsNetwork.tsx` | Organization locations | Requires caller trace. |
| `OrganizationWorkspacePanel.tsx` | Organization workspace | Requires caller trace. |
| `Phase2WorkflowFilter.tsx` | Workflow filtering | Requires caller trace. |
| `ProvenanceChip.tsx` | Provenance label | Requires caller trace. |
| `PulseCard.tsx` | Pulse summary card | Requires caller trace. |
| `StructuredFeedbackModal.tsx` | Feedback modal | Requires caller trace. |
| `TaxonomyNav.tsx` | Taxonomy navigation | Active data-driven navigation. |
| `TrustGovernanceDashboard.tsx` | Governance dashboard | Candidate: no static external reference found. |
| `TrustIntelligenceDashboard.tsx` | Trust dashboard | Requires caller trace. |
| `UDREResultRenderer.tsx` | UDRE result renderer | Candidate: no static external reference found. |
| `UnifiedJourneyCard.tsx` | Unified journey card | Candidate: no static external reference found. |
| `UnifiedKnowledgeCard.tsx` | Unified knowledge card | Candidate: no static external reference found. |
| `UnifiedOrgCard.tsx` | Unified organization card | Candidate: no static external reference found. |
| `UnifiedServiceCard.tsx` | Unified service card | Candidate: no static external reference found. |
| `WorkflowRenderer.tsx` | Workflow rendering | Requires caller trace. |
| `WorkspaceAuditTrail.tsx` | Workspace audit presentation | Requires caller trace. |
| `citizen/CitizenChoiceMatrix.tsx` | Citizen choice matrix | Requires caller trace. |
| `citizen/JourneyFrictionAlert.tsx` | Journey friction alert | Requires caller trace. |

## Schema, migrations, seeds, scripts, and tests

| Artifact family | Files / count | Status |
|---|---|---|
| SQL migrations | `0000_last_clea.sql`, `0001_volume_i_human_intent_model.sql`, `0002_volume_i_user_archetypes.sql`, `0003_open_vance_astro.sql`, `0012_trusted_notice_board.sql` | Evidence-only; `0003` duplication documented separately. |
| Server seed modules | `server/seeds/{businesses,cipe,ckm,constitution,emergencies,index,intents,journeys,notices,participation,partners,polls,situations}.ts` | Evidence-only; `polls.ts` is compiler-blocked. |
| Support scripts | `scripts/dry-run-postgres-migrations.mjs`, `audit-tables.mjs`, `diagnose.mjs`, `generate-sql-seeds.mjs`, 27 domain/phase seed scripts | Evidence-only; no seed script run. |
| Tests | 31 root `server/*.test.ts`, 4 database-integration/audit-runner modules under `server/tests`/`server/*.integration.ts` | Evidence-only; full suite not run under preservation constraints. |
| Shared contracts | `shared/*.ts` domain models for ACP, CKM, CLCF, governance, guidance, human intent/navigation, interaction, journey, PEL, PCP, PSA, search, situations, taxonomy, UDRE, UPR, voice, and archetypes. | Static support layer; consumed by routers/UI selectively. |

### Individual evidence-only support paths

| Family | Explicit paths | Audit status |
|---|---|---|
| Server seeds | `server/seeds/businesses.ts`, `cipe.ts`, `ckm.ts`, `constitution.ts`, `emergencies.ts`, `index.ts`, `intents.ts`, `journeys.ts`, `notices.ts`, `participation.ts`, `partners.ts`, `polls.ts`, `situations.ts` | Inspected as evidence only; `polls.ts` is the compiler-blocking import boundary. |
| Database/test support | `server/db/autoMigrate.ts`, `server/humanIntent.db.integration.ts`, `server/userArchetypes.db.integration.ts`, `server/dryRunPostgresMigrations.test.ts`, `server/tests/runAudit.ts`, `server/tests/runAuditPhase4.ts`, `server/tests/runAuditPhase5.ts`, `server/tests/validatePhase3.ts`, `server/tests/validatePhase4.ts`, `server/tests/validatePhase5.ts` | Evidence-only; not executed in this deep audit unless recorded in validation log. |
| Root server tests | `acpVerification.test.ts`, `admin.router.test.ts`, `admin.test.ts`, `askHakiRetrieval.test.ts`, `auth.logout.test.ts`, `best-time.test.ts`, `civicFilterRibbons.test.ts`, `civicParticipation.test.ts`, `clcfVerification.test.ts`, `county.test.ts`, `haki.test.ts`, `humanIntent.test.ts`, `humanNavigation.test.ts`, `intentEngine.test.ts`, `navigationRegistry.test.ts`, `navigationUtility.test.ts`, `notificationSecurity.test.ts`, `organizationIntelligence.test.ts`, `organizationPhase4.test.ts`, `pel.test.ts`, `pelVerification.test.ts`, `phase5CivicDispatchAudit.test.ts`, `psaVerification.test.ts`, `realtimeNotifications.test.ts`, `uprVerification.test.ts`, `userArchetypes.test.ts`, `voiceNavigation.test.ts`, `volumeI.chapters56.test.ts`, `volumeI.chapters78.test.ts`, `volumeI.chapters910.test.ts` | Evidence-only test inventory. |
| Utility scripts | `scripts/audit-tables.mjs`, `diagnose.mjs`, `dry-run-postgres-migrations.mjs`, `enrich-journeys.mjs`, `generate-sql-seeds.mjs`, `seed-all.mjs`, `seed-ckm-kenya.mjs`, `seed-emergency-rules.mjs`, `seed-health-facilities.mjs`, `seed-journeys.mjs`, `seed-kp02-land-housing.mjs`, `seed-kp03-education-skills.mjs`, `seed-kp04-employment-labour.mjs`, `seed-kp05-justice-legal.mjs`, `seed-kp06-agriculture.mjs`, `seed-kp07-environment-climate.mjs`, `seed-kp08-water-sanitation.mjs`, `seed-kp09-social-protection.mjs`, `seed-kp10-immigration-foreign-affairs.mjs`, `seed-kp11-county-government.mjs`, `seed-kp12-public-finance-revenue.mjs`, `seed-kp13-utilities-infrastructure.mjs`, `seed-kp14-tourism-culture-heritage.mjs`, `seed-kp15-elections-democracy.mjs`, `seed-phase27-identity.mjs`, `seed-phase29-health-business.mjs`, `seed-phase30-transport-ntsa.mjs`, `seed-schools.mjs`, `seed-sprint5-nkse.mjs`, `seed-state-corps.mjs`, `seed-taxonomy.mjs` | Evidence-only; no script executed except separately documented dry-run history. |

## Explicit exclusions

| Path / glob | Reason |
|---|---|
| `client/src/components/ui/*.tsx` | 53 generated shadcn/Radix primitives; not Haki-specific business logic. |
| `node_modules/**`, `dist/**`, `.manus-logs/**` | Dependency, generated, or ephemeral runtime output. |
| `references/**`, historical `audit/**` not named by this deep-audit package | Retained as context/evidence; not executable platform logic. |
| `.ours`, `.bak`, merge artifacts | Historical/conflict evidence only; no runtime exposure assumed. |

## References

[1]: `client/src/App.tsx:1-196`; `server/routers.ts:1-103`.

[2]: Static repository and caller manifests recorded in `HAKI_NAVIGATOR_VALIDATION_LOG_2026-08-12.md`.
