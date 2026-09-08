# Haki Navigator
# Canonical Knowledge Model (CKM)
# Universal Knowledge Architecture

**Version:** 1.0
**Status:** Ratified — Platform Constitution
**Scope:** Universal Entity Models, Behaviours, Relationships, and Extensibility Rules
**Applies To:** Database Architecture, APIs, AI Retrieval, Search, Offline Packs, Maps, Mobile Apps, Future Countries

---

## Executive Summary

The Canonical Knowledge Model (CKM) is the foundational data constitution of the Haki Navigator platform. It defines a universal knowledge architecture ensuring that every category, workflow, organisation, location, law, emergency, opportunity, contact, and service shares a consistent, predictable, and intelligent structure.

The CKM exists because complexity is the enemy of access. When a citizen in Nairobi needs to challenge an unlawful eviction, or a farmer in Kisumu needs to register a land title, or a mother in Mombasa needs to register a newborn's birth, the platform must produce an identical quality of guidance — complete, grounded in law, and actionable — regardless of the domain, the location, or the country. That guarantee is only possible if every piece of knowledge in the system follows the same canonical model.

Nothing in Haki Navigator should be a special case. Everything must inherit from reusable canonical models.

---

## Part I: Foundation

### 1.1 Design Principles

The CKM is governed by eleven non-negotiable principles that must be respected at every layer of implementation.

| Principle | Definition |
| :--- | :--- |
| **Data-First** | Logic and rules are encoded as data within the CKM, not hardcoded into application logic. Workflows can be updated without software deployments. |
| **Entity-Driven** | Every concept is a discrete, addressable entity with a unique identifier. There are no free-text locations, organisations, or laws — only structured references to canonical entities. |
| **Reusable Schemas** | Entities share common base structures through inheritance. A Ministry, a Hospital, and an NGO all inherit from the Canonical Organisation Model. |
| **Country-Independent** | The architecture assumes multi-jurisdictional operation from day one. Every entity is bound to a `Jurisdiction`, ensuring that a Kenyan workflow and a Nigerian workflow coexist without collision. |
| **Offline-Capable** | Entities define their own offline behaviour, specifying which attributes must be cached locally to allow citizens to navigate critical processes without internet connectivity. |
| **AI-Friendly** | Data structures are designed to be serialised directly into LLM context windows, enabling grounded generation, disambiguation, and intelligent search without hallucination. |
| **API-First** | The CKM is the direct blueprint for all tRPC, GraphQL, and REST APIs. Front-end clients consume a uniform graph. |
| **Retrieval-First** | The graph is optimised for traversal — finding all Services offered by an Organisation within a specific Location in under 100ms. |
| **Extensible** | New entity types or attributes can be added without breaking existing data structures or requiring destructive migrations. |
| **Multi-Language Ready** | All user-facing string attributes support a `translations` map keyed by ISO-639-1 language codes. |
| **Multi-Country Ready** | The `jurisdiction` field on every entity is the primary partition key for all queries, ensuring clean data isolation across borders. |

### 1.2 Entity Registry

The following table is the complete registry of canonical entity types in the Haki Navigator knowledge graph. Every piece of data in the platform must be classified as one of these entities.

