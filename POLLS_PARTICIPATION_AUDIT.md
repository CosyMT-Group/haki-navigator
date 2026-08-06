# HAKI Navigator: Polls & Public Participation Architecture Audit

## Executive Summary
This document provides a comprehensive architectural audit of the HAKI Navigator platform, focusing on Polls, Surveys, Public Participation, Notices, and the Civic Intelligence & Participation Engine (CIPE). The audit identifies existing capabilities, dormant functionalities, and gaps to ensure an additive-only enhancement strategy.

## 1. Database Schema Audit (PostgreSQL & Drizzle)

### 1.1 Trusted Notice Board
- **Tables:** `notice_sources`, `notices`, `notice_versions`, `notice_tags`, `notice_reads`, `notice_saves`, `notice_review_events`, `notice_subscriptions`.
- **Status:** Fully implemented in schema. Support for verified sources, versioning, audit logs, and user interactions (read/save/subscribe).
- **Gaps:** Currently operates independently of CIPE and Polls.

### 1.2 Community Pulse & Participation
- **Tables:** `consultations`, `consultation_audit_events`, `offline_response_records`, `consultation_questions`, `participation_responses`, `response_answers`, `response_receipts`, `moderation_reports`, `aggregate_publications`.
- **Status:** Comprehensive schema for official and community-led consultations. Supports structured questions, identity verification, receipts, and aggregation.

### 1.3 CIPE: Civic Intelligence & Participation Engine
- **Tables:** `cipe_discussions`, `cipe_memoranda`, `cipe_identity_verifications`, `cipe_analytics_daily`.
- **Status:** Robust support for discussions, formal memoranda submission, identity verification (OTP-based), and daily analytics.

### 1.4 Polls
- **Status:** **Missing from DB Schema.** Currently implemented as in-memory demo data in the `pollsRouter`.

## 2. API Layer Audit (tRPC Routers)

### 2.1 `cipeRouter` (`server/routers/cipe.ts`)
- **Capabilities:** `listConsultations`, `getConsultationBySlug`, `askHakiCipeAssistant`, `getDiscussions`, `postDiscussionItem`, `requestIdentityOtp`, `verifyIdentityOtp`, `submitMemorandum`, `listMemoranda`, `getCivicAnalytics`, `getDecisionIntelligence`, `createInstitutionalConsultation`.
- **Status:** Highly mature. Includes rich seeded data (Finance Bill, Nairobi Mobility, etc.) and deep AI integration.

### 2.2 `pollsRouter` (`server/routers/polls.ts`)
- **Capabilities:** `listPolls`, `getPollBySlug`, `submitResponse`, `getPollAnalytics`, `askPollHaki`, `generateDecisionBriefing`.
- **Status:** Feature-rich but entirely in-memory/seed-based. No DB persistence for votes or poll definitions.

### 2.3 `noticesRouter` (`server/routers/notices.ts`)
- **Capabilities:** Home notices, unread counts, search/filter, mark read, toggle save, source management, admin CRUD.
- **Status:** Production-ready for regulatory/gazette notices.

## 3. UI & Frontend Audit (React)

### 3.1 Core Components
- `IntelligentPollExperience.tsx`: Complete 5-step workflow for polls.
- `CipeHub.tsx`: Landing page for consultations and polls.
- `CipeConsultationDetail.tsx`: 6-stage experience (Knowledge, Laws, Ask HAKI, Discussions, Memoranda, Participation).
- `HomeNoticePanel.tsx`: Dashboard widget for notices.

### 3.2 Navigation
- `/cipe`: Integrated in `AppLayout` as "Participation".
- `/notices`: Integrated in `AppLayout`.
- `/polls`: Routes exist but are primarily accessed via CIPE or direct links.

## 4. Capability Classification

| Capability | Status | Classification |
| :--- | :--- | :--- |
| **Gazette/Regulatory Notices** | Fully Implemented | Existing but needs cross-linkage |
| **Official Consultations** | Fully Implemented | Existing & Populated |
| **CIPE Discussions** | Fully Implemented | Existing & Linked |
| **Memoranda Submission** | Fully Implemented | Existing & Linked |
| **Identity Verification** | Fully Implemented | Existing & Linked |
| **Opinion Polls** | Partially Implemented | Existing but not populated in DB |
| **Civic Analytics** | Partially Implemented | Existing in UI/API (mostly synthetic) |
| **Ask HAKI Integration** | Fully Implemented | Existing in CIPE/Polls |
| **Notice-Poll Integration** | Missing | To be implemented (Additive) |

## 5. Dependency Map
- **CIPE** depends on `consultations`, `cipe_identity_verifications`, and `participation_responses`.
- **Polls** (frontend) depends on `cipeRouter` for verification and `pollsRouter` for logic.
- **Notices** depends on `notice_sources` and `notices`.
- **Ask HAKI** depends on `invokeLLM` and consultation/poll context.

---
*Audit conducted by Manus AI on Aug 06, 2026.*
