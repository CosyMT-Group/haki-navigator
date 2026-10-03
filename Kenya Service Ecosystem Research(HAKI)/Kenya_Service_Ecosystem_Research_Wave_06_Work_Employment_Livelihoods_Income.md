# Kenya Service Ecosystem Research
## Continuous Autonomous Research — Wave 06
### Work, Employment, Livelihoods & Income

**Date:** 2026-08-29  
**Status:** Working research package  
**Architecture:** FROZEN — Kenya Service Ecosystem Research Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution mode:** Continuous autonomous research  
**Builds on:** Identity/Citizenship/Immigration; Essential Service Access; Family/Children/Protection; Education/Skills; Health/Disability/Care

---

## 1. Research objective

This wave maps how people in Kenya navigate work, income and livelihoods.

The unit of analysis remains:

> **Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence**

Employment is not a single service. A person's work journey can involve:

- finding work;
- proving qualifications and identity;
- recruitment;
- employment contracts;
- payroll;
- taxation;
- social-security contributions;
- health/insurance dependencies;
- workplace rights;
- leave;
- occupational safety;
- workplace injury;
- dismissal;
- unemployment;
- self-employment;
- informal work;
- business registration/licensing;
- professional regulation;
- retirement.

The ecosystem therefore needs to distinguish **employee, job seeker, self-employed person, informal worker, employer and retired person** as different journey positions.

---

# 2. Work-system architecture

```text
LIFE / INCOME NEED
        ↓
WORK-SEEKING OR LIVELIHOOD CHOICE
        ↓
ENTRY / RECRUITMENT
        ↓
WORK
        ↓
PAY + STATUTORY DEDUCTIONS
        ↓
PROTECTION / BENEFITS
        ↓
CAREER / SKILLS / MOBILITY
        ↓
JOB CHANGE / JOB LOSS / RETIREMENT
```

Cross-cutting dependencies:

```text
IDENTITY
EDUCATION / QUALIFICATIONS
TAX
SOCIAL SECURITY
HEALTH
DISABILITY
FINANCE
IMMIGRATION
FAMILY / CARE
GEOGRAPHY
DIGITAL ACCESS
```

---

# 3. Institutional architecture

## 3.1 Ministry of Labour and Social Protection

The Ministry is a central policy and labour-administration actor.

Its role must be separated from individual statutory agencies and dispute-resolution institutions.

## 3.2 State Department / labour administration

Labour administration includes employment services, labour inspection and labour-relations functions.

The research model should distinguish:

```text
POLICY
≠
INSPECTION
≠
MEDIATION
≠
TRIBUNAL / COURT
```

## 3.3 National Employment Authority (NEA)

The National Employment Authority is a key actor in employment-service navigation.

The job seeker's journey can therefore include:

```text
JOB SEARCH
 ↓
EMPLOYMENT SERVICE
 ↓
VACANCY / MATCH
 ↓
EMPLOYER
```

**Research gap:** current NEA registration, vacancy, placement and overseas-employment workflows require dedicated primary-source extraction before being treated as complete.

## 3.4 National Industrial Training Authority (NITA)

NITA connects employers, industrial training and skills development.

This creates a bridge:

```text
EMPLOYMENT
 ↔
SKILLS DEVELOPMENT
 ↔
TRAINING
```

The exact current employer and trainee service journeys require further primary-source mapping.

## 3.5 Kenya Revenue Authority (KRA)

KRA is a critical employment dependency because taxable employment income and payroll obligations connect work to the tax system.

For a worker:

```text
EMPLOYMENT
 ↓
PAY
 ↓
TAX / PAYROLL
 ↓
TAX RECORD
```

The worker's tax journey must be separated from the employer's tax-compliance journey.

## 3.6 National Social Security Fund (NSSF)

NSSF is a statutory social-security actor.

For the worker:

```text
EMPLOYMENT
 ↓
NSSF REGISTRATION / RECORD
 ↓
CONTRIBUTIONS
 ↓
BENEFIT ENTITLEMENT
```

This becomes particularly important during job changes and retirement.

## 3.7 Social Health Authority (SHA)

Employment and health financing can intersect through statutory contributions and health coverage.

