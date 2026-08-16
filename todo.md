# Haki Navigator — Project TODO

## Header Experience Refinement — Active Session
- [x] Replace reload-based EN/SW switching with persisted animated i18n transitions
- [x] Add an accessible active-page underline to the prioritized primary navigation
- [x] Extend the header search trigger with a modal and database-backed Public Participation and Notices suggestions
- [x] Add focused regression tests and visually verify the refined responsive header
- [x] Repair CIPE and notices canonical query/schema mismatches so header civic suggestions load at runtime
- [x] Add interaction coverage for language and search behavior and verify tablet and mobile header layouts
- [x] Add component-level interaction tests for locale persistence and civic search modal behavior

## Functional Restoration Audit — Active Session
- [x] Produce a read-only codebase inventory of pages, routes, components, actions, routers, data models, and schema-driven UI dependencies
- [x] Trace and document evidence-based disconnected, hidden, unreachable, or broken intended capabilities without modifying application behavior
- [x] Create a functional map and restoration ledger with verification requirements and blocked architectural dependencies
- [x] Restore DesktopWorkspaceDock business guidance links to existing `/directory` routes
- [x] Restore the existing civic category ribbons on the Home participation and notice panels from preserved historical wiring
- [x] Restore the BusinessProfile Ask HAKI header action to the existing in-page assistant tab
- [x] Inventory environment-variable references and database configuration files without exposing secret values
- [x] Verify schema-driven UI components and registered routing structure against the current codebase
- [x] Prepare and validate a non-destructive local PostgreSQL migration dry-run script and operator instructions
- [x] Provision a disposable local PostgreSQL instance, run the rollback-only migration dry run, and verify the database returns to its pre-test state
- [x] Perform a read-only historical trace of duplicate `human_intent_mappings` definitions and document the authoritative migration contract
- [x] Update the existing read-only trace with the authoritative Phase 2 migration contract and team-review blocker summary
- [x] Produce the repository-wide documentation-only deep platform audit package under `audit/` with inventory, route, navigation, stale-code, reliability, gap, and validation ledgers
- [x] Produce a read-only mock-admin authorization security review and remediation plan covering backend, frontend, API, environment, monitoring, validation, and rollback considerations
- [x] Write the approved mock-admin authorization change plan, validation criteria, and rollback procedure
- [x] Remove the server-side and frontend mock-admin runtime identity paths without changing data or configuration artifacts
- [x] Add and run focused authorization regression tests for anonymous, user, and administrator procedure access
- [x] Verify managed Supabase migration history read-only against the documented duplicate-definition blocker
- [x] Trace and document the civic-poll schema contract and authoritative data-model evidence without creating or changing schema artifacts
- [x] Record findings, preservation constraints, and approval-gated remediation options in the handover and audit package
- [x] Perform a read-only Supabase RLS security review covering tables, policies, roles, grants, views, functions, RPCs, and runtime data paths
- [x] Produce an evidence-backed RLS access matrix, exploitability assessment, and approval-gated remediation, validation, rollout, and rollback plan
- [x] Record the read-only RLS review findings and preservation constraints in the audit package and handover
- [x] Evaluate and recommend the RLS Data API exposure model without applying database or configuration changes
- [x] Define the approval-gated RLS table/role access matrix, policy and grant requirements, migration dependencies, validation, rollout, monitoring, and rollback plan
- [x] Record the completed read-only RLS remediation-planning recommendation in the audit package and handover
- [x] Verify and document the current Option A Data API and migration-governance baseline without changing managed state
- [x] Prepare the approval-gated Option A containment, grants/RLS hardening, dependency, validation, rollout, monitoring, and rollback manifest
- [x] Record the completed read-only Option A preparation plan in the audit package and handover
- [x] Inventory current unfinished platform sections, placeholders, disconnected actions, and broken user flows without modifying behavior
- [x] Prioritize evidence-backed platform-functionality restoration candidates and identify their dependencies and approval boundaries
- [x] Record the platform-functionality restoration backlog and recommended next implementation choices in the audit package and handover
- [x] Consolidate the completed findings into one narrowly scoped implementation plan for the highest-priority live-platform functionality
- [x] Add an owner-checked existing-ticket reply mutation without changing the support schema or ticket workflow
- [x] Wire the existing `/support/tickets/:id` composer to the reply mutation with safe pending, closed-ticket, and error states
- [x] Add and run focused support-ticket reply authorization and behavior regression tests
- [x] Validate the approved scope, update handover results, and checkpoint the support-ticket reply completion
- [x] Reconcile the civic-poll feature integration with its authoritative schema, migration, router, seed, and managed-database dependencies without applying protected-state changes
- [x] Produce a navigation remediation plan for unmatched or overlapping routes and their user-experience impact
- [x] Refresh and document the detailed list of remaining unfinished platform functionality and approval boundaries
- [x] Record the scoped civic-poll integration and navigation implementation options for explicit follow-up approval
- [x] Map the specified navigation destinations, existing candidate surfaces, entry points, and access requirements without changing behavior
- [x] Produce the read-only route-resolution and remediation plan for workspace, news, saved searches, dashboard, Ask HAKI, and Pulse creation
- [x] Record the approved route plan and separate implementation gates in the audit package and handover
- [x] Implement the authenticated `/workspace` route and resolve `/dashboard` to that canonical destination
- [x] Connect `/news` to the existing notice-content surface and update only NAV-A entry points
- [x] Add and run focused NAV-A route, redirect, authentication, and conflict-regression tests
- [x] Validate NAV-A scope, document results, and checkpoint the approved route package
## Phase 2: Foundation
- [x] Design system: color tokens, typography, spacing in index.css
- [x] Database schema: users, journeys, journey_nodes, active_journeys, action_completions, household_members, delegations, opportunities, feedback, conversation_messages, emergency_contacts
- [x] Seed data: Kenya domain knowledge base (11 journey templates across all 9 domains)
- [x] tRPC routers: journey, situation, profile, household, opportunity, emergency, feedback

## Phase 3: Landing Page & Layout
- [x] Landing page with situation-first hero ("What's going on?")
- [x] Global top navigation (logo, auth, emergency button)
- [x] Authenticated app shell layout (AppLayout)
- [x] Domain browse grid on landing page
- [x] Footer with trust signals and emergency contacts

## Phase 4: Situation Intake & AI Journey Engine
- [x] Situation intake component (free-text, "What's going on?")
- [x] AI orchestration: situation → journey matching with grounded LLM
- [x] Disambiguation flow (one clarifying question at a time)
- [x] No-coverage honest state with human handoff options
- [x] Journey presented view with matched templates
- [x] Provenance Chip component (source, verification tier, freshness date)
- [x] Journey Resume Code generation and lookup
- [x] Emergency detection and Kenya emergency contacts surfacing
- [x] Quick situation shortcuts (8 common Kenya situations)

## Phase 5: Journey Engine & Action Views
- [x] Journey progress tracker (state machine S0–S8, visual stepper)
- [x] Action detail card (institution, documents, fees, time, failure modes, last-verified)
- [x] Action completion confirmation flow with optional notes
- [x] Journey complete view with celebration state
- [x] Journey template preview (public, no auth required)
- [x] Domain knowledge base: Government & Civil Registration (birth, passport, death)
- [x] Domain knowledge base: Legal & Justice (eviction challenge)
- [x] Domain knowledge base: Healthcare (NHIF registration)
- [x] Domain knowledge base: Education (HELB loan)
- [x] Domain knowledge base: Employment & Labor (NSSF, unfair dismissal)
- [x] Domain knowledge base: Business & Entrepreneurship (BRS registration)
- [x] Domain knowledge base: Finance & Taxation (KRA PIN)
- [x] Domain knowledge base: Immigration & Mobility (work permit)

## Phase 6: Profile, Household & Opportunities
- [x] User profile page (name, county, phone, language preference)
- [x] Household/family layer (add members, relationships)
- [x] Delegated access explanation and management
- [x] Journey history / case tracker (My Journeys page)
- [x] Opportunity discovery module (grants, scholarships, tenders, loans, fellowships)
- [x] Opportunity search and type filtering
- [x] 6 seeded Kenya opportunities (YEDF, WEF, Uwezo, HELB, KENIA, Ajira)

## Phase 7: Emergency, Handoff & Polish
- [x] Emergency override modal (interrupt any state, surface Kenya contacts)
- [x] Kenya emergency contacts: 999, 112, NLAS 0800 720 434, Childline 116, GBV 1195, Mental Health 0800 723 253
- [x] Feedback/correction submission flow
- [x] Micro-interactions and animations throughout
- [x] Mobile-responsive layout
- [x] Empty states and loading skeletons
- [x] Resume journey by code (cross-device continuity)

## Phase 8: Final Integration & Delivery
- [x] 23 vitest tests across all routers (auth, journey, opportunity, feedback, household, profile, emergency)
- [x] TypeScript: 0 errors
- [x] Final visual polish pass
- [x] Checkpoint and delivery

## Admin Dashboard — Knowledge Freshness
- [x] Add `verification_requests` table to schema (nodeId, requestedBy, status, notes, resolvedAt)
- [x] Admin router: list all nodes with freshness metadata, staleness scoring, domain/template filters
- [x] Admin router: create/resolve re-verification requests
- [x] Admin router: bulk mark-verified action
- [x] AdminDashboard page: sortable freshness table with staleness badges
- [x] Staleness tiers: Fresh (< 90 days), Aging (90–180 days), Stale (180–365 days), Critical (> 365 days)
- [x] Filter by domain, staleness tier, template, and verification status
- [x] Re-verification request modal with notes
- [x] Admin-only route guard (role === "admin")
- [x] Admin nav link in AppLayout for admin users
- [x] Vitest tests for admin router
- [x] Add template filter UI to AdminDashboard and wire to trpc.admin.listNodes templateId
- [x] Add request status filter UI (open/in_review/resolved/dismissed)
- [x] Add Vitest coverage for adminRouter (stats, listNodes, createRequest, resolveRequest, bulkMarkVerified)
- [x] Add router-level Vitest tests for adminRouter procedures (getStats, listNodes, createRequest, resolveRequest, bulkMarkVerified) with mocked DB and admin auth context

## AI-Powered Content Suggestion
- [x] Add `generateAIDraft` tRPC procedure in admin router — takes nodeId, returns structured JSON draft
- [x] Add `acceptAIDraft` tRPC procedure — applies accepted draft fields to the journey_node row
- [x] AI prompt: grounded in existing node content, Kenya jurisdiction context, honest about gaps
- [x] Structured output schema: title, description, institution, requiredDocuments, fees, timeEstimate, commonFailures, officialUrl, provenanceSource
- [x] AIDraftModal component: loading skeleton, field-by-field diff (original vs AI draft), editable fields, accept/reject per field
- [x] "AI Draft" button on Stale/Critical rows in AdminDashboard action steps table
- [x] Provenance chip on accepted draft shows source as "AI Draft — Pending Verification"
- [x] Vitest tests for AI draft procedure (mocked LLM, schema validation, accept flow)

