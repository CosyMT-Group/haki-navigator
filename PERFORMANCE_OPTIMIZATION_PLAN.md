# Haki Navigator: Performance Optimization Plan & Bundle Analysis

## Executive Summary

This document provides a comprehensive Performance Optimization Plan and Bundle Analysis for the Haki Navigator platform. As a national-scale Digital Public Infrastructure (DPI) intended to serve millions of citizens across diverse devices and network conditions (including 3G/4G connections in remote areas), performance, low latency, and minimal resource consumption are critical. This plan details current bundle metrics, identified bottlenecks, code-splitting strategies, database indexing optimizations, and rendering performance guidelines.

## 1. Core Performance Objectives

*   **Initial Page Load (LCP):** Under 2.0 seconds on standard mobile networks.
*   **Time to Interactive (TTI):** Under 3.0 seconds.
*   **Bundle Size Budget:** Initial JavaScript bundle size under 250KB (gzipped).
*   **Database Query Latency:** Core tRPC query responses under 100ms.
*   **Frame Rate:** Consistent 60 FPS during animations, scrolling, and complex UI interactions.

## 2. Bundle Analysis & Current Metrics

An analysis of the current Vite/React build output reveals the following characteristics:

*   **Vendor Chunk Size:** Heavy reliance on UI libraries (`lucide-react`, `@radix-ui/*`) and charting tools (`recharts`).
*   **Monolithic Entry:** Several large feature pages (e.g., Admin Dashboards, 360° Trust Scoring, CIPE Hub) are bundled into the main entry chunk rather than being lazy-loaded.
*   **Unused Dependencies:** Historical packages like `framer-motion` have been successfully pruned, reducing overall bundle weight.

## 3. Optimization Strategies

### 3.1 Code Splitting & Lazy Loading and Tree Shaking

Code splitting is a vital technique for reducing initial load times by breaking the application into smaller chunks that are loaded on demand. In Haki Navigator, where the codebase encompasses public citizen services as well as heavy administrative and institutional governance modules, ensuring that users only download the code they need is paramount.

*   **Route-Level Code Splitting:** All major route components defined in `client/src/App.tsx` (e.g., `CipeHub`, `BusinessDirectory`, `AdminNotices`, `InstitutionDashboard`) will be refactored to use React's `lazy()` dynamic import mechanism combined with `<Suspense>` boundaries. This prevents the browser from downloading administrative governance modules when a standard citizen is simply accessing the public Knowledge Base or Notice Board.
*   **Feature-Based Chunking:** Heavy features containing complex data visualizations (e.g., Recharts graphs in institutional dashboards) or rich text editors will be isolated into independent chunks.
*   **Tree Shaking & Barrel Exports:** Ensure that icon libraries (`lucide-react`) and utility libraries are imported via direct path imports rather than barrel files, enabling Vite and Rollup to aggressively tree-shake unused exports from the final production bundle.

### 3.2 Database Query & Indexing Optimization

As a data-intensive platform managing over 25,000 master records (KMHFL facilities, NEMIS schools, State Corporations) alongside dynamic citizen journeys and business directories, backend query performance directly dictates the responsiveness of the application.

*   **Strategic Indexing:** Audit all PostgreSQL tables to ensure that foreign key relationships, search filters, and sorting columns (e.g., `institution_id`, `category`, `status`, `created_at`) are backed by optimized B-tree or GIN indices. This prevents sequential table scans during complex searches and filtering operations.
*   **Strict Pagination & Payload Limits:** Enforce mandatory pagination and strict `LIMIT` clauses across all tRPC list procedures. Unbounded queries are strictly prohibited by system architecture standards to prevent memory exhaustion and excessive network transfer payloads.
*   **Master Data Caching:** Implement in-memory or Redis-based caching layers for semi-static master data catalogs (e.g., government agency directories, statutory guidelines, legal frameworks). Since these records change infrequently, caching eliminates redundant database roundtrips and sub-10ms response times.
*   **Query Profiling:** Regularly execute `EXPLAIN ANALYZE` on complex analytical queries (such as those powering the Ecosystem Intelligence and 360° Trust Scoring engines) to identify and eliminate performance bottlenecks.

### 3.3 Rendering Performance

Maintaining a consistent 60 FPS frame rate during user interactions, form inputs, and data exploration is essential for a polished user experience.

*   **Component Memoization:** Leverage `React.memo`, `useMemo`, and `useCallback` strategically across heavy list items, workflow step cards (e.g., `WorkflowRenderer`), and directory cards (`BusinessCard`). This prevents cascading re-renders when parent state updates.
*   **List Virtualization:** When rendering large collections of records—such as search results in the Business Directory or massive institutional feeds—implement windowing and virtualization techniques (e.g., via `react-window` or virtualized lists). This ensures that the browser only DOM-renders items currently visible within the viewport, drastically reducing DOM overhead and memory consumption.
*   **State Management Isolation:** Keep component state localized as much as possible. Avoid lifting state unnecessarily to high-level providers (like `UserPlatformProvider` or `NotificationProvider`) if the state changes frequently and only affects a localized subtree.

## 4. Deliverables

Upon completion of Phase 8, the following deliverables will be produced:

*   **Performance Optimization Plan & Bundle Analysis:** This comprehensive document, detailing performance objectives, bundle metrics, optimization strategies (code splitting, database indexing, rendering performance), and execution guidelines.
*   **Bundle Analysis & Chunk Optimization Report:** Detailed breakdown of Vite/Rollup bundle outputs, identifying heavy modules, duplicate code, and recommendations for aggressive tree-shaking and lazy loading.
*   **Database Indexing & Query Audit Report:** Comprehensive audit of PostgreSQL execution plans, recommending specific B-tree and GIN indices and pagination policies to maintain sub-100ms response times.
*   **Rendering Profiling & Memoization Guidelines:** Architectural rules and code examples for applying `React.memo`, `useMemo`, and list virtualization across heavy UI components.
