# Universal Attribute Catalogue (UAC) v1.0 — Additive Extension
*Author: Manus AI (Additive Audit Pass) | Date: 2026-08-08*

This document serves as an additive extension to `uac_v1.md`. It formally specifies the attribute classes for the new domain entities identified during the comprehensive audit and implemented in `dac_v1_extension.sql`.

## Chapter 23: Extended Social Protection Domain

This chapter covers attributes related to social safety nets, vulnerability support, and disability recognition.

### 23.1. Social Protection Programme Attributes

These attributes define state or NGO-sponsored assistance programmes.

| Attribute Name | Data Type | Sensitivity | Description |
| :--- | :--- | :--- | :--- |
| `programme_type` | Enum | Public | Categorisation of the assistance (e.g., cash transfer, food assistance, disability grant). |
| `target_beneficiaries` | String | Public | Textual description of the intended recipient demographic. |
| `benefit_amount_kes` | Currency | Public | The standard monetary value provided per disbursement cycle, if applicable. |
| `benefit_frequency` | String | Public | The cadence of disbursements (e.g., monthly, quarterly, one-off). |
| `funding_source` | String | Public | The primary entity financing the programme (e.g., National Treasury, World Bank). |

### 23.2. Disability Registration Attributes

These attributes record official recognition of disability status for affirmative action and support.

| Attribute Name | Data Type | Sensitivity | Description |
| :--- | :--- | :--- | :--- |
| `disability_type` | Enum | Sensitive | The primary classification of the disability (e.g., physical, visual, intellectual), aligned with WHO ICF standards. |
| `severity_level` | Enum | Sensitive | The assessed impact of the disability on daily functioning (mild, moderate, severe, profound). |
| `ncpwd_card_number` | String | Private | The unique registration identifier issued by the National Council for Persons with Disabilities. |
| `assistive_devices` | Array | Private | A list of required or issued mobility or sensory aids. |

## Chapter 24: Extended Environment & Climate Domain

This chapter expands environmental tracking to include water rights, carbon markets, and impact assessments.

### 24.1. Water Rights Attributes

These attributes define legal permissions to abstract and utilise natural water resources.

| Attribute Name | Data Type | Sensitivity | Description |
| :--- | :--- | :--- | :--- |
| `resource_type` | Enum | Public | The nature of the water source (e.g., river, borehole, aquifer). |
| `permitted_use` | String | Public | The authorised application of the abstracted water (e.g., irrigation, industrial, domestic). |
| `permitted_volume_m3_per_day` | Numeric | Public | The maximum daily abstraction limit in cubic metres. |
| `compliance_status` | Enum | Public | The current standing of the permit holder regarding abstraction limits and fees. |

### 24.2. Carbon Project Attributes

These attributes track climate mitigation initiatives generating carbon offsets.

| Attribute Name | Data Type | Sensitivity | Description |
| :--- | :--- | :--- | :--- |
| `project_type` | Enum | Public | The methodology of carbon mitigation (e.g., afforestation, avoided deforestation, renewable energy). |
| `verification_standard` | String | Public | The international registry certifying the credits (e.g., VCS, Gold Standard). |
| `total_credits_issued` | Numeric | Public | The cumulative volume of verified emission reductions (VERs) generated. |

## Chapter 25: Extended Civic & Digital Domain

This chapter covers modern civic interactions, including digital identity, diaspora affairs, and consumer rights.

### 25.1. Digital Credential Attributes

These attributes define verified digital representations of official documents.

| Attribute Name | Data Type | Sensitivity | Description |
| :--- | :--- | :--- | :--- |
| `credential_type` | Enum | Public | The category of the digital document (e.g., national ID, driving licence, academic certificate). |
| `verification_method` | String | Internal | The technical mechanism used to assert the credential's authenticity (e.g., cryptographic signature, biometric match). |
| `is_verified` | Boolean | Public | Indicates whether the credential has been successfully authenticated against the issuing authority's ledger. |

### 25.2. Diaspora Registration Attributes

These attributes manage the relationship between the state and citizens residing abroad.

| Attribute Name | Data Type | Sensitivity | Description |
| :--- | :--- | :--- | :--- |
| `country_of_residence` | String | Private | The ISO 3166-1 alpha-2 code of the citizen's current host nation. |
| `residence_permit_type` | String | Private | The legal basis for the citizen's presence in the host country (e.g., student visa, permanent resident). |
| `investment_interests` | Array | Private | Sectors within the home country where the diaspora member intends to allocate capital. |

### 25.3. Consumer Complaint Attributes

These attributes track grievances filed against commercial entities.

| Attribute Name | Data Type | Sensitivity | Description |
| :--- | :--- | :--- | :--- |
| `complaint_type` | Enum | Public | The nature of the grievance (e.g., defective product, misleading advertising, price gouging). |
| `desired_resolution` | String | Private | The outcome sought by the complainant (e.g., refund, replacement, public apology). |
| `compensation_awarded_kes` | Currency | Public | The monetary value of any restitution ordered by the regulatory body. |