```text
WORK
 ↓
STATUTORY CONTRIBUTIONS
 ↓
HEALTH COVERAGE
 ↓
HEALTH CARE
```

The exact operational contribution pathway should remain linked to the health-financing research rather than duplicated here.

## 3.8 Employment and Labour Relations Court (ELRC)

Labour disputes can escalate beyond administrative mechanisms.

The architecture should therefore preserve:

```text
WORKPLACE PROBLEM
 ↓
INTERNAL / ADMINISTRATIVE REMEDY
 ↓
LABOUR CONCILIATION / MEDIATION
 ↓
TRIBUNAL / COURT WHERE APPLICABLE
```

Jurisdiction must be established case-by-case.

---

# 4. Journey W01 — Find employment

## Life situation

A person needs income through employment.

## Desired outcome

Find and enter suitable lawful employment.

## Journey

```text
WORK NEED
 ↓
JOB SEARCH
 ↓
VACANCY IDENTIFICATION
 ↓
APPLICATION
 ↓
SCREENING
 ↓
INTERVIEW / SELECTION
 ↓
OFFER
 ↓
ACCEPTANCE
 ↓
EMPLOYMENT
```

### Channels

Potential channels include:

- public employment services;
- employer websites;
- recruitment agencies;
- professional networks;
- informal networks;
- physical recruitment.

### Research gap

The ecosystem needs empirical evidence on how job seekers actually combine these channels.

---

# 5. Journey W02 — Verify qualifications for employment

Education creates an employment dependency.

```text
JOB APPLICATION
 ↓
QUALIFICATION REQUIREMENT
 ↓
CERTIFICATE / RESULT
 ↓
VERIFICATION
 ↓
EMPLOYER DECISION
```

For regulated professions:

```text
QUALIFICATION
 ↓
PROFESSIONAL REGISTRATION / LICENSING
 ↓
EMPLOYMENT
```

This is why education-to-employment cannot be modelled as a simple hand-off.

---

# 6. Journey W03 — Start formal employment

```text
JOB OFFER
 ↓
EMPLOYMENT AGREEMENT / TERMS
 ↓
IDENTITY / PAYROLL INFORMATION
 ↓
EMPLOYER ONBOARDING
 ↓
STATUTORY REGISTRATIONS / CONTRIBUTIONS
 ↓
WORK
 ↓
PAY
```

### Dependencies

- identity;
- bank/mobile-money account;
- tax information;
- social-security information;
- health-financing information;
- qualifications where required.

### Research gap

A complete worker onboarding journey should distinguish employer obligations from actions the worker must personally take.

---

# 7. Journey W04 — Receive wages

```text
WORK
 ↓
PAYROLL
 ↓
GROSS PAY
 ↓
STATUTORY / AUTHORISED DEDUCTIONS
 ↓
NET PAY
 ↓
PAYMENT
 ↓
PAYSLIP / RECORD
```

### Key modelling rule

A worker's income should not be represented only as a monthly salary.

The system contains:

```text
GROSS PAY
+
DEDUCTIONS
+
EMPLOYER CONTRIBUTIONS
+
NET PAY
+
RECORDS
```

---

# 8. Journey W05 — Employment tax

```text
EMPLOYMENT
 ↓
TAXABLE INCOME
 ↓
PAYROLL WITHHOLDING
 ↓
TAX REMITTANCE
 ↓
ANNUAL / PERIODIC TAX OBLIGATIONS
 ↓
TAX RECORD
```

KRA is the principal tax authority.

### Worker-facing questions

- What tax identification is required?
- What is deducted automatically?
- What must the worker declare?
- How is a tax record obtained?
- What happens if payroll information is incorrect?

These require current KRA procedural evidence.

---

# 9. Journey W06 — Social-security contributions

```text
EMPLOYMENT
 ↓
NSSF RECORD
 ↓
MONTHLY CONTRIBUTIONS
 ↓
CONTRIBUTION HISTORY
 ↓
BENEFIT / CLAIM EVENT
```

### Important distinction

```text
CONTRIBUTION
≠
BENEFIT
```

A worker may need to retrieve or correct contribution records before claiming a future benefit.

---

# 10. Journey W07 — Health financing through work