## AI Content Suggestion Feature — Completed
- [x] `generateAIDraft` tRPC procedure with LLM grounding and structured JSON output schema
- [x] `acceptAIDraft` tRPC procedure that applies accepted fields to the node
- [x] AIDraftModal component with field-by-field diff, per-field accept/reject, inline editing
- [x] Uncertainty warnings for fields the AI is not confident about
- [x] Provenance toggle — "Mark as verified" vs "AI Draft — Pending Verification"
- [x] AI Draft button wired to stale/critical rows in AdminDashboard
- [x] Auto-invalidation of listNodes and getStats after accepting a draft
- [x] 57/57 tests passing

## AI Feature Gaps to Close
- [x] Add Vitest coverage for generateAIDraft (mocked invokeLLM, malformed JSON handling) and acceptAIDraft (field application, markVerified path)
- [x] Render ProvenanceChip in AIDraftModal acceptance confirmation so admin sees the "AI Draft — Pending Verification" tier before applying

## Institution Intelligence & Emergency Upgrade
- [x] InstitutionCard component: open/closed status, traffic level, avg wait, service rate, directions, ride request
- [x] Live signal-bar availability indicator (green/yellow/red/grey) on institution contacts
- [x] Operational insights scrollable chip row: peak hours, best visit window, processing speed, capacity
- [x] Directions actions: Offline Map (toast), Online Map (Google Maps deep link), Request Ride (Uber/Bolt/Taxi)
- [x] Emergency page: full category grid (16 categories), escalation chain, life-saving guidance cards
- [x] Emergency contacts with live status bars, toll-free indicator, WhatsApp button
- [x] JourneyView action nodes: embed InstitutionCard for each step with institution data
- [x] Home page: emergency section always first, notices/alerts, quick access, personalized actions
- [x] Journey improvements: add more Kenya-specific steps, fees, documents, and failure modes

## Gap Verification & Journey Enrichment
- [x] Verify InstitutionCard direction actions (Offline Map toast, Google Maps deep link, Uber/Bolt ride link)
- [x] Verify Emergency page: 16-category grid, escalation chain, life-saving guidance cards, WhatsApp buttons
- [x] Enrich seed data: add more Kenya-specific steps, fees, required documents, and failure modes to existing journeys

## Best Time to Visit Badge
- [x] Add `bestTimeToVisit` prop to InstitutionCardProps (optional string override)
- [x] Add `peakHours` prop to InstitutionCardProps (optional string describing peak times)
- [x] Derive best-time window from trafficLevel + openHours + insights data when no explicit prop given
- [x] Render prominent green "Best: 7–9 AM" badge at top of InstitutionCard header
- [x] Badge shows Sunrise icon for morning windows, Sun for midday, Moon for afternoon/evening
- [x] Badge tooltip/hover explains derivation logic ("Based on low traffic data")
- [x] Update JourneyView InstitutionCard usage to pass bestTimeToVisit where known
- [x] Update seed data to include bestTimeToVisit hints for key institutions

## Best Time Badge Gaps
- [x] Clarify icon mapping: afternoon → Sunset, evening (4–6 PM) → Moon; Moon range is [456] not [4567] to avoid matching 7 AM
- [x] Add bestTimeToVisit hints to key institutions via SQL UPDATE (Civil Reg, Immigration, Labour, ELRC, BRS, KRA, SHA, HELB)
- [x] Add Vitest unit tests for best-time derivation logic (8 derivation tests + 5 icon selection tests = 13 new tests, 78 total)