| Entity | Category | Purpose |
| :--- | :--- | :--- |
| `Jurisdiction` | Boundary | Legal and administrative territory (Country, County, State) |
| `Administrative Area` | Boundary | Sub-national division (County, District, Ward) |
| `Person` | Actor | A citizen or user of the platform |
| `Household` | Actor | A family unit with delegated access |
| `Organisation` | Actor | Any structured group providing services or enforcing law |
| `Department` | Actor | A division within an Organisation |
| `Professional` | Actor | A licensed individual (Lawyer, Doctor, Accountant) |
| `Location` | Place | A physical place a citizen might visit |
| `Office` | Place | A specific branch of an Organisation |
| `Healthcare Facility` | Place | Hospital, Clinic, or Dispensary |
| `Education Institution` | Place | School, University, or Training Centre |
| `Court` | Place | Judicial institution |
| `Police Station` | Place | Law enforcement facility |
| `Workflow` | Process | A step-by-step guide to resolve a situation |
| `Step` | Process | A single action within a Workflow |
| `Service` | Process | A specific capability offered by an Organisation |
| `Life Event` | Process | A trigger situation (e.g., Birth, Marriage, Death) |
| `Case` | Process | An active instance of a Person executing a Workflow |
| `Appointment` | Process | A scheduled interaction with an Organisation |
| `Law` | Legal | A statute, act, or constitutional provision |
| `Regulation` | Legal | A subsidiary rule under a Law |
| `Policy` | Legal | An administrative directive |
| `Eligibility Rule` | Legal | A structured condition for accessing a Service or Opportunity |
| `Required Document` | Legal | Evidence a citizen must produce |
| `Form` | Legal | A structured document that must be completed |
| `Fee` | Legal | A monetary charge associated with a Service or Step |
| `Verification Record` | Legal | An audit trail of data freshness checks |
| `Knowledge Article` | Knowledge | Explanatory content about rights, concepts, or processes |
| `Checklist` | Knowledge | A pre-action preparation list |
| `FAQ` | Knowledge | A question-and-answer pair |
| `Media` | Knowledge | Images, videos, or audio attached to entities |
| `Opportunity` | Benefit | A grant, scholarship, tender, loan, or fellowship |
| `Funding Programme` | Benefit | A structured programme offering multiple Opportunities |
| `Emergency` | Crisis | A high-severity, time-critical situation |
| `Contact` | Communication | A method of reaching an Organisation or Person |
| `Notification` | Communication | A proactive alert sent to a Person |
| `Complaint` | Redress | A formal grievance filed by a Person |
| `Appeal` | Redress | A challenge to an adverse decision |
| `Evidence` | Redress | Documentation supporting a Case, Complaint, or Appeal |
| `Transport Route` | Navigation | A route between two Locations |
| `Map Layer` | Navigation | A geographic overlay (e.g., all courts in Nairobi) |
| `Offline Pack` | Infrastructure | A bundled cache of entities for offline use |
| `AI Recommendation` | Intelligence | A structured AI-generated suggestion |
| `Analytics Record` | Intelligence | An anonymised event for systemic analysis |

### 1.3 The Universal Relationship Graph

The entities above form a connected knowledge graph. The following table defines the primary directional relationships that power the platform's navigation and intelligence.

| From Entity | Relationship | To Entity |
| :--- | :--- | :--- |
| `Jurisdiction` | contains | `Administrative Area` |
| `Administrative Area` | contains | `Location` |
| `Organisation` | operates | `Location`, `Office` |
| `Organisation` | provides | `Service` |
| `Organisation` | oversees | `Workflow` |
| `Organisation` | regulated by | `Law` |
| `Location` | offers | `Service` |
| `Location` | situated in | `Administrative Area` |
| `Workflow` | comprises | `Step` |
| `Workflow` | requires | `Required Document`, `Form`, `Fee` |
| `Workflow` | governed by | `Law` |
| `Workflow` | executed at | `Location` |
| `Workflow` | triggered by | `Life Event` |
| `Workflow` | related to | `Workflow` |
| `Step` | performed at | `Location` |
| `Step` | requires | `Form`, `Fee` |
| `Service` | entry point for | `Workflow` |
| `Person` | initiates | `Case` |
| `Person` | belongs to | `Household` |
| `Case` | instantiates | `Workflow` |
| `Case` | logs | `Evidence`, `Verification Record` |
| `Emergency` | surfaces | `Contact` |
| `Emergency` | routes to | `Location` (Hospital, Police) |
| `Emergency` | escalates to | `Organisation` |
| `Opportunity` | provided by | `Organisation` |
| `Opportunity` | governed by | `Eligibility Rule` |
| `Opportunity` | applies via | `Workflow` |
| `Law` | applies in | `Jurisdiction` |
| `Law` | referenced by | `Knowledge Article` |
| `Contact` | belongs to | `Organisation`, `Location` |
| `Notification` | targets | `Person` |
| `Notification` | triggered by | `Case`, `Opportunity` |
| `Complaint` | filed by | `Person` |
| `Complaint` | against | `Organisation` |
| `Appeal` | challenges | `Case` decision |
| `AI Recommendation` | queries | `Workflow`, `Law`, `Location` |
| `Offline Pack` | bundles | `Workflow`, `Emergency`, `Contact`, `Location` |