Employment can intersect with health-financing obligations.

```text
EMPLOYMENT
 ↓
CONTRIBUTION / COVERAGE RECORD
 ↓
HEALTH ACCESS
```

This should remain linked to the **Health, Disability & Care** wave.

Do not duplicate the health-financing ontology.

---

# 11. Journey W08 — Workplace rights

A worker may need to understand or enforce:

- contractual terms;
- wages;
- working time;
- leave;
- rest;
- termination;
- workplace safety;
- discrimination-related protections where applicable.

The navigation journey is:

```text
WORKPLACE PROBLEM
 ↓
IDENTIFY RIGHT / OBLIGATION
 ↓
EMPLOYER DISCUSSION
 ↓
INTERNAL PROCESS
 ↓
LABOUR ADMINISTRATION / CONCILIATION
 ↓
FORMAL REMEDY WHERE APPLICABLE
```

### Research principle

The formal legal entitlement and the practical workplace experience must be recorded separately.

---

# 12. Journey W09 — Leave

Leave is a recurring employment journey.

```text
ELIGIBILITY
 ↓
REQUEST
 ↓
EMPLOYER DECISION
 ↓
LEAVE
 ↓
RETURN TO WORK
```

Potential categories include:

- annual leave;
- sick leave;
- maternity leave;
- paternity leave;
- other statutory or contractual leave.

Exact eligibility, notice and documentation requirements must be sourced from current law and employer procedures.

---

# 13. Journey W10 — Occupational safety

```text
WORKPLACE
 ↓
HAZARD
 ↓
RISK IDENTIFICATION
 ↓
PROTECTIVE MEASURES
 ↓
INCIDENT / INJURY
 ↓
REPORTING
 ↓
MEDICAL CARE
 ↓
COMPENSATION / REMEDY
```

This creates a cross-domain path:

```text
EMPLOYMENT
 ↓
OCCUPATIONAL SAFETY
 ↓
HEALTH
 ↓
COMPENSATION
```

---

# 14. Journey W11 — Workplace injury

```text
WORKPLACE INCIDENT
 ↓
IMMEDIATE CARE
 ↓
EMPLOYER / INCIDENT REPORT
 ↓
MEDICAL DOCUMENTATION
 ↓
STATUTORY CLAIM / COMPENSATION PROCESS
 ↓
REHABILITATION
 ↓
RETURN TO WORK / DISABILITY
```

### Cross-domain dependency

The Health wave's rehabilitation journey becomes an upstream/downstream dependency here.

---

# 15. Journey W12 — Workplace discrimination / harassment grievance

```text
WORKPLACE INCIDENT
 ↓
DOCUMENT / RECORD
 ↓
INTERNAL COMPLAINT
 ↓
EMPLOYER RESPONSE
 ↓
LABOUR / REGULATORY CHANNEL WHERE APPLICABLE
 ↓
FORMAL REMEDY
```

### Research gap

The exact authority depends on the nature of the allegation.

Do not create a universal "employment discrimination complaint" pathway without issue-specific jurisdiction.

---

# 16. Journey W13 — Employment dispute

```text
DISPUTE
 ↓
EMPLOYER / INTERNAL PROCESS
 ↓
LABOUR OFFICER / CONCILIATION WHERE APPLICABLE
 ↓
SETTLEMENT OR FAILURE
 ↓
ELRC / OTHER COMPETENT FORUM
```

### Critical modelling distinction

```text
COMPLAINT
≠
CONCILIATION
≠
COURT CASE
```

These are separate service interactions.

---

# 17. Journey W14 — Job loss / termination

```text
EMPLOYMENT
 ↓
TERMINATION / REDUNDANCY / RESIGNATION
 ↓
FINAL PAY
 ↓
DOCUMENTATION
 ↓
STATUTORY RECORDS
 ↓
JOB SEARCH / LIVELIHOOD
```

### Dependencies

- notice;
- final wages;
- accrued leave;
- statutory records;
- references;
- social-security records;
- health coverage;
- family income.

The exact legal treatment differs by mode of separation.

---

# 18. Journey W15 — Unemployment

