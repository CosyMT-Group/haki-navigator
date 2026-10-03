# Kenya Service Ecosystem Research
## Continuous Autonomous Research Wave 05 — Health, Disability & Care

**Date:** 2026-08-29  
**Status:** Working research package  
**Architecture:** FROZEN — Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution mode:** Continuous autonomous research  
**Builds on:** Identity/Citizenship/Immigration; Essential Service Access; Family/Children/Protection; Education/Skills

---

## 1. Research objective

This wave maps health navigation from the person's perspective.

The primary unit remains:

> Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence

Health is not one service. It is a network of journeys involving:

- prevention;
- routine care;
- acute illness;
- emergencies;
- maternal and newborn care;
- child health;
- chronic conditions;
- disability;
- mental health;
- medicines;
- diagnostics;
- referral;
- rehabilitation;
- health financing;
- long-term care;
- death certification.

The key architectural principle is:

> **A health journey is often a chain of interactions across multiple providers, levels of care and financing mechanisms.**

---

# 2. Health-system journey architecture

```text
HEALTH NEED
    ↓
ENTRY POINT
    ↓
TRIAGE / ASSESSMENT
    ↓
DIAGNOSIS
    ↓
TREATMENT
    ↓
REFERRAL IF REQUIRED
    ↓
FOLLOW-UP
    ↓
RECOVERY / MANAGEMENT / REHABILITATION
```

Parallel dependencies:

```text
IDENTITY
FINANCING
MEDICINES
LABORATORY / IMAGING
TRANSPORT
CAREGIVER
GEOGRAPHY
DIGITAL ACCESS
```

---

# 3. Institutional architecture

The health ecosystem should be modelled across national, county, facility and professional levels.

## 3.1 Ministry of Health

The Ministry provides national health policy, standards, coordination and system functions.

## 3.2 County governments

County governments are central to delivery of devolved health services and therefore become major actors in the practical patient journey.

This creates an important distinction:

```text
NATIONAL POLICY / STANDARD
          ↓
COUNTY IMPLEMENTATION
          ↓
FACILITY
          ↓
PATIENT
```

County variation must therefore be treated as a first-class research dimension.

## 3.3 Social Health Authority (SHA)

The Social Health Insurance Act 2023 establishes the Social Health Authority and creates the Social Health Insurance Fund, Primary Healthcare Fund and Emergency, Chronic and Critical Illness Fund. citeturn2search0

The SHA is therefore not merely an insurance payment mechanism.

It can become a dependency across multiple care journeys.

## 3.4 Kenya Medical Supplies Authority (KEMSA)

KEMSA is a major public-sector pharmaceutical and medical-supplies procurement/distribution actor.

For the user, however, the relevant interaction is usually not with procurement itself but with:

```text
FACILITY
 ↓
STOCK AVAILABILITY
 ↓
MEDICINE ACCESS
```

This is an important example of an invisible upstream dependency.

## 3.5 Professional and regulatory bodies

Health journeys can involve professional regulators depending on the provider and service.

The knowledge architecture should distinguish:

- facility authority;
- professional authority;
- financing authority;
- clinical decision-maker.

---

# 4. Journey H01 — Routine primary healthcare

## Life situation

A person has a non-emergency health concern or needs routine preventive care.

## Desired outcome

Appropriate assessment and treatment at the lowest suitable level of care.

## Journey

```text
HEALTH NEED
 ↓
FACILITY / COMMUNITY ENTRY
 ↓
REGISTRATION / IDENTIFICATION
 ↓
TRIAGE
 ↓
CLINICAL ASSESSMENT
 ↓
DIAGNOSIS / WORKING DIAGNOSIS
 ↓
TREATMENT
 ↓
MEDICINE / TESTS
 ↓
FOLLOW-UP
```

### Key system principle

The patient journey should not automatically begin at a hospital.

The intended health-system pathway often depends on primary care and referral.

---

# 5. Journey H02 — Referral to higher-level care

```text
PRIMARY CARE
 ↓
CLINICAL LIMIT / NEED FOR SPECIALIST CARE
 ↓
REFERRAL DECISION
 ↓
REFERRAL DOCUMENTATION
 ↓
TRANSPORT / APPOINTMENT
 ↓
RECEIVING FACILITY
 ↓
SPECIALIST / ADVANCED CARE
 ↓
DISCHARGE / RETURN REFERRAL
```

### Dependency

A referral is not the same as a completed transfer.

The research model should distinguish:

```text
REFERRED
≠
ACCEPTED
≠
ARRIVED
≠
RECEIVED
≠
TREATED
```

