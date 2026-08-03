# Phase 2: Cross-Platform Refactoring Plan (HNDS-07)

## Overview
This document defines the implementation roadmap for the Cross-Platform Experience Architecture (HNDS-07) refactoring across HAKI Navigator.

---

## 1. Architectural Strategy

### Step 1: Centralized User Platform Context (`UserPlatformContext.tsx`)
Create a persistent React Context + Local Storage synchronizer that manages:
- **Active Journey**: `activeJourneyId`, `activeJourneyCode`, `activeJourneyTitle`, `currentStepIndex`, `progressPercentage`
- **Active Intent**: `activeIntentSlug`, `activeIntentCategory`
- **Recent Organizations**: Array of recently viewed CKM organizations
- **Search History**: Array of recent search queries
- **Saved Bookmarks**: Saved knowledge items, laws, and workflows
- **Notifications**: Unread notice counter & list
- **AI Context**: Conversation history and context state
- **Accessibility & Preferences**: High contrast mode, reduced motion, text scale factor, language preference

### Step 2: Canonical Navigation Standardization (`NAV_CONFIG`)
Standardize `NAV_CONFIG` in `AppLayout.tsx` and shared navigation definitions to explicitly cover all 11 canonical platform destinations:
1. Home (`/`)
2. Universal Search (`/search`)
3. My Journeys (`/my-journeys`)
4. Organization Intelligence (`/knowledge/organisations`)
5. Services (`/navigate`)
6. Knowledge (`/knowledge`)
7. Emergency (`/emergency` & Emergency Modal)
8. Maps (`/location`)
9. Notifications (`/notices`)
10. AI Guidance (`/intents`)
11. Settings (`/profile`)

### Step 3: Desktop Workspace Docking (`DesktopWorkspaceDock.tsx`)
For desktop viewports (lg/xl/2xl):
- Implement a collapsible right-hand workspace panel (`DesktopWorkspaceDock`) containing:
  - Active Journey Progress Widget (with 1-click "Resume Journey" action)
  - Quick AI Guidance Chatbox with full conversation continuity
  - Active County/Location Context Selector
  - Accessibility & High Contrast quick toggles

### Step 4: Mobile Native Interaction Enhancements
For mobile viewports (xs/sm/md):
- Guarantee 44px minimum touch target height across all tabs, buttons, and list items.
- Edge-swipe drawer gesture support.
- Sticky bottom navigation bar with canonical platform destinations.
- Mobile emergency fast-dial list with 1-tap dial triggers.

### Step 5: Keyboard Shortcuts & Universal Accessibility
Add platform-wide global hotkeys:
- `⌘K` or `Ctrl+K`: Open Universal Search
- `⌘J` or `Ctrl+J`: Open My Journeys
- `⌘E` or `Ctrl+E`: Trigger Emergency Modal
- `⌘/` or `Ctrl+/`: Toggle AI Guidance Dock
- `⌘H` or `Ctrl+H`: Go Home
- `⌘S` or `Ctrl+S`: Open Settings/Profile

### Step 6: Unified Reusable Card Components
Consolidate card variants across pages into single reusable components:
- `UnifiedJourneyCard.tsx`: Standardized card for active and template journeys.
- `UnifiedOrgCard.tsx`: Standardized card for organizations with trust score & operational status.
- `UnifiedServiceCard.tsx`: Standardized card for public services and workflows.
- `UnifiedKnowledgeCard.tsx`: Standardized card for legal articles, guides, and laws.

---

## 2. Migration Sequence
1. Create `/client/src/contexts/UserPlatformContext.tsx` and integrate it into `App.tsx`.
2. Refactor `AppLayout.tsx` to include canonical 11-destination navigation, keyboard shortcuts, mobile bottom bar, and `DesktopWorkspaceDock`.
3. Create unified component library files (`UnifiedJourneyCard`, `UnifiedOrgCard`, `UnifiedServiceCard`, `UnifiedKnowledgeCard`).
4. Update `Home.tsx`, `MyJourneys.tsx`, `KnowledgeBase.tsx`, `Navigate.tsx`, and `Profile.tsx` to leverage the new context and unified components.
5. Verify linting and compilation to ensure non-breaking integration.
