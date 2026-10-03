# Kenya Service Ecosystem Research
## Continuous Autonomous Research Wave 02 — Access to Government & Essential Services

**Date:** 2026-08-29  
**Status:** Working research package  
**Architecture:** FROZEN — Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Mode:** Continuous autonomous execution  
**Dependency:** Builds on Identity, Citizenship, Immigration, Documentation & Cross-Border Life

---

## 1. Research objective

This wave moves from foundational identity/status journeys into the **service-access layer**: how a person moves from a recognised identity/status into education, health, social protection, employment/economic opportunity, housing, land, transport and other essential public-service journeys.

The central proposition is:

> Government services should be mapped as connected journeys around life situations and desired outcomes, not as an inventory of institutions or eCitizen menu items.

Kenya's digital-government architecture is itself a cross-cutting dependency. ICT Authority describes eCitizen as a unified access point for more than 20,000 services and identifies Huduma Centres as assisted-access locations across counties. citeturn0search3 The Directorate of eCitizen describes its role as integrating services from multiple ministries, departments, counties and agencies. citeturn0search4

---

# 2. Emerging ecosystem model

```text
LIFE SITUATION
      ↓
DESIRED OUTCOME
      ↓
ELIGIBILITY / STATUS
      ↓
IDENTITY / RECORDS
      ↓
APPLICATION / REQUEST
      ↓
EVIDENCE
      ↓
VERIFICATION
      ↓
PAYMENT (where applicable)
      ↓
DECISION / ALLOCATION
      ↓
SERVICE DELIVERY
      ↓
FOLLOW-UP / RENEWAL
      ↓
COMPLAINT / REDRESS
```

This reveals an important distinction:

**Access to a government service is itself a journey.**

A person may have to navigate multiple institutions before the final service is delivered.

---

# 3. Cross-cutting channel layer

## 3.1 eCitizen

eCitizen is increasingly a **cross-ecosystem service channel**, not merely another institution.

Current government material states that citizens, residents and foreigners can access government services through eCitizen, with digital payment options including mobile money, cards and online banking. citeturn0search11

The Immigration eCitizen portal states that passport applications and payments can be made online and application progress can be tracked. citeturn0search8

## 3.2 Huduma

Huduma Centres are an important assisted-digital layer.

ICT Authority describes them as walk-in one-stop centres in every county for assisted access to digital government services. citeturn0search3

Therefore:

```text
SERVICE
 ↙       ↘
SELF-SERVICE   ASSISTED DIGITAL
eCitizen       Huduma
```

These should be modelled as **channels**, not as substitutes for the institutions legally responsible for the underlying service.

## 3.3 Digital identity

The current Digital ID service supports self-activation using facial and fingerprint verification and provides an assisted-activation route through Huduma Centres. citeturn0search6

This adds a new layer:

```text
LEGAL IDENTITY
      ↓
DIGITAL IDENTITY
      ↓
AUTHENTICATION
      ↓
SERVICE ACCESS
```

This must remain distinct from the underlying legal identity and physical identity documents.

---

# 4. Journey family A — Birth and early-life access

## Life situation

A child is born and the family needs legal recognition and access to essential services.

## Outcome

The child has a recognised civil record and can enter relevant health, education, social-protection and identity journeys.

The Civil Registration Service currently describes birth registration as foundational to access to essential services including health care and education. citeturn0search5

## Journey

```text
BIRTH
 ↓
NOTIFICATION
 ↓
BIRTH REGISTRATION
 ↓
BIRTH CERTIFICATE
 ↓
IDENTITY / CITIZENSHIP PATHWAY
 ↓
HEALTH
 ↓
EDUCATION
 ↓
SOCIAL PROTECTION
```

### Key dependency

Birth registration is therefore not merely a civil-record transaction.

It is an **upstream dependency for later service navigation**.

---

# 5. Journey family B — School-age child

```text
CHILD
 ↓
BIRTH / IDENTITY EVIDENCE
 ↓
SCHOOL ENTRY
 ↓
EDUCATION RECORD
 ↓
HEALTH / NUTRITION
 ↓
SOCIAL PROTECTION WHERE ELIGIBLE
 ↓
TRANSITION TO NEXT EDUCATION LEVEL
```

## Actors

Potential actors include:

