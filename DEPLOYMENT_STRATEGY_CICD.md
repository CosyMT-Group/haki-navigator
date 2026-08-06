# Haki Navigator: Deployment Strategy & CI/CD Design

## Executive Summary

This document outlines the Deployment Strategy and CI/CD Design for the Haki Navigator platform. As a national Digital Public Infrastructure (DPI), the platform requires an automated, highly secure, and robust deployment pipeline that ensures zero downtime, seamless database migrations, and continuous delivery across web, PWA, mobile, and desktop targets.

## 1. Core Deployment Principles

*   **Zero-Downtime Deployments:** Rolling updates and blue-green deployment strategies to ensure continuous availability for citizens and institutions.
*   **Automated Quality Gates:** Mandatory linting, type-checking (`pnpm check`), unit tests, integration tests, and security scans in the CI/CD pipeline.
*   **Infrastructure as Code (IaC):** Repeatable, version-controlled cloud infrastructure and database provisioning.
*   **Environment Segregation:** Strict separation between Development, Staging (UAT), and Production environments.

## 2. CI/CD Pipeline Architecture (GitHub Actions)

### 2.1 Continuous Integration (CI)

Continuous Integration (CI) serves as the primary automated quality gate for the Haki Navigator codebase, ensuring that no regressive, uncompiled, or untested code enters the production branches.

*   **Trigger Triggers:** The CI pipeline automatically triggers on every `push` and `pull_request` targeting the `main` or active development branches.
*   **Execution Stages:**
    1.  **Environment Setup & Dependencies:** Provisions a clean Node.js runtime environment, caches `pnpm` dependencies for optimal performance, and installs project packages.
    2.  **Static Analysis & Linting:** Executes ESLint (including accessibility rules via `eslint-plugin-jsx-a11y`) and TypeScript type-checking (`pnpm check`) to catch syntax errors, type mismatches, and style violations.
    3.  **Automated Testing:** Runs the full Vitest unit test suite and database integration test suites (`humanIntent.db.integration.ts`, `userArchetypes.db.integration.ts`) against an ephemeral PostgreSQL test container.
    4.  **Security Scanning:** Scans dependencies for known vulnerabilities and inspects database schemas for unencrypted sensitive fields or disabled Row Level Security (RLS) policies.
*   **Gate Enforcement:** A pull request is strictly blocked from merging if any CI stage fails, ensuring absolute code hygiene.

### 2.2 Continuous Deployment (CD)

Continuous Deployment (CD) automates the release process, ensuring that verified code changes on the `main` branch are safely and efficiently promoted to the production environment without manual intervention.

*   **Trigger Triggers:** The CD pipeline executes automatically upon a successful merge into the `main` branch.
*   **Execution Stages:**
    1.  **Database Migration Application:** Automatically applies pending Drizzle SQL migrations to the production Supabase PostgreSQL instance, ensuring schema synchronization before application code is updated.
    2.  **Artifact Building:** Compiles the optimized production bundle, generating static assets and server-side rendering handlers.
    3.  **Zero-Downtime Deployment:** Deploys backend API services and frontend assets using rolling updates or blue-green deployment strategies to ensure continuous availability for citizens and institutional users.
    4.  **Post-Deployment Health Checks:** Automatically pings core tRPC endpoints and database health check routes to confirm successful deployment and operational status.
*   **Rollback Mechanisms:** If health checks fail post-deployment, the CD pipeline automatically initiates an immediate rollback to the previous stable release artifact.

## 3. Deliverables

Upon completion of Phase 11, the following deliverables will be produced:

*   **Deployment Strategy & CI/CD Design:** This comprehensive document, detailing deployment principles, CI/CD pipeline architecture (GitHub Actions), environment segregation, and rollback mechanisms.
*   **GitHub Actions Workflow Definitions:** Production-ready YAML workflow files for automated linting, type-checking, unit testing, database integration testing, security scanning, and zero-downtime deployment.
*   **Environment Configuration & Secrets Management Guide:** Detailed guidelines on managing sensitive credentials, API keys, database connection strings, and VAPID keys securely across development, staging, and production environments.
*   **Post-Deployment Verification Protocol:** Standardized health check procedures and automated monitoring scripts to verify system availability and tRPC router responsiveness immediately following a deployment.
