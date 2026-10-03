# Kenya Service Ecosystem Research
## Continuous Autonomous Research — Wave 07
### Housing, Land, Property & Utilities

**Date:** 2026-08-29  
**Status:** Working research package  
**Architecture:** FROZEN — Kenya Service Ecosystem Research Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution mode:** Continuous autonomous research  
**Builds on:** Identity/Citizenship/Immigration; Essential Service Access; Family/Children/Protection; Education/Skills; Health/Disability/Care; Work/Employment/Livelihoods

---

## 1. Research objective

This wave maps how people in Kenya navigate housing, land, property and essential household utilities.

The unit of analysis remains:

> **Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence**

Housing and property are deliberately separated into connected but distinct journeys:

```text
FIND A PLACE TO LIVE
        ↓
OCCUPY
        ↓
PAY / MAINTAIN
        ↓
ACCESS UTILITIES
        ↓
PROTECT TENURE
        ↓
TRANSFER / SELL / BUY
        ↓
BUILD / DEVELOP
        ↓
INHERIT / TRANSFER AFTER DEATH
```

The practical service ecosystem spans:

- national government;
- county governments;
- land registries;
- planning authorities;
- utilities;
- landlords and tenants;
- financial institutions;
- surveyors and other professionals;
- courts and dispute-resolution bodies.

---

# 2. Housing/property architecture

```text
HOUSING NEED
    ↓
SEARCH / CHOICE
    ↓
TENURE / TRANSACTION
    ↓
DOCUMENTATION
    ↓
OCCUPANCY
    ↓
UTILITIES
    ↓
MAINTENANCE / COMPLIANCE
    ↓
CHANGE / TRANSFER / EXIT
```

Cross-cutting dependencies:

```text
IDENTITY
FAMILY
FINANCE
EMPLOYMENT
GEOGRAPHY
PLANNING
LAND RECORDS
WATER
ELECTRICITY
SANITATION
WASTE
```

---

# 3. Institutional architecture

## 3.1 Ministry responsible for lands

The national lands administration is a major authority for land policy, registration and related services.

The user journey must distinguish:

```text
LAND POLICY
≠
LAND REGISTRATION
≠
SURVEY
≠
PLANNING
≠
DISPUTE RESOLUTION
```

## 3.2 National Land Commission

The National Land Commission has constitutional and statutory land-management functions.

Its role must not be merged with the land registry or county planning functions.

## 3.3 County governments

Counties become central where the journey concerns:

- physical planning;
- development permission;
- building control;
- rates;
- local markets;
- waste;
- water/sanitation functions where devolved;
- local housing administration.

This creates:

```text
NATIONAL LAND / PROPERTY SYSTEM
              +
COUNTY DEVELOPMENT / SERVICE SYSTEM
```

## 3.4 Land registries

The land-registration journey involves records concerning:

- ownership;
- interests in land;
- transfers;
- charges;
- restrictions;
- cautions;
- leases and other registrable interests.

A critical modelling principle is:

> **Possession of land and proof of a registrable interest are related but not identical states.**

## 3.5 Kenya Water and Sanitation regulator / providers

Water services are part of a regulated network rather than a single national customer service.

The user's journey may involve:

```text
PROPERTY
 ↓
LOCAL WATER SERVICE PROVIDER
 ↓
CONNECTION
 ↓
METER
 ↓
BILL
 ↓
SERVICE / COMPLAINT
```

## 3.6 Electricity provider / regulator

Electricity access is similarly a network journey:

```text
PROPERTY
 ↓
CONNECTION APPLICATION
 ↓
TECHNICAL ASSESSMENT
 ↓
CONNECTION
 ↓
METER
 ↓
BILLING
 ↓
OUTAGE / COMPLAINT
```

---

# 4. Journey P01 — Find housing

## Life situation

A person or household needs somewhere to live.

## Outcome

Secure suitable accommodation.

## Journey

```text
HOUSING NEED
 ↓
LOCATION / BUDGET
 ↓
SEARCH
 ↓
VIEW PROPERTY
 ↓
VERIFY LANDLORD / PROPERTY
 ↓
AGREE TERMS
 ↓
TENANCY / PURCHASE
 ↓
OCCUPANCY
```

### Dependencies

- income;
- employment location;
- family composition;
- transport;
- utilities;
- security;
- documentation;
- deposit/payment capacity.

### Research gap

Actual user search behaviour should be studied separately from formal legal processes.

---

# 5. Journey P02 — Enter a rental tenancy

