# HAKI Navigator Page and Route Inventory

## Route registry facts

`client/src/App.tsx` imports all **68** page modules and declares **80** route/redirect expressions. The registry is the canonical route source for this audit. Pages are public at the route layer; authorization is predominantly implemented in data procedures and therefore needs runtime-authenticated verification.

| Route family | Registered paths | Entry points and data dependencies | Completion status |
|---|---|---|---|
| Home and navigation | `/`, `/navigate`, `/search`, `/preventive` | Header/nav, Ask HAKI surfaces, taxonomy, human intent, situation and journey procedures. | Active; `/` and `/navigate` rendered. |
| Journeys | `/journey/:id`, `/journey/template/:id`, `/resume`, `/resume/:code`, `/journeys` → `/my-journeys`, `/my-journeys` | Home cards, navigate flow, journey queries/mutations, profile update. | Active but database-dependent; `/journeys` redirect is intentional. |
| Knowledge and trust | `/knowledge/*`, `/trust/organisations/:slug*`, `/orchestrate/:workflowSlug`, `/intake/:workflowSlug` | Header/nav, knowledge cards, CKM and UDRE procedures. | Route-complete; direct detail flows blocked to verify without route parameters/data. |
| Civic participation | `/cipe`, `/cipe/:slug`, `/polls`, `/polls/:slug`, `/participation` → `/cipe`, `/participation/:slug` → `/cipe/:slug`, `/consultation/:slug`, `/pulse`, `/pulse/:slug` | Header, Home civic panels, participation/CIPE/polls procedures. | Active but overlapping; `/pulse/create` is unmatched. |
| Notices | `/notices`, `/notices/:slug` | Header, Home notice panel, notices/notifications procedures. | Active; inbox rendered. |
| Directory and partners | `/directory`, `/directory/explore`, `/directory/search`, `/directory/:slug`, `/partners`, `/partners/:slug`, `/business/dashboard` | Header, workspace dock, business/partners procedures. | Directory rendered; detail/dashboard state blocked to verify. |
| Accessibility and archetypes | `/accessibility`, `/archetypes`, `/archetypes/:slug`, contract-matrix pages | Header/navigation, accessibility and archetype procedures. | Active; `/accessibility` and `/archetypes` rendered. |
| Support, resources, offline, emergency | `/support`, `/support/tickets/:id`, `/resources*`, `/offline`, `/emergency`, `/opportunities` | Header/nav, dedicated routers. | Registered; not visually exercised in this read-only pass. |
| Admin and institutional | `/admin*`, `/institution/dashboard`, `/admin/institutions`, `/admin/businesses`, `/admin/analytics` | Admin navigation and feature routers. | Conditionally reachable; route registration alone does not establish safe authorization. |

## Page-module coverage

All page modules below are centrally imported. `ParticipationDetail.tsx` is the only imported page module without an `App.tsx` route reference.

| Group | Page modules | Route status |
|---|---|---|
| Navigation core | `Home`, `Navigate`, `UniversalSearch`, `PreventiveGuidance`, `NotFound` | Registered. |
| Journey and household | `JourneyView`, `JourneyTemplatePreview`, `MyJourneys`, `ResumeJourney`, `Household`, `Profile`, `Opportunities` | Registered. |
| Knowledge/trust | `KnowledgeBase`, `WorkflowDetail`, `OrganisationDetail`, `IdentityDomain`, `OrganisationTrustProfilePage`, `TrustIntelligenceDashboardPage`, `OrchestratorPage`, `ContextIntakePage` | Registered. |
| Civic | `CipeHub`, `CipeConsultationDetail`, `PollsHub`, `OfficialConsultationDetail`, `PulseInbox`, `PulseDetail`, `NoticeInbox`, `NoticeDetail`, `ParticipationDetail` | All except `ParticipationDetail` registered; legacy participation routes redirect to CIPE. |
| Directory/resources/support | `BusinessDirectory`, `BusinessDirectoryExplore`, `BusinessDirectorySearch`, `BusinessProfile`, `BusinessDashboard`, `PartnerDirectory`, `PartnerDetail`, `ResourceHub`, `ResourceDetail`, `SupportCenter`, `TicketDetail` | Registered. |
| Accessibility/contracts | `AccessibilityHub`, `UserArchetypeDirectory`, `HumanIntentExplorer`, `InteractionCapabilityMatrix`, `JourneyArchitectureMatrix`, `NavigationEngineContract`, `SearchExperienceMatrix`, `PersonalWorkspaceContract`, `GuidanceModelMatrix` | Registered. |
| Admin/founder | `AdminDashboard`, `AdminCKM`, `AdminGovernance`, `AdminArchitectureAudit`, `AdminOps`, `AdminUDRE`, `AdminControlPlane`, `AdminFounderRoadmap`, `AdminNotices`, `AdminOfficialConsultations`, `AdminInstitutions`, `AdminBusinesses`, `AdminAccessibility`, `AdminAnalytics`, `AdminFeedback`, `FounderRoadmap`, `InstitutionDashboard`, `Emergency`, `OfflinePacks` | Registered. |

## Read-only visual results

| Path | Result | Evidence and limitation |
|---|---|---|
| `/` | Rendered Home with Ask HAKI, civic ribbons, notice board, roadmap, and persistent guide control. | Desktop screenshot only; no action submitted. |
| `/navigate` | Rendered structured Ask HAKI situation intake surface. | Desktop screenshot; no situation submitted. |
| `/knowledge` | Rendered searchable knowledge cards. | Desktop screenshot; no search executed. |
| `/notices` | Rendered notice inbox with tabs, filter row, and cards. | Desktop screenshot; no save/mark-read action executed. |
| `/cipe` | Rendered public participation dashboard. | Desktop screenshot; no publish/submission action executed. |
| `/directory` | Rendered organization-intelligence entry surface. | Desktop screenshot; no search/query action executed. |
| `/accessibility` and `/archetypes` | Both rendered; accessibility hub and 30-archetype directory entry were visible. | Desktop screenshot; settings were not toggled. |

## Route-state limitations

No deep-link parameter, back/forward, unauthorized, expired-session, failed-request, responsive/mobile, or state-changing form flow was executed. These validations require a separate read-only-safe test plan or explicit authorization where a mutation/session transition is unavoidable.

## References

[1]: `client/src/App.tsx:78-175` — route declarations and redirects.

[2]: `client/src/pages/ParticipationDetail.tsx:27-332` — unregistered detail workflow.
