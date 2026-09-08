# Haki Navigator System Constitution (HNSC)

## 1. The Soul of Haki Navigator: Mission and Core Philosophy

Haki Navigator is more than just a platform; it is a commitment to **citizen empowerment and institutional transparency**. Our core mission is to demystify complex civic processes, making government services, legal procedures, healthcare access, and educational opportunities readily understandable and navigable for every citizen. We believe in fostering an informed and engaged populace by providing clear, actionable guidance through life's critical junctures.

**Our Guiding Principles:**
*   **Accessibility:** Information and services should be easy to find, understand, and use for everyone, regardless of their technical proficiency or background.
*   **Transparency:** We aim to shed light on institutional processes, reducing ambiguity and fostering trust between citizens and public bodies.
*   **Empowerment:** By providing clear pathways and necessary resources, we empower individuals to confidently engage with civic systems and advocate for their rights.
*   **Accuracy & Reliability:** All information provided must be meticulously verified and kept up-to-date, serving as a trusted source of truth.
*   **User-Centric Design:** The platform's design and functionality are driven by the real-world needs and challenges faced by citizens.

## 2. Infrastructure Pillars: The Technical Foundation

The Haki Navigator platform is built on a robust, modern, and scalable technical stack designed to deliver a seamless and responsive user experience. Our infrastructure is meticulously crafted to support complex data interactions, dynamic content delivery, and future extensibility.

*   **Frontend (User Interface):** **React (Vite)** with **TypeScript** and **TailwindCSS**.
    *   **Purpose:** To provide a fast, interactive, and visually consistent user interface. Vite ensures rapid development, React enables component-based architecture, TypeScript enforces type safety, and TailwindCSS facilitates utility-first styling for a cohesive design system.
    *   **Standard:** All new pages and significant components **MUST** be built within the `<AppLayout>` to ensure consistent navigation, branding, and responsiveness.

*   **Backend (Application Logic):** **Node.js** with **tRPC**.
    *   **Purpose:** Node.js provides a high-performance, non-blocking I/O environment for our server-side logic. tRPC enables end-to-end type safety between the frontend and backend, eliminating common API-related errors and significantly accelerating development cycles. It ensures that our API contracts are always synchronized with our frontend consumption.
    *   **Standard:** All API endpoints **MUST** leverage tRPC for type-safe communication. Authentication logic, currently bypassed for testing, resides within `server/_core/trpc.ts` and will be re-enabled for production.

*   **Database (Data Persistence):** **MySQL/MariaDB** with **Drizzle ORM**.
    *   **Purpose:** MySQL/MariaDB provides a reliable and performant relational database solution. Drizzle ORM offers a modern, type-safe, and lightweight alternative to traditional ORMs, allowing us to define our database schema directly in TypeScript (`drizzle/schema.ts`). This approach ensures that our database schema is always in sync with our application code, reducing runtime errors and improving developer productivity.
    *   **Standard:** All database interactions **MUST** be defined and managed through Drizzle ORM. Direct SQL queries should be avoided unless absolutely necessary for performance-critical operations or specific data migrations, and even then, they must be thoroughly reviewed.

*   **Language:** **TypeScript**.
    *   **Purpose:** TypeScript is the foundational language across our entire stack (frontend, backend, and database schema definition). It provides static type checking, which significantly reduces bugs, improves code readability, and enhances maintainability, especially in a collaborative environment.
    *   **Standard:** The project **MUST** maintain a zero-error state with `pnpm check`. No new TypeScript errors are permitted. All code contributions must pass type checks before integration.

*   **Deployment:** **Render**.
    *   **Purpose:** Render provides a streamlined platform for deploying our full-stack application, handling continuous deployment, scaling, and infrastructure management.

## 3. The Journey Engine: Demystifying Bureaucracy

The heart of Haki Navigator is its **AI-driven Journey Engine**. This system is designed to break down complex, multi-step civic processes into understandable, actionable, and personalized 
pathways for users. It transforms opaque government procedures into clear, step-by-step guidance.

**Architecture of the Journey Engine:**
*   **Journey Templates (`journey_templates` table):** These are the blueprints for civic processes. Each template defines a specific life event or service (e.g., 'Applying for a National ID', 'Registering a Business'). They contain metadata such as domain (government, legal, healthcare), estimated duration, complexity, and tags. Crucially, they include `situationTriggers` (keywords/phrases) that the AI uses to match user queries to relevant journeys.
*   **Journey Nodes (`journey_nodes` table):** Each template is composed of a sequence of nodes, representing individual steps or actions within a journey. A node details the required institution, documents, fees, deadlines, and provides practical tips and common failure modes. It also includes provenance information (`sourceUrl`, `sourceName`, `verificationTier`) to ensure transparency and trust. The `isBranchPoint` and `nextNodeIds` fields allow for dynamic, conditional pathways based on user input or specific circumstances.
*   **Active Journeys (`active_journeys` table):** When a user initiates a journey, an `active_journey` instance is created. This table tracks the user's progress, their current node, answers to disambiguation questions (`userAnswers`), and the overall state of their journey. A `resumeCode` allows users to easily return to their in-progress journeys.
*   **Action Completions (`action_completions` table):** This table records the successful completion of individual journey nodes by users, providing valuable data on user progress and potential bottlenecks (`wasBlocked`, `blockReason`).
*   **AI Integration:** The system leverages AI to interpret user queries, match them to appropriate `journey_templates`, and guide users through the `journey_nodes`. The `conversation_messages` table logs these interactions, enabling continuous improvement of the AI's understanding and response generation.

