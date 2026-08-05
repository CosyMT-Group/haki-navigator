# Phase 1: Cross-Platform Architecture Audit (HNDS-07)

## Overview
This document presents the Phase 1 Cross-Platform Experience Architecture Audit for HAKI Navigator, identifying client inconsistencies, responsive layout gaps, information architecture divergence, and accessibility issues.

---

## 1. Inventory of Existing Frontend
- **Screens & Routes**:
  - Home (`/`)
  - Intent Explorer (`/intents`, `/intents/:slug`)
  - Universal Search (`/search`)
  - Navigate / Services (`/navigate`, `/orchestrate/:workflowSlug`, `/intake/:workflowSlug`)
  - Active Journey View (`/journey/:id`, `/resume/:code`)
  - My Journeys (`/my-journeys`, `/journeys`)
  - Knowledge Base (`/knowledge`, `/knowledge/identity`, `/knowledge/workflows/:slug`, `/knowledge/organisations/:slug`)
  - Organization Intelligence & Trust (`/trust/organisations/:slug`, `/trust/organisations/:slug/dashboard`)
  - Opportunities / Grants (`/opportunities`)
  - Notices & Updates (`/notices`, `/notices/:slug`)
  - Emergency Center (`/emergency`, Emergency Modal trigger)
  - Household & Profile (`/profile`, `/household`, `/accessibility`)
  - Admin & Governance dashboards (`/admin/*`)
- **Key Navigation Shells**:
  - `AppLayout.tsx`: Primary application shell containing header, global search trigger, desktop navbar, mobile drawer, and mobile bottom tab bar.
  - `DashboardLayout.tsx`: Specialized sidebar wrapper for admin/workspace views.
  - `NavigationUtilityBar.tsx`: Contextual location/county bar.

---

## 2. Cross-Platform Inconsistencies & Deficiencies Identified

### A. Navigation & Information Architecture Divergence
- **Inconsistency**: Desktop header nav only displays `Navigate`, `My Journeys`, `Knowledge`, and `Opportunities`, whereas Mobile Bottom Nav displays `Home`, `Navigate`, `Journeys`, `Opportunities`, and `Emergency`.
- **HNDS-07 Defect**: Violates Rule 3 (Canonical Information Architecture). Canonical navigation must include:
  1. Home (`/`)
  2. Universal Search (`/search`)
  3. My Journeys (`/my-journeys`)
  4. Organization Intelligence (`/knowledge/organisations` or `/trust/organisations`)
  5. Services (`/navigate` or `/knowledge/workflows`)
  6. Knowledge (`/knowledge`)
  7. Emergency (`/emergency`)
  8. Maps (`/location` or `/navigate` map view)
  9. Notifications (`/notices`)
  10. AI Guidance (`/intents` or `/orchestrate`)
  11. Settings (`/profile` / `/accessibility` / `/household`)

### B. Context Synchronization & Continuity Deficits
- **Inconsistency**: Active user context (active journey, current intent, search history, saved knowledge bookmarks, recent organizations, unread notices, AI conversation history, and accessibility settings) is fragmented across local component state.
- **HNDS-07 Defect**: Violates Rule 2 (Preserve User Context) & Rule 7 (Journey Continuity). When a user switches viewports, tabs, or devices, their active journey and active intent state are lost unless synchronized through a central `UserPlatformContext`.

### C. Desktop Workspace Architecture Deficits
- **Inconsistency**: On desktop viewports (1024px+), screens default to single-column layouts or basic grids without utilizing extra horizontal real estate for workspace docking, persistent AI guidance panel, or contextual intelligence drawers.
- **HNDS-07 Defect**: Violates Rule 8 (Responsive Workspace Architecture). Desktop viewports must expand the workspace into multi-column layouts with docking panels for AI assistance and active journey context.

### D. Component Duplication & Fragmentation
- **Inconsistency**: Multiple screens re-implement custom journey cards, organization status badges, emergency quick actions, and search input forms with inconsistent styling, padding, and ARIA roles.
- **HNDS-07 Defect**: Violates Rule 5 (Shared Design Language) & Rule 9 (Component Reuse).

### E. Accessibility & Native Interaction Deficits
- **Inconsistency**: Missing keyboard shortcuts for fast platform navigation (e.g., ⌘J for My Journeys, ⌘E for Emergency, ⌘/ for AI Assistant). Some mobile touch targets are under the 44px WCAG 2.2 AA minimum.
- **HNDS-07 Defect**: Violates Rule 4 (Native Interaction) & Rule 10 (Accessibility).

---

## 3. Summary of Refactoring Requirements
1. Establish a central `UserPlatformContext` to preserve context across all client viewports.
2. Unify `NAV_CONFIG` and navigation components across Desktop, Mobile Drawer, and Mobile Bottom Bar.
3. Build a reusable `DesktopWorkspaceDock` and `AIGuidancePanel` component.
4. Implement platform-wide keyboard shortcuts (`⌘K`, `⌘J`, `⌘E`, `⌘/`, `⌘H`, `⌘S`).
5. Standardize touch targets (>= 44px), ARIA landmarks, focus rings, and WCAG 2.2 AA accessibility controls.
