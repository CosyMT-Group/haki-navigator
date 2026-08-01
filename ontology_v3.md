# Universal Human Navigation Infrastructure — Ontology v3.0

This document defines the stable core entity types that model every human interaction, service, asset, and workflow across 20 civilisational domains.

## The Universal Architecture Principle

Instead of creating a new table for every government service or workflow (e.g., `passport_applications`, `business_licenses`, `birth_certificates`), we model the **stable concepts that exist in the world**:

1. **Humans** (`core_humans`)
2. **Organisations** (`org_organisations`)
3. **Services** (`srv_services`)
4. **Journeys/Workflows** (`jrn_templates`, `jrn_instances`)
5. **Assets** (`asset_records`, `asset_ownership`)
6. **Knowledge** (`knw_articles`, `knw_laws`)
7. **Interactions** (`int_interactions`, `int_messages`)
8. **Events** (`sys_events`, `sys_provenance`)

Every domain is just a specialisation of these 8 universal primitives.

## The 12 Schema Layers

1. **Foundations**: Taxonomy, Geography, Core Identity
2. **Organisations**: Departments, Roles, Universal Service Model
3. **Domain-Specific Core Entities**: Health, Education, Law, Land, Business
4. **Journeys & Workflows**: State machines, Applications, Documents, Payments
5. **Knowledge & Media**: Laws, Notices, Opportunities, Consultations
6. **Interactions & Civic Participation**: Feedback, Disputes, Emergency
7. **Assets & Finance**: Ownership, Transactions, Financial Instruments
8. **AI & UDRE**: Embeddings, Intent Matching, Conversations
9. **Audit & Provenance**: Event Sourcing, Versioning, Localization
10. **Infrastructure**: Offline Sync, Notifications, Analytics, Control Plane

*(To be expanded in the SQL implementation)*