This distinction is essential for measuring navigation failure.

---

# 6. Journey H03 — Emergency care

## Life situation

A person faces an acute or life-threatening health event.

## Journey

```text
EMERGENCY
 ↓
RECOGNITION
 ↓
EMERGENCY TRANSPORT / SELF-PRESENTATION
 ↓
TRIAGE
 ↓
IMMEDIATE STABILISATION
 ↓
DIAGNOSTICS
 ↓
TREATMENT
 ↓
ADMISSION / TRANSFER / DISCHARGE
```

### Friction points to investigate

- emergency transport availability;
- facility choice;
- registration requirements;
- payment/financing uncertainty;
- bed availability;
- referral delays;
- family decision-making;
- medicine/equipment availability.

Emergency and chronic/critical illness financing is specifically recognised within the statutory health-financing architecture. citeturn2search0

---

# 7. Journey H04 — Maternal health

Maternal care is a multi-stage journey.

```text
PREGNANCY
 ↓
ANTENATAL CARE
 ↓
SCREENING / TESTS
 ↓
BIRTH PREPARATION
 ↓
LABOUR
 ↓
DELIVERY
 ↓
POSTNATAL CARE
```

Cross-cutting dependencies:

- transport;
- facility choice;
- financing;
- referral;
- emergency response;
- newborn care;
- family support.

### Critical research principle

Maternal health must be studied as a journey from pregnancy recognition through postpartum care, not merely as "maternity services".

---

# 8. Journey H05 — Newborn care

```text
BIRTH
 ↓
NEWBORN ASSESSMENT
 ↓
ROUTINE / SPECIALISED CARE
 ↓
IMMUNISATION / PREVENTIVE CARE
 ↓
BIRTH REGISTRATION
 ↓
FOLLOW-UP
```

This creates a direct cross-domain relationship:

```text
MATERNAL HEALTH
      ↓
NEWBORN
      ↓
HEALTH RECORD
      ↓
BIRTH REGISTRATION
      ↓
IDENTITY / CITIZENSHIP
```

---

# 9. Journey H06 — Child health

```text
CHILD HEALTH NEED
 ↓
PARENT / GUARDIAN
 ↓
FACILITY
 ↓
ASSESSMENT
 ↓
TREATMENT
 ↓
FOLLOW-UP
```

The family wave established parental responsibility as including medical care.

Therefore:

```text
CHILD
 ↓
PARENTAL RESPONSIBILITY
 ↓
HEALTH DECISION
 ↓
CARE
```

A child-health journey may therefore depend on family/legal authority.

---

# 10. Journey H07 — Immunisation / prevention

Preventive health should be represented as a recurring journey:

```text
ELIGIBILITY / AGE / RISK
 ↓
REMINDER / INFORMATION
 ↓
FACILITY / COMMUNITY CHANNEL
 ↓
VACCINATION / PREVENTIVE SERVICE
 ↓
RECORD
 ↓
NEXT DOSE / FOLLOW-UP
```

### Research gap

The precise current national and county delivery channels, digital-record interfaces and catch-up processes require primary-source extraction.

---

# 11. Journey H08 — Chronic illness

The Social Health Insurance Act establishes an Emergency, Chronic and Critical Illness Fund, including provision for chronic and critical illness after exhaustion of the normal entitlement for a contributor. citeturn2search0

## Journey

```text
SYMPTOMS / SCREENING
 ↓
DIAGNOSIS
 ↓
TREATMENT PLAN
 ↓
MEDICINES / MONITORING
 ↓
FOLLOW-UP
 ↓
COMPLICATION
 ↓
REFERRAL / ADVANCED CARE
 ↓
LONG-TERM MANAGEMENT
```

### Key insight

Chronic care is not a single encounter.

The ecosystem should capture:

```text
INITIAL ACCESS
+
CONTINUITY
+
MEDICINE SUPPLY
+
MONITORING
+
FINANCING
+
REFERRAL
```

---

# 12. Journey H09 — Critical illness

```text
CRITICAL EVENT
 ↓
EMERGENCY CARE
 ↓
STABILISATION
 ↓
SPECIALIST / HOSPITAL CARE
 ↓
FINANCING
 ↓
DISCHARGE / LONG-TERM CARE
```

The statutory financing framework specifically recognises chronic and critical illness as a distinct financing category. citeturn2search0

### Research gap

The practical boundary between routine entitlement and chronic/critical illness financing requires detailed operational evidence.

---

# 13. Journey H10 — Mental health

