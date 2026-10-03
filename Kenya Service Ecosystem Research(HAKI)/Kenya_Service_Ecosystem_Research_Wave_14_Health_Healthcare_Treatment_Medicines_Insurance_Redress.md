# Kenya Service Ecosystem Research — Wave 14
## Health, Healthcare Access, Treatment, Medicines, Insurance & Patient Redress

**Date:** 2026-08-30  
**Status:** Working research package  
**Architecture:** FROZEN — Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution:** Continuous autonomous research

## 1. Research objective

Map how a person in Kenya navigates health and healthcare situations to achieve an outcome.

The unit of analysis remains:

> **Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence**

Healthcare is therefore treated as interconnected journeys rather than a catalogue of facilities, providers, medicines or insurers.

## 2. System architecture

```text
HEALTH NEED
 ↓
RECOGNISE / SEEK INFORMATION
 ↓
TRIAGE / ENTRY POINT
 ↓
PROVIDER / FACILITY
 ↓
REGISTRATION
 ↓
ASSESSMENT / CONSULTATION
 ↓
TEST / DIAGNOSIS WHERE REQUIRED
 ↓
TREATMENT
 ↓
MEDICINES / PROCEDURES
 ↓
PAYMENT / COVERAGE
 ↓
REFERRAL WHERE REQUIRED
 ↓
FOLLOW-UP / CONTINUITY
 ↓
RECOVERY / MANAGEMENT / ESCALATION
 ↓
COMPLAINT / REDRESS WHERE NECESSARY
```

This is not one mandatory pathway. Emergency, maternal, mental-health, chronic-care, preventive, disability-related and public-health journeys can have different entry points and dependencies.

## 3. Institutional architecture

Keep distinct:

```text
HEALTH POLICY
≠ HEALTH SERVICE DELIVERY
≠ FACILITY MANAGEMENT
≠ PROFESSIONAL LICENSING / REGULATION
≠ MEDICINES REGULATION
≠ HEALTH FINANCING / PURCHASING
≠ PUBLIC HEALTH
≠ EMERGENCY MEDICAL RESPONSE
≠ PATIENT RIGHTS / REDRESS
```

Potential actors include national health institutions; county health departments and facilities; public, private and faith-based providers; community-health actors; professional councils; medicines/medical-device regulators; laboratories; pharmacies; health-financing institutions; insurers; emergency providers; and justice/complaints bodies.

Specific mandates must be verified against current law and official institutional sources before being classified as authoritative.

## 4. Constitutional and legal foundation

Article 43 of the Constitution recognises the right to the highest attainable standard of health, including healthcare services and reproductive healthcare.

Articles 21, 27 and 28 are also relevant to implementation of rights, equality/non-discrimination and dignity. Article 46 may become relevant to consumer-facing health services.

The analytical consequence is:

```text
HEALTHCARE SERVICE ≠ COMMERCIAL TRANSACTION ONLY
```

A healthcare journey can simultaneously involve constitutional rights, statutory regulation, professional duties, public-health powers, financing rules and patient interests.

## 5. Journey inventory

### J14-001 — Recognise a health need
```text
SYMPTOM / CONCERN → INFORMATION / SELF-ASSESSMENT → DECISION TO SEEK CARE
```

### J14-002 — Find health information
```text
HEALTH QUESTION → INFORMATION SOURCE → INTERPRET → DECISION
```

### J14-003 — Choose a provider/facility
```text
HEALTH NEED → LOCATION / AVAILABILITY / COST / COVERAGE → FACILITY / PROVIDER
```

### J14-004 — Access primary/community healthcare
```text
HEALTH NEED → COMMUNITY / PRIMARY-CARE ENTRY → ASSESSMENT → TREATMENT / REFERRAL / FOLLOW-UP
```

### J14-005 — Register at a facility
```text
ARRIVAL → IDENTIFICATION / RECORD → REGISTRATION → WAIT → CLINICAL ENTRY
```

### J14-006 — Consult a health professional
```text
REGISTRATION → TRIAGE / WAIT → ASSESSMENT → CONSULTATION → PLAN
```

### J14-007 — Emergency care
```text
EMERGENCY → RECOGNITION → RESPONSE / TRANSPORT → FACILITY → TRIAGE → URGENT TREATMENT → OUTCOME
```

### J14-008 — Diagnostic test
```text
CLINICAL NEED → TEST REQUEST → LAB / IMAGING → TEST → RESULT → INTERPRETATION
```

### J14-009 — Receive diagnosis
```text
ASSESSMENT / TESTS → CLINICAL INTERPRETATION → DIAGNOSIS / UNCERTAINTY → EXPLANATION → PLAN
```

