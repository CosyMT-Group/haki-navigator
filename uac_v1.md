# HAKI NAVIGATOR
# UNIVERSAL ATTRIBUTE CATALOGUE (UAC)
## Version 1.0

---

## Chapter 1: UAC Principles

The Universal Attribute Catalogue (UAC) serves as the definitive reference for the informational properties of all entities within human civilisation. It is designed to be the foundational layer from which the Database Architecture Constitution (DAC) will be generated. The UAC is governed by the following core principles:

1.  **Universality:** Attributes must transcend specific legal jurisdictions, countries, and cultural norms. They must be applicable globally.
2.  **Temporal Stability:** The model is designed for a 50+ year lifespan. Attributes must accommodate historical data, current states, and future, unknown variations without requiring structural redesign.
3.  **Ontological Rigour:** Attributes must be semantically precise, unambiguously defined, and strictly separated from the entities they describe.
4.  **Technological Agnosticism:** The catalogue defines *what* information exists, not *how* it is stored (e.g., relational, graph, document). It is independent of specific database management systems or programming languages.
5.  **Extensibility by Design:** New services, domains, or organizational types must be accommodated by adding new attribute instances or combining existing ones, rather than creating new structural categories.
6.  **AI and Trust Readiness:** Every attribute must be evaluable for provenance, confidence, and trust. The model inherently supports vector embeddings and semantic relationships required by advanced AI systems.

## Chapter 2: Attribute Classification Framework

To manage the vast complexity of civilisational data, every attribute in the UAC is classified according to a strict framework. This framework ensures consistency and enables automated schema generation.

### 2.1. Structural Definition

For every attribute, the following metadata is defined:

*   **Attribute ID:** A unique, hierarchical identifier (e.g., `UAC-CORE-ID-001`).
*   **Attribute Name:** A concise, human-readable name.
*   **Definition:** A precise, unambiguous description of the attribute's meaning.
*   **Purpose:** The functional or civic reason the attribute exists.
*   **Applicable Entities:** The types of entities (from the Universal Entity Catalogue) to which this attribute applies.
*   **Domain:** The primary civilisational domain (e.g., Identity, Geography, Legal).
*   **Attribute Category:** The logical grouping (e.g., Classification, Location, Contact, Metadata).
*   **Data Nature:** The fundamental data type (e.g., Primitive value, Reference, Collection, Event).
*   **Cardinality:** The occurrence constraints (e.g., Single, Multiple, Optional, Required).
*   **Temporal Behaviour:** How the attribute changes over time (e.g., Static, Historical, Time-varying).
*   **Sensitivity Classification:** The data privacy and security level (e.g., Public, Internal, Confidential, Highly Sensitive).
*   **Governance Requirements:** Rules regarding verification, auditing, and source attribution.
*   **Relationship Dependencies:** Connections to other entities or attributes.

### 2.2. Data Nature Classifications

The UAC recognizes the following fundamental natures of data:

| Nature | Description | Example |
| :--- | :--- | :--- |
| **Primitive Value** | A fundamental data point (string, number, boolean, date). | Date of Birth |
| **Reference** | A link or pointer to another distinct entity. | Country of Citizenship (points to a Geography entity) |
| **Collection** | A structured set of values or references. | List of spoken languages |
| **Relationship** | A complex connection between entities, often possessing its own attributes (e.g., start date, role). | Employment relationship (Person to Organization) |
| **Event** | A temporal occurrence affecting an entity. | Registration date, Transaction timestamp |
| **Document** | A complex, often unstructured or semi-structured digital asset. | PDF of a contract, Image of an ID |
| **Measurement** | A quantifiable observation, including units. | Area in hectares, Temperature in Celsius |

### 2.3. Sensitivity Classifications

| Level | Description | Example |
| :--- | :--- | :--- |
| **Public** | Information freely available without restriction. | Organization name, Public laws |
| **Internal** | Information available within an organization or system but not publicly. | Internal department codes |
| **Confidential** | Information restricted to specific individuals or roles. | Financial transactions, Personal contact details |
| **Highly Sensitive** | Information requiring strict legal and technical safeguards. | Medical records, Biometric data |

## Chapter 3: Universal Core Attributes

Before defining domain-specific attributes, the UAC establishes a set of Universal Core Attributes. These apply to *every* entity across all domains. They form the foundational metadata layer required for trust, auditability, and temporal management.

### 3.1. Core Identity Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-CORE-ID-001` | Global Identifier | A universally unique, immutable identifier (e.g., UUIDv7). | Primitive (UUID) | Single, Required | Static | Internal |
| `UAC-CORE-ID-002` | Canonical Name | The primary, standardized human-readable name or title. | Primitive (String) | Single, Required | Time-varying | Public |
| `UAC-CORE-ID-003` | System Slug | A URL-friendly, unique string representation of the entity. | Primitive (String) | Single, Required | Static | Public |