---

## Part II: Core Entity Models

### 2.1 Jurisdiction Model

The `Jurisdiction` entity defines the legal and administrative boundaries within which laws, workflows, and organisations operate.

**Purpose.** To isolate knowledge and workflows by legal territory, enabling the platform to serve multiple countries from a single codebase without data contamination.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `code` | String | ISO-3166-1 alpha-2 (countries) or custom code (sub-national) |
| `name` | String | Official name |
| `type` | Enum | Country, State, County, Municipality, District |
| `parentId` | UUID | Reference to parent Jurisdiction (null for countries) |
| `currency` | String | ISO-4217 currency code (e.g., KES, NGN) |
| `languages` | Array | ISO-639-1 language codes |
| `timezone` | String | IANA timezone identifier |
| `isActive` | Boolean | Whether the platform is live in this jurisdiction |
| `metadata` | JSON | Extensible key-value store for jurisdiction-specific fields |

**Validation Rules.** The `code` field must be unique across all jurisdictions. Country-level jurisdictions must have a null `parentId`. Sub-national jurisdictions must reference a valid parent.

**Lifecycle.** Static. Created during platform expansion into a new territory. Deactivated if the platform withdraws from a market.

**AI Retrieval Behaviour.** Used as the primary filter for all vector searches to prevent cross-border hallucination. An AI query about Kenyan employment law must never surface Nigerian regulations.

### 2.2 Organisation Model

The `Organisation` model is a single reusable schema applicable to Government Ministries, Hospitals, Businesses, NGOs, Courts, Police Stations, Huduma Centres, Banks, and Utilities. Every institutional actor in the platform inherits from this model.

**Purpose.** To represent any structured group that provides services, enforces laws, or handles cases.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `name` | String | Official name |
| `acronym` | String | Common abbreviation (e.g., KRA, NHIF) |
| `type` | Enum | Government, Private, NGO, Healthcare, Judicial, Educational, Financial, Utility |
| `description` | Text | Mandate and purpose |
| `registrationNumber` | String | Official registration or gazette number |
| `status` | Enum | Active, Suspended, Dissolved |
| `jurisdictionId` | UUID | The jurisdiction this organisation operates in |
| `parentOrganisationId` | UUID | For departments and subsidiaries |
| `website` | URL | Official website |
| `verificationStatus` | Enum | Verified, Unverified, Stale |
| `lastVerifiedAt` | Timestamp | Date of last content audit |
| `metadata` | JSON | Extensible store for type-specific fields |

**Relationships.** An Organisation operates one or more `Location`s (offices, branches), provides `Service`s, oversees `Workflow`s, and is regulated by `Law`s.

**Verification Model.** Requires periodic verification of operational status and mandate. Staleness is calculated from `lastVerifiedAt`. Organisations not verified within 180 days are flagged as Stale.

**Offline Behaviour.** Core details — Name, Type, primary Contact, and primary Location — are included in the Offline Pack for the relevant jurisdiction.

### 2.3 Location Model

The `Location` model defines any physical place a citizen might need to visit or route to.

**Purpose.** To provide spatial intelligence, routing, accessibility information, and operational insights.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `name` | String | Location name (e.g., "Huduma Centre Nairobi CBD") |
| `type` | Enum | Office, Hospital, Court, Police Station, School, Bank, Utility |
| `address` | Object | Structured address (street, city, postcode) |
| `coordinates` | Object | Latitude and Longitude |
| `administrativeAreaId` | UUID | The county/district this location sits in |
| `openingHours` | Object | Structured schedule per day of week |
| `accessibility` | Object | Wheelchair access, sign language, ramp, parking |
| `operationalInsights` | Object | Peak hours, best time to visit, average wait time |
| `nearbyAlternatives` | Array | IDs of nearby Locations offering the same Service |
| `isEmergencyAccessible` | Boolean | Available 24/7 for emergencies |
| `metadata` | JSON | Extensible store |

