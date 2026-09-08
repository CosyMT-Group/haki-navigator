# Volume II: Knowledge Experience
## Chapter 1: Knowledge Architecture - Gap Analysis

### 1. Overview
This document evaluates the current state of the Knowledge Architecture within the Haki Navigator platform against the requirements defined in Volume II, Chapter 1. The goal is to transform the platform into a comprehensive Human Navigation Knowledge Infrastructure.

### 2. Evaluation of Existing Implementation

Based on the review of `drizzle/schema.ts`, `supabase/migrations/`, and the existing codebase, the following maturity levels have been observed:

*   **Knowledge Domains & Hierarchy:** The `taxonomy_categories` and `human_intents` tables provide a solid foundation for hierarchical categorization. However, explicit mapping to universal knowledge domains (e.g., aligning with the Universal Attribute Catalogue) is partially implemented.
*   **Canonical Entities:** The schema defines numerous entities (`ckm_organisations`, `ckm_laws`, `ckm_services`, etc.). The transition to treating *every* knowledge object as a first-class entity is underway but requires standardization across all tables.
*   **Knowledge Normalization & Inheritance:** Currently, entities are somewhat siloed. A unified metadata model and inheritance structure for common attributes (e.g., description, trust indicators, provenance) are missing.
*   **Relationship Modelling:** The `gov_knowledge_edges` table exists, indicating graph architecture capabilities. However, the explicit relationships defined in Chapter 4 (governs, regulated by, provides, etc.) need to be fully mapped and navigable.
*   **Knowledge Governance & Lifecycle:** The `gov_*` tables (e.g., `gov_editorial_tasks`, `gov_verification_metadata`) and `verification_requests` provide a strong governance framework. The lifecycle states (draft, published, archived) are present but need consistent application across all knowledge entities.
*   **Knowledge Provenance & Confidence:** Trust scores and verification tiers exist, fulfilling the requirement for explainable and trustworthy knowledge.

### 3. Gap Analysis Categories

#### Complete
*   **Basic Entity Structures:** Core tables for organizations, laws, services, and locations exist.
*   **Governance Foundation:** Editorial workflows, verification requests, and audit trails are implemented.
*   **Taxonomy:** Hierarchical categorization is supported.

#### Needs Improvement
*   **Universal Attribute Catalogue Alignment:** Ensure all knowledge entities share a common set of base attributes (Overview, Description, Trust indicators, Evidence, Source, History, Version).
*   **Relationship Modelling:** Expand the knowledge graph to explicitly support all required relationship types (governs, provides, requires, etc.) and ensure they are easily queryable via tRPC.
*   **Knowledge Explanation:** Ensure every entity has fields to answer "What is this?" and "Why does it exist?"

#### Needs Expansion
*   **Knowledge Versioning:** While `notice_versions` exists for notices, a universal versioning strategy for all knowledge entities is required.
*   **Metadata Model:** Standardize metadata across all entities to support advanced search and AI readiness.

#### Missing
*   **Knowledge Inheritance:** A structured way for specific entities to inherit properties from generic knowledge objects.
*   **Explicit Knowledge Retirement:** Clear workflows and schema support for archiving and retiring outdated knowledge.

### 4. Recommendations for Supabase/Drizzle Updates

1.  **Standardize Base Attributes:** Create a shared Drizzle schema definition or interface that enforces the presence of `description`, `sourceUrl`, `sourceName`, `verificationTier`, `createdAt`, and `updatedAt` across all knowledge tables.
2.  **Enhance Knowledge Graph:** Ensure the `gov_knowledge_edges` table (or equivalent) supports a `relationshipType` enum that includes all Chapter 4 relationships.
3.  **Implement Universal Versioning:** Consider a pattern similar to `notice_versions` for critical CKM entities (e.g., `ckm_laws_versions`, `ckm_services_versions`).

### 5. Next Steps
The immediate next step is to proceed with Phase 2 (Trusted Notice Board) implementation, ensuring that the new `notices` and `notice_sources` entities adhere to the improved Knowledge Architecture principles outlined above.