### 3.2. Core Temporal Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-CORE-TMP-001` | Created At | The exact timestamp when the entity record was first instantiated in the system. | Event (Timestamp) | Single, Required | Static | Internal |
| `UAC-CORE-TMP-002` | Updated At | The exact timestamp of the most recent modification to any attribute of the entity. | Event (Timestamp) | Single, Required | Time-varying | Internal |
| `UAC-CORE-TMP-003` | Effective From | The date/time when the entity's current state became valid in the real world. | Event (Timestamp) | Single, Optional | Historical | Public/Confidential |
| `UAC-CORE-TMP-004` | Effective To | The date/time when the entity's current state ceased to be valid. | Event (Timestamp) | Single, Optional | Historical | Public/Confidential |

### 3.3. Core Governance and Trust Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-CORE-GOV-001` | Status | The current operational state of the entity (e.g., DRAFT, ACTIVE, ARCHIVED). | Primitive (Enum) | Single, Required | Time-varying | Public/Internal |
| `UAC-CORE-GOV-002` | Verification State | The level of trust or verification achieved (e.g., UNVERIFIED, PENDING, VERIFIED). | Primitive (Enum) | Single, Required | Time-varying | Internal |
| `UAC-CORE-GOV-003` | Provenance Hash | A cryptographic hash verifying the origin and integrity of the entity's core data. | Primitive (String) | Single, Optional | Time-varying | Internal |
| `UAC-CORE-GOV-004` | Semantic Embedding | A high-dimensional vector representation (e.g., VECTOR(1536)) for AI semantic search and routing. | Collection (Float Array) | Single, Optional | Time-varying | Internal |

---
## Chapter 4: Human Civilisation Domain

This domain catalogues the fundamental attributes that describe an individual human being, their identity, demographics, and core lifecycle events.

### 4.1. Person Entity Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-HUM-PER-001` | Full Legal Name | The complete name as recognized by the primary issuing legal authority. | Primitive (String) | Single, Required | Historical | Confidential |
| `UAC-HUM-PER-002` | Preferred Name | The name the individual chooses to be addressed by in daily interactions. | Primitive (String) | Single, Optional | Time-varying | Internal |
| `UAC-HUM-PER-003` | Date of Birth | The recorded date on which the individual was born. | Primitive (Date) | Single, Required | Static | Confidential |
| `UAC-HUM-PER-004` | Place of Birth | The geographical location (reference to Geography domain) where the birth occurred. | Reference | Single, Optional | Static | Confidential |
| `UAC-HUM-PER-005` | Gender Identity | The individual's self-identified or legally recognized gender. | Primitive (Enum) | Single, Optional | Time-varying | Highly Sensitive |
| `UAC-HUM-PER-006` | Primary Nationality | The primary country of citizenship (reference to Geography domain). | Reference | Single, Required | Historical | Confidential |
| `UAC-HUM-PER-007` | Spoken Languages | A collection of languages the individual can communicate in, optionally with proficiency levels. | Collection | Multiple, Optional | Time-varying | Internal |
| `UAC-HUM-PER-008` | Date of Death | The legally recorded date of the individual's passing, if applicable. | Primitive (Date) | Single, Optional | Static | Confidential |

### 4.2. Identity Document Attributes

These attributes describe the physical or digital artifacts used to prove identity.

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-HUM-ID-001` | Document Type | The classification of the identity document (e.g., National ID, Passport, Driver's License). | Primitive (Enum) | Single, Required | Static | Internal |
| `UAC-HUM-ID-002` | Document Number | The unique alphanumeric identifier assigned to the document. | Primitive (String) | Single, Required | Static | Highly Sensitive |
| `UAC-HUM-ID-003` | Issuing Authority | The organization or jurisdiction that issued the document (reference to Organization or Geography domain). | Reference | Single, Required | Static | Internal |
| `UAC-HUM-ID-004` | Issue Date | The date the document was officially granted. | Primitive (Date) | Single, Required | Static | Confidential |
| `UAC-HUM-ID-005` | Expiry Date | The date the document ceases to be valid. | Primitive (Date) | Single, Optional | Static | Confidential |

## Chapter 5: Family & Household Domain

This domain captures the structures, relationships, and dependencies that form domestic units.

### 5.1. Household Entity Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-FAM-HOU-001` | Household Designation | A descriptive name or identifier for the household unit (e.g., "The Smith Family"). | Primitive (String) | Single, Optional | Time-varying | Internal |
| `UAC-FAM-HOU-002` | Primary Residence | The primary physical address associated with the household (reference to Geography domain). | Reference | Single, Required | Historical | Confidential |
| `UAC-FAM-HOU-003` | Household Size | The total number of individuals currently residing in or belonging to the household unit. | Primitive (Integer) | Single, Required | Time-varying | Internal |

