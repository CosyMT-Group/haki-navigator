# Haki Navigator

**Haki Navigator**-Kenya Regulatory & Business Enablement Infrastructure (KRBEI) is a Digital Public Infrastructure, universal Civic Operating System and Trust Infrastructure for humanity.It serves as the foundational Digital Public Infrastructure for trusted knowledge, trusted decisions, trusted services, and trusted organizations. By combining trusted knowledge, operational intelligence, deterministic and explainable decision-making, and human-centered guidance, Haki Navigator enables people, organizations, businesses, governments, regulators, and communities to discover trusted information, build measurable trust, deliver high-quality services, and confidently navigate, evaluate, and continuously improve every civic, public, business, legal, health, education, financial, emergency, and regulatory journey.

## Project Overview

Haki Navigator is not a standard web application. It is a **permanently frozen**, data-driven architecture that separates civic logic from presentation. The platform acts as a pure rendering engine where all rules, workflows, eligibility requirements, and operational telemetry are governed by data, ensuring zero hardcoding of civic knowledge in the codebase.

## Vision

To provide a single, trusted, and deterministic digital infrastructure for citizens and organizations to navigate complex civic and operational landscapes.

## Architecture Overview

The architecture is **100% frozen**. No new architectural layers, database models, or foundational engines may be introduced. All future development must occur within the established five pillars.

### The Five Architectural Pillars

1.  **Canonical Knowledge Model (CKM):** The master database of civic reality. It defines 42 entity types (Organizations, Workflows, Laws, Locations, Contacts, etc.).
2.  **Universal Decision & Rules Engine (UDRE):** Handles all business logic, eligibility checks, fee calculations, and journey branching using deterministic condition trees.
3.  **Knowledge Governance:** Manages the editorial lifecycle (Draft → In Review → Verified → Published) for all CKM data, ensuring truth and source traceability.
4.  **Operational Intelligence (OPS):** Collects real-time signals and telemetry (e.g., wait times, trust signals) and aggregates them into privacy-safe insights without altering CKM data.
5.  **Platform Control Plane (PCP):** Manages feature flags, remote configuration, A/B experiments, operational announcements, and kill switches.

## Technology Stack

*   **Frontend:** React, TailwindCSS, Vite, Lucide Icons, Radix UI
*   **Backend:** Node.js, tRPC, Drizzle ORM
*   **Database:** Supabase-managed PostgreSQL (single canonical project)
*   **Language:** TypeScript

## Repository Structure

```
haki-navigator/
├── client/           # React frontend application
├── server/           # Node.js backend and tRPC routers
├── shared/           # Shared types, CKM, UDRE, OPS, PCP, Governance definitions
├── drizzle/          # Database schema and migrations (Canonical Source of Truth)
├── scripts/          # Seed scripts for knowledge population
└── references/       # Comprehensive governance, blueprint, and certification documents
```

## Installation

```bash
# Clone the repository
gh repo clone agrihqafrica-max/haki-navigator

# Navigate to the project directory
cd haki-navigator

# Install dependencies
pnpm install
```

## Database Setup

The canonical application database is the Supabase PostgreSQL project configured through `CANONICAL_DATABASE_URL`. The canonical schema is `drizzle/schema.ts`. Never run schema pushes against production. Use the reviewed migration process only after a verified backup and restore test. The Drizzle CLI is restricted to an isolated local PostgreSQL sandbox via `DRIZZLE_DATABASE_URL`.

## Seed Scripts

The platform relies on seed scripts to populate the CKM with foundational civic knowledge.

```bash
# Run seed scripts (example)
node scripts/seed-taxonomy.mjs
node scripts/seed-ckm-kenya.mjs
# ... and other scripts in the scripts/ directory
```

## Development Workflow

1.  **Taxonomy:** Add the category row.
2.  **CKM Entities:** Seed the organizations, workflows, laws, locations.
3.  **Governance:** Set source, evidence, and verification metadata.
4.  **UDRE Rules:** Define eligibility, branching, and action logic.
5.  **OPS Signals:** Define operational signals to collect.
6.  **PCP Config:** Set feature flags and remote config values.
7.  **API:** Verify tRPC procedures return the correct data.
8.  **UI Rendering:** Build or reuse the React component.
9.  **Compliance:** Run the Pre-Implementation Compliance Audit.
10. **Testing:** Write unit and integration tests.
11. **Commit:** Push to main with a descriptive commit message.

## Documentation Map

The repository contains an exhaustive suite of documentation governing its architecture and implementation.

*   **`README.md`**: Project overview and setup.
*   **`handover.md`**: The Developer Handover document, explaining rules and how to operate the platform.
*   **`references/NEXT_SESSION.md`**: The Machine Handover Package, detailing current status and the exact next steps for any developer or LLM.
*   **`references/PROJECT-DOCUMENTATION-INDEX.md`**: The master index of all project documentation.

## Governance Documents

You are legally bound by five permanent governing documents:

1.  **Implementation Constitution** (`references/IMPLEMENTATION-CONSTITUTION.md`)
2.  **Knowledge Operations Manual** (`references/KNOWLEDGE-OPERATIONS-MANUAL.md`)
3.  **Platform Operations Manual** (`references/PLATFORM-OPERATIONS-MANUAL.md`)
4.  **Engineering Standards** (`references/ENGINEERING-STANDARDS.md`)
5.  **Trust Intelligence Completion Constitution** (`references/TII-COMPLETION-01-CONSTITUTION.md`)

## Contribution Guidance

*   **Zero Hardcoding:** Never hardcode civic knowledge, logic, or configuration in React or Node.js.
*   **Canonical Schema:** Always refer to `drizzle/schema.ts`.
*   **No New Architecture:** The architecture is frozen. Do not add new tables or engines without formal EARB review.
*   **Explainability:** Every citizen-visible decision must be explainable via the UDRE and AIE.

## Current Implementation Status

*   **Core Architecture:** COMPLETE AND FROZEN (Phase 26)
*   **Knowledge Population:** 15 Tracks Populated (KP-01 to KP-15)
*   **Implementation Readiness:** 12-Stage TARB Certification COMPLETE

## Trust Infrastructure Status

**TRUST INTELLIGENCE INFRASTRUCTURE (TII): COMPLETE, CERTIFIED, AND FROZEN**

The TII is a mathematical engine measuring organizational reliability based on verified operational telemetry.
*   **EARB Certification:** Granted 2026-06-28
*   **15-Document Completion Suite:** Fully satisfied (see `references/TII-COMPLETION-15-FINAL-DECLARATION.md`).
*   **Sprints Completed:** Sprint 01 (Organizational Trust Profile) and Sprint 02 (Trust Intelligence Dashboard) are complete.

## Future Roadmap

The immediate next engineering priority is **Feature Implementation 01 (FI-01)**: The UDRE Citizen Query Interface.

Engineers must read `references/IMPLEMENTATION-DECLARATION-FI-01.md` and `references/NEXT_SESSION.md` before proceeding.

## License

MIT License