## 4. Data Integration Philosophy: Powering Insights with Master Data

The integration of comprehensive master datasets is fundamental to Haki Navigator's ability to provide accurate, localized, and context-rich information. Our philosophy is to ingest and structure authoritative public data sources to enrich the user experience and reduce manual data entry or external lookups.

*   **Master Data Sources:**
    *   **State Corporations:** Over 280 entities compiled from official government listings, providing a directory of public institutions.
    *   **Health Facilities (KMHFL):** 15,000+ facilities from the Kenya Master Health Facility List, offering detailed information on healthcare access points across the nation.
    *   **Schools (NEMIS):** 10,000+ schools from the National Education Management Information System, providing educational infrastructure details.
*   **Integration Strategy:**
    *   **Target Tables:** State Corporations are stored in `ckm_organisations`, while Health Facilities and Schools are consolidated into `ckm_locations`. This design choice reflects their shared characteristics as physical entities with geographic attributes.
    *   **Data Enrichment:** Both `ckm_organisations` and `ckm_locations` include fields like `slug`, `name`, `address_county`, `lat/lng` (for locations), and a flexible `metadata` JSON field. The `metadata` field is crucial for storing source-specific attributes (e.g., facility type, education level) without altering the core schema, ensuring extensibility.
    *   **Integration Methods:** Data is integrated via two primary methods:
        1.  **Modular JS Seeds (`scripts/seed-*.mjs`):** These TypeScript-driven scripts are used for automated, type-safe data population during development and deployment. They leverage Drizzle ORM for robust data handling.
        2.  **SQL Insert Scripts (`drizzle/seed_*.sql`):** For large datasets, these are generated as segmented SQL files (e.g., 1,000 records per file). This allows for direct, efficient bulk insertion into the database, particularly useful for production environments or manual data refreshes.
*   **Impact:** This integrated master data enables features such as:
    *   **Location-aware services:** Helping users find nearby institutions or services.
    *   **Contextual journey guidance:** Providing specific institutional details within journey steps.
    *   **Data-driven insights:** Informing users about service availability and reach.

## 5. Developer Commandments: Upholding the Haki Standard

To ensure the continued integrity, scalability, and maintainability of the Haki Navigator platform, all developers contributing to the project **MUST** adhere to the following commandments:

1.  **Thou Shalt Maintain Type Safety:** TypeScript is our guardian against errors. All code **MUST** compile without TypeScript errors (`pnpm check` must pass). Prioritize explicit typing and leverage tRPC and Drizzle ORM for end-to-end type safety.
2.  **Thou Shalt Embrace the Layout:** All new user-facing pages and significant components **MUST** be wrapped within the `<AppLayout>` component. This ensures a consistent user experience, navigation, and adherence to the platform's design system.
3.  **Thou Shalt Document Thy Work:** Code comments, JSDoc, and clear commit messages are paramount. Any significant architectural decision, complex logic, or external integration **MUST** be documented. Update relevant documentation (like this Constitution or the DAC) as changes occur.
4.  **Thou Shalt Prioritize Performance:** Write efficient code, optimize database queries, and be mindful of resource consumption. Large data operations **MUST** be handled asynchronously and in chunks where appropriate.
5.  **Thou Shalt Ensure Data Integrity:** Respect database constraints (primary keys, foreign keys, unique constraints, NOT NULL). Implement robust application-level validation to protect the sanctity of our data.
6.  **Thou Shalt Test Diligently:** Write unit, integration, and end-to-end tests for all new features and bug fixes. Automated testing is a cornerstone of our quality assurance.
7.  **Thou Shalt Secure the Realm:** Be vigilant about security vulnerabilities. Sanitize all user inputs, protect sensitive data, and adhere to best practices for authentication and authorization. Never hardcode secrets.
8.  **Thou Shalt Be Transparent and Accountable:** All code changes **MUST** be reviewed. Engage in constructive feedback and take ownership of your contributions.
9.  **Thou Shalt Optimize for Readability:** Write clean, concise, and self-documenting code. Follow established coding conventions and architectural patterns.
10. **Thou Shalt Continuously Learn and Improve:** The technology landscape evolves rapidly. Stay curious, learn new tools and techniques, and contribute to the collective knowledge of the team.

## 6. Conclusion

This Haki Navigator System Constitution serves as a living document, guiding our development efforts and ensuring that every line of code contributes to our overarching mission. By adhering to these principles and standards, we build a platform that truly empowers citizens and fosters a more transparent society. This is the soul of Haki Navigator, and it is entrusted to every developer who contributes to its growth.