### 5.2. Relationship Attributes

These attributes describe the connections between individuals within families or households.

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-FAM-REL-001` | Relationship Type | The nature of the connection (e.g., Parent, Child, Spouse, Sibling, Guardian). | Primitive (Enum) | Single, Required | Static | Confidential |
| `UAC-FAM-REL-002` | Source Person | The individual from whom the relationship originates (reference to Human domain). | Reference | Single, Required | Static | Confidential |
| `UAC-FAM-REL-003` | Target Person | The individual to whom the relationship is directed (reference to Human domain). | Reference | Single, Required | Static | Confidential |
| `UAC-FAM-REL-004` | Legal Status | Indicates if the relationship is legally recognized (e.g., legally married vs. common law). | Primitive (Boolean) | Single, Required | Historical | Confidential |

## Chapter 6: Organisations Domain

This domain covers all forms of collective human enterprise, including corporations, NGOs, institutions, and associations.

### 6.1. Organization Core Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-ORG-COR-001` | Legal Name | The official, registered name of the organization. | Primitive (String) | Single, Required | Historical | Public |
| `UAC-ORG-COR-002` | Organization Type | The fundamental classification (e.g., Private Company, NGO, Public Hospital, University). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-ORG-COR-003` | Registration Number | The unique identifier assigned by the primary incorporating authority. | Primitive (String) | Single, Required | Static | Public |
| `UAC-ORG-COR-004` | Date of Incorporation | The date the organization was legally established. | Primitive (Date) | Single, Optional | Static | Public |
| `UAC-ORG-COR-005` | Primary Industry Sector | The main economic or operational sector the organization operates within (e.g., Healthcare, Finance, Agriculture). | Primitive (Enum) | Single, Required | Time-varying | Public |
| `UAC-ORG-COR-006` | Operating Status | The current legal and operational state (e.g., Active, Dissolved, In Receivership). | Primitive (Enum) | Single, Required | Historical | Public |

### 6.2. Organizational Structure Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-ORG-STR-001` | Parent Organization | A reference to a controlling or holding entity, establishing a hierarchy. | Reference | Single, Optional | Historical | Public/Internal |
| `UAC-ORG-STR-002` | Ultimate Beneficial Owner | A reference to the human(s) or entity that ultimately owns or controls the organization. | Reference | Multiple, Optional | Historical | Confidential |

## Chapter 7: Government Domain

This domain specifically addresses the structures, authorities, and jurisdictions of state actors.

### 7.1. Government Entity Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-GOV-ENT-001` | Agency Name | The official name of the government ministry, department, or agency. | Primitive (String) | Single, Required | Historical | Public |
| `UAC-GOV-ENT-002` | Level of Government | The tier of operation (e.g., National, Federal, State, Provincial, County, Municipal). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-GOV-ENT-003` | Mandate Description | A textual description of the legal or constitutional responsibility of the agency. | Primitive (Text) | Single, Required | Time-varying | Public |
| `UAC-GOV-ENT-004` | Enabling Legislation | A reference to the specific law or act that established the agency (reference to Legal domain). | Reference | Multiple, Optional | Static | Public |

### 7.2. Public Office Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-GOV-OFF-001` | Office Title | The formal title of the position (e.g., Minister of Health, Mayor). | Primitive (String) | Single, Required | Static | Public |
| `UAC-GOV-OFF-002` | Current Holder | A reference to the human currently occupying the office. | Relationship | Single, Optional | Historical | Public |
| `UAC-GOV-OFF-003` | Term Limit | The legally defined maximum duration for holding the office, if applicable. | Primitive (Integer) | Single, Optional | Static | Public |

## Chapter 8: Geography Domain

This domain defines the spatial and locational attributes required to anchor entities in the physical world.

### 8.1. Location Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-GEO-LOC-001` | Coordinates | The precise geospatial point, typically expressed in latitude and longitude (e.g., WGS84). | Primitive (Point) | Single, Required | Static | Internal |
| `UAC-GEO-LOC-002` | Plus Code | The Open Location Code representing the specific area. | Primitive (String) | Single, Optional | Static | Public |
| `UAC-GEO-LOC-003` | Address Line 1 | The primary street address or building identifier. | Primitive (String) | Single, Optional | Time-varying | Public/Confidential |
| `UAC-GEO-LOC-004` | Postal Code | The alphanumeric code used for mail routing. | Primitive (String) | Single, Optional | Static | Public |