### J14-010 — Obtain medicines
```text
PRESCRIPTION → MEDICINE SOURCE → AVAILABILITY → PAYMENT / COVERAGE → DISPENSING → INSTRUCTIONS
```

### J14-011 — Medicine unavailable
```text
PRESCRIPTION → STOCKOUT / UNAVAILABILITY → ALTERNATIVE / DELAY → TREATMENT CONSEQUENCE
```

### J14-012 — Continue chronic treatment
```text
DIAGNOSIS → CARE PLAN → MEDICINES / MONITORING → REVIEW → CONTINUE / ADJUST
```

### J14-013 — Referral
```text
CURRENT PROVIDER → REFERRAL DECISION → REFERRAL INFORMATION → RECEIVING PROVIDER → CONTINUATION
```

### J14-014 — Specialist care
```text
REFERRAL / ACCESS → SPECIALIST → ASSESSMENT → TREATMENT → FOLLOW-UP
```

### J14-015 — Hospital admission
```text
CLINICAL DECISION → ADMISSION → BED / WARD → TREATMENT → MONITORING → DISCHARGE / TRANSFER
```

### J14-016 — Discharge
```text
STABILISATION → DISCHARGE DECISION → INFORMATION → MEDICINES → FOLLOW-UP → HOME / REFERRAL
```

### J14-017 — Follow-up care
```text
TREATMENT → FOLLOW-UP PLAN → RETURN → REASSESSMENT → CONTINUE / CHANGE / ESCALATE
```

### J14-018 — Maternal / reproductive healthcare
```text
NEED → ENTRY → ANTENATAL / REPRODUCTIVE / MATERNAL SERVICE → TEST / TREATMENT → DELIVERY / PROCEDURE → FOLLOW-UP
```

### J14-019 — Child health
```text
CHILD NEED → CAREGIVER / COMMUNITY / FACILITY → ASSESSMENT → IMMUNISATION / TREATMENT / REFERRAL → FOLLOW-UP
```

### J14-020 — Mental-health care
```text
NEED → RECOGNITION / REFERRAL / CRISIS → ASSESSMENT → CARE → FOLLOW-UP
```

### J14-021 — Disability-related healthcare
```text
HEALTH / FUNCTIONAL NEED → ASSESSMENT → CARE / REHABILITATION / SUPPORT → FOLLOW-UP
```

### J14-022 — Rehabilitation
```text
INJURY / CONDITION → REFERRAL / ASSESSMENT → REHABILITATION → EQUIPMENT / SUPPORT → FOLLOW-UP
```

### J14-023 — Preventive health
```text
PREVENTION NEED → ELIGIBILITY → SCREENING / IMMUNISATION / COUNSELLING → RESULT → FOLLOW-UP
```

### J14-024 — Public-health exposure / notification
```text
RISK / OUTBREAK → DETECTION → REPORT / NOTIFICATION → PUBLIC-HEALTH RESPONSE → FOLLOW-UP
```

### J14-025 — Pay directly for healthcare
```text
SERVICE → PRICE / BILL → PAYMENT → RECEIPT / RECORD
```

### J14-026 — Use health coverage/insurance
```text
HEALTH NEED → COVERAGE STATUS → ELIGIBILITY / AUTHORISATION → PROVIDER → CLAIM / BILLING → COVERAGE DECISION
```

### J14-027 — Coverage authorisation problem
```text
SERVICE NEEDED → AUTHORISATION → DELAY / DENIAL / QUERY → RESPONSE → REVIEW / ESCALATION → CARE / PAYMENT CONSEQUENCE
```

### J14-028 — Health-financing claim
```text
SERVICE → CLAIM → DOCUMENTATION → ASSESSMENT → PAYMENT / DENIAL / QUERY → REVIEW
```

### J14-029 — Seek second opinion
```text
DIAGNOSIS / PLAN → SECOND OPINION → NEW PROVIDER → REVIEW → CONFIRM / CHANGE / REFER
```

### J14-030 — Transfer between facilities
```text
CURRENT FACILITY → TRANSFER DECISION → RECEIVING FACILITY → CLINICAL INFORMATION → TRANSPORT → CONTINUATION
```

### J14-031 — Access health records
```text
PATIENT → RECORD REQUEST → IDENTIFICATION / AUTHORISATION → RETRIEVAL → ACCESS / COPY / TRANSFER
```

### J14-032 — Correct inaccurate health information
```text
RECORD → ERROR → CORRECTION REQUEST → RESPONSE → CORRECTION / REVIEW / REDRESS
```

### J14-033 — Patient service failure
```text
CARE → PROBLEM → PROVIDER COMPLAINT → INTERNAL REVIEW → REGULATORY / ADMINISTRATIVE / PROFESSIONAL ROUTE
```