```text
PROPERTY
 ↓
LANDLORD / AGENT
 ↓
TENANCY TERMS
 ↓
DEPOSIT / INITIAL PAYMENT
 ↓
POSSESSION
 ↓
UTILITIES
 ↓
ONGOING RENT
```

The model should preserve the distinction between:

```text
TENANCY AGREEMENT
≠
PAYMENT
≠
POSSESSION
≠
UTILITY CONNECTION
```

---

# 6. Journey P03 — Verify rental property/landlord

A prospective tenant may need to establish:

- who controls the property;
- whether the property exists;
- whether terms are genuine;
- what utilities are available;
- what charges apply.

### Research gap

The practical verification journey, especially for urban rental markets, requires user research.

---

# 7. Journey P04 — Buy residential property

```text
HOUSING NEED
 ↓
PROPERTY SEARCH
 ↓
PROPERTY DUE DILIGENCE
 ↓
OWNERSHIP / TITLE SEARCH
 ↓
VALUATION / FINANCE
 ↓
SALE AGREEMENT
 ↓
TRANSFER
 ↓
REGISTRATION
 ↓
POSSESSION
```

### Critical dependency

A purchase is not complete merely because money changes hands.

The knowledge model must distinguish:

```text
AGREEMENT
→
PAYMENT
→
TRANSFER
→
REGISTRATION
→
POSSESSION
```

---

# 8. Journey P05 — Conduct land/title search

```text
PROPERTY IDENTIFIED
 ↓
LAND RECORD SEARCH
 ↓
REGISTERED INTERESTS
 ↓
CHARGES / RESTRICTIONS / CAUTIONS
 ↓
VERIFY PARTY
 ↓
DUE-DILIGENCE DECISION
```

### Importance

Land-record verification is an upstream dependency for:

- purchase;
- mortgage;
- development;
- inheritance;
- dispute resolution.

---

# 9. Journey P06 — Transfer land/property

```text
TRANSFER AGREEMENT
 ↓
REQUIRED DOCUMENTS
 ↓
CONSENTS / TAX / OTHER PRECONDITIONS
 ↓
REGISTRATION
 ↓
UPDATED REGISTER
 ↓
NEW OWNER / INTEREST HOLDER
```

### Research gap

The exact current documentary, tax, consent and electronic-registration sequence should be extracted from authoritative land-registry procedures.

---

# 10. Journey P07 — Obtain a title/document

A person may need documentary evidence of their registered interest.

```text
LAND INTEREST
 ↓
REGISTRY RECORD
 ↓
DOCUMENT / OFFICIAL SEARCH
 ↓
USE IN TRANSACTION
```

### Cross-domain dependency

Identity information can affect the integrity of property records.

```text
IDENTITY
 ↓
PROPERTY RECORD
 ↓
TRANSFER
```

---

# 11. Journey P08 — Register a lease or other interest

Property rights can involve interests other than outright ownership.

```text
PROPERTY
 ↓
LEASE / OTHER INTEREST
 ↓
DOCUMENTATION
 ↓
REGISTRATION WHERE REQUIRED
 ↓
ENFORCEABLE / PROVABLE INTEREST
```

The knowledge model must not reduce property rights to "title".

---

# 12. Journey P09 — Mortgage / property finance

```text
PROPERTY
 ↓
FINANCE NEED
 ↓
LENDER ASSESSMENT
 ↓
VALUATION / DUE DILIGENCE
 ↓
LOAN
 ↓
CHARGE / SECURITY
 ↓
REPAYMENT
 ↓
DISCHARGE
```

### Dependencies

- income;
- credit assessment;
- identity;
- property documentation;
- valuation;
- registration;
- insurance where applicable.

---

# 13. Journey P10 — Build a house

```text
LAND / PROPERTY
 ↓
DEVELOPMENT IDEA
 ↓
PLANNING CHECK
 ↓
DESIGN / PROFESSIONALS
 ↓
DEVELOPMENT / BUILDING APPROVAL
 ↓
CONSTRUCTION
 ↓
INSPECTION / COMPLIANCE
 ↓
OCCUPATION / USE
```

### Critical insight

Owning land does not automatically mean having permission to develop it.

```text
OWNERSHIP
≠
DEVELOPMENT PERMISSION
≠
BUILDING COMPLIANCE
```

---

# 14. Journey P11 — Planning/development approval