## County-Level InstitutionCard Filter
- [x] Add `institution_county_offices` table to schema (id, institutionName, county, officeAddress, phoneNumber, officeHours, trafficLevel, avgWaitMinutes, serviceRate, bestTimeToVisit, peakHours, isHeadOffice)
- [x] Add `preferredCounty` column to users table
- [x] Generate and apply DB migration
- [x] Seed county offices for 6 key institutions across 5 counties (Nairobi, Mombasa, Kisumu, Nakuru, Eldoret)
- [x] Add `getCountyOffices` tRPC procedure in admin/journey router
- [x] Add `countyOffices` prop to InstitutionCardProps (array of county office records)
- [x] County selector dropdown inside InstitutionCard (defaults to user's preferredCounty or Nairobi)
- [x] Best-time badge updates reactively when county changes
- [x] Office hours, phone, address, traffic all update when county changes
- [x] County selector persists selection to localStorage per institution
- [x] Add preferredCounty field to Profile page county selector
- [x] Update profile router to save/read preferredCounty
- [x] Pass preferredCounty from user profile to InstitutionCard as default county
- [x] Vitest tests for county office data and county-aware best-time derivation (30 new tests, 108 total)

## Implementation Gap Fixes — County Selector & JourneyView Mutation

> **Context:** A system review flagged two implementation gaps requiring attention. The following items address those gaps. Architectural decisions around `preferredCounty` vs `county` field naming and the use of a single global localStorage key for preferred county are intentional — the county field represents the user's preferred county, and a global key is correct since a user has one preferred county across all institutions.

- [x] Add Nairobi as the default fallback value in the county selector (`Profile.tsx`) — when `profileQuery.data.county` is empty or null, initialise `form.county` to `"Nairobi"` instead of `""`
- [x] Add `onSuccess` toast confirmation to the county-save mutation in `JourneyView` — display a `toast.success("County preference saved.")` message after a successful `profile.update` call originating from JourneyView
- [x] Add `onError` toast handler to the county-save mutation in `JourneyView` — display a `toast.error("Failed to save county preference. Please try again.")` on mutation failure
- [x] Verify `Select` county component in `Profile.tsx` renders `"Nairobi"` as the pre-selected value for new users with no saved county
- [x] Confirm `preferredCounty` vs `county` naming is consistent — `county` is the canonical DB field name; no rename required (deliberate architectural choice)
- [x] Confirm single global localStorage key for preferred county is correct — user has one preferred county across all institutions; per-institution key is not needed (deliberate architectural choice)

## Phase 9: Human-Feel UX & Task Trail System

> **Context:** Human walkthrough audit identified four workflow gaps where the app felt like a checklist tool rather than a human assistant. This phase makes the application feel like it is actively watching out for the user — nudging them back to unfinished work, never leaving them in a dead end, letting them record when they are blocked, and making it easy to share opportunities with others.

### 1. Unfinished Task Trail — Home Page Nudge
- [x] Fetch user's active journeys on `Home.tsx` (authenticated only)
- [x] Render a "Pick up where you left off" banner between the Emergency strip and the Trust strip
- [x] Banner shows journey title, most recent active journey, and a "Continue" CTA button
- [x] If the journey state is `S3A_BLOCKED`, banner turns orange with "You have a blocked step — let's get you unstuck" and a "Retry Step" CTA
- [x] If multiple active journeys exist, show "View all (N)" link to My Journeys page

### 2. Journey Complete — "What's Next?" Block
- [x] Replace the single "Start a new journey" button in the `S5_JOURNEY_COMPLETE` state with a rich "What's Next?" block
- [x] Three action buttons: "Return to Dashboard", "Browse Opportunities", "Start a New Journey"
- [x] Block shows total steps completed and uses a warm emerald design with dark mode support

### 3. Blocked Step — Report & Retry Flow
- [x] Add `reportBlocked` tRPC mutation to `journey.ts` router — records `wasBlocked=true` + `blockReason` in `action_completions`, sets journey state to `S3A_BLOCKED`
- [x] Add `clearBlocked` tRPC mutation — resets journey state from `S3A_BLOCKED` back to `S3_ACTION_IN_PROGRESS`
- [x] Add "Blocked?" secondary button next to "Mark complete" in every active `ActionNodeCard`
- [x] "Blocked?" button opens a dialog to capture the block reason (e.g. "eCitizen portal was down")
- [x] Show a persistent orange blocked banner at the top of `JourneyView` when `state === S3A_BLOCKED`, with the recorded reason and a "Retry Step" button
- [x] "Retry Step" calls `clearBlocked` and shows `toast.success("Great — let's try again.")`

### 4. Opportunity Sharing
- [x] Add "Share" button to every Opportunity card in `Opportunities.tsx`
- [x] Share copies a formatted text snippet (title, provider, deadline, apply link) to clipboard
- [x] `toast.success("Opportunity details copied to clipboard!")` confirms the action
- [x] Fix `item.providerName` → `item.provider` to match the actual DB schema field name

### 5. Profile County Default
- [x] County selector in `Profile.tsx` now defaults to `"Nairobi"` for new users with no saved county (was empty string, causing a blank selector)

## Phase 10: Data-Driven Hierarchical Taxonomy Navigation

> **Principle:** No hardcoded categories, domains, workflows, countries, organisations, or services in application code. All navigation is driven by the `taxonomy_categories` database table. Adding a new country, category, workflow, or service requires only a database row — zero code changes.

### 10.1 Database Schema
- [x] New `taxonomy_categories` table — slug, parentSlug, jurisdiction, label, description, icon, colorToken, sortOrder, isPinned, exampleQuery, journeyDomain
- [x] New `taxonomy_user_recents` table — per-user recently accessed categories (userId, categorySlug, accessedAt)
- [x] New `taxonomy_user_pins` table — per-user pinned categories (userId, categorySlug, pinnedAt)
- [x] Migration file `drizzle/0004_taxonomy.sql` written
- [x] Schema types appended to `drizzle/schema.ts`

### 10.2 Seed Data
- [x] `scripts/seed-taxonomy.mjs` — 16 top-level categories, 130+ children
- [x] All 16 top-level categories from Global Menu & Discovery Architecture spec seeded
- [x] Every category has: slug, parentSlug, label, icon (lucide name), colorToken (tailwind colour), sortOrder, isPinned, exampleQuery, journeyDomain
- [x] Seed uses `ON DUPLICATE KEY UPDATE` — safe to re-run without duplicates
- [x] `jurisdiction` field (`KE`) enables future multi-country expansion without code changes

### 10.3 tRPC Taxonomy Router
- [x] `server/routers/taxonomy.ts` — new router registered in `routers.ts`
- [x] `taxonomy.list` — list all active categories for a jurisdiction (flat, client builds tree)
- [x] `taxonomy.search` — full-text search across label, exampleQuery, description
- [x] `taxonomy.getBySlug` — single category lookup
- [x] `taxonomy.recordAccess` — record user access for recents (authenticated)
- [x] `taxonomy.getRecents` — get user's 6 most recently accessed categories
- [x] `taxonomy.pin` / `taxonomy.unpin` — user-level category pinning
- [x] `taxonomy.getPins` — get user's pinned categories

### 10.4 TaxonomyNav Component
- [x] `client/src/components/TaxonomyNav.tsx` — hierarchical accordion side-drawer
- [x] Multi-level expandable accordion sections (depth-indented children)
- [x] Fast debounced search within the menu (200ms)
- [x] User-pinned categories section (authenticated users)
- [x] Recently accessed categories section (authenticated users)
- [x] System-pinned (frequently used) categories section
- [x] All categories section with full tree
- [x] Icon registry — 80+ lucide icon name → component mappings
- [x] Colour token map — 16 tailwind colour tokens → CSS classes
- [x] Mobile-first touch targets (min 44px)
- [x] Smooth expand/collapse animation
- [x] Categories ordered by sortOrder, not alphabetically

### 10.5 AppLayout Integration
- [x] Mobile hamburger menu now opens TaxonomyNav drawer (left side)
- [x] Desktop "Browse" button added to nav bar — opens TaxonomyNav drawer
- [x] Both drawers use `<Sheet>` component for smooth slide-in

### 10.6 DomainBadge Refactor
- [x] `DomainBadge.tsx` now resolves label and colour from `taxonomy.list` API
- [x] Static fallback map retained for loading state / DB unavailable
- [x] `DOMAIN_CONFIG` export retained for backward compatibility
- [x] `Domain` type now `string` (open) instead of closed union — no code change needed to add new domains

### 10.7 Home Page
- [x] Hardcoded `DOMAINS` array removed
- [x] Domain grid now renders from `taxonomy.list` API (top-level categories with journeyDomain)
- [x] Skeleton loading state while taxonomy loads
- [x] Category description and exampleQuery shown in card

### 10.8 Navigate Page
- [x] Hardcoded `QUICK_SITUATIONS` array removed
- [x] Quick situation chips now loaded from `taxonomy.list` API (exampleQuery fields)
- [x] Static fallback retained for loading state

### 10.9 Extensibility Guarantee
- [x] To add a new country: add rows with `jurisdiction = 'NG'` (or any ISO code) — no code change
- [x] To add a new top-level category: add a row with `parentSlug = NULL` — no code change
- [x] To add a new workflow under a category: add a row with `parentSlug = 'parent-slug'` — no code change
- [x] To add a new organisation or service: add a child row — no code change
- [x] To add a new icon: add one import + one line to `ICON_MAP` in `TaxonomyNav.tsx` — single file, single line
- [x] To add a new colour: add one line to `COLOR_MAP` in `TaxonomyNav.tsx` and `COLOR_CLASSES` in `DomainBadge.tsx` — two files, one line each

## Phases 11–20: Canonical Knowledge Model (CKM) Full Implementation
**Directive:** No hardcoded categories. All navigation, workflows, countries, organisations, and services driven by data. Adding any entity requires only a DB row — zero code changes.

### Phase 11 — CKM Foundation [x]
- [x] `shared/ckm.ts` — 42 canonical TypeScript entity interfaces (client + server)
- [x] `drizzle/0005_ckm_foundation.sql` — 11 new CKM entity tables
- [x] CKM table definitions appended to `drizzle/schema.ts`

### Phase 12 — Universal Entity Engine [x]
- [x] `EntityCard` — universal data-driven renderer for any CKM entity type
- [x] `WorkflowRenderer` — canonical workflow view (steps, docs, fees, rights, FAQs)
- [x] `OrganisationProfile` — data-driven org profile (locations, contacts, services, laws)
- [x] `KnowledgeBase` page — browse all entity types by taxonomy
- [x] Routes: `/knowledge`, `/knowledge/:section`, `/knowledge/:section/:slug`
- [x] Knowledge Base link added to AppLayout nav

### Phase 13 — Workflow & Organisation Engine [x]
- [x] `WorkflowDetail` page — full canonical workflow with step tracking and appeals
- [x] `OrganisationDetail` page — full data-driven organisation profile page
- [x] `UniversalSearch` page — cross-entity search with AI fallback
- [x] Routes registered: `/knowledge/workflows/:slug`, `/knowledge/organisations/:slug`, `/search`

### Phase 14 — CKM Router & Seed Data [x]
- [x] `server/routers/ckm.ts` — 15+ tRPC procedures for all CKM entity types
- [x] `server/routers/offline.ts` — offline pack list, generate, and seed procedures
- [x] Both routers registered in `server/routers.ts`
- [x] `scripts/seed-ckm-kenya.mjs` — 15 orgs, 10 laws, 12 life events, 5 articles

### Phase 15 — Emergency Engine [x]
- [x] `EmergencyEngine` component — data-driven emergency categories, contacts, escalation
- [x] All contacts from `ckm.listContacts` API; offline fallback for Kenya emergency numbers
- [x] Safety steps per emergency category (medical, fire, police, GBV, child, mental health)
- [x] Recovery guidance CTA links to AI journey engine

### Phase 16 — Maps & Navigation Engine [x]
- [x] `LocationFinder` component — data-driven nearby office discovery
- [x] County quick-select, type filter, and text search
- [x] Online directions (Google Maps URL) and offline text directions
- [x] Operational insights (best time to visit, average wait)
- [x] Emergency-accessible location badge

### Phase 17 — Knowledge Population Framework [x]
- [x] `AdminCKM` page — knowledge population admin panel at `/admin/ckm`
- [x] Entity stats dashboard (organisations, workflows, laws, articles)
- [x] Tabbed entity management with search and verification status
- [x] Seed instructions and quick-action buttons for admins

### Phase 18 — Search & AI Retrieval [x]
- [x] `UniversalSearch` page — results grouped by entity type
- [x] Debounced search (300ms), AI fallback for unmatched queries
- [x] `ckm.search` procedure searches across all entity types

### Phase 19 — Offline Engine [x]
- [x] `OfflinePacks` page — download and manage offline packs at `/offline`
- [x] `offline.listPacks`, `offline.generatePack`, `offline.seedDefaultPacks` procedures
- [x] 3 default Kenya packs: Essentials, Workflows, Legal Rights
- [x] localStorage-based download tracking with update support

### Phase 20 — Architecture Audit [x]
- [x] Full hardcoded data audit — confirmed zero hardcoded categories in application code
- [x] Extensibility verified: adding country/org/workflow/category = DB row only, zero code
- [x] 14 new tables (taxonomy + CKM), 3 new routers, 6 new pages, 7 new components
- [x] All 78 existing tests still pass (additive changes only)
- [x] Audit report: `references/ARCHITECTURE-AUDIT-PHASE20.md`

## Phase 21: Architecture Certification
- [x] Stage 0: Deep codebase audit against CKM spec
- [x] Stage 1-2: Implement missing CKM entities (Administrative Areas, Cases, Complaints, Appeals, Analytics)
- [x] Stage 3-4: Navigation certification (Breadcrumbs, missing routes)
- [x] Stage 5-6: Performance & Scalability (DB indexes for jurisdiction partitioning)
- [x] Stage 7-8: Codebase health audit
- [x] Stage 9: i18n foundation (translations JSON column, i18n.ts module for EN, SW, FR, SO)
- [x] Final Certification: Write Architecture Certification Report

## Phase 22: Knowledge Governance & Data Operations Framework
- [x] Stage 1-3: Knowledge Lifecycle, Source Model, and Evidence Model
- [x] Stage 4-5: Version Control and Verification Framework
- [x] Stage 6-7: Editorial Workflow and Knowledge Quality Engine
- [x] Stage 8-9: Change Detection Framework and Data Import Pipeline
- [x] Stage 10-11: Knowledge Graph relationships and Operational Readiness
- [x] Final Certification: Knowledge Governance Certification Report written

## Phase 23: Operational Intelligence & Continuous Learning
- [x] Stage 1: Operational Observability Model (ops_entity_status)
- [x] Stage 2: Operational Signal Engine (ops_signals)
- [x] Stage 3: Service Performance Engine (ops_service_performance)
- [x] Stage 4: Real-Time Status Framework (ops_status_events)
- [x] Stage 5: Citizen Experience Engine (ops_citizen_experiences)
- [x] Stage 6: Operational Quality Engine (ops_quality_scores)
- [x] Stage 7: Change Intelligence (ops_change_intelligence)
- [x] Stage 8: Decision Support Engine (ops_recommendations)
- [x] Stage 9: Analytics Platform (ops_analytics_snapshots)
- [x] Stage 10: AI Continuous Learning (ops_ai_learning_events)
- [x] Stage 11: AdminOps Dashboard & Certification

## Phase 24: Universal Decision & Rules Engine (UDRE)
- [x] Stage 1: Decision Model (DB schema)
- [x] Stage 2: Rule Model (DB schema)
- [x] Stage 3: Input Engine (Context resolver)
- [x] Stage 4: Condition Engine (Recursive evaluator)
- [x] Stage 5: Action Engine (23 action types)
- [x] Stage 6: Journey Orchestration (JourneyOrchestrator.tsx)
- [x] Stage 7: Emergency Decision Engine (Emergency routing)
- [x] Stage 8: Explainability Engine (DecisionExplainer.tsx)
- [x] Stage 9: AI Integration Boundary (Strict separation of concerns)
- [x] Stage 10: Rules Administration (AdminUDRE.tsx dashboard)
- [x] Stage 11: Rule Execution Engine (tRPC router)
- [x] Stage 12: Final Certification Report

## Phase 25: Platform Control Plane & Architecture Freeze
- [x] Stage 1–3: Feature Flag Engine, Remote Configuration, and Runtime Loader
- [x] Stage 4–5: Progressive Rollout Engine and Kill Switches
- [x] Stage 6–7: Operational Announcements and Experiments
- [x] Stage 8: Platform Control Dashboard (`/admin/pcp`)
- [x] Stage 9: Certification & Architecture Freeze Declaration

## Phase 26: Implementation Constitution & Architecture Freeze
- [x] Zero Hardcoding Rule documented and enforced
- [x] Implementation Declaration template defined
- [x] Four future development categories defined
- [x] Pre-Implementation Compliance Audit checklist defined
- [x] Full architecture reference table compiled (all 25 phases)
- [x] Document governance rules defined
- [x] IMPLEMENTATION-CONSTITUTION.md committed to repository

## Phase 27: Golden Vertical Slice — Identity
- [x] Compliance audit and schema verification
- [x] Seed script for 4 complete Identity workflows (First ID, Replace ID, Birth Cert, KRA PIN)
- [x] Build `IdentityDomain.tsx` citizen UI
- [x] Fix CKM router procedures (`listArticles`, `listOfflinePacks`)
- [x] Stability audit (0 TS errors)
- [x] Final Architecture Compliance & Delivery Report

## Phase 28: Universal Vertical Validation
- [x] Deep audit of 16 civic domains and 20 stress-test scenarios
- [x] Validate Rendering Pipeline and Implementation Constitution
- [x] Write Universal Vertical Validation Report (Architecture Certified)
- [x] Write handover.md for future developers

## Phase 29: Horizontal Knowledge Expansion — Healthcare & Business
- [x] Compliance audit: verified all column names against `drizzle/schema.ts` before writing
- [x] Seed script `scripts/seed-phase29-health-business.mjs` written
- [x] Healthcare domain: SHA Registration workflow (4 steps), SHA Claims workflow (3 steps), Maternal Health workflow (4 steps)
- [x] Business domain: Business Name Registration workflow (5 steps), Single Business Permit workflow (4 steps)
- [x] 8 new taxonomy categories (health tree + business tree)
- [x] 3 new organisations (Social Health Authority, Ministry of Health, KEMSA)
- [x] 5 new locations (SHA HQ Nairobi, SHA Mombasa, SHA Kisumu, BRS Nairobi HQ, Kenyatta National Hospital)
- [x] 6 new contacts (SHA toll-free, SHA portal, SHA M-Pesa Paybill, BRS helpline, eCitizen portal, MOH)
- [x] 4 new laws (Social Health Insurance Act 2023, Public Health Act, Business Registration Service Act 2015, County Governments Act 2012)
- [x] 2 new services (SHA self-service portal, BRS eCitizen registration)
- [x] 2 new life events (Expecting a Baby, Health Emergency)
- [x] 3 new knowledge articles (SHA citizen rights, maternal health guide, business compliance guide)
- [x] 2 new offline packs (ke-health-offline-pack, ke-business-offline-pack)
- [x] Architecture: ZERO new tables, ZERO new routers, ZERO new UI pages — all content rendered by existing WorkflowRenderer, KnowledgeBase, and WorkflowDetail
- [x] Next: Knowledge Population 01 — Transport & NTSA vertical slice (driving licence renewal, vehicle transfer, logbook search)

## Phase 29A: Engineering Standards & Governance Consolidation
- [x] Root-cause forensic analysis: Phase 27 field names were an authoring error (schema was stable)
- [x] Created `references/ENGINEERING-STANDARDS.md` — 12-part permanent governance document (HES)
- [x] Updated `handover.md` with §3A Engineering Standards reference and Phase 27 warning
- [x] Updated `references/NEXT_SESSION.md` to reflect Phase 29A completion
- [x] Updated `references/PROJECT-DOCUMENTATION-INDEX.md` (6 governance documents now)
- [x] Corrected `scripts/seed-phase27-identity.mjs` to use exact schema column names throughout
- [x] Architecture: ZERO changes — documentation and seed script correction only

## Knowledge Population 01: Horizontal Knowledge Expansion — Transport & NTSA
- [x] Pre-flight: all column names verified against `drizzle/schema.ts` before writing
- [x] Pre-flight: all enum values verified against schema (orgType, locationType, contactType, lawType, urgency, serviceType, actionType)
- [x] Pre-flight: all notNull() fields confirmed present (version, expiresAt, sizeKb on offline pack)
- [x] Seed script `scripts/seed-phase30-transport-ntsa.mjs` written and audited
- [x] Transport domain: 14 workflows (driving licence application, renewal, duplicate, smart upgrade, vehicle registration, transfer, logbook search, logbook replacement, vehicle inspection, number plate replacement, PSV licensing, driving test booking, vehicle ownership search, TIMS account registration)
- [x] 8 taxonomy categories (transport tree: driving-licence, vehicle-registration, vehicle-transfer, logbook, vehicle-inspection, psv-licence, tims)
- [x] 3 organisations (NTSA, Ministry of Roads and Transport, KRA)
- [x] 6 locations (NTSA HQ Nairobi, NTSA Mombasa, NTSA Kisumu, NTSA Nakuru, NTSA Eldoret, Huduma Centre Nairobi)
- [x] 6 contacts (NTSA toll-free 0800 723 723, TIMS portal, eCitizen portal, NTSA email, Kenya Police 999, NTSA road safety hotline)
- [x] 4 laws (Traffic Act Cap. 403, NTSA Act 2012, Traffic Amendment Regulations 2012, Road Transport Safety Regulations)
- [x] 14 services (one per workflow, all linked to NTSA org and workflow FK)
- [x] 4 life events (driving licence expiring, buying second-hand vehicle, vehicle inspection due, first driving licence)
- [x] 6 knowledge articles (licence renewal guide, buying used vehicle safely, understanding TIMS, vehicle transfer fraud guide, road safety rights, lost logbook guidance)
- [x] 1 offline pack (ke-transport-offline-pack, version 30.0.0)
- [x] Engineering audit: syntax check PASSED, stale-field grep CLEAN, enum audit PASSED, notNull audit PASSED
- [x] Architecture: ZERO new tables, ZERO new routers, ZERO new UI pages — all content rendered by existing WorkflowRenderer, KnowledgeBase, and WorkflowDetail
- [x] Next: Knowledge Population 02 — Land & Housing vertical slice (land search, title deed, NLC complaints, eviction defence)

## Knowledge Population 02: Horizontal Knowledge Expansion — Land & Housing
- [x] Pre-flight: all column names verified against `drizzle/schema.ts` before writing
- [x] Pre-flight: all enum values verified against schema (orgType, locationType, contactType, lawType, urgency, serviceType, actionType)
- [x] Pre-flight: all notNull() fields confirmed present (version, expiresAt, sizeKb on offline pack)
- [x] Seed script `scripts/seed-kp02-land-housing.mjs` written and audited
- [x] Land domain: 8 workflows (title search, title deed application/replacement, NLC complaint, eviction defence, land rates payment, succession/inheritance, land subdivision/mutation, land caution registration)
- [x] 8 taxonomy categories (land tree: title-search, title-deed, nlc-complaint, eviction, land-rates, succession, mutation)
- [x] 3 organisations (Ministry of Lands and Physical Planning, National Land Commission, Kenya Revenue Authority)
- [x] 6 locations (Ardhi House Nairobi, NLC HQ Nairobi, Mombasa Land Registry, Kisumu Land Registry, Nakuru Land Registry, Huduma Centre Nairobi)
- [x] 6 contacts (Ministry of Lands toll-free 0800 723 225, Ardhisasa portal, eCitizen portal, NLC main line, NLC email, NLC website)
- [x] 5 laws (Land Registration Act 2012, Land Act 2012, NLC Act 2012, Community Land Act 2016, Constitution Art 60-68)
- [x] 8 services (one per workflow, all linked to correct org and workflow FK)
- [x] 4 life events (buying land, facing eviction, inheriting land, land dispute)
- [x] 5 knowledge articles (title search guide, eviction rights guide, NLC complaint guide, land succession guide, land fraud prevention guide)
- [x] 1 offline pack (ke-land-offline-pack, version kp02.0.0)
- [x] Engineering audit: syntax check PASSED, stale-field grep CLEAN, enum audit PASSED (all 7 enum fields), notNull audit PASSED (expiresAt and version confirmed as proper columns)
- [x] Architecture: ZERO new tables, ZERO new routers, ZERO new UI pages — all content rendered by existing WorkflowRenderer, KnowledgeBase, and WorkflowDetail
- [x] Next: Knowledge Population 03 — Education & Skills vertical slice

## Knowledge Population 03: Education & Skills
- [x] Seed script `scripts/seed-kp03-education-skills.mjs` written and audited
- [x] Taxonomy: 8 categories (education, helb, tvet, primary-secondary, university, adult-literacy, scholarships, recognition)
- [x] Organisations: HELB, KUCCPS, TVETA, KNQA
- [x] Locations: 6 (HELB HQ, KUCCPS HQ, TVETA HQ, KNQA HQ, HELB Mombasa, HELB Kisumu)
- [x] Contacts: 6 (HELB toll-free, HELB portal, HELB email, KUCCPS portal, KUCCPS main line, TVETA helpline)
- [x] Laws: 5 (HELB Act, Universities Act 2012, TVET Act 2013, Basic Education Act 2013, KNQF Act 2014)
- [x] Workflows: 7 (HELB application, HELB repayment, KUCCPS placement, TVET registration, school enrolment, foreign qualifications, government scholarship)
- [x] Workflow steps: 30 total
- [x] Services: 7
- [x] Life events: 4 (joining university, HELB loan, HELB repayment, TVET skills)
- [x] Knowledge articles: 5 (HELB guide, KUCCPS guide, TVET guide, scholarships guide, foreign qualifications guide)
- [x] Offline pack: ke-education-offline-pack (version kp03.0.0)
- [x] Engineering audit: syntax PASSED, enum PASSED, notNull PASSED, stale-field CLEAN
- [x] Next: Knowledge Population 04 — Employment & Labour

## Knowledge Population 04: Employment & Labour

- [x] Seed script `scripts/seed-kp04-employment-labour.mjs` written and audited
- [x] Taxonomy: 9 categories (employment + 8 sub-categories)
- [x] Organisations: NSSF, SHA, Ministry of Labour, NEA, ELRC
- [x] Locations: 6 (NSSF HQ, SHA HQ, MoL HQ, NEA HQ, ELRC Nairobi, ELRC Mombasa)
- [x] Contacts: 7 (NSSF toll-free, NSSF portal, SHA toll-free, SHA portal, MoL main line, eCitizen, NEA main line)
- [x] Laws: 5 (Employment Act 2007, Labour Relations Act 2007, Work Injury Benefits Act 2007, NSSF Act 2013, OSHA 2007)
- [x] Workflows: 7 (NSSF registration, SHA registration, work permit Class G, redundancy rights, labour dispute ELRC, internship registration, NEA job placement)
- [x] Workflow steps: 28
- [x] Services: 7
- [x] Life events: 5
- [x] Knowledge articles: 5
- [x] Offline pack: ke-employment-offline-pack (version kp04.0.0)
- [x] Engineering audit: syntax OK, stale-field clean, all enums valid, notNull confirmed
- [x] Next: Knowledge Population 05 — Justice & Legal Services

## Knowledge Population 05: Justice & Legal Services

- [x] Seed script `scripts/seed-kp05-justice-legal.mjs` written and audited
- [x] 9 taxonomy categories (justice + 8 sub-categories)
- [x] 6 organisations: Judiciary, ODPP, KNCHR, LASO, IPOA, CAK
- [x] 7 locations: Milimani Law Courts, Mombasa courts, Kisumu courts, LASO HQ, IPOA HQ, KNCHR HQ, CAK HQ
- [x] 8 contacts: IPOA toll-free, IPOA portal, Judiciary registry, eCourt, KNCHR email, KNCHR line, LASO portal, CAK portal
- [x] 6 laws: Legal Aid Act 2016, Magistrates' Courts Act 2015, Small Claims Court Act 2016, Law of Succession Act, Consumer Protection Act 2012, IPOA Act 2011
- [x] 7 workflows: legal aid, magistrate court filing, bail, police complaint/IPOA, small claims, succession cause, consumer complaint
- [x] 22 workflow steps
- [x] 7 services
- [x] 6 life events
- [x] 6 knowledge articles
- [x] 1 offline pack (ke-justice-offline-pack, kp05.0.0)
- [x] Engineering audit: syntax OK, stale-field clean, all enums valid, notNull confirmed
- [x] Next: Knowledge Population 06 — Agriculture

## Knowledge Population 06: Agriculture

- [x] Seed script `scripts/seed-kp06-agriculture.mjs` written and audited
- [x] 8 taxonomy categories (agriculture + 7 sub-categories)
- [x] 6 organisations: MoALD, KALRO, AFC, KEPHIS, DVS, NCPB
- [x] 6 locations: MoALD HQ (Kilimo House), KALRO HQ, AFC HQ, KEPHIS HQ (Muguga), NCPB HQ, DVS HQ (Kabete)
- [x] 8 contacts: MoALD toll-free, MoALD website, AFC loan enquiries, AFC portal, KEPHIS main line, KEPHIS portal, NCPB helpline, NCPB website
- [x] 5 laws: Agriculture Act Cap. 318, Crops Act 2013, AFC Act Cap. 323, KEPHIS Act 2012, Livestock Act 2012
- [x] 7 workflows: crop insurance (KLIP), fertiliser subsidy (NCPB), AFC loan, KEPHIS export permit, livestock registration (DVS), agri-extension (KALRO), warehouse receipt (EWR)
- [x] 26 workflow steps
- [x] 7 services
- [x] 5 life events
- [x] 5 knowledge articles
- [x] 1 offline pack (ke-agriculture-offline-pack, kp06.0.0)
- [x] Engineering audit: syntax OK, stale-field clean, all enums valid, notNull confirmed
- [x] Next: Knowledge Population 07 — Environment & Climate

## Knowledge Population 07: Environment & Climate

- [x] Seed script `scripts/seed-kp07-environment-climate.mjs` written and audited
- [x] 8 taxonomy categories (environment + 7 sub-categories)
- [x] 6 organisations: NEMA, KFS, KWS, WRA, Ministry of Environment, KCCF
- [x] 6 locations: NEMA HQ Nairobi, KFS HQ, KWS HQ, WRA HQ, NEMA Mombasa, Ministry of Environment HQ
- [x] 8 contacts: NEMA toll-free 0800 720 999, NEMA website, KFS main line, KFS website, KWS main line, KWS website, WRA main line, WRA website
- [x] 5 laws: EMCA 1999, Forest Conservation Act 2016, Wildlife Conservation Act 2013, Water Act 2016, Climate Change Act 2016
- [x] 7 workflows: NEMA EIA licence (5 steps), NEMA waste discharge permit (4 steps), KFS forest utilisation permit (3 steps), KWS wildlife damage compensation (4 steps), WRA water abstraction permit (3 steps), NEMA pollution complaint (3 steps), KCCF climate finance (4 steps)
- [x] 28 workflow steps
- [x] 7 services
- [x] 5 life events
- [x] 5 knowledge articles
- [x] 1 offline pack (ke-environment-offline-pack, kp07.0.0)
- [x] Engineering audit: syntax OK, stale-field clean, all enums valid, notNull confirmed
- [x] Next: Knowledge Population 08 — Water & Sanitation

## Knowledge Population 08: Water & Sanitation

- [x] Seed script `scripts/seed-kp08-water-sanitation.mjs` written and audited
- [x] 8 taxonomy categories (water + 7 sub-categories)
- [x] 5 organisations: WASREB, NCWSC, Ministry of Water & Sanitation, WRA, NWSC
- [x] 6 locations: WASREB HQ, NCWSC HQ, MoWS HQ (Maji House), WRA HQ, NCWSC Mombasa Road, NWSC HQ
- [x] 8 contacts: WASREB toll-free 0800 724 466, WASREB portal, NCWSC 020 3906000, NCWSC website, MoWS 020 2716103, MoWS website, WRA 020 2716103, WRA website
- [x] 4 laws: Water Act 2016, Water Services Act 2016, Public Health Act Cap. 242, Constitution Art. 43
- [x] 7 workflows: New water connection (4 steps), billing dispute (3 steps), sewerage connection (4 steps), borehole registration (3 steps), water quality complaint (3 steps), WASREB complaint (3 steps), sanitation permit (3 steps)
- [x] 27 workflow steps
- [x] 7 services
- [x] 5 life events
- [x] 5 knowledge articles
- [x] 1 offline pack (ke-water-offline-pack, kp08.0.0)
- [x] Engineering audit: syntax OK, stale-field CLEAN (zero hits), all enums valid, notNull confirmed
- [x] Next: Knowledge Population 09 — Social Protection

## Knowledge Population 09: Social Protection

- [x] Seed script `scripts/seed-kp09-social-protection.mjs` written and audited
- [x] 8 taxonomy categories (social-protection + 7 sub-categories)
- [x] 6 organisations: MoLSP, NSPS, NCPWD, NDMA, Kenya Red Cross, UNHCR Kenya
- [x] 6 locations: MoLSP HQ (Social Security House), NSPS HQ (Harambee Ave), NCPWD HQ (Waiyaki Way), NDMA HQ (Lenana Rd), KRCS HQ (Red Cross Rd), Huduma Centre Nairobi
- [x] 8 contacts: MoLSP toll-free 0800 724 253, MoLSP website, NSPS portal, NSPS 020 3877777, NCPWD 020 3877200, NCPWD website, NDMA 020 2679860, NDMA website
- [x] 4 laws: Social Assistance Act 2013, PWD Act 2003, Children Act 2022, Older Persons Act 2014
- [x] 7 workflows: Inua Jamii registration (4 steps), PWD cash transfer (4 steps), OVC support (4 steps), elderly persons grant (3 steps), food assistance/HSNP (3 steps), social housing (4 steps), social protection complaint (3 steps)
- [x] 28 workflow steps
- [x] 7 services
- [x] 5 life events
- [x] 5 knowledge articles
- [x] 1 offline pack (ke-social-protection-offline-pack, kp09.0.0)
- [x] Engineering audit: syntax OK, stale-field CLEAN (zero hits), all enums valid, notNull confirmed
- [x] Next: Knowledge Population 10 — Immigration & Foreign Affairs

## Knowledge Population 10: Immigration & Foreign Affairs
- [x] Seed script `scripts/seed-kp10-immigration-foreign-affairs.mjs` written and audited
- [x] Organisations: Immigration Dept, DCI, UNHCR Kenya, MoFA, Kenya High Commission London, Kenya Embassy Washington
- [x] Locations: Immigration HQ (Nyayo House), DCI HQ (Kiambu Rd), UNHCR Kenya HQ, MoFA HQ (Old Treasury), Huduma Centre Nairobi
- [x] Contacts: Immigration toll-free 0800 722 203, eCitizen portal, UNHCR Kenya helpline, MoFA main line
- [x] Laws: Kenya Citizenship & Immigration Act 2011, Refugees Act 2021, Kenya Citizenship Act Cap. 170, Passports Act Cap. 53, Constitution Art. 12-18
- [x] Workflows: Passport application, passport renewal, visa application, work permit Class G, refugee registration, citizenship by registration, emergency travel document (7 workflows)
- [x] Services, life events, knowledge articles, offline pack: ke-immigration-offline-pack (kp10.0.0)
- [x] Next: Knowledge Population 11 — County Government

## Knowledge Population 11: County Government
- [x] Seed script `scripts/seed-kp11-county-government.mjs` written and audited
- [x] Organisations: Council of Governors, CRA, Controller of Budget, Nairobi City County, Mombasa County, Kisumu County
- [x] Locations: CoG HQ, CRA HQ, CoB HQ, Nairobi City Hall, Mombasa County HQ, Kisumu County HQ
- [x] Contacts: CoG 020 2715000, CRA 020 2240149, CoB 020 2213106, Nairobi County 020 2222111, eCitizen portal
- [x] Laws: County Governments Act 2012, Urban Areas and Cities Act 2011, PFM Act 2012, Intergovernmental Relations Act 2012, Constitution Chapter 11
- [x] Workflows: SBP renewal, land rates payment, health facility registration, development permit, service complaint, ward fund, budget participation (7 workflows, 28 steps)
- [x] Services, life events, knowledge articles, offline pack: ke-county-govt-offline-pack (kp11.0.0)
- [x] Next: Knowledge Population 12 — Public Finance & Revenue

## Knowledge Population 12: Public Finance & Revenue
- [x] Seed script `scripts/seed-kp12-public-finance-revenue.mjs` written and audited
- [x] Organisations: KRA, PPRA, National Treasury, ICPAK, KRA iTax
- [x] Workflows: KRA PIN registration, income tax return, VAT registration, customs declaration, tax dispute, tender application, tax compliance certificate (7 workflows, 28 steps)
- [x] Laws: Tax Procedures Act 2015, Income Tax Act Cap. 470, VAT Act 2013, EAC Customs Management Act 2004, PPRA Act 2015
- [x] Offline pack: ke-public-finance-offline-pack (kp12.0.0)
- [x] todo.md and NEXT_SESSION.md updated
- [x] Next: Knowledge Population 13 — Utilities & Infrastructure

## Knowledge Population 13: Utilities & Infrastructure
- [x] Seed script `scripts/seed-kp13-utilities-infrastructure.mjs` written and audited
- [x] Organisations: KPLC, KeNHA, CA, NHC, KPC, Posta Kenya
- [x] Workflows: KPLC connection, KPLC billing dispute, CA telecoms complaint, SIM registration, Boma Yangu housing, KeNHA road complaint, NHC housing application (7 workflows, 27 steps)
- [x] Laws: Energy Act 2019, KICA Cap. 411A, Housing Act Cap. 117, Kenya Roads Act 2007
- [x] Offline pack: ke-utilities-offline-pack (kp13.0.0)
- [x] todo.md and NEXT_SESSION.md updated
- [x] Next: Knowledge Population 14 — Tourism, Culture & Heritage

## Knowledge Population 14: Tourism, Culture & Heritage
- [x] Seed script `scripts/seed-kp14-tourism-culture-heritage.mjs` written and audited
- [x] Taxonomy: `tourism` + 7 sub-categories (evisa, park-entry, tour-operator, hotel-classification, cultural-permit, film-classification, tourist-complaint)
- [x] Organisations: TRA, KWS, NMK, KTB, KFCB
- [x] Locations: 6 (TRA HQ, KWS HQ, NMK HQ, KTB HQ, KFCB HQ, Huduma Centre)
- [x] Contacts: 7 (TRA, KWS, NMK, KTB, KFCB, eCitizen, tourism helpline)
- [x] Laws: 5 (Tourism Act 2011, Wildlife Conservation Act 2013, National Museums Act Cap. 216, Films & Stage Plays Act Cap. 222, Kenya Tourist Development Corporation Act)
- [x] Workflows: 7 (Kenya e-Visa, KWS park entry, tour operator licence, hotel classification, NMK research permit, KFCB film classification, tourist complaint)
- [x] Workflow steps: 29
- [x] Services: 7
- [x] Life events: 5
- [x] Knowledge articles: 5
- [x] Offline pack: `ke-tourism-offline-pack` (kp14.0.0)
- [x] Engineering audit: PASSED (syntax, stale-field, enum, notNull)
- [x] Next: Knowledge Population 15 — Elections & Democracy

## Knowledge Population 15: Elections & Democracy (COMPLETE)
- [x] Seed script `scripts/seed-kp15-elections-democracy.mjs` written and audited
- [x] Enum fix: `orgType: "judicial"` → `"government"`; `locationType: "court"` → `"office"`
- [x] Taxonomy: `elections` + 7 sub-categories (voter-registration, voter-transfer, party-registration, candidate-nomination, election-petition, ncic-complaint, observer-accreditation)
- [x] Organisations: IEBC, ORPP, NCIC, Judiciary, DPP, KNCHR
- [x] Locations: 6 (IEBC HQ, ORPP HQ, NCIC HQ, Milimani Law Courts, IEBC Mombasa, Huduma Centre)
- [x] Contacts: 7 (IEBC toll-free 0800 724 250, IEBC portal, ORPP, NCIC, KNCHR, Judiciary eCourt, DPP)
- [x] Laws: 5 (Elections Act 2011, IEBC Act 2011, Political Parties Act 2011, NCIC Act 2008, Constitution Chapter 7)
- [x] Workflows: 7 (voter registration, voter transfer, party registration, candidate nomination, election petition, NCIC hate speech complaint, observer accreditation)
- [x] Services: 7; Life events: 5; Knowledge articles: 5
- [x] Offline pack: `ke-elections-offline-pack` (version kp15.0.0)
- [x] All 15 Knowledge Population tracks complete
- [x] Next category: Feature Implementation — UDRE citizen-facing query interface

## Volume I Constitutional Evolution
- [x] Emergency continuity: Reconcile the local canonical handover commit references with the selected GitHub repository and correct the accessible resume path.
- [x] Emergency continuity: Update the next-account handover with the latest verified commit, database status, workspace state, and remaining ordered work.
- [x] Chapter 1: Implement the feature-flagged Human Navigation Contract with disclosure and operational telemetry.
- [x] Chapter 2: Implement global navigation utility, CKM-trail suppression, progressive voice navigation, and mobile edge-swipe navigation.
- [x] Chapter 3: Implement the additive Human Intent vocabulary, schema, tRPC router, and accessible explorer without replacing canonical records.
- [x] Chapter 3: Apply the additive Human Intent migration to the approved `haki-navigator-application` database environment.
- [x] Chapter 3: Verify the deployed seed contains 24 intents and 168 configured intent-to-target mappings.
- [x] Chapter 3: Add database-backed integration tests for Human Intent list, detail, and resolve procedures, including configured-gap and non-fabrication behavior, with an explicit canonical-database execution gate.
- [x] Chapter 3: Update implementation evidence and run focused deterministic regression validation; direct database-router execution remains securely environment-gated.
- [x] Chapter 4: Implement inclusive user-archetype needs, capabilities, and accessibility mappings as an additive canonical layer.
- [x] Chapter 4: Add a governed `user_archetypes` canonical table and additive migration with all 30 mandated, active archetypes.
- [x] Chapter 4: Store needs, capabilities, constraints, preferred interactions, supported journeys, trust considerations, and accessibility profiles for every archetype.
- [x] Chapter 4: Expose validated public archetype list and detail procedures without collecting or inferring personal identity.
- [x] Chapter 4: Add an accessible public archetype directory linked from the existing accessibility surface.
- [x] Chapter 4: Add deterministic catalog tests and a securely gated canonical-database integration suite.
- [x] Deferred without implementation: apply and verify the Chapter 4 schema migration. This remains outside the approved scope and requires separate managed-migration authorization.
- [x] Deferred without implementation: restore and verify the Supabase runtime connection before replacing the in-memory archetype catalogue. This remains an external environment decision and requires separate approval.
- [x] Deferred without implementation: recover the accessibility-barrier report capture contract before wiring “File Barrier Report.” The required source fields remain unverified and this work requires separate approval.
- [x] Deferred without implementation: Chapters 5–10 Volume I requirements. These remain outside the completed authorization scope and require separately selected feature approvals.

## Scoped Workspace–News Navigation Feedback — Active Session
- [x] Preserve the approved scope: enhance only `/workspace` and `/news` navigation feedback; do not implement Saved Searches or Ask HAKI.
- [x] Add reduced-motion-aware transition feedback and route-appropriate loading skeletons for workspace and news.
- [x] Add and run focused regression tests plus visual route verification for the navigation feedback.
- [x] Update the handover, validate the scoped enhancement, and checkpoint the delivery.

## Saved Searches, News Ask HAKI, and Civic-Poll Type-Check Restoration — Active Session
- [x] Verify the existing Saved Searches, Ask HAKI, and canonical civic-poll contracts before implementation.
- [x] Add an authenticated Saved Searches experience accessible from the workspace without removing existing navigation.
- [x] Add a context-appropriate Ask HAKI entry to the news page using existing assistant capabilities.
- [x] Restore the missing civic-poll schema exports required by `server/seeds/polls.ts` without changing managed database state.
- [x] Add and run focused regression coverage; verify the full TypeScript check is clean.
- [x] Update handover evidence, validate the scoped package, and checkpoint delivery.

## Ask HAKI History and Saved Searches Controls — Active Session
- [x] Verify existing Ask HAKI, Saved Searches, and toast-notification contracts before implementation.
- [x] Add device-local, reviewable Ask HAKI conversation history to the news-page assistant.
- [x] Add accessible filtering and sorting controls for saved resources on `/saved`.
- [x] Add immediate toast feedback for saved-resource creation and removal actions.
- [x] Add and run focused regression tests plus visual route validation.
- [x] Update handover evidence, validate the enhancement, and checkpoint delivery.

## Home Navigation Redesign — Active Session
- [x] Inspect the existing home navigation, routes, and desktop/mobile layout before redesign.
- [x] Implement an improved responsive home navigation hierarchy without removing existing destinations.
- [x] Add and run focused navigation regression tests plus desktop/mobile visual validation.
- [x] Update handover evidence, validate the redesign, and checkpoint delivery.

## Two-Level Home Navigation Restoration — Active Session
- [x] Audit the concise primary menu, broader full-menu surface, and mobile navigation for lost or hidden destinations.
- [x] Restore the broader full navigation menu alongside the concise home primary navigation.
- [x] Add and run focused regression tests plus desktop/mobile verification for both navigation levels.
- [x] Update handover evidence, validate the correction, and checkpoint delivery.

## Explore HAKI Navigation Enhancement and Browse Restoration — Active Session
- [x] Audit existing Explore HAKI menus, header search, Browse taxonomy, and breadcrumb implementations before changing behavior.
- [x] Add accessible quick-link menus, hover/focus feedback, sticky ribbon behavior, and a direct header search control.
- [x] Restore the existing Browse All Categories taxonomy and breadcrumb flow without duplicating its data contract.
- [x] Add and run focused regression tests plus desktop/mobile visual validation for the enhanced navigation.
- [x] Update handover evidence, validate the enhancement, and checkpoint delivery.

## Browse Callout Removal and Original-Behavior Investigation — Active Session
- [x] Remove only the unrequested All Categories explorer callout and its direct handoff from the Browse drawer.
- [x] Perform a read-only investigation of the existing Browse, category, breadcrumb, and route behavior.
- [x] Document verified findings and request explicit approval before any restoration or replacement work. Superseded by the subsequently approved governed restoration.

## Universal Browse Forensic Audit — Active Session
- [x] Establish the read-only evidence baseline and preservation constraints for Universal Browse.
- [x] Inventory repository navigation, taxonomy, routes, search, breadcrumbs, desktop, and mobile implementations.
- [x] Inspect managed database metadata, schema, migrations, seeds, APIs, and queries for canonical taxonomy evidence.
- [x] Trace historical implementations and identify evidence-backed causes of Browse loss or disconnection.
- [x] Produce the navigation forensic map, verified hierarchy, route audit, root-cause report, and missing-item ledger.
- [x] Deliver the forensic report and obtain explicit approval before any restoration or persistence change. Superseded by the subsequently approved governed restoration.

## Universal Browse Governed Restoration — Active Session
- [x] Convert forensic evidence into a bounded restoration blueprint with non-fabrication acceptance gates.
- [x] Establish a managed-data-first runtime hierarchy contract with safe fallback behavior.
- [x] Restore verified desktop and mobile Browse exploration without inventing destinations.
- [x] Add taxonomy deep links, hierarchy context, and taxonomy-derived breadcrumbs.
- [x] Resolve only verified mappings to existing journey, knowledge, service, directory, and organization destinations.
- [x] Prepare any required managed-data or migration change as a separately approval-gated package.
- [x] Preserve and reconnect approved Business Directory and organization-profile integrations.
- [x] Add comprehensive hierarchy, route, API, desktop, mobile, and destination regression tests. Verified with 10 focused hierarchy and directory-preservation checks.
- [x] Validate end-to-end Browse behavior and document remaining external or governance constraints. Desktop and mobile previews, type check, production build, and fallback disclosure verified; managed taxonomy state remains external.
- [x] Update handover records, checkpoint each completed restoration layer, and report verified readiness. Recorded in HANDOVER.md and checkpoint d13dec1a.

## Runtime Test-Mode Reliability — Active Session
- [x] Complete the deterministic test-fixture path after repairing the non-PostgreSQL database-driver selection. The driver boundary now selects PGlite immediately; a managed-data fixture is intentionally not fabricated because it requires separately approved canonical seed governance.
- [x] Re-run the previously failing platform, civic-pulse, and notification tests without masking unsupported functionality. The original 17 data-dependent failures remain disclosed, while the PEL platform-verification suite passes with its stated integration timeout.
- [x] Run the complete test suite, type check, and production build; document any remaining external dependency constraints. Full suite: 350 passed, 17 failed; `pnpm check` and `pnpm build` pass. Managed PostgreSQL seed state remains an external dependency.

## Canonical Runtime Connection, Test Fixture, and Database Status UX — Authorized Session
- [x] Inspect the current connection contract, test bootstrap, and runtime status surfaces without exposing credentials.
- [x] Configure the approved canonical Supabase PostgreSQL runtime connection through managed secrets and validate the connection boundary.
- [x] Establish a deterministic, test-only fixture contract from verified canonical data requirements without modifying production data. Vitest now uses PGlite and a local Community Pulse fixture only.
- [x] Improve client-visible error and status messaging for incompatible or unavailable runtime database connections.
- [x] Add focused regression coverage, run the full suite/type check/production build, and document any remaining external constraints. Focused runtime/civic/notification/Ask HAKI tests pass; full suite is 364 passed and 4 separately scoped failures.
- [x] Present the separately deferred Volume I feature choices for the user to select; do not implement a deferred feature until separately scoped.
- [x] Update HANDOVER.md, checkpoint the validated delivery, and report the result with rollback guidance.

## Option E — Organization Intelligence and Navigation Contract Repair — Authorized Session
- [x] Trace the four deferred navigation-registry and organization-intelligence regression failures against their intended contracts.
- [x] Repair the approved navigation entry, organization announcement analytics, and verified contact-reference response contracts without changing schemas, migrations, RLS, or managed data.
- [x] Add or update focused regression coverage for the repaired contracts.
- [x] Run the focused suites, complete Vitest suite, type check, and production build; document validation results. All 370 tests pass.
- [x] Update HANDOVER.md, checkpoint the approved Option E delivery, and report rollback guidance.
- [x] Expose the process-local durability of organization announcement analytics so recorded metrics are not mistaken for durable historical data.

## Durable Organization Analytics and Accessibility Barrier Reporting — Authorized Session
- [x] Inspect the existing analytics-event, accessibility-report, migration, and UI contracts; document the minimal additive data model.
- [x] Add and apply a forward-only migration for durable organization-announcement events without modifying existing schema objects or data.
- [x] Replace process-local organization analytics tracking with durable, scoped event persistence and truthful storage metadata.
- [x] Recover the accessibility barrier-report flow with validated source fields, accessible form states, and appropriate authorization.
- [x] Add focused regression coverage and validate migration, durable flows, full tests, type check, production build, and responsive UI. All 373 tests pass.
- [x] Update HANDOVER.md, checkpoint the completed approved scope, and report rollback guidance.

## Accessibility Review Queue and Organization Analytics Dashboard — Authorized Session
- [x] Inspect existing admin routing, authorization, accessibility report procedures, and organization analytics contracts.
- [x] Build an admin-only accessibility barrier-report review queue with status filtering, actionable report context, and safe status updates.
- [x] Build an organization analytics dashboard that presents durable event totals, rates, trends, and storage provenance without fabricating insights.
- [x] Add focused authorization, queue, analytics, and responsive UI regression coverage.
- [x] Run full validation, update HANDOVER.md, checkpoint the approved delivery, and report rollback guidance. All 375 tests pass.

## Passport Remediation & Verification — Pending Items
- [x] Implement additive passport journey seed contract (`passport-application-ke`) with verified node sequence and idempotent upsert logic in `server/seeds/journeys.ts`
- [x] Add focused Vitest regression test suite for passport intent resolution, template retrieval, and node-sequence integrity
- [x] Implement React JourneyIntentSearch component mounted in Home hero for instant intent resolution
- [x] Enhance resolveIntent API procedure to return ranked percentage confidence scores
- [x] Add canonical `business-registration-ke` journey template and verification nodes in `server/seeds/journeys.ts`
- [x] Expand regression test suite to validate business registration and ranked confidence matching
- [x] Add bookmark toggle buttons to resolved journey matches in JourneyIntentSearch
- [x] Wire browser speech recognition microphone input in Home hero input for spoken situation queries
- [x] Implement downloadable formatted action plan export button in JourneyView header
- [x] Implement calendar export feature (.ics file download for scheduled appointment steps)
- [x] Add WhatsApp share button to journey view for easy mobile summary dispatch
- [x] Implement local storage caching for document checklists to support offline physical office visits
- [x] Add Swahili localization toggle to interface for switching journey action plan language
- [x] Add visual offline status indicator to document checklist page for clear cache state awareness
- [x] Implement application-wide English and Swahili localization layer for journey titles and step action plans
- [x] Integrate bilingual Web Speech API text-to-speech for reading journey steps aloud in English or Swahili
- [x] Add print and download-optimized CSS stylesheet for physical office visit action plans
- [x] Implement one-tap direct call button for verified legal aid hotlines alongside document checklists
- [x] Add speech playback controls (pause, resume, speed adjustment) and active text highlighting
- [x] Include automatic QR code rendering on print-optimized action plans
- [x] Add verified legal-aid hotline information modals with operating hours and supported services
- [x] Implement truthful star ratings for completed institutional steps
- [x] Provide direct calendar-add options alongside .ics calendar file export
- [x] Audit application-wide English and Swahili language state across navigation, journey plans, notice boards, and accessibility hub
- [x] Integrate on-demand translation caching for dynamic notices and legal documents in English and Swahili
- [x] Persist user language preference across visits using localStorage and session storage
- [x] Update search indexing logic to support bilingual keywords for accurate intent matching in both languages
- [x] Implement bilingual citizen-friendly legal glossary tooltips for complex administrative terms in English and Swahili
- [x] Extend local storage caching to include bilingual translation dictionaries for seamless offline language switching
- [x] Enhance bilingual search bar with auto-suggest dropdown displaying matching keywords and popular journey intents
- [x] Implement personal glossary-term bookmarking to save administrative definitions to user reference lists
- [x] Integrate bilingual speech recognition microphone button into the auto-suggest search bar for spoken English and Swahili queries
- [x] Implement slide-out panel for reviewing and managing bookmarked glossary terms with instant filtering and search
- [x] Add accessible active-listening pulse animation to the voice search microphone button
- [x] Implement interactive flashcard quiz mode for bookmarked glossary terms to test knowledge of saved legal definitions
- [x] Enhance voice search to recognize voice commands for direct navigation to key sections like the document checklist
- [x] Conduct read-only forensic audit comparing passport journey implementation against reference UI and architectural brief
- [x] Implement in-journey passport variant switcher for New Applications, Renewals, and Replacements
- [x] Add step-level intelligence cards providing specific instructions for obtaining missing documents and alternative paths
- [x] Embed interactive office maps into physical appointment steps for navigating to verified government service centers
- [x] Add "Get Directions" button to embedded maps opening default map applications
- [x] Implement visual progress bar for journey variant switcher to track completion
- [x] Add "Print Checklist" button to missing-document intelligence cards for offline use
- [x] Make progress bar segments clickable for navigating back to completed journey steps
- [x] Enhance printable checklist with interactive checkboxes and QR code return link
- [x] Display verified travel times and public transit options next to map Get Directions
- [x] Refine birth-certificate journey into an optimized 4-stage structure with reduced card density
- [x] Optimize National ID and Marriage Certificate step structures and remove redundant map placements
- [x] Add offline caching and bilingual tooltips to civil-registration steps
- [x] Implement county-specific civil registration office finder widget
- [x] Add global English/Swahili toggle switch for bilingual journey tooltips
- [x] Restrict office maps to a single collapsible section on physical journey steps and eliminate repeated map clutter
- [x] Transform journey steps into distinct stage-tailored interactive widgets (eligibility checklist, document verification, eCitizen portal launch, appointment scheduler, physical office locator, fee calculator, tracking status) instead of uniform cards
- [x] Audit birth certificate and passport journeys for source/location integrity and refine National ID and Marriage Certificate stages
- [x] Implement strict verification badge system for fees, timelines, and office contacts across supported civil services
- [x] Implement verified 10-stage passport guided pathway with variant branches, fee discrepancy warnings, document categorization, and official office locations
- [x] Implement SMS appointment reminder backend router with consent handling and timing logic
- [x] Build county-specific regional office finder widget with bilingual support and verified office data
- [x] Implement dedicated variant slugs for lost and replacement passports to enable direct deep-linking
- [x] Integrate automated fee synchronization feature with provenance, conflict detection, and safe stale fallback
- [x] Review and complete Business Directory phases 1-3 (gateway, search/explore filters, and organization workspace)
- [x] Repair dead pages, wire sorting/filtering controls, and fix unclickable links (e.g., /ask-haki route redirect and workspace document tab identifier)
- [x] Implement Phase 4 Organization Knowledge Cards and autonomous organization intelligence profiles (Safaricom, KCB, Muthokonjo with distinct tailored info from top to bottom while sharing core shell structure)
- [x] Remove top cover image banner from organization profile page per instruction
- [x] Fix profile routing and sample lookup in business router so Safaricom, KCB, and other directory entities display unique names, logos, and tailored info instead of falling back to Muthokonjo
- [x] Build Phase 5 consolidated sector analytics dashboard across all industries at /directory/analytics
- [x] Implement dynamic service offerings in AdaptiveProductsServicesCatalogue.tsx to decouple catalogues from manufacturing fallbacks and display industry-specific financial services for commercial banks
- [x] Implement dynamic bank branch and ATM network mapping in OrganizationLocationsNetwork.tsx for commercial banks and telecom operators
- [x] Normalize memory fallbacks by sector to protect against cross-sector manufacturing data leakage
- [x] Implement Phase 5 Organization Intelligence, Human Navigation Intelligence, and Economic Intelligence foundation (additive tables, migration, semantic metric layer, provenance, and backend tRPC procedures with 100% test pass rate)
- [x] Connect "View All Analytics & Reports" button and profile-icon dropdown menu as entry points to the Phase 5 Intelligence Dashboard (`/phase5/intelligence`)
- [x] Build the Phase 5 semantic metrics and provenance dashboard UI with interactive tabs, evidence registry, and ecosystem summary cards
- [x] Implement date-range filtering (7d, 30d, 90d, 12m) and industry scoping on the Phase 5 dashboard
- [x] Implement CSV report export and print-to-PDF export on the Phase 5 dashboard
- [x] Integrate Recharts area chart with provenance-rich hover tooltips displaying metric definitions, intent volume, and confidence scores
- [x] Implement custom calendar date range picker and industry filters on the Phase 5 dashboard
- [x] Implement Excel (.xlsx) report workbook export alongside CSV and PDF formats
- [x] Implement metric comparison overlay feature with secondary industry benchmarks and provenance-aware hover tooltips
- [x] Expand chart comparison overlay to support up to three different industries simultaneously
- [x] Enhance PDF report export to include formatted layout and visual charts for executive printing
- [x] Implement saved dashboard filter configurations and date range presets for quick access
- [x] Implement preset management panel with default preset selection, renaming, and deletion
- [x] Build sortable and paginated raw metrics comparison data table below comparison charts
- [x] Implement "Share View" feature generating copyable links encoding active filters, date ranges, and comparison setups
- [x] Embed an interactive, clickable county map in the analytics dashboard to allow users to drill down into regional economic activity
- [x] Add an AI-powered summary section above the raw metrics data table to automatically highlight key trends and anomalies in the selected industries
- [x] Integrate GeoJSON vector boundary support with metric hover tooltips for county economic activity
- [x] Enhance AI summary section with natural-language question input for interactive trend and anomaly querying
- [x] Integrate GeoJSON vector boundary support with metric hover tooltips for county economic activity
- [x] Enhance AI summary section with natural-language question input for interactive trend and anomaly querying
- [x] Capture the canonical `/directory/kcb-bank-kenya` Phase 4 profile at 2048×1152 and document screenshot-visible gaps against the approved Co-operative Bank reference
- [x] Isolate presentation-only Phase 4 markup and styles from protected data contracts, canonical routes, handlers, and Section 5 identity isolation
- [x] Replace the Phase 4 visual composition in the canonical profile route with the approved full-screen reference structure
- [x] Iteratively recapture the live profile at 2048×1152 and correct only demonstrated structure, spacing, card hierarchy, panel placement, tab treatment, and visual-density gaps
- [x] Validate all organization-scoped actions, loading/error states, Phase 3 entry flow, Phase 5 analytics entry, routing, and regression tests before accepting the visual rebuild
- [x] Reread the Phase 4 full-screen specification and establish measurable 2048×1152 visual acceptance criteria for the KCB reference implementation
- [x] Document current KCB screenshot gaps against the Co-operative Bank reference and refine card geometry, typography, spacing, action rows, tabs, and right-hand rail
- [x] Iteratively recapture the canonical KCB profile at 2048×1152 until the desktop composition materially matches the approved visual contract
- [x] Verify preserved organization-scoped functionality and accessibility without applying the layout to additional organizations
- [x] After KCB visual acceptance, populate only source-verified KCB communications/media and then apply the accepted visual pattern to Safaricom and Muthokonjo
- [x] Keep the organization logo and profile metadata database-backed, with horizontal desktop identity alignment and accommodative mobile stacking
- [x] Reduce and restyle the communication rail to reference proportion, centre the company-coloured heading, retain badges, and support organization-provided event or advert embeds without AI labels
- [x] Replace generic customer-interaction panels with company-first financial-institution panels for products, access points, requirements, active communications, events, and trust/support
- [x] Remove repeated and HAKI-generic labels from the Phase 4 profile surface while preserving organization-scoped handlers and truthful unavailable states
- [x] Capture desktop and mobile evidence, verify interactions and isolation, and obtain KCB visual acceptance before source-verified media population or multi-organization rollout
- [x] Inventory official KCB, Safaricom, and Muthokonjo profile, logo, communications, products, access, and support sources before writing organization data
- [x] Persist only verified KCB announcement and communication metadata for the approved company-first profile
- [x] Populate independent Safaricom and Muthokonjo organization data where authoritative sources are available; retain truthful unavailable states otherwise
- [x] Verify KCB, Safaricom, and Muthokonjo desktop/mobile profiles, independent identity/logo/data isolation, media behavior, and preserved handlers
- [x] Adopt the attached frozen database-first coding rule as the governing requirement for future HAKI implementation work
- [x] Audit the current Phase 4 profile frontend, router, schema, source records, and fallback behavior for database-information hardcoding and duplicate data sources
- [x] Produce a field-level canonical source map for KCB, Safaricom, and Muthokinju profile identity, products, access, contacts, announcements, counts, and trust states
- [x] Identify hardcode, fallback, migration, and source-provenance violations and present an approval-gated remediation plan before further implementation
- [x] Inspect and reconcile the Phase 4 canonical schema, migrations, runtime tables, and existing organization catalogue records before changes
- [x] Add the minimum normalized organization catalogue and provenance contracts required for products, locations, documents, media, FAQs, and support data
- [x] Migrate source-verified KCB, Safaricom, and Muthokinju catalogue data into canonical records without duplicating organization identities
- [x] Remove runtime `SAMPLE_BUSINESSES` and component-level organization-information fallbacks from production code paths
- [x] Replace static Phase 4 catalogue rendering with typed database queries and truthful loading, empty, unavailable, and error states
- [x] Add and run database-first mutation, fallback-removal, and cross-organization isolation regression tests
- [x] Perform a read-only project-wide audit of database-first and zero-hardcoded-information compliance across frontend, backend, data flows, and configuration
- [x] Map canonical Supabase sources and end-to-end data paths for major HAKI entities, counts, badges, and profile features
- [x] Identify active hardcoded information, duplicate sources of truth, and prohibited silent data fallbacks with file-level evidence
- [x] Verify persistent future-session enforcement mechanisms for the database-first coding gate and report their actual scope
- [x] Deliver the requested forensic verification report without changing application code, schema, migrations, data, or runtime configuration
- [x] Verify the strongest supported persistent project-level instruction mechanism for the frozen database-first rule
- [x] Report the current rule location, proposed persistent location, project-wide scope, and future-task behavior before establishing the rule
- [x] Establish and verify the approved persistent database-first development rule without beginning P0 or P1 remediation
- [x] Stop after frozen-rule confirmation pending separately approved remediation work
- [x] Create root AGENTS.md as the mandatory repository-level Database-First / Zero-Hardcoded-Information development instruction
- [x] Verify AGENTS.md scope, required future-task gate, preserved frozen reference, and absence of P0/P1 or application changes
- [x] Produce a read-only P0 impact/remediation plan for polls, notices, CKM, journeys, and business-directory search
- [x] Map every P0 affected file, canonical Supabase source, dependency chain, risk, proposed change, validation test, rollout, and rollback requirement
- [x] Deliver the P0 plan for review without modifying application code, data, schema, migrations, Supabase, or runtime configuration
- [x] Apply and verify the approved additive civic-poll schema migration without adding fabricated poll records
- [x] Create a canonical verified-source intake contract for future civic-poll records
- [x] Replace trusted-notice production fallbacks with canonical database-only results and truthful unavailable states
- [x] Replace CKM production seed fallbacks with canonical database-only results and truthful empty/not-found/unavailable states
- [x] Replace journey production seed fallbacks with canonical database-only results while preserving supported variant routes
- [x] Remove Business Directory static organization catalogues, named defaults, and fabricated result-field fallbacks
- [x] Replace civic-poll seed and process-memory behavior with managed-database queries, responses, receipts, aggregates, and truthful UI states
- [x] Add and run P0 database-first fallback-removal and canonical-data-flow regression coverage
- [x] Check repository gate and inspect current header layout, route registry, and language toggles
- [x] Implement primary top navigation with Home, Public Participation, Notices, Business Directory, and Opportunities
- [x] Add English/Swahili language toggle between logo and search control in the top navigation header
- [x] Add navigation and language persistence regression tests and verify responsive layout rendering

## Unified Global Header Correction — Current Session
- [x] Restore one unified top navigation bar with Logo, Home, Public Participation, Notices, Business Directory, Opportunities, language toggle, Search, Account, and Browse controls
- [x] Restore Browse as an independent drawer/panel containing the remaining entities without hiding or replacing primary navigation
- [x] Add regression coverage proving primary links remain visible when Browse opens and after entity navigation
- [x] Visually validate desktop and mobile header behavior and save the corrected checkpoint

## Targeted UI Rollback to 9:12 AM P1 Baseline — Current Session
- [x] Identify the exact git commit hash / checkpoint corresponding to the 9:12 AM P1 baseline ("P1 database-first remediation")
- [x] Restore only AppLayout.tsx and related navigation components to the 9:12 AM baseline version using git checkout
- [x] Verify that all backend routers, schema files, database migrations, and test files remain 100% intact and passing
- [x] Save checkpoint for the targeted UI rollback and report status

## Header Primary Links Additive Update — Current Session
- [x] Add Home, Public Participation, Notices, Business Directory, and Opportunities inside the existing top header bar
- [x] Align the existing English / Swahili language toggle without changing its behavior
- [x] Verify Browse drawer logic, non-header files, backend routes, pages, and database models remain unchanged
- [x] Validate the header-only update and save a checkpoint

## Restore Browse Drawer Isolation — Current Session
- [x] Audit Browse trigger, drawer state, and primary-header rendering
- [x] Restore Browse as an independent drawer without changing primary links
- [x] Add or update regression coverage for Browse isolation and verify non-navigation scope
- [x] Save the Browse restoration checkpoint

## Restore Original Browse Surface (from Image/Source) — Current Session
- [x] Inspect existing TaxonomyNav and AppLayout Browse sheet content against the reference layout
- [x] Restore search, recently used pills, complete category tree, nested entities, and emergency section inside the Browse drawer
- [x] Verify TypeScript and focused tests pass successfully without modifying backend routes or database models
- [x] Save checkpoint and report success

## Restore Database-Backed TaxonomyNav to 9:12 AM Baseline — Current Session
- [x] Inspect TaxonomyNav, taxonomy router, schema, and historical 9:12 AM component source
- [x] Restore only the clean database-backed Browse drawer structure without hardcoded navigation data
- [x] Verify hierarchy, breadcrumb/tree routes, TypeScript, and focused tests
- [x] Save the restored baseline checkpoint

## Fix Taxonomy Pins Response Error — Current Session
- [x] Trace the `taxonomy.getPins` query and tRPC response transformation failure
- [x] Apply the smallest database-first contract-compatible fix without changing Browse structure
- [x] Add focused regression coverage and validate the runtime path
- [x] Save the fix checkpoint

## Remove Distorting Browse Wrapper Content — Current Session
- [x] Remove only the extra AppLayout “More HAKI destinations”, emergency, and account/sign-in footer block
- [x] Preserve the database-backed TaxonomyNav drawer and all Browse/search/tree/recents behavior
- [x] Validate the clean drawer composition and save a checkpoint

## Restore Browse Full List Scrolling — Current Session
- [x] Restore a full-height scroll boundary around the complete TaxonomyNav list
- [x] Preserve the clean single-surface drawer without duplicate footer content
- [x] Validate full list rendering, scroll behavior, and unchanged navigation contracts
- [x] Save the scroll restoration checkpoint

## Browse Drawer Interaction Enhancements — Current Session
- [x] Add a sticky search bar at the top of the Browse drawer
- [x] Add clear hover and active indicators to navigation items
- [x] Add smooth hierarchical expand/collapse animations
- [x] Validate filtering, states, animation, scrolling, and preserve database/route contracts
- [x] Save the enhancement checkpoint

## Restore Upper Browse Navigation Menu — Current Session
- [x] Inspect existing NAV_CONFIG and the current Browse drawer composition
- [x] Add the upper destination menu above the unchanged TaxonomyNav lower section
- [x] Validate all upper links and preserve lower search/tree/recents behavior
- [x] Save the two-layer Browse restoration checkpoint