**Navigation Behaviour.** Supports Online Directions (deep links to Google Maps, Uber, Bolt) and Offline Directions (text-based routing from major landmarks). Nearby alternatives are surfaced when a location is closed or at capacity.

**Search Behaviour.** Highly weighted in geospatial queries. A search for "nearest police station" must return results sorted by proximity to the user's `Person.primaryLocation`.

### 2.4 Contact Model

The `Contact` model represents a method of communication with an organisation, service, or emergency responder.

**Purpose.** To facilitate reliable, verified communication between citizens and institutions.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `type` | Enum | Phone, WhatsApp, SMS, Email, Website, Social |
| `value` | String | The number, address, or URL |
| `isTollFree` | Boolean | Whether the call is free for the citizen |
| `isEmergency` | Boolean | Whether this is a life-safety contact |
| `operatingHours` | Object | When this contact is monitored |
| `responseStatus` | Enum | Live, Delayed, Unavailable |
| `preferredMethod` | Boolean | Whether this is the organisation's recommended channel |
| `lastConfirmedAt` | Timestamp | Date the contact was last verified as active |
| `verifiedBy` | String | Source of verification |

**Verification Model.** Emergency contacts require monthly verification. Standard contacts require quarterly verification. Unverified contacts are flagged visually in the UI.

**Offline Behaviour.** All contacts flagged `isEmergency = true` are permanently cached on the user's device and are never subject to cache expiration.

### 2.5 Person Model

The `Person` model represents the citizen or user interacting with the platform.

**Purpose.** To manage identity, preferences, and state in a privacy-preserving manner.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Anonymised platform identifier |
| `preferredName` | String | Display name |
| `languagePreference` | String | ISO-639-1 code |
| `primaryLocation` | UUID | Reference to preferred `Administrative Area` |
| `householdId` | UUID | Optional reference to a `Household` |
| `role` | Enum | Citizen, Admin, Verifier |
| `createdAt` | Timestamp | Account creation date |

**Privacy Rules.** The platform must never store national ID numbers, biometric data, or sensitive personal information. The `Person` model is intentionally minimal. All sensitive context is held within `Case` entities, which are owned by the person and can be deleted on request.

**Lifecycle.** Created on registration. All associated `Case` data can be purged upon explicit user request, in compliance with applicable data protection legislation.

---

## Part III: Workflow, Service, and Process Models

### 3.1 Workflow Model

The `Workflow` is the central operational entity of Haki Navigator. Every process — from applying for a passport to challenging an eviction — inherits from this canonical model.

**Purpose.** To provide a step-by-step, deterministic, legally grounded guide for navigating bureaucratic, legal, or administrative processes.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `title` | String | Name of the workflow |
| `situation` | Text | The triggering human situation (plain language) |
| `purpose` | Text | What the workflow achieves |
| `eligibility` | Text | Who can use this workflow |
| `estimatedDays` | Integer | Typical duration in calendar days |
| `officialFees` | Array | Structured `Fee` objects |
| `expectedOutputs` | Array | Documents or outcomes produced on completion |
| `citizenRights` | Text | Rights the citizen holds during this process |
| `citizenObligations` | Text | Responsibilities the citizen must fulfil |
| `warnings` | Array | Common failure modes, scams, or delays |
| `dos` | Array | Recommended actions |
| `donts` | Array | Actions to avoid |
| `completionCriteria` | Text | How the citizen knows they are done |
| `verificationStatus` | Enum | Verified, Unverified, Stale, Critical |
| `lastVerifiedAt` | Timestamp | Date of last content audit |
| `offlineAvailable` | Boolean | Whether this workflow is bundled in Offline Packs |
| `trackingSupported` | Boolean | Whether the Case model tracks progress |
| `notificationSupported` | Boolean | Whether the platform sends reminders |
| `riskIndicators` | Array | Signals that suggest the process may fail |
| `successIndicators` | Array | Signals that the process is on track |
| `jurisdictionId` | UUID | The jurisdiction this workflow applies in |
| `metadata` | JSON | Extensible store |

**Relationships.** A Workflow comprises multiple `Step`s, requires `Required Document`s and `Form`s, is overseen by one or more `Organisation`s, is executed at `Location`s, is governed by `Law`s, and is triggered by specific `Life Event`s or `Situation`s.