```text
PROPOSED DEVELOPMENT
 ↓
LAND-USE / PLANNING CHECK
 ↓
APPLICATION
 ↓
TECHNICAL REVIEW
 ↓
DECISION
 ↓
CONDITIONS
 ↓
CONSTRUCTION
```

### Research gap

Current county-specific planning and building-control workflows need separate mapping because procedures can vary by jurisdiction and development type.

---

# 15. Journey P12 — Electricity connection

## Journey

```text
PROPERTY
 ↓
ELECTRICITY CONNECTION NEED
 ↓
APPLICATION
 ↓
TECHNICAL / NETWORK ASSESSMENT
 ↓
CONNECTION
 ↓
METER
 ↓
ACCOUNT
 ↓
CONSUMPTION / PAYMENT
```

### Dependencies

- location;
- network availability;
- wiring;
- property access;
- payment;
- identity/contact information.

---

# 16. Journey P13 — Electricity billing / outage / complaint

```text
SERVICE
 ↓
BILL / INTERRUPTION / FAULT
 ↓
CUSTOMER REPORT
 ↓
PROVIDER RESPONSE
 ↓
ESCALATION / REGULATORY CHANNEL WHERE REQUIRED
```

The complaint journey should be separated from the connection journey.

---

# 17. Journey P14 — Water connection

```text
PROPERTY
 ↓
WATER CONNECTION NEED
 ↓
APPLICATION
 ↓
TECHNICAL ASSESSMENT
 ↓
CONNECTION / METER
 ↓
BILL
 ↓
ONGOING SERVICE
```

### Key insight

Water access depends on both:

```text
PROPERTY CONNECTION
+
NETWORK / SERVICE AVAILABILITY
```

A property may be legally occupied yet lack reliable water access.

---

# 18. Journey P15 — Water billing/service complaint

```text
WATER SERVICE
 ↓
BILL / QUALITY / INTERRUPTION
 ↓
PROVIDER COMPLAINT
 ↓
INTERNAL REVIEW
 ↓
SECTOR REGULATORY / COUNTY CHANNEL WHERE APPLICABLE
 ↓
FURTHER REDRESS
```

The responsible authority depends on the issue and service arrangement.

---

# 19. Journey P16 — Sanitation

```text
PROPERTY
 ↓
SANITATION NEED
 ↓
ON-SITE / NETWORK OPTION
 ↓
INSTALLATION / SERVICE
 ↓
MAINTENANCE
 ↓
WASTE / SEWER MANAGEMENT
```

Sanitation should not be collapsed into water.

---

# 20. Journey P17 — Waste collection

```text
HOUSEHOLD / PREMISES
 ↓
WASTE GENERATION
 ↓
COLLECTION ARRANGEMENT
 ↓
PAYMENT / SERVICE
 ↓
COLLECTION
 ↓
DISPOSAL
```

### Research gap

County-level service models and private-provider arrangements need geographic mapping.

---

# 21. Journey P18 — Property rates / local charges

```text
PROPERTY
 ↓
LOCAL AUTHORITY RECORD
 ↓
VALUATION / ASSESSMENT
 ↓
CHARGE
 ↓
BILL
 ↓
PAYMENT
 ↓
CLEARANCE / DISPUTE
```

The precise tax/charge architecture must be mapped separately from land registration.

---

# 22. Journey P19 — Land/property dispute

```text
DISPUTE
 ↓
IDENTIFY ISSUE
 ↓
NEGOTIATION / LOCAL PROCESS
 ↓
RELEVANT LAND / ADMINISTRATIVE MECHANISM
 ↓
TRIBUNAL / COURT WHERE APPLICABLE
 ↓
DECISION
 ↓
IMPLEMENTATION
```

Possible disputes include:

- boundary;
- ownership;
- occupation;
- tenancy;
- inheritance;
- development;
- access/easement;
- compulsory acquisition.

### Critical modelling principle

There is no single "land dispute service".

Jurisdiction depends on the dispute type.

---

# 23. Journey P20 — Tenant-landlord dispute

```text
TENANCY
 ↓
PROBLEM
 ↓
LANDLORD / TENANT COMMUNICATION
 ↓
NOTICE / INTERNAL RESOLUTION
 ↓
RELEVANT TRIBUNAL / COURT / ADMINISTRATIVE CHANNEL
 ↓
ORDER / SETTLEMENT
```

The applicable redress mechanism depends on tenancy type and dispute.

---

# 24. Journey P21 — Eviction / loss of housing