- parents/guardians;
- schools;
- education authorities;
- county services;
- health providers;
- social-protection actors;
- child-protection actors.

## Research requirement

Education should not be represented simply as:

> "Ministry of Education → schools."

The relevant unit is:

> **child/family need → enrolment → attendance → support → progression → transition.**

---

# 6. Journey family C — Health access

Health navigation should be represented as a sequence rather than a list of facilities.

```text
HEALTH NEED
 ↓
RECOGNITION / TRIAGE
 ↓
POINT OF ENTRY
 ↓
REGISTRATION / IDENTITY
 ↓
COVERAGE / PAYMENT STATUS
 ↓
CLINICAL SERVICE
 ↓
REFERRAL IF REQUIRED
 ↓
DIAGNOSTICS / TREATMENT
 ↓
FOLLOW-UP
 ↓
REDRESS
```

The current national health-financing environment includes the Social Health Authority (SHA); government economic-planning reporting states that SHA registration reached 21 million in 2024/25. citeturn0search16

### Key system insight

Health access therefore contains at least three different journeys:

1. **Need-to-provider journey**
2. **Coverage/eligibility journey**
3. **Clinical/referral journey**

They should not be collapsed.

---

# 7. Journey family D — Social protection

Kenya's Social Protection Policy explicitly adopts a rights-based and life-cycle approach. It links social protection with basic education, nutrition, food security, health care and employment. citeturn0search24

The State Department for Social Protection currently describes directorates covering:

- children;
- social development;
- social assistance;
- national social-protection coordination.

It identifies cash-transfer support for older persons, persons with disabilities and orphans/vulnerable children. citeturn0search0

## Journey

```text
VULNERABILITY / ELIGIBILITY EVENT
       ↓
IDENTIFICATION / REGISTRATION
       ↓
ASSESSMENT / TARGETING
       ↓
ENROLMENT
       ↓
APPROVAL
       ↓
PAYMENT / BENEFIT
       ↓
RECERTIFICATION / UPDATE
       ↓
GRIEVANCE / APPEAL
```

### Critical insight

Social protection is not one service.

It is an **ecosystem of lifecycle interventions**.

---

# 8. Journey family E — Loss of income / unemployment

A person losing employment may simultaneously require:

```text
EMPLOYMENT STATUS
 ↓
INCOME LOSS
 ↓
SOCIAL PROTECTION
 ↓
HEALTH COVERAGE
 ↓
JOB SEARCH
 ↓
SKILLS / TRAINING
 ↓
FINANCIAL SUPPORT
 ↓
NEW EMPLOYMENT
```

The 2026 Kenya Integrated Labour Force Survey is specifically collecting data on employment, labour under-utilisation, informal employment and digital-platform employment. citeturn0search14

This supports treating labour-market navigation as a major life-situation domain rather than merely an employment-service list.

---

# 9. Journey family F — Work and livelihood

A person seeking income may follow very different paths:

```text
FORMAL EMPLOYMENT
SELF-EMPLOYMENT
INFORMAL WORK
AGRICULTURAL LIVELIHOOD
DIGITAL-PLATFORM WORK
BUSINESS / ENTERPRISE
PUBLIC EMPLOYMENT
```

Each may involve different dependencies.

### Formal employment

```text
IDENTITY
 ↓
QUALIFICATION
 ↓
APPLICATION
 ↓
EMPLOYMENT
 ↓
PAYROLL / TAX
 ↓
SOCIAL / HEALTH CONTRIBUTIONS
 ↓
LABOUR RIGHTS
```

### Enterprise

```text
BUSINESS IDEA
 ↓
REGISTRATION
 ↓
TAX
 ↓
LICENCES
 ↓
FINANCE
 ↓
PREMISES
 ↓
OPERATIONS
 ↓
MARKET
```

This connects employment research to:

- business;
- taxation;
- land/property;
- finance;
- county licensing;
- procurement;
- social protection.

---

# 10. Journey family G — Housing

Housing navigation should be separated into distinct situations:

1. Finding a rental home.
2. Entering a tenancy.
3. Maintaining a tenancy.
4. Losing housing.
5. Building a home.
6. Accessing affordable/public housing.
7. Resolving a housing dispute.

## Rental journey