```text
MENTAL HEALTH NEED
 ↓
RECOGNITION
 ↓
ENTRY POINT
 ↓
ASSESSMENT
 ↓
COUNSELLING / CLINICAL CARE
 ↓
MEDICATION WHERE INDICATED
 ↓
FOLLOW-UP
 ↓
COMMUNITY / FAMILY SUPPORT
```

### Special navigation issues

Mental-health journeys can involve:

- stigma;
- confidentiality;
- family involvement;
- emergency risk;
- specialist referral;
- long-term treatment.

These should be treated as research questions rather than assumed facts about user behaviour.

---

# 14. Journey H11 — Disability identification and support

Disability is not a single service.

```text
FUNCTIONAL DIFFICULTY
 ↓
ASSESSMENT
 ↓
DIAGNOSIS / DISABILITY DETERMINATION
 ↓
REGISTRATION / DOCUMENTATION WHERE RELEVANT
 ↓
ASSISTIVE / REHABILITATION SUPPORT
 ↓
EDUCATION / EMPLOYMENT / SOCIAL PROTECTION
```

### Cross-domain architecture

```text
HEALTH
 ↓
DISABILITY
 ├── EDUCATION
 ├── SOCIAL PROTECTION
 ├── EMPLOYMENT
 ├── ACCESSIBILITY
 └── IDENTITY / BENEFIT ELIGIBILITY
```

The education wave already identified disability accommodation as a cross-sector dependency.

---

# 15. Journey H12 — Rehabilitation

```text
INJURY / ILLNESS / DISABILITY
 ↓
CLINICAL ASSESSMENT
 ↓
REFERRAL
 ↓
REHABILITATION
 ↓
ASSISTIVE DEVICE WHERE REQUIRED
 ↓
FOLLOW-UP
 ↓
COMMUNITY / HOME SUPPORT
```

### Research gap

A complete national rehabilitation journey requires mapping:

- public facilities;
- private providers;
- community services;
- financing;
- assistive devices;
- specialist referrals.

---

# 16. Journey H13 — Medicines

Medicine access is an independent sub-journey within many health journeys.

```text
PRESCRIPTION / CLINICAL NEED
 ↓
FACILITY PHARMACY / DISPENSING POINT
 ↓
STOCK CHECK
 ↓
DISPENSING
 ↓
PAYMENT / COVERAGE
 ↓
MEDICINE USE
 ↓
REFILL
```

### Critical dependency

```text
CLINICAL DECISION
 ↓
PRESCRIPTION
 ↓
STOCK
 ↓
FINANCING
 ↓
ACTUAL ACCESS
```

A patient can successfully complete the clinical interaction but still fail the treatment journey because the medicine is unavailable or unaffordable.

---

# 17. Journey H14 — Diagnostics

```text
CLINICAL NEED
 ↓
TEST REQUEST
 ↓
LAB / IMAGING
 ↓
SPECIMEN / PROCEDURE
 ↓
RESULT
 ↓
CLINICIAN REVIEW
 ↓
TREATMENT DECISION
```

Diagnostics must be modelled separately because:

```text
REQUESTED
≠
PERFORMED
≠
RESULT AVAILABLE
≠
RESULT ACTED UPON
```

This is another important service-chain distinction.

---

# 18. Journey H15 — Health financing / coverage

The Social Health Insurance Act establishes a statutory financing structure involving:

- Social Health Insurance Fund;
- Primary Healthcare Fund;
- Emergency, Chronic and Critical Illness Fund. citeturn2search0

The user journey is therefore:

```text
HEALTH NEED
 ↓
COVERAGE STATUS
 ↓
ELIGIBILITY
 ↓
FACILITY / SERVICE
 ↓
AUTHORISATION / CLAIM
 ↓
CARE
 ↓
FINANCIAL SETTLEMENT
```

### Research gaps

Current operational rules should be mapped separately for:

- registration;
- contributions;
- eligibility;
- primary care;
- referral;
- emergency care;
- chronic/critical illness;
- claims;
- complaints;
- reimbursement;
- dependants.

---

# 19. Journey H16 — Financing problem / denied access

```text
PERSON NEEDS CARE
 ↓
COVERAGE / ELIGIBILITY ISSUE
 ↓
SERVICE DENIAL / PAYMENT DEMAND
 ↓
QUERY
 ↓
INSTITUTION / SHA CHANNEL
 ↓
REVIEW / RESOLUTION
 ↓
CARE OR OTHER REMEDY
```

This must not be treated as merely an "insurance complaint".

It may affect whether the person receives care at all.

---

# 20. Journey H17 — Health information and records