### 8.2. Jurisdiction Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-GEO-JUR-001` | Jurisdiction Name | The official name of the geographical administrative area (e.g., "Nairobi County", "Republic of Kenya"). | Primitive (String) | Single, Required | Historical | Public |
| `UAC-GEO-JUR-002` | Boundary Geometry | The complex polygon or multipolygon defining the exact borders of the jurisdiction. | Primitive (Geometry) | Single, Required | Historical | Public |
| `UAC-GEO-JUR-003` | ISO 3166 Code | The standardized international code for countries and subdivisions. | Primitive (String) | Single, Optional | Static | Public |

---
## Chapter 9: Services Domain

This domain catalogues the attributes defining offerings provided by organizations (public or private) to individuals or other entities.

### 9.1. Service Definition Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-SRV-DEF-001` | Service Name | The formal, recognizable title of the service offering. | Primitive (String) | Single, Required | Time-varying | Public |
| `UAC-SRV-DEF-002` | Provider Organization | The entity responsible for delivering the service (reference to Organization domain). | Reference | Single, Required | Static | Public |
| `UAC-SRV-DEF-003` | Service Description | A detailed, plain-language explanation of what the service entails. | Primitive (Text) | Single, Required | Time-varying | Public |
| `UAC-SRV-DEF-004` | Delivery Channels | The mediums through which the service can be accessed (e.g., In-person, Online, Mobile App, USSD). | Collection (Enum) | Multiple, Required | Time-varying | Public |
| `UAC-SRV-DEF-005` | Cost Structure | The pricing model applied to the service (e.g., Free, Fixed Fee, Variable, Means-tested). | Primitive (Enum) | Single, Required | Time-varying | Public |
| `UAC-SRV-DEF-006` | Base Fee Amount | The standard monetary cost associated with the service, if applicable. | Primitive (Numeric) | Single, Optional | Time-varying | Public |

### 9.2. Eligibility and Requirement Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-SRV-REQ-001` | Eligibility Criteria | A structured set of rules defining who is permitted to access the service. | Document (JSON) | Single, Required | Time-varying | Public |
| `UAC-SRV-REQ-002` | Required Documents | A list of identity or supporting documents necessary to process a service request. | Collection (Enum) | Multiple, Optional | Time-varying | Public |
| `UAC-SRV-REQ-003` | Estimated Processing Time | The expected duration from application to fulfillment, typically expressed in days. | Primitive (Integer) | Single, Optional | Time-varying | Public |

## Chapter 10: Workflows Domain

This domain models the step-by-step progression of civic journeys, applications, and systemic processes.

### 10.1. Workflow Template Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-WRK-TPL-001` | Template Name | The title of the predefined workflow structure. | Primitive (String) | Single, Required | Static | Internal |
| `UAC-WRK-TPL-002` | Associated Service | The specific service this workflow facilitates (reference to Services domain). | Reference | Single, Required | Static | Internal |
| `UAC-WRK-TPL-003` | Process Schema | The definitive structural map of nodes (steps) and edges (transitions) governing the workflow. | Document (JSON) | Single, Required | Historical | Internal |

### 10.2. Workflow Instance Attributes

These attributes describe a specific execution of a workflow by a user.

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-WRK-INS-001` | Initiator | The individual or entity that started the workflow instance. | Reference | Single, Required | Static | Confidential |
| `UAC-WRK-INS-002` | Current State | The present status of the instance (e.g., In Progress, Under Review, Approved, Rejected). | Primitive (Enum) | Single, Required | Time-varying | Confidential |
| `UAC-WRK-INS-003` | Active Node | The specific step within the template schema where the instance is currently paused or executing. | Primitive (String) | Single, Optional | Time-varying | Internal |
| `UAC-WRK-INS-004` | Completion Deadline | The mandated or expected date/time by which the workflow must conclude. | Primitive (Timestamp) | Single, Optional | Time-varying | Confidential |

## Chapter 11: Legal Systems Domain

This domain covers the laws, regulations, rights, and judicial processes that govern society.

### 11.1. Legislation Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-LEG-LAW-001` | Law Title | The formal, official title of the act, statute, or regulation. | Primitive (String) | Single, Required | Static | Public |
| `UAC-LEG-LAW-002` | Citation | The standard legal reference format for the law (e.g., "Cap. 400 Laws of Kenya"). | Primitive (String) | Single, Required | Static | Public |
| `UAC-LEG-LAW-003` | Enactment Year | The year the legislation was originally passed into law. | Primitive (Integer) | Single, Required | Static | Public |
| `UAC-LEG-LAW-004` | Applicable Jurisdiction | The geographical or administrative area where the law is enforceable (reference to Geography domain). | Reference | Single, Required | Static | Public |
| `UAC-LEG-LAW-005` | Full Text | The complete, authoritative text of the legislation. | Document (HTML/Text) | Single, Required | Historical | Public |

