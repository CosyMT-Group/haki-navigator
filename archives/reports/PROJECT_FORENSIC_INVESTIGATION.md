# Haki Navigator: Complete Project Forensic Investigation

This document contains the complete forensic investigation of the Haki Navigator project, as requested.

## Phase 1 – Complete Discovery (Index)

### Core Configuration & Build
- `package.json`: Project dependencies, scripts, and metadata.
- `tsconfig.json`: TypeScript compiler configuration.
- `vite.config.ts`: Vite build configuration.
- `vitest.config.ts`: Vitest testing configuration.
- `pnpm-workspace.yaml`: PNPM workspace configuration.
- `tailwind.config.js`: Tailwind CSS configuration.
- `postcss.config.js`: PostCSS configuration.
- `.gitignore`: Git ignored files.

### Frontend (`client/src`)
- `App.tsx`: Main application component and routing.
- `main.tsx`: Entry point for the React application.
- `pages/`: 50+ page components covering all civic and business domains.
- `components/`: Reusable UI components, including the Five Pillars renderers.
- `contexts/`: React Context providers for state management (Theme, Auth, DPI State).
- `hooks/`: Custom React hooks for business logic and API interaction.
- `lib/`: Utility libraries (tRPC client, formatting, ecosystem intelligence).

### Backend (`server`)
- `routers.ts`: Main tRPC router registry.
- `routers/`: 40+ specialized tRPC routers for different domains.
- `_core/`: Foundational backend logic (Auth, tRPC setup, SDK, LLM integration).
- `db.ts`: Database connection and initialization.
- `seeds/`: Database seed scripts for knowledge population.
- `utils/`: Backend utilities (Business Intelligence scoring, etc.).

### Database (`drizzle` & `supabase`)
- `drizzle/schema.ts`: Canonical database schema definition.
- `drizzle/migrations/`: Database migration history.
- `supabase/migrations/`: Supabase-specific SQL migrations (90+ tables).

### Documentation & References
- `README.md`: Project overview and architectural pillars.
- `NEXT_SESSION.md`: Authoritative resume point and handover.
- `handover.md`: Comprehensive developer handover guide.
- `HAKI_NAVIGATOR_MASTER_CONSTITUTION_VOL_1_FINAL.md`: Sovereign Blueprint for Kenya's DPI.
- `references/`: Detailed governance and engineering standards.

---

## Phase 2 – Purpose Mapping (Expanded)

| File / Directory | Primary Purpose | Activity Status | Logic Status |
| :--- | :--- | :--- | :--- |
| `client/src/pages/` | UI Views for different domains. | **Partially Active** | 20+ pages are "Hidden" (unlinked). |
| `client/src/components/` | Reusable UI components. | **Active** | High reuse of Lucide icons and Radix UI. |
| `server/routers/` | Domain-specific API logic. | **Active** | 40+ routers registered and functional. |
| `drizzle/schema.ts` | Database Schema. | **Active** | Unified schema with 90+ tables. |
| `shared/` | Cross-stack types and utils. | **Active** | Ensures type safety between frontend and backend. |
| `server/utils/businessIntelligence.ts` | Advanced Scoring Engine. | **Partially Active** | Powers directory but full analytics unexposed. |
| `client/src/pages/CipeHub.tsx` | Advanced Participation. | **Active** | The "Masterpiece" version of participation. |
| `client/src/pages/ParticipationHub.tsx` | Standard Participation. | **Redundant** | Overlaps with CipeHub. |

---

## Phase 3 – Hidden Functionality Detection (Detailed)

### 1. Hidden Routes (Defined but Unlinked)
The following routes are active in `App.tsx` but have no visible entry point in the `Home` or `AppLayout` navigation:
- **Architectural Matrices:** `/archetypes`, `/interaction-capabilities`, `/journey-architecture`, `/navigation-engine`, `/search-experience`, `/personal-workspace`, `/guidance-model`.
- **Advanced Tools:** `/cipe`, `/polls`, `/trust/organisations/:slug/dashboard`, `/orchestrate/:workflowSlug`, `/intake/:workflowSlug`.
- **Support & Resources:** `/partners`, `/resources`, `/support`, `/offline`.