```text
JOB LOSS
 ↓
INCOME GAP
 ↓
JOB SEARCH
 ↓
EMPLOYMENT SERVICE / TRAINING
 ↓
NEW EMPLOYMENT
```

Potential parallel dependencies:

```text
SOCIAL PROTECTION
SKILLS
FAMILY SUPPORT
FINANCE
HEALTH
```

### Research gap

Kenya's practical unemployment-support ecosystem needs deeper mapping, particularly the distinction between unemployment assistance, employment services, training and general social protection.

---

# 19. Journey W16 — Self-employment

```text
LIVELIHOOD NEED
 ↓
SELF-EMPLOYMENT DECISION
 ↓
BUSINESS / ACTIVITY
 ↓
REGISTRATION / LICENSING WHERE REQUIRED
 ↓
TAX
 ↓
OPERATIONS
 ↓
INCOME
```

Self-employment must not automatically be equated with company formation.

A person may operate through:

- individual activity;
- business name;
- partnership;
- company;
- cooperative;
- other legal forms.

The appropriate regulatory path depends on the activity and legal structure.

---

# 20. Journey W17 — Informal work

Informal work is a major research domain but should not be treated as a single legal category.

Potential livelihood forms include:

- casual work;
- own-account work;
- household enterprise;
- platform-mediated work;
- market/street trading;
- agricultural work;
- domestic work;
- other informal activities.

### Journey

```text
INCOME NEED
 ↓
WORK OPPORTUNITY
 ↓
ENTRY
 ↓
INCOME GENERATION
 ↓
PAYMENT
 ↓
RISK / SHOCK
 ↓
ADAPTATION
```

### Research gap

The service-navigation requirements of informal workers need direct user research.

---

# 21. Journey W18 — Register a business / formalise activity

```text
BUSINESS IDEA / EXISTING ACTIVITY
 ↓
CHOOSE LEGAL FORM
 ↓
NAME / ENTITY REGISTRATION
 ↓
TAX
 ↓
COUNTY / SECTOR LICENSING
 ↓
BANKING / PAYMENTS
 ↓
OPERATIONS
```

### Key insight

Business registration is only one interaction in a wider formalisation journey.

```text
REGISTRATION
≠
LICENSING
≠
TAX COMPLIANCE
≠
SECTOR AUTHORISATION
```

---

# 22. Journey W19 — Obtain sector/professional licence

For regulated work:

```text
QUALIFICATION
 ↓
PROFESSIONAL BODY / REGULATOR
 ↓
REGISTRATION
 ↓
LICENCE
 ↓
PRACTICE
 ↓
RENEWAL
```

This creates a direct relationship between:

```text
EDUCATION
→
PROFESSIONAL REGULATION
→
EMPLOYMENT
```

A later profession-specific research package should map high-impact regulated occupations.

---

# 23. Journey W20 — Overseas employment

For a person seeking work outside Kenya:

```text
JOB OPPORTUNITY
 ↓
RECRUITMENT / AGENCY
 ↓
CONTRACT
 ↓
DOCUMENT VERIFICATION
 ↓
IMMIGRATION / WORK AUTHORISATION
 ↓
TRAVEL
 ↓
OVERSEAS EMPLOYMENT
```

### Dependencies

- passport/identity;
- recruitment intermediary;
- contract;
- immigration;
- destination-country requirements;
- worker protection;
- family arrangements.

### Research gap

Current overseas-employment regulation, licensed agencies and worker-protection mechanisms require dedicated primary-source research.

---

# 24. Journey W21 — Return from overseas employment

```text
OVERSEAS EMPLOYMENT ENDS
 ↓
RETURN
 ↓
INCOME / SAVINGS
 ↓
REINTEGRATION
 ↓
EMPLOYMENT / BUSINESS / TRAINING
```

This connects migration, employment, finance and livelihoods.

---

# 25. Journey W22 — Skills-to-work transition

The Education wave established qualification and training journeys.

The employment wave completes the chain:

```text
TRAINING
 ↓
QUALIFICATION
 ↓
JOB SEARCH
 ↓
EMPLOYER REQUIREMENT
 ↓
EMPLOYMENT
```

For TVET/RPL:

```text
SKILLS
 ↓
RPL
 ↓
RECOGNISED COMPETENCY
 ↓
EMPLOYMENT
```

