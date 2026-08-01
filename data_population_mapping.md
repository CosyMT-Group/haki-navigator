# Document 1: UAC → Database Population Mapping

## 1. Overview

This document maps the Universal Attribute Catalogue (UAC) entities directly to the Database Architecture Constitution (DAC) tables, defining the exact population source, expected volume, and initialization priority for the Real Data Population Engine.

## 2. Global Foundation Data (Priority 1)

| UAC Entity | DAC Table | Population Source | Expected Volume | Priority |
| :--- | :--- | :--- | :--- | :--- |
| Country | `loc_countries` | ISO 3166-1 (UN Statistics Division) | 249 | 1 |
| Currency | `tax_currencies` | ISO 4217 (SIX Interbank Clearing) | 178 | 1 |
| Language | `tax_languages` | ISO 639-1 / 639-3 (SIL International) | ~400 | 1 |
| Timezone | `tax_timezones` | IANA Time Zone Database | ~380 | 1 |
| Jurisdiction | `loc_jurisdictions` | GADM / Kenya KNBS (Counties, Subcounties, Wards) | 2,000+ | 1 |

## 3. Organization Intelligence (Priority 2)

| UAC Entity | DAC Table | Population Source | Expected Volume | Priority |
| :--- | :--- | :--- | :--- | :--- |
| Government Ministry | `org_organisations` | Kenya Government Portal (myGov) | 22 | 2 |
| State Corporation | `org_organisations` | SCAC (State Corporations Advisory Committee) | 280+ | 2 |
| Judiciary Court | `org_organisations` | Kenya Judiciary (Supreme, High, Magistrates) | 130+ | 2 |
| Hospital / Clinic | `org_organisations` | KMHFL (Kenya Master Health Facility List) | 15,000+ | 2 |
| Educational Institution | `org_organisations` | Ministry of Education / CUE (Universities) | 30,000+ | 2 |
| Financial Institution | `org_organisations` | CBK (Central Bank of Kenya) Licensed Banks | 42 | 2 |
| International Org | `org_organisations` | UN System Registry | 150+ | 2 |

## 4. Public Service Knowledge (Priority 3)

| UAC Entity | DAC Table | Population Source | Expected Volume | Priority |
| :--- | :--- | :--- | :--- | :--- |
| Public Service | `srv_services` | eCitizen, BRS, KRA, NTSA, NSSF, NHIF | 5,000+ | 3 |
| Service Category | `tax_categories` | e-Government Service Taxonomy | 100+ | 3 |
| Service Requirement | `srv_required_documents` | Official Citizen Charters / Service Charters | 15,000+ | 3 |
| Service Fee | `srv_fees` | Kenya Gazette Fee Schedules | 10,000+ | 3 |

## 5. Regulatory Intelligence (Priority 4)

| UAC Entity | DAC Table | Population Source | Expected Volume | Priority |
| :--- | :--- | :--- | :--- | :--- |
| Law / Act | `knw_laws` | Kenya Law Reports (KLR) / eKLR | 500+ | 4 |
| Regulation | `knw_regulations` | Kenya Gazette Notices | 5,000+ | 4 |
| Business License | `dom_business_licences` | BRS / County Government Finance Acts | 2,000+ | 4 |
| Environmental Permit| `dom_environmental_permits`| NEMA (National Environment Management Authority)| 500+ | 4 |

## 6. Trust Infrastructure (Priority 5)

| UAC Entity | DAC Table | Population Source | Expected Volume | Priority |
| :--- | :--- | :--- | :--- | :--- |
| Professional Body | `org_organisations` | LSK, KMPDC, EBK, ICPAK, ICPSK | 50+ | 5 |
| Accreditation | `org_accreditations` | CUE, TVETA, KMPDC Registers | 5,000+ | 5 |
| Audit Record | `sys_audit_log` | Internal System Generation | Dynamic | 5 |

## 7. Execution Strategy

The population engine will execute sequentially from Priority 1 to Priority 5. Foreign key constraints in the DAC enforce this order: `loc_jurisdictions` must exist before `org_organisations` can be placed within them, and `org_organisations` must exist before `srv_services` can be assigned to them.