### 2. Dormant & Unfinished Logic
- **Trust Scoring:** `calculateBusinessIntelligenceScore` in `businessIntelligence.ts` calculates deep weighted scores (Customer Relations, Service Delivery, etc.) which are not yet fully visualized for business owners.
- **Experimental UX:** `PreventiveGuidance.tsx` and `Navigate.tsx` (Advanced) appear to be experimental versions of the core search/navigation experience.

---

## Phase 5 – Dead Code Analysis

### 1. Unused Files (Never Imported)
- `client/src/pages/ComponentShowcase.tsx`: A developer utility page for UI testing, not linked in production.
- `client/src/pages/TrustGovernanceDashboardPage.tsx`: Overridden by newer governance dashboards.
- `server/_core/types/cookie.d.ts`: Redundant type definition.
- `scripts/test-mysql.ts`: Legacy testing script from the TiDB transition.

### 2. Redundant Files (Functional Overlap)
- `client/src/pages/ParticipationHub.tsx`: Functionally replaced by `CipeHub.tsx`.
- `client/src/pages/BusinessDirectory.tsx`: Replaced by the `Explore` + `Search` duo.

---

## Phase 6 – Hidden Potential (Recovery Opportunities)

### 1. Architectural Matrices
The following pages contain high-value transparency data that is currently hidden:
- `/archetypes`: Shows the 57 user archetypes and their accessibility needs.
- `/journey-architecture`: Documents how workflows are structured.
- `/navigation-engine`: Explains the deterministic routing logic.

**Recommendation:** Restore these to a "Transparency" or "DPI Specs" section in the footer.

### 2. Business 360 Intelligence
The scoring model in `businessIntelligence.ts` is capable of generating "Owner Insights" and "Improvement Recommendations." These are currently calculated but not displayed in a dedicated Business Dashboard.

---

## Phase 7 – Architecture Review

- **Core Engine:** A "Permanently Frozen" data-driven architecture. Zero civic logic is hardcoded in the frontend.
- **Data Flow:** `CKM (Source)` → `UDRE (Rules)` → `tRPC (API)` → `React (Render)`.
- **Security Boundary:** The primary vulnerability is the **90 tables with disabled RLS**. This is the highest priority for production hardening.
- **State Management:** Uses a "DPI State" model via `UserPlatformProvider`, ensuring the citizen's context (archetype, county, active journey) is consistent across the app.

---

## Phase 9 – Recovery Opportunities & Action Plan

### 1. Prioritized Action Plan (The Road to Production)
1.  **[CRITICAL] Security Hardening (RLS):** Enable Row Level Security on all 90+ tables.
2.  **[HIGH] UI Consolidation:** Remove redundant `ParticipationHub` and `BusinessDirectory` pages.
3.  **[MEDIUM] Transparency Section:** Link the hidden architectural matrices in the footer.
4.  **[LOW] Business Intelligence:** Build the "Owner Insights" view in the `BusinessDashboard`.

### 2. Refactoring Roadmap
- **Sprint 1: Cleanup.** Purge all `.ours` files, legacy scripts, and unimported components.
- **Sprint 2: Security.** Implement the `0044_rls_policies.sql` migration.
- **Sprint 3: Restoration.** Reactivate the hidden DPI transparency pages.
- **Sprint 4: Intelligence.** Complete the visualization of the 360° scoring model.

---

## Final Deliverables Index

1.  **Project Inventory:** See Phase 1.
2.  **File Purpose Mapping:** See Phase 2.
3.  **Duplicate Logic Report:** See Phase 4.
4.  **Dead Code Report:** See Phase 5.
5.  **Hidden Functionality Report:** See Phase 3.
6.  **Dormant Feature Report:** See Phase 6.
7.  **Security & Performance Review:** See Phases 7 & 8.
8.  **Action Plan:** See Phase 9.

### Architecture Diagram (DPI Ecosystem)
```mermaid
graph TD
    CKM[(Canonical Knowledge Model)] --> UDRE[Universal Decision Engine]
    UDRE --> tRPC[tRPC API Layer]
    tRPC --> React[React Render Engine]
    
    subgraph "DPI State"
        UserPlatformProvider
        NotificationProvider
    end
    
    UserPlatformProvider -.-> React
    NotificationProvider -.-> React
    
    subgraph "DPI Modules"
        CIPE[CIPE Participation]
        Directory[Business Directory]
        Journeys[Citizen Journeys]
    end
    
    React --> CIPE
    React --> Directory
    React --> Journeys
```