### 11.2. Legal Case Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-LEG-CAS-001` | Case Number | The unique identifier assigned by the court or tribunal. | Primitive (String) | Single, Required | Static | Public/Confidential |
| `UAC-LEG-CAS-002` | Case Type | The classification of the legal matter (e.g., Civil, Criminal, Constitutional, Family). | Primitive (Enum) | Single, Required | Static | Public/Internal |
| `UAC-LEG-CAS-003` | Adjudicating Body | The specific court, tribunal, or authority handling the case (reference to Organization domain). | Reference | Single, Required | Time-varying | Public |
| `UAC-LEG-CAS-004` | Case Status | The current stage of the judicial process (e.g., Filed, Hearing, Judgment Reserved, Closed). | Primitive (Enum) | Single, Required | Time-varying | Public/Confidential |

## Chapter 12: Economic Systems Domain

This domain catalogues attributes related to markets, transactions, products, and commercial interactions.

### 12.1. Commercial Entity Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-ECO-COM-001` | Business Tax ID | The primary identification number used for tax purposes (e.g., KRA PIN, EIN). | Primitive (String) | Single, Required | Static | Confidential |
| `UAC-ECO-COM-002` | Annual Revenue Band | A categorical estimation of the entity's gross yearly income. | Primitive (Enum) | Single, Optional | Historical | Confidential |
| `UAC-ECO-COM-003` | Employee Count Band | A categorical estimation of the number of individuals employed by the entity. | Primitive (Enum) | Single, Optional | Historical | Public/Internal |

### 12.2. Transaction Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-ECO-TRX-001` | Transaction Reference | A unique, immutable identifier for the specific exchange of value. | Primitive (String) | Single, Required | Static | Internal |
| `UAC-ECO-TRX-002` | Transaction Amount | The numerical value of the exchange. | Primitive (Numeric) | Single, Required | Static | Confidential |
| `UAC-ECO-TRX-003` | Currency | The standard ISO 4217 code representing the currency used. | Primitive (String) | Single, Required | Static | Internal |
| `UAC-ECO-TRX-004` | Payment Method | The mechanism used for the transfer (e.g., Mobile Money, Bank Transfer, Card). | Primitive (Enum) | Single, Required | Static | Internal |
| `UAC-ECO-TRX-005` | Transaction Status | The state of the payment (e.g., Pending, Completed, Failed, Reversed). | Primitive (Enum) | Single, Required | Time-varying | Internal |

## Chapter 13: Trust Infrastructure Domain

This domain defines the attributes that measure, verify, and signal reliability, reputation, and confidence across the system.

### 13.1. Verification Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-TRU-VER-001` | Verification Source | The authority, system, or mechanism that confirmed the accuracy of a specific data point. | Primitive (String) | Single, Required | Static | Internal |
| `UAC-TRU-VER-002` | Verification Timestamp | The exact date and time the verification was successfully completed. | Event (Timestamp) | Single, Required | Static | Internal |
| `UAC-TRU-VER-003` | Confidence Score | A calculated metric (0.0 to 1.0) indicating the system's certainty regarding an attribute's validity. | Primitive (Numeric) | Single, Optional | Time-varying | Internal |

### 13.2. Reputation and Feedback Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-TRU-REP-001` | Satisfaction Rating | A numerical or categorical score provided by a user regarding a service or interaction. | Primitive (Numeric) | Single, Optional | Static | Internal |
| `UAC-TRU-REP-002` | Complaint Record | A reference to a formal grievance lodged against an entity or service. | Reference | Multiple, Optional | Historical | Confidential |
| `UAC-TRU-REP-003` | Performance Metric | An aggregated, calculated score representing an entity's historical reliability or efficiency. | Primitive (Numeric) | Single, Optional | Time-varying | Public/Internal |

---
## Chapter 14: Knowledge Systems Domain

This domain catalogues the attributes of informational assets, documents, policies, and semantic structures that form the cognitive base of the civilisation.

### 14.1. Document and Publication Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-KNW-DOC-001` | Document Title | The formal heading or name of the publication, article, or asset. | Primitive (String) | Single, Required | Time-varying | Public/Internal |
| `UAC-KNW-DOC-002` | Authoring Entity | The human or organization responsible for creating the content. | Reference | Multiple, Required | Static | Public/Internal |
| `UAC-KNW-DOC-003` | Publication Date | The date the document was officially made available to its intended audience. | Primitive (Date) | Single, Optional | Static | Public/Internal |
| `UAC-KNW-DOC-004` | Content Payload | The actual text, HTML, or binary data comprising the document. | Document | Single, Required | Historical | Variable |
| `UAC-KNW-DOC-005` | Version Number | The specific iteration of the document, allowing for historical tracking. | Primitive (String) | Single, Required | Static | Internal |
| `UAC-KNW-DOC-006` | Reading Level | A classification indicating the complexity of the text (e.g., General, Technical, Legal). | Primitive (Enum) | Single, Optional | Static | Public |