```text
TENANCY / OCCUPATION
 ↓
NOTICE / DISPUTE
 ↓
LEGAL PROCESS
 ↓
ORDER / SETTLEMENT
 ↓
VACATING / ENFORCEMENT
 ↓
ALTERNATIVE HOUSING NEED
```

This is a high-impact cross-domain transition.

```text
EVICTION
 ↓
HOMELESSNESS RISK
 ↓
FAMILY
 ↓
HEALTH
 ↓
EDUCATION
 ↓
EMPLOYMENT
 ↓
SOCIAL PROTECTION
```

The formal legal process and actual displacement experience must be studied separately.

---

# 25. Journey P22 — Change address / prove residence

Address is a cross-cutting dependency.

```text
MOVE
 ↓
NEW RESIDENCE
 ↓
PROOF / RECORD
 ↓
UPDATE INSTITUTIONS
 ↓
SERVICES
```

Potential dependencies include:

- identity;
- banking;
- employment;
- school;
- health;
- utilities;
- government services.

### Research gap

Kenya's fragmented address ecosystem requires dedicated mapping.

---

# 26. Journey P23 — Inherit property

```text
DEATH
 ↓
ESTATE IDENTIFICATION
 ↓
SUCCESSION PROCESS
 ↓
HEIRS / REPRESENTATIVE
 ↓
COURT / ADMINISTRATION WHERE REQUIRED
 ↓
PROPERTY TRANSFER
 ↓
REGISTRY UPDATE
```

This connects directly to the future **Death, Succession & Estates** wave.

---

# 27. Journey P24 — Property after separation/divorce

```text
FAMILY CHANGE
 ↓
PROPERTY / HOUSING INTEREST
 ↓
AGREEMENT / DETERMINATION
 ↓
TRANSFER / OCCUPATION / SALE
 ↓
UPDATED RECORDS
```

This connects the family and property journeys.

---

# 28. Journey P25 — Compulsory acquisition / displacement

```text
PUBLIC PROJECT / ACQUISITION
 ↓
NOTICE / PROCESS
 ↓
VALUATION / COMPENSATION
 ↓
TRANSFER / POSSESSION
 ↓
RELOCATION / RESETTLEMENT
```

### Research gap

A dedicated land-acquisition research module is required for affected households and businesses.

---

# 29. Friction hypotheses

These are hypotheses pending evidence.

### FR-007-01 — Fragmented property journey

A single housing goal may require multiple independent institutions.

### FR-007-02 — Ownership/permission confusion

People may conflate ownership with development rights.

### FR-007-03 — Record dependency

A property transaction can fail because upstream land records are incomplete, disputed or inconsistent.

### FR-007-04 — Utility exclusion

Legal occupancy does not guarantee reliable utility access.

### FR-007-05 — County variation

Planning, waste, water and local charges can vary by county.

### FR-007-06 — Transaction-cost accumulation

A property transaction can combine professional, registration, tax, financing and administrative costs.

### FR-007-07 — Housing shock cascade

Eviction or displacement can simultaneously affect:

```text
HOUSING
FAMILY
HEALTH
EDUCATION
EMPLOYMENT
FINANCE
```

### FR-007-08 — Address fragmentation

Lack of a consistent address can complicate multiple unrelated service journeys.

---

# 30. Redress architecture

## Land/property

```text
PROPERTY PROBLEM
 ↓
IDENTIFY DISPUTE TYPE
 ↓
RELEVANT LAND / ADMINISTRATIVE PROCESS
 ↓
TRIBUNAL / COURT WHERE APPLICABLE
```

## Utilities

```text
SERVICE FAILURE
 ↓
PROVIDER
 ↓
INTERNAL COMPLAINT
 ↓
SECTOR REGULATOR / COUNTY WHERE APPLICABLE
 ↓
FURTHER REMEDY
```

## Tenant dispute

```text
TENANCY PROBLEM
 ↓
PARTIES
 ↓
RELEVANT TRIBUNAL / COURT
```

No universal property redress node should be created.

---

# 31. Geography

Housing and property are intrinsically geographic.

```text
LOCATION
 ↓
LAND STATUS
 ↓
COUNTY / PLANNING JURISDICTION
 ↓
PROPERTY
 ↓
UTILITIES
 ↓
TRANSPORT
 ↓
EMPLOYMENT / EDUCATION / HEALTH ACCESS
```

A future geographic layer should integrate:

- land parcels;
- settlements;
- urban/rural classification;
- planning jurisdictions;
- utilities;
- transport;
- schools;
- health facilities;
- employment centres.