**AI Guidance.** The `situation` field is the primary semantic anchor for LLM matching. When a user describes their problem in natural language, the AI matches it against the `situation` field across all workflows in the relevant jurisdiction.

**Offline Behaviour.** The entire workflow structure — including steps, document checklists, fees, and contacts — is bundled into Offline Packs for high-demand workflows.

### 3.2 Step Model

A `Workflow` is composed of sequential or parallel `Step`s.

**Purpose.** To break down complex workflows into actionable, trackable micro-actions.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `workflowId` | UUID | Parent workflow |
| `title` | String | Action name |
| `description` | Text | Full explanation of what to do |
| `order` | Integer | Sequence number |
| `isMandatory` | Boolean | Whether this step can be skipped |
| `actionType` | Enum | Submit, Pay, Attend, Wait, Download, Upload, Call |
| `timeEstimate` | String | Duration for this specific step |
| `institution` | String | The organisation responsible for this step |
| `requiredDocuments` | Array | Documents needed for this step |
| `fees` | Array | Fees payable at this step |
| `commonFailures` | Array | Known reasons this step fails |
| `officialUrl` | URL | Direct link to the relevant portal or form |
| `provenanceSource` | String | Source of the information |
| `lastVerifiedAt` | Timestamp | Date of last content audit |

**Tracking Support.** Users can mark a step as Not Started, In Progress, Blocked (with a recorded reason), or Completed. Blocked steps trigger a `Notification` to the user and are surfaced on the home screen.

### 3.3 Service Model

A `Service` represents a specific capability offered by an organisation, which may or may not require a full multi-step workflow.

**Purpose.** To catalogue the discrete capabilities of institutions.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `name` | String | Service name |
| `description` | Text | What the service provides |
| `type` | Enum | Administrative, Healthcare, Legal, Financial, Educational |
| `availability` | Enum | Available, Suspended, Seasonal |
| `organisationId` | UUID | The providing organisation |
| `locationIds` | Array | Locations where this service is offered |
| `workflowId` | UUID | The workflow this service initiates (if applicable) |

**Search Behaviour.** Highly indexed for intent-based queries such as "Where can I get a document notarised?" or "Which hospitals offer dialysis in Nairobi?".

### 3.4 Life Event Model

A `Life Event` is a significant personal milestone that triggers one or more workflows.

**Purpose.** To provide a citizen-centric entry point into the platform, as opposed to an institution-centric one.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `name` | String | Event name (e.g., "Birth of a Child") |
| `description` | Text | What this life event entails |
| `relatedWorkflows` | Array | Workflows triggered by this event |
| `urgency` | Enum | Immediate, Within 30 Days, Within 90 Days, Anytime |

---

## Part IV: Legal, Compliance, and Knowledge Models

### 4.1 Law Model

The `Law` entity represents the legal framework — statutes, acts, constitutional provisions, or policies — that governs rights and obligations.

**Purpose.** To ground all platform guidance in verifiable legal authority and prevent the AI from generating synthetic legal advice.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `title` | String | Full official title |
| `citation` | String | Reference number or gazette citation |
| `type` | Enum | Act, Regulation, Policy, Constitution, International Treaty |
| `effectiveDate` | Date | When the law came into force |
| `status` | Enum | Active, Repealed, Amended, Superseded |
| `summary` | Text | Plain language explanation |
| `fullTextUrl` | URL | Link to official gazette or legal database |
| `jurisdictionId` | UUID | The jurisdiction this law applies in |
| `relatedLaws` | Array | IDs of related or superseding laws |

**AI Retrieval Behaviour.** The `summary` field is embedded as a vector and serves as the primary source of truth for rights-based queries. The AI must cite the `citation` field whenever it references a law.

### 4.2 Required Document Model

The `Required Document` entity defines the evidence a citizen must produce to satisfy a workflow step.

