# Haki Navigator: Unified Testing Strategy (Unit, E2E, Cross-Device)

## Executive Summary

This document outlines the Unified Testing Strategy for the Haki Navigator platform. To guarantee absolute reliability, data integrity, and cross-platform consistency as a national Digital Public Infrastructure (DPI), a rigorous, multi-layered testing pyramid is required. This strategy covers unit testing of business logic, integration testing of tRPC routers and database interactions, end-to-end (E2E) testing of critical citizen journeys, and cross-device testing methodologies.

## 1. The Testing Pyramid

*   **Unit Tests (Vitest):** Unit testing forms the broad base of the Haki Navigator testing pyramid. Utilizing **Vitest** as the primary test runner, unit tests execute fast, isolated evaluations of individual functions, custom hooks (e.g., state management, formatting utilities), and localized React components. These tests ensure that pure business logic—such as validation rules for civic intake forms, trust score calculations, and data transformation helpers—operates correctly under all edge cases without requiring database or network dependencies.
*   **Integration Tests (Vitest + Drizzle):** Integration testing bridges the gap between isolated unit logic and full system behavior. Haki Navigator employs specialized integration test suites (such as `humanIntent.db.integration.ts` and `userArchetypes.db.integration.ts`) running on Vitest in conjunction with Drizzle ORM and PostgreSQL. These tests verify that tRPC routers correctly execute SQL queries, handle database constraints, maintain referential integrity, and adhere to transactional boundaries when interacting with the canonical database.
*   **End-to-End (E2E) Tests (Playwright / Playwright Component Testing):** End-to-end testing simulates real-world user interactions traversing the entire application stack—from the React frontend UI, through the tRPC API layer, down to the PostgreSQL database. Utilizing tools like Playwright, E2E test suites automatically execute critical user journeys in headless browsers, validating form submissions, navigation state, authentication flows, and asynchronous data synchronization.
*   **Cross-Device / Visual Regression Tests:** To support the multi-platform vision (Web, PWA, Native, Desktop), cross-device testing combines responsive layout testing with automated visual regression tooling. Playwright's device emulation capabilities alongside dedicated visual snapshot comparisons ensure that UI components, grid layouts, and typography scales maintain absolute fidelity and prevent unexpected visual regressions across mobile portrait, tablet landscape, and desktop viewports.

## 2. Core Testing Scope & Critical Journeys

### 2.1 Citizen Journey Verification
*   **Birth Registration & Identity Journey:** Verifying intake forms, validation rules, state persistence, and document generation.
*   **Business Startup & Regulatory Clearance:** Testing multi-step workflows, BRS/KRA integration checks, and 360° Trust Scoring calculations.
*   **Official Consultations & Public Participation:** Testing poll submissions, petition signing, and receipt generation.

### 2.2 Backend & Database Integrity
*   Running automated migration tests to verify Drizzle ORM schema compatibility.
*   Validating Row Level Security (RLS) enforcement across sensitive institutional tables.

## 3. Deliverables

Upon completion of Phase 10, the following deliverables will be produced:

*   **Unified Testing Strategy:** This comprehensive document, detailing the testing pyramid (unit, integration, E2E, cross-device), core testing scopes, and critical journey verification protocols.
*   **Test Runner Configurations:** Fully configured Vitest (`vitest.config.ts`) and Playwright test environments supporting unit, integration, and end-to-end execution.
*   **Database Integration Test Suites:** Verified integration test suites (e.g., `humanIntent.db.integration.ts`, `userArchetypes.db.integration.ts`) ensuring robust Drizzle ORM and PostgreSQL interoperability.
*   **CI/CD Test Pipeline Integration:** Automated workflows in GitHub Actions ensuring that all unit, integration, and E2E test suites execute successfully on every pull request prior to merge.
