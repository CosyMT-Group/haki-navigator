# Haki Navigator: Knowledge Operations Manual (KOM)

## Introduction
The Haki Navigator architecture is complete and frozen. This **Knowledge Operations Manual (KOM)** defines how trusted knowledge enters, evolves, and is maintained inside the existing architecture. It is the operating manual for researchers, editors, legal reviewers, administrators, and country teams over the next 20+ years. It complements the Architecture Constitution and Developer Handover by governing the flow of information through the Canonical Knowledge Model (CKM), Universal Decision & Rules Engine (UDRE), Operational Intelligence (OPS), Platform Control Plane (PCP), and Taxonomy.

---

## 1. Knowledge Principles

### Types of Knowledge
Haki Navigator manages two distinct categories of information:
- **Official Knowledge (CKM)**: Immutable facts derived from authoritative sources (e.g., the cost of a passport, the text of a law).
- **Operational Intelligence (OPS)**: Mutable signals derived from citizen experiences and real-time observation (e.g., the current queue length at a specific office).

### Trust Hierarchy
Knowledge trust is absolute and hierarchical. Official Knowledge always supersedes Operational Intelligence. Operational signals may contextualize Official Knowledge but can never alter or replace it.

### Canonical Knowledge Principles
1. **Single Source of Truth**: Every entity exists exactly once in the CKM.
2. **Attribution**: Every fact must be traceable to a registered source and verified evidence.
3. **Immutability of History**: Changes create new versions; history is never rewritten.
4. **Jurisdictional Isolation**: Knowledge is strictly scoped by country and administrative area.

---

## 2. Knowledge Roles

The governance of knowledge requires strict separation of duties:

| Role | Responsibility |
|---|---|
| **Researchers** | Collect raw data, identify sources, and draft initial CKM entities. |
| **Editors** | Format knowledge for readability, ensure taxonomy alignment, and structure UDRE rules. |
| **Legal Reviewers** | Verify that workflows, laws, and eligibility rules accurately reflect current legislation. |
| **Verifiers** | Conduct final checks against primary evidence before advancing lifecycle status. |
| **Publishers** | Execute the final approval to push knowledge to the live citizen-facing platform. |
| **Knowledge Managers** | Oversee domain quality, manage stale entity queues, and coordinate the editorial pipeline. |
| **Administrators** | Manage taxonomy structures, PCP feature flags, and cross-domain operations. |
| **Country Coordinators** | Manage jurisdictional rollouts, local translation teams, and country-specific source hierarchies. |
| **Translators** | Maintain the `translations` JSON fields across all CKM entities. |
| **Technical Teams** | Maintain the underlying infrastructure; they do **not** manage knowledge. |

---

## 3. Source Governance

### Source Hierarchy and Trust Levels
Sources dictate the confidence score of the knowledge they provide. 

| Tier | Trust Level | Examples |
|---|---|---|
| **Tier 1 (Authoritative)** | Absolute | The Constitution, Acts of Parliament, Gazette Notices, Official Government APIs. |
| **Tier 2 (Primary)** | High | Official Ministry websites, County Government portals, licensed statutory bodies. |
| **Tier 3 (Secondary)** | Moderate | Verified NGO partners, established news media (for operational context only). |
| **Tier 4 (Signals)** | Observational | Citizen reports, AI-generated assistance. (Restricted to OPS; cannot populate CKM). |

### Confidence Inheritance
A CKM entity inherits the confidence score of its lowest-tier primary source. If a workflow relies on a Tier 1 law but a Tier 3 NGO guide for its steps, the overall workflow confidence is capped until the steps are verified against a Tier 1 or 2 source.

---

## 4. Knowledge Collection Standards

No assumptions. No unofficial information. 

- **Organisations & Contacts**: Must include official physical addresses, verified phone numbers, and official domains.
- **Workflows & Services**: Must be broken down into deterministic steps.
- **Laws**: Must cite the exact section and year of the Act.
- **Forms & Required Documents**: Must link to the official PDF or portal.
- **Fees & Timelines**: Must reflect statutory amounts and official Service Charters.
- **Eligibility**: Must be mapped strictly to UDRE condition trees.
- **Locations & Maps**: Must include verified GPS coordinates and administrative area mappings.
- **Emergencies**: Must link to 24/7 verified responder contacts.
- **Offline Packs**: Must be bundled logically by domain and jurisdiction for minimal footprint.

---

## 5. Verification Standards

Verification is mandatory before publication.

| Entity Type | Verification Method |
|---|---|
| **Phone Numbers** | Must be dialed and confirmed active by a Researcher. |
| **Addresses & GPS** | Must be cross-referenced with official registries or physically verified. |
| **Office Hours** | Must be confirmed via official Service Charters or direct contact. |
| **Websites & Portals** | Must resolve with valid SSL certificates; `.go.ke` or `.or.ke` preferred. |
| **Laws & Fees** | Must be cross-referenced with the latest Kenya Gazette or Act of Parliament. |
| **Workflows & Eligibility** | Must be simulated in the UDRE Admin Dashboard and approved by a Legal Reviewer. |

---

## 6. Knowledge Lifecycle

Every entity in the CKM follows a strict, unidirectional lifecycle managed by the Governance Engine:

1. **Draft**: Entity created by a Researcher. Not visible to citizens.
2. **In Review**: Entity submitted for editorial and legal scrutiny.
3. **Verified**: Evidence checked and approved by a Verifier.
4. **Published**: Pushed live by a Publisher. Visible to citizens.
5. **Stale**: Flagged by the OPS Change Detection Engine or time-decay algorithms. Requires re-verification.
6. **Archived**: Entity is no longer legally or operationally valid. Removed from citizen view but retained in audit history.

