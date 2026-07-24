# Architectural Synthesis: KRBEI to Haki Navigator Technical Stack

## 1. Concept: Digital Public Infrastructure (DPI)
**KRBEI Principle:** A shared national capability that connects trusted regulatory knowledge, institutional information, and structured business journeys.
**Haki Implementation:**
*   **Data Layer (Drizzle/MySQL):** Centralized repository for institutional master data (`ckm_organisations`, `ckm_locations`) and journey logic (`journey_templates`, `journey_nodes`).
*   **API Layer (tRPC):** Standardized, type-safe interface for cross-institutional service discovery and orchestration.
*   **Infrastructure:** Deployed on **Render** as a persistent, scalable national utility.

## 2. Process: The Five Steps of Operation
**KRBEI Principle:** Business Intent -> Context Analysis -> Regulatory Intelligence -> Workflow Navigation -> Continuous Support.
**Haki Implementation:**
*   **Business Intent:** Captured via AI-driven chat (`conversation_messages`) and taxonomy navigation (`taxonomy_categories`).
*   **Context Analysis:** Profile-based filtering using `users` (county, lifeStage) and `household_members` data.
*   **Regulatory Intelligence:** Mapping `journey_templates` and `journey_nodes` to specific `ckm_organisations` and `ckm_locations`.
*   **Workflow Navigation:** The `active_journeys` state machine guiding users through `journey_nodes` with `action_completions`.
*   **Continuous Support:** Feedback loops (`feedback`), verification requests (`verification_requests`), and proactive opportunity matching (`opportunities`).

## 3. Structural Coordination Gap
**KRBEI Principle:** Addressing the gap between isolated digital transactions and integrated business journeys.
**Haki Implementation:**
*   **Orchestration Layer:** Haki doesn't replace eCitizen or KRA iTax; it **orchestrates** them.
*   **Graph Traversal:** Using `journey_nodes.nextNodeIds` and `branchCondition` to create a unified path across multiple institutional boundaries (e.g., from Registrar of Companies to KRA to County Permits).

## 4. Human Life Orchestration (The "Big Picture")
**Founder's Vision:** Haki covers every corner of human life orchestration, from birth to business to death.
**Haki Implementation:**
*   **Universal Taxonomy:** Extending `taxonomy_categories` to cover every life domain (Healthcare, Education, Justice, Commerce, Agriculture).
*   **Master Data Depth:** Ingesting 25,000+ facilities (Health, Schools, Corps) to provide hyper-local guidance for every orchestration step.
*   **Unified Constitution:** Defining the standards for how these orchestration paths are built, verified, and delivered to citizens.