---

# 32. Evidence hierarchy

## Primary authority

- Constitution;
- land legislation;
- land-registration authorities;
- National Land Commission materials;
- county legislation and service procedures;
- utility regulators;
- official utility-provider procedures;
- planning/building-control legislation.

## Institutional practice evidence

- official land-search procedures;
- transfer forms;
- development-approval requirements;
- utility connection requirements;
- complaint procedures;
- rates and billing systems.

## Experience evidence still required

- renters;
- homeowners;
- informal-settlement residents;
- rural landholders;
- purchasers;
- sellers;
- landlords;
- developers;
- utility customers;
- displaced households;
- people navigating inheritance.

---

# 33. Cross-domain dependency map

## Identity

```text
PERSON
 ↓
LAND / PROPERTY RECORD
 ↓
TRANSACTION
```

## Family

```text
HOUSEHOLD
 ↓
HOUSING
 ↓
CHILDREN / DEPENDANTS
```

## Employment

```text
WORK LOCATION
 ↓
HOUSING LOCATION
 ↓
COMMUTE
```

## Education

```text
HOME
 ↓
SCHOOL ACCESS
```

## Health

```text
HOME
 ↓
HEALTH FACILITY ACCESS
```

## Finance

```text
INCOME
 ↓
RENT / MORTGAGE
 ↓
HOUSING SECURITY
```

## Utilities

```text
PROPERTY
 ↓
WATER / ELECTRICITY / SANITATION / WASTE
 ↓
ACTUAL HABITABILITY
```

---

# 34. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

This wave confirms:

1. Housing and property are overlapping but distinct domains.
2. Ownership, occupation, possession and registered interest should not be collapsed.
3. Property transactions are chains rather than single services.
4. Development permission is distinct from land ownership.
5. Utilities are downstream service interactions attached to premises.
6. County jurisdiction is essential for planning and many household services.
7. Address is a cross-cutting dependency.
8. Housing loss creates cascading life-situation changes.
9. Succession creates a bridge from death/family to property.
10. Utility complaints require sector-specific redress rather than a generic property complaint.

---

# 35. Master journey inventory

| ID | Life situation / outcome | Journey |
|---|---|---|
| J-P001 | Person needs housing | Housing search |
| J-P002 | Person rents a home | Rental entry |
| J-P003 | Person verifies rental property | Property/landlord verification |
| J-P004 | Person buys property | Property purchase |
| J-P005 | Person checks land ownership/interests | Title/land search |
| J-P006 | Person transfers property | Transfer/registration |
| J-P007 | Person needs property documentation | Official property record |
| J-P008 | Person creates/registers property interest | Lease/interest registration |
| J-P009 | Person finances property | Mortgage/property finance |
| J-P010 | Person wants to build | Construction |
| J-P011 | Person seeks development permission | Planning/building approval |
| J-P012 | Household needs electricity | Electricity connection |
| J-P013 | Household has electricity problem | Electricity service/redress |
| J-P014 | Household needs water | Water connection |
| J-P015 | Household has water problem | Water service/redress |
| J-P016 | Household needs sanitation | Sanitation |
| J-P017 | Household needs waste collection | Waste |
| J-P018 | Property owner faces local charge | Property rates/local charges |
| J-P019 | Person has land/property dispute | Property dispute |
| J-P020 | Tenant has landlord dispute | Tenancy dispute |
| J-P021 | Household faces eviction | Housing loss |
| J-P022 | Person moves | Address/residence |
| J-P023 | Heir needs property transfer | Inherited property |
| J-P024 | Family relationship changes | Property after separation |
| J-P025 | Household/business is displaced | Compulsory acquisition |

---

# 36. Next Task

## Wave 08 — Money, Banking, Payments, Credit, Insurance & Consumer Finance

The next autonomous package will map:

```text
BANK ACCOUNT
→ DIGITAL MONEY
→ PAYMENTS
→ SAVINGS
→ CREDIT
→ LOANS
→ COLLATERAL
→ INSURANCE
→ CLAIMS
→ PENSIONS / LONG-TERM SAVINGS
→ REMITTANCES
→ FINANCIAL FRAUD / DISPUTES
→ CREDIT RECORDS
→ DEBT
→ FINANCIAL HARDSHIP
→ CONSUMER REDRESS
```

It will connect finance to:

- employment;
- housing;
- education;
- health;
- business;
- family;
- migration;
- social protection;
- taxation.

**Programme status: CONTINUING — no user input required.**