---

# 26. Journey W23 — Career progression

```text
EMPLOYMENT
 ↓
EXPERIENCE / SKILLS
 ↓
TRAINING
 ↓
PROMOTION / JOB CHANGE
 ↓
HIGHER INCOME / RESPONSIBILITY
```

This is a longer-term journey rather than a single service transaction.

---

# 27. Journey W24 — Retirement transition

```text
WORK
 ↓
RETIREMENT ELIGIBILITY / DECISION
 ↓
EMPLOYMENT EXIT
 ↓
PENSION / SOCIAL SECURITY CLAIM
 ↓
BENEFIT PROCESSING
 ↓
RETIREMENT INCOME
```

This should connect to a future **Pensions, Ageing & Retirement** wave.

### Dependencies

- NSSF;
- occupational pension;
- employer records;
- identity;
- bank/payment channel;
- tax;
- health;
- family/dependants.

---

# 28. Friction hypotheses

These are hypotheses requiring evidence.

### FR-006-01 — Qualification-to-employment gap

A qualification may not automatically produce access to suitable employment.

### FR-006-02 — Documentation burden

Identity, tax, qualifications and statutory records can create a cumulative onboarding burden.

### FR-006-03 — Payroll opacity

Workers may understand net pay without understanding deductions or employer obligations.

### FR-006-04 — Contribution-record uncertainty

Workers may discover record problems only when seeking a benefit.

### FR-006-05 — Dispute escalation complexity

The correct redress channel depends on the type of employment problem.

### FR-006-06 — Informality and protection

Informal workers may have different access to statutory protections and services.

### FR-006-07 — Job-loss cascade

Job loss can simultaneously affect:

```text
INCOME
HEALTH
FAMILY
HOUSING
FINANCE
EDUCATION
```

### FR-006-08 — Formalisation fragmentation

A person formalising a livelihood may face multiple institutions rather than one unified process.

### FR-006-09 — Geographic labour-market differences

The availability of work, training and employment services varies geographically.

---

# 29. Redress architecture

Employment redress should be issue-specific.

```text
PAY / CONTRACT PROBLEM
        ↓
EMPLOYER
        ↓
LABOUR ADMINISTRATION / CONCILIATION
        ↓
FORMAL FORUM WHERE APPLICABLE

WORKPLACE SAFETY
        ↓
EMPLOYER / OCCUPATIONAL SAFETY CHANNEL
        ↓
INSPECTION / REGULATORY PROCESS

PROFESSIONAL PRACTICE
        ↓
RELEVANT PROFESSIONAL REGULATOR

TAX
        ↓
KRA CHANNEL

SOCIAL SECURITY
        ↓
NSSF CHANNEL

HEALTH FINANCING
        ↓
SHA CHANNEL
```

The model must preserve jurisdiction rather than treating every employment problem as a labour complaint.

---

# 30. Geography

Employment navigation depends on:

```text
PERSON LOCATION
 ↓
LOCAL LABOUR MARKET
 ↓
TRANSPORT
 ↓
EMPLOYER LOCATION
 ↓
DIGITAL ACCESS
 ↓
ACTUAL JOB OPPORTUNITY
```

For informal livelihoods:

```text
MARKET / CUSTOMER LOCATION
 ↓
COUNTY / MUNICIPAL RULES
 ↓
LICENSING / OPERATING CONDITIONS
```

A later geographic labour-market layer should combine:

- employment opportunities;
- training institutions;
- industrial clusters;
- transport;
- business-registration points;
- labour offices;
- informal-market locations.

---

# 31. Evidence hierarchy

## Primary authority

- Constitution and labour statutes.
- Ministry of Labour and Social Protection.
- National Employment Authority.
- NITA.
- KRA.
- NSSF.
- SHA.
- Occupational safety authorities.
- ELRC and other competent judicial/administrative sources.

## Institutional practice evidence

- employment-service procedures;
- employer onboarding requirements;
- tax guidance;
- NSSF procedures;
- workplace complaint procedures;
- inspection procedures;
- current application forms;
- official portals.

## Experience evidence still required