## Chapter 15: Digital Systems Domain

This domain covers the technical, security, and integration attributes required to operate the digital infrastructure.

### 15.1. Account and Access Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-DIG-ACC-001` | Authentication Provider | The system or protocol used to verify the user's identity (e.g., eCitizen, Google, Local). | Primitive (String) | Single, Required | Static | Internal |
| `UAC-DIG-ACC-002` | Provider ID | The unique identifier assigned by the external authentication provider. | Primitive (String) | Single, Required | Static | Highly Sensitive |
| `UAC-DIG-ACC-003` | Role Assignments | A collection of permissions or roles granted to the account within the system. | Collection (Enum) | Multiple, Optional | Time-varying | Internal |
| `UAC-DIG-ACC-004` | Last Login Timestamp | The exact date and time the account was last successfully authenticated. | Event (Timestamp) | Single, Optional | Time-varying | Internal |

### 15.2. API and Integration Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-DIG-INT-001` | Endpoint URL | The specific network address where a service or data can be accessed programmatically. | Primitive (String) | Single, Required | Static | Internal |
| `UAC-DIG-INT-002` | Integration Status | The operational state of the connection (e.g., Active, Degraded, Offline). | Primitive (Enum) | Single, Required | Time-varying | Internal |

## Chapter 16: Health Domain

This domain catalogues attributes related to medical facilities, patient records, public health, and wellbeing.

### 16.1. Health Facility Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-HLT-FAC-001` | Facility Level | The standardized classification of the medical center (e.g., Level 2 Dispensary, Level 6 National Referral). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-HLT-FAC-002` | Bed Capacity | The total number of inpatient beds available at the facility. | Primitive (Integer) | Single, Optional | Time-varying | Public |
| `UAC-HLT-FAC-003` | Medical Specialties | A collection of specific medical fields the facility is equipped to handle. | Collection (String) | Multiple, Optional | Time-varying | Public |

### 16.2. Health Record Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-HLT-REC-001` | Record Type | The classification of the medical event (e.g., Consultation, Diagnosis, Prescription, Vaccination). | Primitive (Enum) | Single, Required | Static | Confidential |
| `UAC-HLT-REC-002` | Attending Practitioner | The medical professional responsible for the record (reference to Human or Organization domain). | Reference | Single, Required | Static | Confidential |
| `UAC-HLT-REC-003` | Clinical Summary | A textual or structured overview of the medical findings or actions taken. | Primitive (Text) | Single, Required | Static | Highly Sensitive |

## Chapter 17: Education Domain

This domain defines the attributes of educational institutions, academic programs, and learner progression.

### 17.1. Educational Institution Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-EDU-INS-001` | Education Level | The highest tier of education offered (e.g., Primary, Secondary, Tertiary, Vocational). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-EDU-INS-002` | Curriculum Type | The specific educational framework followed (e.g., CBC, 8-4-4, International). | Primitive (String) | Single, Required | Static | Public |
| `UAC-EDU-INS-003` | Accreditation Status | Indicates whether the institution is formally recognized by the relevant educational authority. | Primitive (Boolean) | Single, Required | Time-varying | Public |

### 17.2. Academic Programme Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-EDU-PRO-001` | Programme Name | The formal title of the course or degree (e.g., Bachelor of Science in Computer Science). | Primitive (String) | Single, Required | Static | Public |
| `UAC-EDU-PRO-002` | Duration | The standard length of time required to complete the programme. | Primitive (Numeric) | Single, Required | Static | Public |

## Chapter 18: Financial Domain

This domain catalogues the attributes of financial instruments, accounts, and monetary assets.

### 18.1. Financial Account Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-FIN-ACC-001` | Account Type | The classification of the financial product (e.g., Savings, Current, Loan, Mortgage). | Primitive (Enum) | Single, Required | Static | Confidential |
| `UAC-FIN-ACC-002` | Account Number | The unique identifier assigned by the financial institution. | Primitive (String) | Single, Required | Static | Highly Sensitive |
| `UAC-FIN-ACC-003` | Current Balance | The present monetary value held within or owed on the account. | Primitive (Numeric) | Single, Required | Time-varying | Highly Sensitive |

### 18.2. Loan and Credit Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-FIN-CRE-001` | Principal Amount | The original sum of money borrowed. | Primitive (Numeric) | Single, Required | Static | Confidential |
| `UAC-FIN-CRE-002` | Interest Rate | The percentage charged on the principal by the lender. | Primitive (Numeric) | Single, Required | Time-varying | Confidential |
| `UAC-FIN-CRE-003` | Maturity Date | The date by which the loan must be fully repaid. | Primitive (Date) | Single, Required | Static | Confidential |