**Purpose.** To create reusable, verifiable checklists of prerequisites.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `name` | String | Document name (e.g., "National Identity Card") |
| `description` | Text | What it is and where to obtain it |
| `formatRequirements` | String | Original, Certified Copy, PDF, Notarised |
| `validityPeriod` | String | e.g., "Issued within the last 3 months" |
| `digitalAccepted` | Boolean | Whether a digital copy is sufficient |
| `issuingOrganisationId` | UUID | The organisation that issues this document |

### 4.3 Form Model

The `Form` entity represents a structured document that must be completed and submitted.

**Purpose.** To provide citizens with direct, verified access to official paperwork.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `title` | String | Form name |
| `formNumber` | String | Official reference number (e.g., "Form 1A") |
| `downloadUrl` | URL | Link to the official PDF |
| `submissionMethod` | Enum | Online Portal, Physical Drop-Off, Email, Both |
| `filingFee` | Object | Associated `Fee` object |
| `lastVerifiedAt` | Timestamp | Date the download link was last confirmed active |

**Offline Behaviour.** Highly requested forms are cached as offline PDFs within the mobile application. The `lastVerifiedAt` date is displayed to the user so they know how current the cached version is.

### 4.4 Knowledge Article Model

The `Knowledge Article` represents explanatory content that educates citizens on their rights, obligations, and systemic concepts.

**Purpose.** To answer broad "How does X work?" or "What are my rights regarding Y?" questions.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `title` | String | Article title |
| `summary` | Text | Executive overview (2–3 sentences) |
| `body` | Text | Full explanation in Markdown |
| `plainLanguageVersion` | Text | Simplified version for accessibility |
| `faqs` | Array | Embedded `FAQ` objects |
| `relatedLaws` | Array | Referenced `Law` IDs |
| `relatedWorkflows` | Array | Referenced `Workflow` IDs |
| `relatedOrganisations` | Array | Referenced `Organisation` IDs |
| `media` | Array | Attached `Media` objects |
| `downloads` | Array | Attached `Form` or document download links |
| `lastVerifiedAt` | Timestamp | Date of last content audit |
| `verifiedBy` | String | Source of verification |

---

## Part V: Case, Emergency, Opportunity, and Notification Models

### 5.1 Case Model

The `Case` entity represents an active instance of a `Person` executing a `Workflow`.

**Purpose.** To track a citizen's progress through a bureaucratic or legal journey, enabling resumption across devices and proactive assistance.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `resumeCode` | String | Human-readable code for cross-device resumption |
| `personId` | UUID | The citizen who owns this case |
| `workflowId` | UUID | The workflow being followed |
| `status` | Enum | Not Started, In Progress, Blocked, Completed, Abandoned |
| `currentStepId` | UUID | Pointer to the active Step |
| `blockReason` | Text | Recorded reason if status is Blocked |
| `startedAt` | Timestamp | When the case was initiated |
| `completedAt` | Timestamp | When the case was resolved |
| `lastActivityAt` | Timestamp | Last interaction date |
| `notes` | Text | User-recorded notes |
| `evidence` | Array | Attached `Evidence` objects |

**Lifecycle.** Created when a user starts a workflow. Transitions through states via the journey state machine. Archived after 12 months of inactivity. Permanently deleted upon user request.

### 5.2 Emergency Model

The `Emergency` model defines high-stakes, time-critical situations where standard workflow navigation is insufficient.

**Purpose.** To provide immediate, life-saving, or rights-preserving guidance and routing.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `situationType` | String | e.g., "Medical Emergency", "Police Arrest", "GBV" |
| `severity` | Enum | Critical, High, Medium |
| `immediateActions` | Array | Ordered survival or legal triage steps |
| `safetyProtocol` | Text | Do's and Don'ts |
| `evidenceGuidance` | Text | What to record or photograph immediately |
| `escalationPath` | Array | Ordered list of escalation contacts and organisations |
| `recoveryGuidance` | Text | What to do after the immediate crisis |
| `jurisdictionId` | UUID | The jurisdiction this emergency applies in |

**Offline Behaviour.** All emergency protocols and critical contacts are permanently cached on the user's device and are never subject to cache expiration. The Emergency screen must be accessible without any network request.

**Navigation Behaviour.** Bypasses standard search entirely. Triggered via a dedicated panic button in the UI that is always visible, regardless of the current screen.