### J14-034 — Professional conduct complaint
```text
CONCERN → COMPLAINT → PROFESSIONAL REGULATORY BODY → INVESTIGATION → DECISION / SANCTION / OTHER OUTCOME
```

### J14-035 — Suspected unsafe/substandard care
```text
CARE → HARM / CONCERN → RECORDS / EVIDENCE → COMPLAINT → REGULATORY / PROFESSIONAL / LEGAL ROUTE → REMEDY
```

### J14-036 — Healthcare payment dispute
```text
BILL → DISPUTE → EXPLANATION → PROVIDER / FINANCER REVIEW → ESCALATION → SETTLEMENT / DECISION
```

### J14-037 — Medicine quality/safety concern
```text
MEDICINE → ADVERSE EFFECT / QUALITY CONCERN → CLINICAL RESPONSE → REPORT → REGULATORY RESPONSE → FOLLOW-UP
```

### J14-038 — Access medicine during shortage
```text
PRESCRIPTION → STOCKOUT → ALTERNATIVE SOURCE / AUTHORISED SUBSTITUTE → PAYMENT / COVERAGE → CONTINUITY
```

### J14-039 — Child health emergency
```text
EMERGENCY → CAREGIVER / COMMUNITY / RESPONSE → FACILITY → URGENT CARE → ADMISSION / REFERRAL / DISCHARGE
```

### J14-040 — Health service for older person
```text
HEALTH NEED → ACCESS / CAREGIVER / FACILITY → ASSESSMENT → TREATMENT / SUPPORT → FOLLOW-UP
```

## 6. Cross-domain dependency map

### Identity and records
```text
PATIENT → IDENTIFICATION → REGISTRATION → RECORD → CONTINUITY
```

### Finance
```text
CARE → PAYMENT / COVERAGE → AUTHORISATION → CLAIM → BALANCE / DISPUTE
```

### Transport
```text
HEALTH NEED → FACILITY → TRANSPORT → EMERGENCY RESPONSE
```

### Family/caregiving
```text
PATIENT → CAREGIVER → COMMUNICATION / PRACTICAL SUPPORT → FOLLOW-UP
```

### Employment
```text
ILLNESS → CARE → DOCUMENTATION → ABSENCE / RETURN TO WORK
```

### Education
```text
CHILD / STUDENT HEALTH → SCHOOL → HEALTH SERVICE → CAREGIVER → EDUCATION CONTINUITY
```

### Justice
```text
PATIENT HARM / RIGHTS ISSUE → COMPLAINT → REGULATOR / PROFESSIONAL BODY → COURT WHERE APPROPRIATE
```

## 7. Friction hypotheses

These remain hypotheses pending evidence:

- **FR-014-01 Information asymmetry:** users may struggle to identify the appropriate care pathway.
- **FR-014-02 Geographic access:** provider and specialist availability may vary by location.
- **FR-014-03 Waiting/queue burden:** delays may occur at registration, consultation, diagnostics, referral or treatment.
- **FR-014-04 Cost barrier:** direct and indirect costs may prevent or interrupt care.
- **FR-014-05 Coverage complexity:** financing can introduce eligibility, authorisation and claims dependencies.
- **FR-014-06 Referral discontinuity:** clinical information or responsibility may not transfer smoothly.
- **FR-014-07 Medicine availability:** stockouts or affordability may interrupt treatment.
- **FR-014-08 Record fragmentation:** records may be distributed across providers/systems.
- **FR-014-09 Accessibility:** physical, communication and digital barriers may affect access.
- **FR-014-10 Complaint complexity:** users may not know which body has jurisdiction.
- **FR-014-11 Emergency dependency:** outcomes may depend on transport, facility capacity and triage.
- **FR-014-12 Continuity failure:** follow-up may be difficult after discharge or referral.
- **FR-014-13 Trust/information quality:** users may rely on informal information where authoritative information is difficult to access.
- **FR-014-14 Provider fragmentation:** public, private and faith-based providers may create different processes and financing pathways.

## 8. Redress architecture

```text
PATIENT / USER PROBLEM
        ↓
PROVIDER-LEVEL COMPLAINT
        ↓
INSTITUTIONAL / ADMINISTRATIVE REVIEW
        ↓
PROFESSIONAL / REGULATORY BODY
        ↓
HEALTH-FINANCING / CONSUMER / OTHER RELEVANT ROUTE
        ↓
OMBUDSMAN / ADMINISTRATIVE JUSTICE WHERE APPLICABLE
        ↓
COURT
```

Distinguish:

```text
CLINICAL CONDUCT
≠ FACILITY SERVICE FAILURE
≠ PROFESSIONAL MISCONDUCT
≠ FINANCING DISPUTE
≠ MEDICINE QUALITY ISSUE
≠ PRIVACY / RECORD ISSUE
≠ CONSTITUTIONAL RIGHTS CLAIM
```

The correct redress route depends on claim type, jurisdiction, evidence and remedy.

## 9. Geography model

Capture:

- county;
- urban/rural/peri-urban context;
- facility level;
- public/private/faith-based/community provider;
- distance and transport;
- specialist availability;
- medicine availability;
- diagnostics;
- emergency access;
- digital/telehealth availability where applicable;
- financing access;
- accessibility and communication needs.

Geography can determine whether a person can practically complete the journey.

## 10. Evidence hierarchy

### Tier 1 — Constitutional/statutory authority
Constitution; applicable health-sector, public-health, professional-regulation, medicines, health-financing/insurance and data-protection legislation; county instruments.

### Tier 2 — Institutional procedure
Official facility procedures, referral protocols, coverage/claims procedures, medicines-regulatory procedures, professional complaint procedures, patient complaint channels, forms, fees and service standards.

### Tier 3 — Judicial/regulatory decisions
Use decisions and determinations for patient rights, professional duties, administrative obligations, negligence/accountability, financing disputes, privacy/records and available remedies.

### Tier 4 — User experience
Research patients, caregivers, community health actors, clinicians, pharmacists, facility administrators, laboratories, emergency providers, financing users, people with disabilities and people navigating chronic, maternal, child and mental-health care.

## 11. Source-of-truth discipline

**Authoritative baseline:** Constitution, applicable law and frozen project architecture.

**Working knowledge:** current mapping of health journeys and institutions.

**Evidence:** official procedures, regulations, judgments, institutional records and user research.

**Hypothesis:** suspected friction or system behaviour not sufficiently evidenced.

Maintain separate fields for:

```text
WHAT LAW REQUIRES
vs WHAT INSTITUTION SAYS
vs WHAT PROCEDURE SPECIFIES
vs WHAT EVIDENCE SHOWS
vs WHAT USER EXPERIENCES
```

## 12. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

Wave 14 reinforces that:

1. Healthcare is a journey, not a provider list.
2. Patient and service navigator may be different people.
3. Emergency and routine care require distinct pathways.
4. Diagnosis, treatment, medicines, financing and follow-up are linked but distinct.
5. Referral is a dependency and potential failure point.
6. Financing is a parallel journey intersecting clinical care.
7. Records are infrastructure for continuity and redress.
8. Accessibility is a cross-cutting dependency.
9. Public-health powers can alter the ordinary service relationship.
10. Professional regulation and facility complaints are distinct.
11. Medicine regulation is distinct from clinical treatment.
12. Geography can determine practical access.
13. User experience must not be inferred from institutional procedures.
14. Contradictions between law, institutional practice and lived experience must be preserved.

## 13. Research gaps

1. Current national health institutional map.
2. Current primary/community-care pathway.
3. Current facility-level navigation.
4. Emergency medical-service pathway.
5. Referral architecture.
6. Health-financing/coverage journey.
7. Authorisation and claims processes.
8. Medicine procurement, availability and dispensing pathways.
9. Diagnostic-service pathways.
10. Patient-record access/correction.
11. Professional-regulatory complaint routes.
12. Facility-level complaint mechanisms.
13. Health-service quality/accountability mechanisms.
14. Mental-health legal/service pathways.
15. Maternal/reproductive-health pathways.
16. Child-health pathways.
17. Disability/rehabilitation pathways.
18. Geographic distribution of services.
19. Actual costs, waiting times and referral delays.
20. Public/private/faith-based user experience.
21. Medicine availability and treatment interruptions.
22. Accessibility barriers.
23. Financing-dispute experience.
24. Patient-redress outcomes.

These are **research gaps**, not conclusions.

## 14. Next dependency

# Wave 15 — Education, Early Childhood, Schooling, TVET, Higher Education, Skills & Student Redress

Core journey family:

```text
CHILD / LEARNER
→ EARLY DEVELOPMENT
→ SCHOOL ENTRY
→ ENROLMENT
→ ATTENDANCE
→ ASSESSMENT
→ TRANSITION
→ SECONDARY / TVET / HIGHER EDUCATION
→ FINANCE / SUPPORT
→ CERTIFICATION
→ EMPLOYMENT / FURTHER STUDY
→ COMPLAINT / REDRESS
```

Cross-domain dependencies: identity, health, disability, household finance, transport, child protection, employment, justice and geography.

**Programme status: CONTINUING — no user input required.**