---
## Chapter 19: Land & Housing Domain

This domain catalogues the attributes of physical land parcels, real estate, zoning, and property ownership.

### 19.1. Land Parcel Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-LND-PAR-001` | Title Number | The unique, official identifier assigned by the land registry. | Primitive (String) | Single, Required | Static | Public/Confidential |
| `UAC-LND-PAR-002` | Tenure Type | The legal nature of the land holding (e.g., Freehold, Leasehold, Customary). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-LND-PAR-003` | Land Area | The measured size of the parcel, typically in hectares or acres. | Primitive (Numeric) | Single, Required | Static | Public |
| `UAC-LND-PAR-004` | Land Use Zoning | The designated permitted use of the land (e.g., Residential, Commercial, Agricultural). | Primitive (Enum) | Single, Required | Time-varying | Public |
| `UAC-LND-PAR-005` | Encumbrances | A collection of legal claims or liens against the property (e.g., Mortgages, Caveats). | Collection (Reference) | Multiple, Optional | Time-varying | Confidential |

### 19.2. Building and Housing Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-LND-BLD-001` | Building Type | The classification of the structure (e.g., Single Family, Multi-story Apartment, Industrial Warehouse). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-LND-BLD-002` | Year Built | The year construction was completed. | Primitive (Integer) | Single, Optional | Static | Public |
| `UAC-LND-BLD-003` | Occupancy Status | The current state of use (e.g., Occupied, Vacant, Under Construction). | Primitive (Enum) | Single, Required | Time-varying | Internal |

## Chapter 20: Transport Domain

This domain defines the attributes of vehicles, transportation networks, and mobility licenses.

### 20.1. Vehicle Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-TRA-VEH-001` | Registration Number | The official license plate or registration mark. | Primitive (String) | Single, Required | Time-varying | Public |
| `UAC-TRA-VEH-002` | Vehicle Identification Number (VIN) | The unique serial number used by the automotive industry. | Primitive (String) | Single, Required | Static | Confidential |
| `UAC-TRA-VEH-003` | Vehicle Classification | The type of vehicle (e.g., Private Car, Commercial Truck, Motorcycle). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-TRA-VEH-004` | Registered Owner | The individual or organization holding legal title to the vehicle. | Reference | Single, Required | Historical | Confidential |

### 20.2. Mobility License Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-TRA-LIC-001` | License Class | The specific categories of vehicles the holder is permitted to operate. | Collection (Enum) | Multiple, Required | Time-varying | Public/Confidential |
| `UAC-TRA-LIC-002` | Endorsements | Special permissions or restrictions applied to the license. | Collection (String) | Multiple, Optional | Time-varying | Confidential |

## Chapter 21: Environment & Agriculture Domain

This domain captures attributes related to natural resources, farming, climate, and environmental protection.

### 21.1. Environmental Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-ENV-RES-001` | Resource Type | The classification of the natural asset (e.g., Water Body, Forest Reserve, Mineral Deposit). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-ENV-RES-002` | Protection Status | The legal level of conservation applied to the area or resource. | Primitive (Enum) | Single, Required | Time-varying | Public |
| `UAC-ENV-RES-003` | Environmental Permit Type | The specific license granted for resource use or environmental impact (e.g., EIA, Water Abstraction). | Primitive (Enum) | Single, Required | Static | Public |

### 21.2. Agricultural Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-AGR-FRM-001` | Farming System | The primary method of agricultural production (e.g., Subsistence, Commercial, Organic). | Primitive (Enum) | Single, Required | Time-varying | Public |
| `UAC-AGR-FRM-002` | Crop Type | The specific classification of plant cultivated. | Primitive (Enum) | Single, Required | Time-varying | Public |
| `UAC-AGR-FRM-003` | Livestock Count | The current inventory number of a specific animal type on the farm. | Primitive (Integer) | Single, Required | Time-varying | Internal |

## Chapter 22: Culture, Heritage & Emergency Domain

This domain encompasses the preservation of civilisational artifacts and the management of critical incidents threatening safety.

### 22.1. Culture & Heritage Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-CUL-HER-001` | Heritage Classification | The type of cultural asset (e.g., Monument, Archaeological Site, Intangible Practice). | Primitive (Enum) | Single, Required | Static | Public |
| `UAC-CUL-HER-002` | Designation Year | The year the asset was officially recognized or protected. | Primitive (Integer) | Single, Optional | Static | Public |