### 5.3 Opportunity Model

The `Opportunity` model represents positive interventions — grants, scholarships, tenders, loans, or fellowships — that citizens can apply for.

**Purpose.** To proactively surface economic and educational advancement options matched to the citizen's profile.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `title` | String | Opportunity name |
| `description` | Text | Full description |
| `type` | Enum | Grant, Loan, Scholarship, Tender, Fellowship, Job |
| `provider` | String | Providing organisation name |
| `organisationId` | UUID | Reference to `Organisation` |
| `value` | String | Financial amount or non-monetary benefit |
| `deadline` | Timestamp | Application closing date |
| `eligibilityRules` | Array | Structured `Eligibility Rule` objects |
| `applicationUrl` | URL | Direct link to apply |
| `applicationWorkflowId` | UUID | Optional workflow for complex applications |
| `jurisdictionId` | UUID | The jurisdiction this opportunity is available in |
| `isActive` | Boolean | Whether the opportunity is currently open |

**AI Retrieval Behaviour.** The recommendation engine matches `Eligibility Rule`s against the `Person`'s profile (age, location, gender, sector) to surface relevant opportunities without the user needing to search.

### 5.4 Eligibility Rule Model

The `Eligibility Rule` is a structured condition that determines whether a `Person` qualifies for an `Opportunity` or `Service`.

**Purpose.** To enable automated matching and filtering without free-text parsing.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `field` | Enum | Age, Gender, County, Income, Business Type, Disability Status |
| `operator` | Enum | Equals, GreaterThan, LessThan, In, NotIn |
| `value` | Any | The comparison value |

### 5.5 Notification Model

The `Notification` entity governs how the platform communicates asynchronously with the citizen.

**Purpose.** To alert users of deadline approaches, status changes, blocked cases, or new opportunities.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `personId` | UUID | Target citizen |
| `type` | Enum | Reminder, Alert, OpportunityMatch, SystemUpdate, BlockedCase |
| `message` | Text | The alert content |
| `deliveryChannel` | Enum | In-App, SMS, WhatsApp, Email |
| `scheduledAt` | Timestamp | When to send |
| `deliveredAt` | Timestamp | When it was actually sent |
| `readAt` | Timestamp | When the user acknowledged it |
| `triggerEntityId` | UUID | The Case or Opportunity that triggered this notification |

### 5.6 Complaint and Appeal Models

The `Complaint` and `Appeal` models provide citizens with structured redress mechanisms.

**Complaint.** Filed by a `Person` against an `Organisation` for failure to deliver a service, misconduct, or rights violation. Contains: `situationDescription`, `evidenceIds`, `organisationId`, `status` (Open, In Review, Resolved, Dismissed), and `resolution`.

**Appeal.** Filed by a `Person` to challenge an adverse decision made during a `Case`. Contains: `caseId`, `grounds` (the legal or procedural basis for the challenge), `supportingDocuments`, `targetOrganisationId`, and `status`.

---

## Part VI: AI, Search, Offline, Analytics, and Extensibility Models

### 6.1 AI Recommendation and Retrieval Model

The `AI Recommendation` entity defines how the LLM interacts with the CKM to generate grounded, hallucination-free guidance.

**Purpose.** To structure the context window for the AI, ensuring it only advises based on verified CKM entities.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `queryText` | String | The citizen's original natural language input |
| `jurisdictionId` | UUID | Used to filter all retrieval to the correct territory |
| `matchedWorkflows` | Array | Top-N `Workflow` IDs ranked by semantic similarity |
| `matchedLaws` | Array | Relevant `Law` IDs |
| `confidenceScore` | Float | 0.0–1.0; below 0.6 triggers human handoff |
| `disambiguationQuestion` | String | If confidence is low, the clarifying question to ask |
| `recommendedAction` | Enum | StartWorkflow, ReadArticle, CallContact, Escalate |

**Validation Rules.** The AI is strictly prohibited from generating synthetic workflows. It may only orchestrate and explain existing `Workflow` entities from the CKM. If no matching workflow exists, it must surface the human handoff options defined in the `Emergency` or `Contact` models.

### 6.2 Offline Pack Model