```text
HOUSING NEED
 ↓
SEARCH
 ↓
PROPERTY / LANDLORD VERIFICATION
 ↓
TENANCY AGREEMENT
 ↓
DEPOSIT / PAYMENT
 ↓
OCCUPATION
 ↓
UTILITIES
 ↓
REPAIRS
 ↓
DISPUTE / EXIT
```

The service ecosystem therefore extends beyond government agencies.

**Private actors, utilities, landlords, courts and county authorities can all become service-interaction nodes.**

---

# 11. Journey family H — Land and property

Property navigation is a high-dependency ecosystem.

```text
PROPERTY INTEREST
 ↓
IDENTIFY PROPERTY
 ↓
SEARCH / DUE DILIGENCE
 ↓
OWNERSHIP / RIGHTS
 ↓
TRANSACTION
 ↓
REGISTRATION
 ↓
TAX / FEES
 ↓
POSSESSION / USE
 ↓
DISPUTE / TRANSFER / SUCCESSION
```

Potential institutional actors include:

- land registries;
- survey authorities;
- county governments;
- courts;
- tax authorities;
- advocates;
- valuers;
- surveyors;
- financial institutions.

### Key research principle

A "title deed service" is insufficient as an analytical unit.

The person is actually navigating:

> **property acquisition → verification → transaction → registration → possession → taxation → later transfer/succession/dispute.**

---

# 12. Journey family I — Death and succession

A death activates a network rather than one registration service.

```text
DEATH
 ↓
MEDICAL / DEATH NOTIFICATION
 ↓
DEATH REGISTRATION
 ↓
DEATH CERTIFICATE
 ↓
FAMILY / DEPENDANTS
 ↓
ESTATE IDENTIFICATION
 ↓
SUCCESSION PROCESS
 ↓
PROPERTY / BANK / PENSION / INSURANCE
 ↓
DISTRIBUTION
 ↓
DISPUTES / REDRESS
```

The Civil Registration Service currently provides new and replacement death certificates and describes birth/death registration as a foundational public-service function. citeturn0search5

---

# 13. Journey family J — Disability

Disability can intersect with:

```text
IDENTITY
 ↓
ASSESSMENT / REGISTRATION
 ↓
HEALTH
 ↓
EDUCATION
 ↓
EMPLOYMENT
 ↓
SOCIAL PROTECTION
 ↓
ACCESSIBILITY
 ↓
ASSISTIVE SUPPORT
 ↓
REDRESS
```

The Social Protection Department identifies persons with disabilities among groups receiving cash-transfer support. citeturn0search0

This must be mapped as a cross-life-situation condition rather than an isolated service category.

---

# 14. Journey family K — Older age

Older-age navigation can involve:

```text
AGE / IDENTITY
 ↓
SOCIAL PROTECTION
 ↓
HEALTH
 ↓
PENSION
 ↓
CARE
 ↓
PROPERTY / SUCCESSION
 ↓
DEPENDANTS
 ↓
REDRESS
```

This is another lifecycle cluster consistent with the Social Protection Policy's life-cycle approach. citeturn0search24

---

# 15. Journey family L — Government complaint / redress

The Government of Kenya portal currently directs users with service-delivery complaints to the Ombudsman. citeturn0search7

However, redress should be modelled as:

```text
PROBLEM
 ↓
FRONTLINE COMPLAINT
 ↓
INSTITUTIONAL ESCALATION
 ↓
SPECIALISED OVERSIGHT
 ↓
OMBUDSMAN / REGULATOR
 ↓
TRIBUNAL / COURT WHERE AVAILABLE
```

The correct route varies by service.

A generic "complaints" node is therefore insufficient.

---

# 16. Cross-cutting dependency graph

```text
                 CIVIL RECORDS
                      ↓
                   IDENTITY
                      ↓
              DIGITAL IDENTITY
                      ↓
          ┌───────────┼───────────┐
          ↓           ↓           ↓
       HEALTH      EDUCATION   EMPLOYMENT
          ↓           ↓           ↓
       SOCIAL     SKILLS      INCOME
      PROTECTION     ↓           ↓
          └───────────┼───────────┘
                      ↓
                   HOUSING
                      ↓
                LAND / PROPERTY
                      ↓
                  FAMILY / DEATH
                      ↓
                  SUCCESSION
```

This is a **working systems model**, not a claim that every person follows every branch.

---

# 17. Friction hypotheses