### 22.2. Emergency & Safety Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-EMG-INC-001` | Emergency Type | The nature of the critical incident (e.g., Fire, Medical, Security, Natural Disaster). | Primitive (Enum) | Single, Required | Static | Internal |
| `UAC-EMG-INC-002` | Severity Level | A classification of the threat to life or property (e.g., Low, High, Critical). | Primitive (Enum) | Single, Required | Time-varying | Internal |
| `UAC-EMG-INC-003` | Incident Location | The precise geospatial point or address where the emergency is occurring. | Primitive (Point/Address) | Single, Required | Static | Confidential |
| `UAC-EMG-INC-004` | Resolution Timestamp | The exact date and time the incident was officially declared resolved. | Event (Timestamp) | Single, Optional | Static | Internal |

---
## Chapter 23: Operational Intelligence & AI Systems Domain

This final domain catalogues the metadata and attributes generated by the system itself as it observes, measures, and interacts with civilisational entities, particularly through AI-driven interfaces.

### 23.1. Operational Intelligence Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-OPI-MET-001` | System Availability | The measured uptime or operational readiness of a service or infrastructure component. | Primitive (Numeric) | Single, Required | Time-varying | Internal |
| `UAC-OPI-MET-002` | Processing Latency | The measured time taken to execute a specific workflow step or service request. | Primitive (Numeric) | Single, Required | Event | Internal |
| `UAC-OPI-MET-003` | Throughput Capacity | The maximum theoretical or currently observed volume of transactions or requests handled per unit time. | Primitive (Numeric) | Single, Optional | Time-varying | Internal |

### 23.2. AI and Interaction Attributes

| Attribute ID | Name | Definition | Data Nature | Cardinality | Temporal | Sensitivity |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `UAC-AI-INT-001` | Interaction Intent | The classified purpose of a user's query or action (e.g., Find Service, Report Issue, Emergency). | Primitive (Enum) | Single, Required | Event | Internal |
| `UAC-AI-INT-002` | Intent Vector | The high-dimensional embedding representing the semantic meaning of the interaction. | Collection (Float Array) | Single, Required | Event | Internal |
| `UAC-AI-INT-003` | Recommendation Confidence | The calculated probability that a system-generated suggestion is correct or optimal. | Primitive (Numeric) | Single, Required | Event | Internal |

---

## UAC Completeness Assessment

The Universal Attribute Catalogue (UAC) Version 1.0 represents a comprehensive foundational mapping of civilisational information.

*   **Domains Covered:** 20 primary domains, ranging from fundamental Human Identity to complex Economic Systems and AI Interactions.
*   **Entity Coverage:** The catalogue provides attribute frameworks applicable to hundreds of distinct entity types defined in the Universal Entity Catalogue (UEC).
*   **Attribute Count Estimate:** The current framework defines over 150 core attribute classes. When expanded through the classification framework across all specific entity types, this translates to thousands of distinct, manageable data points.
*   **Unresolved Questions:** Future iterations must continuously refine the balance between universal standardization (e.g., a single "Date of Birth" attribute) and culturally specific nuances (e.g., non-Gregorian calendar systems or varied naming conventions).
*   **Future Expansion Areas:** The model is designed for 50-year stability. Expansion will occur horizontally (adding new domain-specific entities) rather than vertically (altering the core structure). Anticipated growth areas include advanced biometric markers, interplanetary jurisdictional tracking, and deeper integration with decentralized ledger attributes.

---

## Transition Recommendation to DAC

The Universal Attribute Catalogue (UAC) is not a database schema; it is the informational blueprint. To transition this catalogue into the Database Architecture Constitution (DAC) without redesigning the model, the following principles must be applied:

1.  **Direct Mapping:** The UAC structural definitions translate directly to DAC constructs. `Data Nature` determines the SQL column type (e.g., `Primitive (String)` becomes `VARCHAR`, `Document (JSON)` becomes `JSONB`).
2.  **Universal Core as Base Tables/Traits:** The attributes defined in Chapter 3 (Universal Core Attributes) must be implemented either as a central, highly optimized metadata table (polymorphic association) or injected as mandatory columns (traits) into every entity table generated.
3.  **Entity-Attribute-Value (EAV) vs. Relational Balance:** While the UAC is highly flexible, the DAC must avoid anti-patterns like extreme EAV. The DAC should generate distinct relational tables for stable, high-volume entities (e.g., `core_humans`, `org_organisations`) while utilizing `JSONB` columns for highly variable, domain-specific attributes defined in the UAC.
4.  **Temporal Implementation:** Attributes marked as `Historical` or `Time-varying` in the UAC dictate the DAC's use of event sourcing, temporal tables (e.g., TimescaleDB), or strict audit logging triggers to preserve the state over the required 50-year lifespan.
5.  **Vector Integration:** The `Semantic Embedding` attributes mandate that the DAC must utilize extensions like `pgvector` natively alongside relational data, rather than relying on external, disconnected vector stores.