```text
CARE ENCOUNTER
 ↓
CLINICAL RECORD
 ↓
LAB / IMAGING RESULT
 ↓
PRESCRIPTION
 ↓
FOLLOW-UP
 ↓
REFERRAL
```

Potential user needs include:

- obtaining records;
- correcting records;
- transferring records;
- sharing records with another provider;
- proving prior treatment.

### Research gap

The operational patient-access pathway for health records requires detailed evidence.

---

# 21. Journey H18 — Long-term care / dependency

Some health situations create continuing care needs.

```text
ILLNESS / DISABILITY / AGEING
 ↓
FUNCTIONAL NEED
 ↓
CARE ASSESSMENT
 ↓
FAMILY / COMMUNITY / PROFESSIONAL CARE
 ↓
FINANCING
 ↓
ONGOING MONITORING
```

This connects health to:

- family;
- social protection;
- disability;
- housing;
- ageing;
- employment/caregiver burden.

A later dedicated **Ageing, Care & Dependency** wave is recommended.

---

# 22. Journey H19 — Death and medical certification

Death creates an immediate transition from health to civil registration and succession.

```text
DEATH
 ↓
MEDICAL / AUTHORISED DETERMINATION
 ↓
DEATH DOCUMENTATION / CERTIFICATION
 ↓
CIVIL REGISTRATION
 ↓
BURIAL / CREMATION
 ↓
SUCCESSION
 ↓
INSURANCE / BENEFITS
 ↓
PROPERTY / ESTATE
```

The exact legal and administrative process should be mapped in the future **Death, Burial, Succession & Estates** wave.

---

# 23. Journey H20 — Patient complaint / clinical grievance

A health complaint may involve different issues:

```text
CLINICAL CARE
ADMINISTRATION
FINANCING
MEDICINE
WAITING / ACCESS
PROFESSIONAL CONDUCT
FACILITY CONDITIONS
```

The redress pathway therefore needs issue classification before selecting an authority.

Generic model:

```text
PROBLEM
 ↓
FACILITY-LEVEL COMPLAINT
 ↓
INTERNAL REVIEW
 ↓
RELEVANT REGULATOR / AUTHORITY
 ↓
FORMAL REMEDY WHERE AVAILABLE
```

### Research gap

A regulator-by-regulator complaint map should be developed rather than creating one generic "health complaint" node.

---

# 24. Journey H21 — Health professional / facility choice

For a user seeking care:

```text
HEALTH NEED
 ↓
PROVIDER SEARCH
 ↓
VERIFY FACILITY
 ↓
VERIFY PROFESSIONAL WHERE RELEVANT
 ↓
APPOINTMENT / WALK-IN
 ↓
CARE
```

### Key insight

Provider verification should become a navigation service in its own right.

---

# 25. Dependency architecture

## Health → identity

```text
PERSON
 ↓
IDENTIFICATION / RECORD
 ↓
HEALTH RECORD
```

## Health → family

```text
CHILD
 ↓
PARENT / GUARDIAN
 ↓
HEALTH DECISION
```

## Health → finance

```text
CARE
 ↓
COVERAGE
 ↓
ENTITLEMENT / AUTHORISATION
 ↓
PAYMENT
```

## Health → geography

```text
NEED
 ↓
NEAREST APPROPRIATE FACILITY
 ↓
TRANSPORT
 ↓
REFERRAL
```

## Health → disability

```text
CONDITION
 ↓
FUNCTIONAL LIMITATION
 ↓
ASSESSMENT
 ↓
REHABILITATION
 ↓
SOCIAL / EDUCATION / EMPLOYMENT SUPPORT
```

---

# 26. Friction hypotheses

These are hypotheses pending user and operational evidence.

### FR-005-01 — Referral completion gap

A referral may not translate into actual care at the receiving facility.

### FR-005-02 — Financing uncertainty

Uncertainty about coverage or payment can influence whether and where people seek care.

### FR-005-03 — Medicine availability

A completed consultation may not result in completed treatment if medicines are unavailable.

### FR-005-04 — Diagnostic dependency

Treatment can stall between test request, test performance, result and clinical review.

### FR-005-05 — Geographic burden

Distance and transport can convert a formally available service into an effectively inaccessible one.

### FR-005-06 — Continuity failure

Chronic care requires repeated interactions, making continuity a distinct service-navigation problem.

### FR-005-07 — Multi-actor redress

A complaint can cross facility, professional, financing and regulatory boundaries.

### FR-005-08 — Family dependency

Children and dependent adults may require another person to initiate or facilitate health journeys.

---

# 27. Redress architecture

Health redress should be modelled by issue.