These remain hypotheses pending user-experience evidence.

### FR-002-01 — Identity gatekeeping

Identity requirements can become a bottleneck when upstream records are incomplete or inconsistent.

### FR-002-02 — Digital-first does not mean digital-only

Current government architecture explicitly combines online services with assisted physical channels such as Huduma Centres. citeturn0search3turn0search6

### FR-002-03 — Multi-agency handoffs

A journey can cross several agencies even when the user experiences it as one problem.

### FR-002-04 — Payment dependency

Government digital services may introduce payment as a separate step rather than an incidental detail. Treasury describes the Government Digital Payments function as responsible for digitising government payments. citeturn0search9

### FR-002-05 — Eligibility ambiguity

The person may not know whether they qualify until an institution has assessed them.

### FR-002-06 — Documentation recursion

A service can require a document that itself requires another service.

Example:

```text
SERVICE A
 ↓
requires DOCUMENT B
 ↓
DOCUMENT B requires RECORD C
 ↓
RECORD C is incomplete
 ↓
return to earlier journey
```

This recursive structure should be explicitly captured in the knowledge graph.

---

# 18. Research gaps

1. Actual end-to-end education journeys.
2. School-transfer and document requirements.
3. Health referral navigation in practice.
4. SHA enrolment/coverage friction and exception handling.
5. Social-protection targeting and appeal experience.
6. County-level variation.
7. Assisted-digital use at Huduma Centres.
8. Digital exclusion.
9. Payment failures and reconciliation.
10. Land/property transaction journeys.
11. Rental dispute pathways.
12. Employment-service navigation.
13. Informal-worker access to government support.
14. Disability-service navigation.
15. Older-person lifecycle journeys.
16. Succession journeys after death.
17. Cross-agency complaint escalation.
18. User-reported waiting times.
19. Institutional handoff failures.
20. Accessibility for persons with disabilities and low digital literacy.

---

# 19. Architecture assessment

**No change is proposed to the frozen Schema v1.0 or Taxonomy & Ontology Register v1.0.**

This wave reinforces the following modelling rules:

- Channels are not institutions.
- Digital portals are not the underlying legal service.
- Documents are not statuses.
- Eligibility is a journey step/dependency.
- Payment is a possible service-interaction step.
- Redress is a journey.
- Private actors may be part of the service ecosystem.
- County variation must be captured.
- A single life situation can activate multiple institutional journeys.
- Service dependencies can recursively lead back to earlier life events.

---

# 20. Master work queue — next sequence

The continuous programme now advances in dependency order:

### Completed / active foundations

- Architecture and taxonomy — **FROZEN**
- Identity/citizenship/immigration/documentation — **research wave completed**
- Essential-service access architecture — **this wave**

### Next research packages

**Wave 03 — Family, Children, Marriage, Guardianship & Protection**

Then:

**Wave 04 — Education & Skills**

**Wave 05 — Health & Disability**

**Wave 06 — Employment, Labour & Livelihoods**

**Wave 07 — Business, Tax, Finance & Economic Participation**

**Wave 08 — Land, Housing, Property & Utilities**

**Wave 09 — Transport, Mobility & Infrastructure**

**Wave 10 — Justice, Rights, Complaints & Redress**

**Wave 11 — Social Protection, Ageing & Vulnerability**

**Wave 12 — Death, Succession, Estates & Intergenerational Transfer**

**Wave 13 — County / Geographic Variation**

**Wave 14 — Cross-Ecosystem Journey Synthesis**

**Wave 15 — Evidence, Friction & User-Experience Validation**

**Wave 16 — Master Service-Navigation Knowledge Graph**

---

# 21. Next Task

## Family, Children, Marriage, Guardianship & Protection

The next wave should map:

```text
BIRTH
→ PARENTAGE
→ CHILDHOOD
→ SCHOOL
→ MARRIAGE
→ SEPARATION
→ DIVORCE
→ GUARDIANSHIP
→ ADOPTION
→ CHILD PROTECTION
→ DOMESTIC/FAMILY DISPUTES
→ MAINTENANCE
→ CROSS-BORDER FAMILY
→ DEATH / SURVIVORSHIP
```

It must connect directly back to the identity/citizenship work and forward into education, health, social protection, property and succession.

**Programme status: CONTINUING — do not wait for user input.**