---

## 7. Knowledge Quality Framework

Knowledge is continuously scored across eight dimensions:

1. **Completeness**: Are all required CKM fields populated?
2. **Accuracy**: Is the source Tier 1 or Tier 2?
3. **Freshness**: Has the entity been verified within the last 180 days?
4. **Consistency**: Does the taxonomy alignment match similar entities?
5. **Traceability**: Is there a clear audit trail of evidence?
6. **Accessibility**: Are translations provided?
7. **Readability**: Does the content pass plain-language checks?
8. **Offline Readiness**: Is the entity successfully bundled in an offline pack?

Entities falling below a Quality Score of 60 are automatically flagged by the Governance Engine for immediate review.


---

## 8. Change Management

Changes to official knowledge are inevitable. The Governance Engine manages this process:
- **Detection**: Changes are detected via OPS signals (citizen feedback), API monitoring, or scheduled freshness reviews.
- **Review**: A Change Flag is generated in the Admin Dashboard. A Researcher investigates the flag.
- **Approval**: If valid, a new version of the entity is drafted and submitted through the standard Verification Lifecycle.
- **Versioning**: The CKM creates a new version record. The old version is retained immutably in `gov_versions`.
- **Publication**: The new version goes live, and associated Offline Packs are flagged for rebuild.

---

## 9. Country Expansion

Haki Navigator is a multi-jurisdictional platform. Expanding to a new country (e.g., Nigeria or Uganda) requires **zero architectural changes**.

**The Onboarding Process:**
1. **Jurisdiction Setup**: Add the country to `ckm_jurisdictions`.
2. **Taxonomy Cloning**: Replicate the core 16 taxonomy domains, mapping them to the new `jurisdictionCode`.
3. **Source Mapping**: Establish the Tier 1 and Tier 2 source hierarchy for the new country (e.g., Federal Government of Nigeria portals).
4. **Knowledge Population**: Begin the standard collection and verification lifecycle for the new jurisdiction.

---

## 10. Language Management

Knowledge must be accessible. The `translations` JSON field on every CKM entity supports this.
- **Primary Language**: English is the default baseline for all entities.
- **Translation Governance**: Translators work within the Admin Dashboard to populate Kiswahili, French, Somali, or local dialects.
- **Verification**: Translations must be peer-reviewed to ensure legal and procedural accuracy is not lost in translation.

---

## 11. Offline Knowledge Operations

Millions of citizens lack reliable internet. Haki Navigator solves this via Offline Packs.
- **Availability**: Core workflows, emergency contacts, and location data are bundled into downloadable SQLite/JSON packs.
- **Update Strategy**: Packs are versioned. When a citizen connects to Wi-Fi, the app checks the `ckm_offline_packs` version and delta-syncs changes.
- **Validation**: Before a Publisher approves a critical workflow change, they must trigger an Offline Pack rebuild.

---

## 12. Operational Intelligence (OPS)

Operational signals interact with official knowledge without corrupting it.
- **Separation**: A citizen reporting "The queue is long" creates an `ops_signals` record. It does not alter the `ckm_locations` official opening hours.
- **Aggregation**: The OPS engine aggregates signals to provide "Citizen Experience" scores (e.g., "Usually busy on Mondays").
- **Feedback Loop**: If OPS detects a sustained anomaly (e.g., 50 citizens report a fee has increased), it automatically triggers a Change Flag in the Governance Engine for a Researcher to investigate.

---

## 13. AI Usage Policy

AI is a powerful tool for accessibility, but it is strictly bounded by the UDRE and Governance frameworks.

**AI MAY:**
- **Explain**: Translate complex UDRE decision traces into plain-language explanations for citizens.
- **Summarize**: Condense long CKM Knowledge Articles.
- **Translate**: Assist human Translators in populating the `translations` fields.
- **Recommend**: Suggest relevant CKM entities based on search intent.

**AI MUST NEVER:**
- **Invent Facts**: AI cannot generate answers outside the CKM context.
- **Approve Knowledge**: AI cannot advance an entity's lifecycle status.
- **Change Official Records**: AI cannot write to the CKM.
- **Override Governance**: AI cannot dismiss Change Flags.
- **Modify Rules**: AI cannot alter UDRE logic trees.

---

## 14. Knowledge Population Strategy

For the initial Kenya rollout, population must follow a citizen-impact priority matrix:

1. **Phase 1: Identity & Civil Registration** (National IDs, Birth/Death Certificates, Passports). *Highest volume, highest friction.*
2. **Phase 2: Health & Emergencies** (NHIF, Hospitals, Police, Ambulances). *Highest critical need.*
3. **Phase 3: Business & Taxation** (KRA PIN, Business Registration, Licenses). *Economic enablement.*
4. **Phase 4: Land, Housing & Transport** (Title Deeds, Driving Licenses, NTSA).
5. **Phase 5: Education, Employment & Justice** (HELB, Good Conduct, Court Filing).

---

## 15. Continuous Improvement

The platform requires perpetual maintenance:
- **Freshness Audits**: Any entity untouched for 180 days automatically enters the "Stale" queue for re-verification.
- **Quality Monitoring**: The Knowledge Manager reviews the Quality Score dashboard weekly, prioritizing entities scoring below 60.
- **Long-Term Maintenance**: Country Coordinators conduct quarterly reviews of the Source Hierarchy to ensure APIs and official portals have not migrated.
