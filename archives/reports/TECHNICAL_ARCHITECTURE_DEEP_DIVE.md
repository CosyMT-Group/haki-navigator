# Haki Navigator: Technical Architecture Deep Dive

## 1. The Core Schema: Modeling the National Graph
The database schema (`drizzle/schema.ts`) is the digital twin of Kenya's institutional landscape.

### 1.1. The Taxonomy Engine
The `taxonomy_categories` table defines the hierarchical structure of human life orchestration.
*   **Recursive Slugs:** Enables infinite nesting of categories (e.g., `health` -> `maternal-health` -> `prenatal-care`).
*   **Journey Domain Mapping:** Directly links UI categories to the underlying `journey_templates`.

### 1.2. The Journey State Machine
The orchestration logic is managed through a multi-table state machine:
*   **Templates & Nodes:** Static blueprints for processes.
*   **Active Journeys:** Persistent user state tracking.
*   **Action Completions:** Granular event logging for every orchestration step.

## 2. The Communication Layer: tRPC & Type Safety
Haki Navigator uses **tRPC** to ensure that the frontend and backend speak the same language.
*   **Zero-API-Boundary:** Developers define procedures on the server, and they are instantly available as type-safe functions on the client.
*   **Input Validation:** Using **Zod** to enforce strict data schemas for every orchestration request.

## 3. The Intelligence Layer: AI Journey Logic
The platform integrates AI not as a chatbot, but as a **Navigator**.
*   **Situation Triggers:** AI parses user intent and matches it to `journey_templates` using the `situationTriggers` JSON field.
*   **Disambiguation:** The `userAnswers` field in `active_journeys` stores AI-driven clarifying questions to refine the orchestration path.
*   **Grounding:** Every AI response is grounded in the `groundingRef` field, linking back to official institutional data.

## 4. The Data Integration Pipeline: Master Data as a Service
Haki's strength lies in its massive data integration (25,000+ records).
*   **The ckm_* Standard:** Standardized tables for `organisations` and `locations`.
*   **Flexible Metadata:** Using JSON columns to store heterogeneous institutional data without schema bloat.
*   **Segmented Seeds:** Automated SQL generation for high-volume data updates.

## 5. Deployment & Scalability: The DPI Standard
Built to function as a national utility:
*   **Stateless Backend:** Ensuring horizontal scalability.
*   **Persistent Caching:** Optimizing institutional lookups.
*   **Security First:** Type-safe database queries to prevent SQL injection, and robust role-based access control.