```text
ACCESS / WAITING
      ↓
FACILITY / COUNTY CHANNEL

FINANCING
      ↓
SHA / RELEVANT FINANCING CHANNEL

PROFESSIONAL CONDUCT
      ↓
RELEVANT PROFESSIONAL REGULATOR

CLINICAL / FACILITY COMPLAINT
      ↓
FACILITY
      ↓
RELEVANT REGULATOR / AUTHORITY

SERIOUS HARM
      ↓
SPECIALISED LEGAL / REGULATORY PATHWAY
```

The specific authority must be determined from the nature of the complaint.

---

# 28. Geography

Health accessibility should be represented as:

```text
PERSON LOCATION
 ↓
FACILITY NETWORK
 ↓
SERVICE LEVEL
 ↓
TRANSPORT
 ↓
REFERRAL NETWORK
 ↓
ACTUAL ACCESS
```

County government responsibility makes geographic variation especially important.

### Required future data layers

- facility locations;
- level of care;
- service availability;
- opening/access conditions;
- emergency capability;
- specialist availability;
- medicine availability;
- laboratory/imaging availability;
- referral destinations;
- transport.

---

# 29. Evidence hierarchy

## Primary authority

- Constitution and statutes.
- Ministry of Health official policy and operational documents.
- Social Health Authority / statutory financing materials.
- County health authorities.
- Relevant professional regulators.
- KEMSA and other official supply-chain sources.

## Institutional practice evidence

- service charters;
- facility procedures;
- financing rules;
- referral protocols;
- official portals;
- current forms and application requirements.

## Experience evidence still required

- patient journeys;
- caregiver journeys;
- emergency journeys;
- chronic-care journeys;
- disability journeys;
- rural/urban comparisons;
- public/private comparison;
- financing denial experiences;
- referral failures;
- medicine stock-out experiences.

---

# 30. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

This wave confirms:

1. Health must be modelled as a chain of service interactions.
2. Referral is a dependency and a journey transition.
3. Financing is a parallel service-navigation layer.
4. Medicine and diagnostics are downstream dependencies of clinical care.
5. Disability should connect health to education, employment and social protection.
6. Family authority affects child health navigation.
7. Geography materially changes the effective health journey.
8. Redress depends on the type of problem and responsible authority.
9. Death is a cross-domain transition into civil registration and succession.

---

# 31. Master journey inventory

| ID | Life situation / outcome | Journey |
|---|---|---|
| J-H001 | Person needs routine care | Primary healthcare |
| J-H002 | Person needs advanced care | Referral |
| J-H003 | Person faces acute danger | Emergency care |
| J-H004 | Person is pregnant | Maternal health |
| J-H005 | Baby is born | Newborn care |
| J-H006 | Child needs care | Child health |
| J-H007 | Person needs prevention | Immunisation/prevention |
| J-H008 | Person has chronic illness | Chronic care |
| J-H009 | Person has critical illness | Critical care |
| J-H010 | Person has mental-health need | Mental health |
| J-H011 | Person has disability | Disability support |
| J-H012 | Person needs functional recovery | Rehabilitation |
| J-H013 | Person needs medicine | Medicines |
| J-H014 | Person needs diagnostic test | Diagnostics |
| J-H015 | Person needs health financing | Coverage/financing |
| J-H016 | Coverage/access is disputed | Financing/access redress |
| J-H017 | Person needs health records | Health information |
| J-H018 | Person needs continuing care | Long-term care |
| J-H019 | Person dies | Death certification |
| J-H020 | Person has health grievance | Complaint/redress |
| J-H021 | Person seeks appropriate provider | Provider verification |

---

# 32. Next Task

## Wave 06 — Work, Employment, Livelihoods & Income

The next autonomous package will map:

```text
WORK-SEEKING
→ JOB SEARCH
→ RECRUITMENT
→ EMPLOYMENT
→ PAY
→ TAX / PAYROLL
→ SOCIAL SECURITY
→ WORKPLACE RIGHTS
→ LEAVE
→ OCCUPATIONAL SAFETY
→ WORKPLACE INJURY
→ UNEMPLOYMENT
→ JOB LOSS
→ LABOUR DISPUTE
→ SELF-EMPLOYMENT
→ INFORMAL WORK
→ BUSINESS / LICENSING
→ SKILLS-TO-WORK TRANSITION
→ RETIREMENT
```

It will connect employment to:

- education and qualifications;
- identity;
- tax;
- social protection;
- health;
- disability;
- housing;
- finance;
- migration;
- pensions;
- dispute resolution.

**Programme status: CONTINUING — no user input required.**
