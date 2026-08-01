# Haki Navigator — Universal Schema Architecture

## 50-Year Stability Principles

To ensure the database schema survives 50 years of human civilisational evolution without requiring structural `ALTER TABLE` modifications:

1. **Never hardcode domains into tables.** We do not create tables like `health_records` or `tax_returns`. Instead, we create universal entity tables (`assets`, `records`, `interactions`) linked to a robust `taxonomy` that defines what the record is.
2. **Polymorphic JSONB payloads.** Structured data specific to a domain (e.g., blood type vs. tax bracket) lives in strictly validated `JSONB` columns (`attributes`, `metadata`), enforced by application-layer JSON schemas, not SQL columns.
3. **Universal Graph Model.** Everything is a node or an edge. 
   - Nodes: Humans, Organisations, Locations, Assets, Knowledge, Services.
   - Edges: Ownership, Employment, Application, Consumption, Dispute.
4. **Time-travel and Provenance.** Every critical record is immutable or heavily versioned. We track *who* changed *what*, *when*, and *why* (Provenance Protocol).
5. **Multi-Jurisdiction by Default.** Every service, law, and organisation is bound to a geographic or administrative boundary (e.g., Global, Kenya, Nairobi County, Ward level).

## Namespace Strategy

The schema will be partitioned logically (using prefixes) to group related concepts:

*   `core_`: Core identity (Humans, Accounts, Sessions)
*   `tax_`: Taxonomy (The 20 Civilisational Domains, Categories, Tags)
*   `org_`: Organisations (Governments, Businesses, NGOs, Departments)
*   `asset_`: Assets (Land, Vehicles, IP, Digital Assets)
*   `srv_`: Services (What organisations offer to humans/assets)
*   `jrn_`: Journeys (Workflows, Applications, Step-by-step processes)
*   `knw_`: Knowledge (Laws, Policies, Articles, FAQs)
*   `int_`: Interactions (Feedback, Disputes, Consultations, Emergency)
*   `sys_`: System (AI context, Offline sync, Audit logs)

## The Universal Service Model

Any service from any of the 20 domains fits this model:

1.  **Provider:** An `org_organisation` (e.g., Ministry of Health, Safaricom, UN).
2.  **Service Definition:** A `srv_service` linked to a `tax_category` (e.g., "Renew Passport", Domain 3: Government).
3.  **Requirements:** Linked `knw_articles` or `knw_laws` explaining prerequisites.
4.  **Execution Path:** A `jrn_template` defining the steps to complete the service.
5.  **Consumer:** A `core_human` or `org_organisation` initiating a `jrn_active_journey`.
6.  **Outcome:** The generation of an `asset_record` (e.g., a digital passport, a land title, a medical prescription).

This architecture allows Haki Navigator to guide a human through *any* process in *any* domain, anywhere on Earth (or beyond), using the exact same underlying database tables.