The `Offline Pack` dictates how knowledge is bundled for users without internet access.

**Purpose.** To ensure critical justice and administrative navigation remains accessible in low-connectivity environments.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `version` | String | Semantic version number |
| `jurisdictionId` | UUID | The territory this pack covers |
| `sizeKb` | Integer | File size in kilobytes |
| `includedWorkflowIds` | Array | High-demand workflows bundled in this pack |
| `includedEmergencyIds` | Array | All emergency protocols |
| `includedContactIds` | Array | All emergency and critical service contacts |
| `generatedAt` | Timestamp | When this pack was built |
| `expiresAt` | Timestamp | When the cached data is considered too stale |

**Lifecycle.** Generated server-side on a weekly schedule. Downloaded by the mobile client on Wi-Fi. Auto-purges upon expiration to prevent the dissemination of outdated legal advice.

### 6.3 Analytics Record Model

The `Analytics Record` tracks systemic friction without compromising individual privacy.

**Purpose.** To identify broken government processes, failing institutions, and highly requested services, enabling data-driven advocacy and platform improvement.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `eventType` | Enum | WorkflowStarted, StepBlocked, SearchFailed, EmergencyTriggered |
| `entityType` | String | The type of entity involved |
| `entityId` | UUID | The specific entity (Workflow, Organisation, Location) |
| `anonymisedRegion` | String | County or region level only — never precise location |
| `timestamp` | Timestamp | When the event occurred |

**Privacy Rules.** All PII must be stripped before writing to the analytics store. The `personId` field must never appear in an `Analytics Record`. Aggregated patterns — not individual records — are the unit of analysis.

### 6.4 Verification Record Model

The `Verification Record` provides an audit trail for all data freshness checks.

**Purpose.** To maintain trust in the platform's information by tracking when and by whom each piece of knowledge was last confirmed accurate.

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `id` | UUID | Unique identifier |
| `entityType` | String | The type of entity being verified |
| `entityId` | UUID | The specific entity |
| `status` | Enum | Pending, InReview, Verified, Rejected |
| `verifiedBy` | String | Source (Official Website, Government Gazette, Field Agent) |
| `notes` | Text | Verification notes |
| `requestedAt` | Timestamp | When verification was requested |
| `resolvedAt` | Timestamp | When verification was completed |

### 6.5 Extensibility Model

The CKM is designed to evolve over decades. The following rules govern how the model grows without breaking existing consumers.

**Rule 1 — Never break existing APIs.** New attributes must be added as optional fields or placed within the `metadata` JSON payload present on every core entity. Existing fields must never be renamed or removed without a deprecation period of at least 12 months.

**Rule 2 — Entity inheritance over bespoke tables.** If a new concept emerges — for example, a "Digital Nomad Visa" — it must inherit from the existing `Workflow` model and use `metadata` for its unique fields, rather than creating a bespoke schema.

**Rule 3 — Jurisdictional isolation via metadata.** If a new country requires a unique attribute (e.g., "BVN" in Nigeria versus "ID Number" in Kenya), it is handled via the `metadata` JSON field scoped to that `Jurisdiction`, not via a new database column.

**Rule 4 — Schema versioning.** Every entity carries a `schemaVersion` field. When a breaking change is unavoidable, the version is incremented and both versions are supported simultaneously during a migration window.

**Rule 5 — Taxonomy-first expansion.** New categories, domains, workflows, and services are added via the `taxonomy_categories` table. No application code change is required to introduce a new navigational category.

---

## Conclusion

The Canonical Knowledge Model establishes a rigorous, data-first constitution for Haki Navigator. By requiring every concept — from a Supreme Court ruling to a local hospital's phone number — to conform to a predictable, interconnected graph, the platform guarantees that citizens receive accurate, actionable, and intelligent guidance regardless of the complexity of their situation, their location, or their language.

This architecture is built to scale across millions of entities and multiple nations. The CKM is not a database schema. It is a contract — a shared understanding of what every piece of knowledge in the system is, what it contains, how it connects, and how it behaves. Every database table, every API endpoint, every AI prompt, and every offline pack must be a faithful implementation of this contract.

Think in decades, not MVPs.