- job seekers;
- formal employees;
- informal workers;
- self-employed people;
- domestic workers;
- young workers;
- workers with disabilities;
- workers experiencing job loss;
- migrant/returning workers;
- employers;
- labour officers.

---

# 32. Cross-domain dependency map

## Education

```text
QUALIFICATION
 ↓
JOB ELIGIBILITY
 ↓
EMPLOYMENT
```

## Identity

```text
IDENTITY
 ↓
EMPLOYMENT RECORD
 ↓
TAX / NSSF / SHA
 ↓
BENEFITS
```

## Health

```text
WORK
 ↓
HEALTH COVERAGE
 ↓
CARE
```

## Disability

```text
DISABILITY
 ↓
WORKPLACE ACCOMMODATION
 ↓
EMPLOYMENT
 ↓
INCOME
```

## Family

```text
INCOME
 ↓
HOUSEHOLD
 ↓
DEPENDANTS
```

## Housing

```text
EMPLOYMENT LOCATION
 ↓
COMMUTING / HOUSING
 ↓
WORK ACCESS
```

## Migration

```text
IMMIGRATION STATUS
 ↓
WORK AUTHORISATION
 ↓
EMPLOYMENT
```

---

# 33. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

This wave confirms:

1. Employment is a life-course journey, not a service category.
2. Job seeking and employment are distinct journey stages.
3. Worker obligations and employer obligations must be separately represented.
4. Payroll, tax, social security and health financing are linked but distinct.
5. Informal work requires its own journey model without assuming one legal status.
6. Business formalisation is a chain of registrations, licences and compliance obligations.
7. Labour redress is issue-specific.
8. Education-to-employment is a relational pathway.
9. Job loss can trigger multiple simultaneous life-situation journeys.
10. Retirement is a transition connecting employment, social security, finance, health and family.

---

# 34. Master journey inventory

| ID | Life situation / outcome | Journey |
|---|---|---|
| J-W001 | Person needs employment | Job search |
| J-W002 | Employer requires qualification evidence | Qualification verification |
| J-W003 | Person starts formal work | Employment onboarding |
| J-W004 | Worker needs wages | Payroll/payment |
| J-W005 | Worker needs tax compliance | Employment tax |
| J-W006 | Worker builds social security | NSSF contributions |
| J-W007 | Worker needs health coverage | Employment-health financing |
| J-W008 | Worker needs workplace rights | Rights navigation |
| J-W009 | Worker needs leave | Leave |
| J-W010 | Worker faces workplace hazard | Occupational safety |
| J-W011 | Worker is injured at work | Workplace injury |
| J-W012 | Worker experiences workplace grievance | Discrimination/harassment redress |
| J-W013 | Worker has employment dispute | Labour dispute |
| J-W014 | Worker loses job | Termination/job separation |
| J-W015 | Person becomes unemployed | Unemployment |
| J-W016 | Person seeks self-employment | Self-employment |
| J-W017 | Person works informally | Informal livelihood |
| J-W018 | Person formalises business activity | Business formalisation |
| J-W019 | Worker needs professional authorisation | Professional licensing |
| J-W020 | Person seeks overseas work | Overseas employment |
| J-W021 | Worker returns from overseas | Reintegration |
| J-W022 | Learner becomes worker | Skills-to-work transition |
| J-W023 | Worker seeks progression | Career progression |
| J-W024 | Worker exits labour market | Retirement |

---

# 35. Next Task

## Wave 07 — Housing, Land, Property & Utilities

The next autonomous package will map:

```text
HOUSING NEED
→ SEARCH
→ RENTAL
→ PURCHASE
→ LAND
→ TITLE / REGISTRATION
→ TRANSFER
→ MORTGAGE / FINANCE
→ TENANCY
→ RENT DISPUTES
→ EVICTION
→ CONSTRUCTION
→ PLANNING / APPROVALS
→ WATER
→ ELECTRICITY
→ SANITATION
→ WASTE
→ ADDRESS / LOCATION
→ PROPERTY DISPUTES
→ DEATH / SUCCESSION
```

It will connect property and housing to:

- identity;
- family;
- finance;
- employment;
- geography;
- utilities;
- construction;
- county government;
- succession.

**Programme status: CONTINUING — no user input required.**
