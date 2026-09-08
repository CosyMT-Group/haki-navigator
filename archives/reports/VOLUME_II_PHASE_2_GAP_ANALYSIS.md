# Volume II: Feature Implementation
## Phase 2: Trusted Notice Board - Gap Analysis

### 1. Overview
This document evaluates the current implementation of the Trusted Notice Board (Phase 2) against the specifications in `PHASES_5_TO_9_INSTRUCTIONS.md`.

### 2. Implementation Status

| Component | Status | Details |
| :--- | :--- | :--- |
| **Database Schema** | **Partial** | Tables `notice_sources`, `notices`, `notice_versions`, `notice_tags`, `notice_reads`, `notice_saves`, and `notice_review_events` exist. **Missing:** `notice_subscriptions`. |
| **tRPC Router** | **Near Complete** | `noticesRouter` implements most required procedures. **Missing:** Bulk `markAllRead` logic. |
| **Public Pages** | **Complete** | `/notices` (Inbox) and `/notices/:slug` (Detail) are implemented with structured panels. |
| **Admin Pages** | **Partial** | `/admin/notices` exists with list/publish/retract actions. **Missing:** Create/Edit form logic (currently stubbed). |
| **Home Integration** | **Complete** | `HomeNoticePanel` is integrated into `Home.tsx` with unread counts. |
| **Seed Data** | **Partial** | Basic sources and 2 example notices exist. **Missing:** Needs 3rd example and explicit "Example Layout Data" disclaimers. |

### 3. Detailed Gaps

#### Database (Drizzle/Supabase)
*   **Missing Table:** `notice_subscriptions` table for user notifications on new notices.
*   **Uniqueness Constraints:** `notice_reads` and `notice_saves` need explicit unique keys in Drizzle to prevent duplicate entries.

#### Backend (tRPC)
*   **Bulk Mark Read:** No procedure exists to mark all unread notices as read for a user.

#### Frontend (Admin)
*   **Create Notice:** The "Create Notice" button has no handler. Need a form/modal to submit new notices.
*   **Edit Notice:** The "Edit" button has no handler. Need a form to update existing notices.

#### Frontend (Public)
*   **Mark All Read:** The button in `NoticeInbox.tsx` is stubbed and does not trigger any action.

### 4. Remediation Plan

1.  **Schema Update:** Add `notice_subscriptions` to `schema.ts` and apply migration.
2.  **Router Expansion:** Implement `markAllRead` in `noticesRouter`.
3.  **Admin UI Build:** Create a reusable `NoticeForm` component and wire it to `AdminNotices.tsx` for creation and editing.
4.  **Seed Refresh:** Update `seedNotices` with a third example and mandatory disclaimers.
5.  **Polishing:** Wire the "Mark all read" button in the public inbox.

### 5. Compliance Check
*   [ ] AppLayout on every page: **PASS**
*   [ ] ContextualBackButton on detail pages: **PASS**
*   [ ] No fabricated content: **PASS** (Using example disclaimers)
*   [ ] Private by default: **PASS** (Read/Save state is user-scoped)
