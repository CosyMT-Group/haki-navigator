# Kenya Service Ecosystem Research — Wave 34
## Employment, Labour, Workplaces, Wages, Worker Rights, Occupational Safety, Social Insurance & Labour Redress

**Status:** Working research package  
**Architecture:** **FROZEN** — Kenya Service Ecosystem Research Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution:** Continuous autonomous research  
**Wave dependency:** Follows Wave 33 — Agriculture, Livestock, Fisheries, Food Production, Inputs, Markets, Extension, Veterinary Services & Agricultural Redress

---

## 1. Research objective

Wave 34 maps the employment and labour service-navigation ecosystem from the perspective of a person trying to obtain work, enter employment, remain employed safely, receive lawful pay and benefits, exercise workplace rights, manage injury or workplace disputes, and obtain redress.

It covers:

- job seeking and employment entry;
- recruitment;
- employment contracts;
- worker classification;
- wages and payroll;
- minimum employment standards;
- leave and working time;
- workplace safety;
- occupational accidents and diseases;
- workers' compensation;
- social insurance;
- pensions;
- maternity and paternity-related employment rights;
- discrimination and harassment;
- unionisation and collective bargaining;
- redundancy;
- termination;
- unemployment-related transitions;
- labour inspection;
- employer compliance;
- migrant and foreign-worker interfaces;
- informal work interfaces;
- domestic work;
- platform/gig work as a research area;
- employment records;
- labour complaints;
- dispute resolution;
- employment-related court and tribunal pathways.

The primary journey is:

```text
PERSON
 ↓
JOB SEARCH
 ↓
RECRUITMENT
 ↓
HIRING / CONTRACT
 ↓
WORK
 ↓
WAGES / BENEFITS
 ↓
WORKPLACE RIGHTS & SAFETY
 ↓
PROBLEM / INJURY / DISPUTE
 ↓
COMPLAINT / CLAIM
 ↓
REDRESS
 ↓
EXIT / TRANSITION
```

The system must be mapped as a network rather than a catalogue of labour institutions.

---

# 2. Core employment-navigation architecture

The employment journey should be modelled through:

```text
NEED / LIFE SITUATION
→ EMPLOYMENT GOAL
→ JOURNEY
→ JOURNEY STEP
→ SERVICE INTERACTION
→ ACTOR / INSTITUTION
→ LEGAL AUTHORITY
→ CHANNEL
→ DEPENDENCY
→ FRICTION / FAILURE
→ REDRESS
→ OUTCOME
→ EVIDENCE
```

Important distinction:

```text
EMPLOYER
≠
LABOUR REGULATOR
≠
SOCIAL-INSURANCE INSTITUTION
≠
PENSION INSTITUTION
≠
WORK-INJURY COMPENSATION ACTOR
≠
COURT / TRIBUNAL
≠
TRADE UNION
```

One worker journey may cross all of them.

---

# 3. Worker categories

The research should distinguish at minimum:

- formal private-sector employee;
- public-sector employee;
- casual worker;
- temporary worker;
- seasonal worker;
- domestic worker;
- agricultural worker;
- construction worker;
- industrial worker;
- service-sector worker;
- self-employed worker;
- informal worker;
- platform/gig worker;
- apprentice / trainee;
- migrant worker;
- foreign worker;
- worker with disability;
- young worker;
- older worker;
- unionised worker;
- non-unionised worker.

Do not assume the same legal protections, registration requirements, dispute routes or social-insurance arrangements apply identically across all categories.

---

# 4. Institutional architecture

## 4.1 Ministry responsible for labour

The national labour-policy architecture includes functions relating to:

- labour policy;
- employment standards;
- labour administration;
- industrial relations;
- occupational safety and health;
- labour inspection;
- employment services;
- labour disputes.

The research must separate policy responsibility from operational service delivery.

---

## 4.2 State Department / national labour administration

Relevant interactions can include:

- labour offices;
- labour officers;
- labour inspection;
- conciliation;
- employment services;
- workplace complaints;
- employment records and administrative processes.

The exact current institutional configuration must be verified during evidence collection rather than frozen from historical organisational charts.

---

## 4.3 National Industrial Training Authority — NITA

NITA is relevant to:

- industrial training;
- apprenticeship/skills-development interfaces;
- training levy mechanisms;
- employer/worker training relationships.

Do not collapse industrial training into ordinary employment services.

---

## 4.4 Occupational Safety and Health Directorate / labour safety institutions

Workplace safety journeys may involve:

- workplace registration;
- inspections;
- accident notification;
- occupational disease processes;
- safety compliance;
- workplace investigations.

The specific institutional chain must be verified against current law and administrative arrangements.

---

## 4.5 Social insurance institutions

Employment can create interactions with institutions responsible for:

- social insurance;
- health-related employment contributions;
- retirement/social-security contributions;
- benefits and claims.

The research must distinguish the legal contribution obligation from the worker's actual ability to access a benefit.

---

## 4.6 Retirement benefits institutions

Employment may connect to:

- statutory retirement schemes;
- occupational pension schemes;
- individual retirement arrangements;
- employer schemes.

A pension account is not the same thing as a labour-service interaction, but pension participation becomes a dependency within the worker's employment journey.

---

## 4.7 Employment and labour courts / tribunals

Employment disputes can progress through:

```text
WORKPLACE
→ EMPLOYER
→ LABOUR ADMINISTRATION / CONCILIATION
→ APPROPRIATE TRIBUNAL / COURT
```

The correct route depends on the dispute, legal basis and applicable jurisdiction.

---

## 4.8 Trade unions and employer organisations

These are actors in:

- collective bargaining;
- worker representation;
- workplace disputes;
- employment negotiations;
- industrial relations.

They should not automatically be classified as government service providers.

---

# 5. Employment entry

## J34-001 — Find employment opportunity

```text
PERSON
→ EMPLOYMENT INFORMATION
→ VACANCY
→ APPLICATION
→ SELECTION
```

Channels may include:

- employer;
- recruitment agency;
- employment service;
- digital platform;
- personal networks;
- professional networks;
- public employment channels.

---

## J34-002 — Apply for job

```text
VACANCY
→ APPLICATION
→ SCREENING
→ INTERVIEW / ASSESSMENT
→ DECISION
```

---

## J34-003 — Recruitment dispute

```text
APPLICANT
→ SUSPECTED UNFAIR / DISCRIMINATORY PROCESS
→ EVIDENCE
→ APPROPRIATE COMPLAINT / REDRESS ROUTE
```

Not every unsuccessful application constitutes a legal employment dispute.

---

# 6. Recruitment intermediaries

## J34-004 — Use recruitment agency

```text
JOB SEEKER
→ RECRUITMENT INTERMEDIARY
→ PLACEMENT
→ EMPLOYER
```

Research should identify:

- licensing;
- fees;
- contracts;
- worker protection;
- overseas placement where relevant;
- complaint mechanisms.

---

## J34-005 — Challenge recruitment fee or misconduct

```text
JOB SEEKER
→ RECRUITER
→ DISPUTE
→ REGULATORY / CONTRACTUAL / LEGAL ROUTE
```

---

# 7. Employment contract

## J34-006 — Enter employment contract

```text
JOB OFFER
→ TERMS
→ CONTRACT
→ ACCEPTANCE
→ WORK
```

Research should capture:

- employer identity;
- worker identity;
- job;
- remuneration;
- working hours;
- leave;
- termination terms;
- statutory rights;
- deductions;
- benefits.

---

## J34-007 — Obtain employment records

```text
WORKER
→ EMPLOYER
→ CONTRACT / PAY RECORD / EMPLOYMENT RECORD
```

Documentation can become critical evidence during disputes.

---

## J34-008 — Challenge unlawful contract term

```text
CONTRACT
→ SUSPECTED NON-COMPLIANCE
→ ADVICE / COMPLAINT
→ EMPLOYER / LABOUR AUTHORITY
→ REMEDY
```

---

# 8. Worker registration and employer compliance

## J34-009 — Employer registers / complies with statutory employment obligations

```text
EMPLOYER
→ REGISTRATION / CONTRIBUTIONS / WORKPLACE OBLIGATIONS
→ COMPLIANCE
```

The research should distinguish:

```text
EMPLOYER REGISTRATION
≠
WORKER REGISTRATION
≠
SOCIAL-INSURANCE REGISTRATION
≠
TAX REGISTRATION
```

---

## J34-010 — Worker obtains statutory contribution record

```text
EMPLOYMENT
→ CONTRIBUTION
→ ACCOUNT / RECORD
→ FUTURE BENEFIT
```

---

# 9. Wages and payroll

## J34-011 — Receive wages

```text
WORK
→ PAYROLL
→ WAGE
→ PAYMENT
```

---

## J34-012 — Challenge unpaid wages

```text
WORK
→ WAGE DUE
→ NON-PAYMENT
→ EMPLOYER
→ COMPLAINT / CONCILIATION / LEGAL REDRESS
```

---

## J34-013 — Challenge unlawful deduction

```text
PAY
→ DEDUCTION
→ WORKER
→ EMPLOYER
→ REVIEW / COMPLAINT
→ REMEDY
```

---

## J34-014 — Verify wage compliance

Potential questions:

- Was the agreed wage paid?
- Were statutory minimums met where applicable?
- Were overtime rules followed?
- Were deductions lawful?
- Were benefits properly provided?

---

# 10. Working time and leave

## J34-015 — Obtain lawful working hours / rest

```text
EMPLOYMENT
→ WORK SCHEDULE
→ WORK
→ REST / LIMITS
```

---

## J34-016 — Obtain leave entitlement

```text
EMPLOYMENT
→ LEAVE NEED
→ REQUEST
→ EMPLOYER
→ APPROVAL / ENTITLEMENT
```

Potential categories include:

- annual leave;
- sick leave;
- maternity-related leave;
- paternity-related leave;
- other statutory or contractual leave.

---

## J34-017 — Challenge leave denial

```text
ENTITLEMENT
→ REQUEST
→ DENIAL
→ INTERNAL / LABOUR REDRESS
```

---

# 11. Workplace health and safety

## J34-018 — Work in a safe workplace

```text
WORKER
→ WORKPLACE
→ HAZARD CONTROL
→ SAFE WORK
```

---

## J34-019 — Report workplace hazard

```text
HAZARD
→ WORKER
→ EMPLOYER
→ SAFETY RESPONSE
→ INSPECTION / ESCALATION WHERE NECESSARY
```

---

## J34-020 — Workplace inspection

```text
WORKPLACE
→ INSPECTION
→ FINDINGS
→ COMPLIANCE / ENFORCEMENT
```

---

## J34-021 — Report workplace accident

```text
ACCIDENT
→ IMMEDIATE RESPONSE
→ EMPLOYER
→ STATUTORY NOTIFICATION
→ MEDICAL CARE
→ INVESTIGATION
→ CLAIM / REDRESS
```

---

# 12. Occupational injury and disease

## J34-022 — Obtain treatment after workplace injury

```text
WORKPLACE INCIDENT
→ MEDICAL CARE
→ DIAGNOSIS
→ RECOVERY / REHABILITATION
```

This intersects with the health-service ecosystem.

---

## J34-023 — Claim compensation for employment injury

```text
INJURY
→ EVIDENCE
→ EMPLOYER / RELEVANT AUTHORITY
→ CLAIM
→ ASSESSMENT
→ COMPENSATION
```

---

## J34-024 — Challenge injury-compensation decision

```text
CLAIM
→ DECISION
→ REVIEW / DISPUTE
→ APPROPRIATE REDRESS
```

---

# 13. Occupational disease

## J34-025 — Establish occupational disease

```text
SYMPTOMS / CONDITION
→ MEDICAL ASSESSMENT
→ OCCUPATIONAL LINK
→ EMPLOYER / AUTHORITY
→ CLAIM / WORKPLACE RESPONSE
```

The research must distinguish medical diagnosis from legal recognition of occupational causation.

---

# 14. Workplace discrimination

## J34-026 — Challenge workplace discrimination

```text
WORKPLACE
→ SUSPECTED DISCRIMINATION
→ EVIDENCE
→ INTERNAL COMPLAINT / APPROPRIATE AUTHORITY
→ REDRESS
```

Potential grounds and protections must be verified from current Kenyan law.

---

# 15. Sexual harassment and workplace harassment

## J34-027 — Report workplace harassment

```text
WORKPLACE
→ HARASSMENT
→ REPORT
→ EMPLOYER / APPROPRIATE AUTHORITY
→ INVESTIGATION
→ REMEDY
```

The research should identify:

- confidentiality;
- evidence requirements;
- retaliation risks;
- internal procedures;
- external escalation;
- criminal-law interface where relevant.

---

# 16. Worker representation

## J34-028 — Join trade union

```text
WORKER
→ UNION
→ MEMBERSHIP
→ REPRESENTATION
```

---

## J34-029 — Seek union representation

```text
WORKPLACE PROBLEM
→ UNION
→ ADVICE / REPRESENTATION
→ EMPLOYER / DISPUTE PROCESS
```

---

## J34-030 — Collective bargaining

```text
WORKERS / UNION
→ EMPLOYER
→ NEGOTIATION
→ AGREEMENT / DISPUTE
```

Collective bargaining is structurally different from an individual employment complaint.

---

# 17. Termination and resignation

## J34-031 — Resign from employment

```text
WORKER
→ NOTICE
→ EMPLOYER
→ EXIT
→ FINAL PAY / RECORDS
```

---

## J34-032 — Employment termination

```text
EMPLOYER
→ TERMINATION DECISION
→ NOTICE / PROCEDURE
→ FINAL PAY
→ EXIT
```

---

## J34-033 — Challenge unfair termination

```text
TERMINATION
→ WORKER
→ EVIDENCE
→ EMPLOYER / CONCILIATION
→ APPROPRIATE COURT / REDRESS
```

---

# 18. Redundancy

## J34-034 — Navigate redundancy

```text
EMPLOYMENT
→ REDUNDANCY PROCESS
→ NOTICE / CONSULTATION / PAYMENTS
→ EXIT
```

---

## J34-035 — Challenge redundancy

```text
REDUNDANCY
→ WORKER
→ PROCEDURAL / SUBSTANTIVE QUESTION
→ DISPUTE ROUTE
→ REMEDY
```

---

# 19. Employment benefits and social protection

## J34-036 — Access statutory employment-linked benefit

```text
EMPLOYMENT
→ CONTRIBUTIONS / ELIGIBILITY
→ LIFE EVENT
→ CLAIM
→ BENEFIT
```

Benefits must be mapped individually rather than as one generic “social protection” service.

---

## J34-037 — Verify social-security contribution

```text
WORKER
→ ACCOUNT
→ CONTRIBUTION RECORD
→ VERIFY
→ CORRECT DISCREPANCY
```

---

## J34-038 — Challenge missing contribution

```text
PAYSLIP / RECORD
→ MISSING CONTRIBUTION
→ EMPLOYER / INSTITUTION
→ CORRECTION / REDRESS
```

---

# 20. Retirement and pension

## J34-039 — Participate in retirement scheme

```text
EMPLOYMENT
→ CONTRIBUTION
→ RETIREMENT ACCOUNT
→ ACCUMULATION
```

---

## J34-040 — Claim retirement benefit

```text
RETIREMENT / ELIGIBILITY EVENT
→ CLAIM
→ VERIFICATION
→ BENEFIT
```

---

## J34-041 — Resolve pension dispute

```text
BENEFIT
→ DISPUTE
→ SCHEME / ADMINISTRATOR
→ APPROPRIATE REVIEW / REDRESS
```

---

# 21. Maternity, paternity and family-related employment transitions

## J34-042 — Access maternity-related employment rights

```text
PREGNANCY / CHILDBIRTH
→ EMPLOYMENT RIGHT
→ EMPLOYER
→ LEAVE / BENEFIT
→ RETURN TO WORK
```

---

## J34-043 — Access paternity-related employment rights

```text
CHILDBIRTH
→ WORKER
→ EMPLOYER
→ LEAVE / RIGHT
```

---

## J34-044 — Challenge pregnancy/family-related discrimination

```text
WORKPLACE
→ DISCRIMINATION / RETALIATION
→ COMPLAINT
→ REDRESS
```

---

# 22. Return to work

## J34-045 — Return after leave

```text
LEAVE
→ WORKER
→ EMPLOYER
→ RETURN
→ WORK
```

Potential friction:

- changed duties;
- retaliation;
- loss of benefits;
- discrimination;
- workplace accommodation.

---

# 23. Disability and workplace accommodation

## J34-046 — Seek reasonable workplace accommodation

```text
WORKER
→ FUNCTIONAL NEED
→ EMPLOYER
→ ACCOMMODATION
→ CONTINUED WORK
```

The research should distinguish:

```text
DISABILITY IDENTIFICATION
≠
EMPLOYMENT RIGHT
≠
ACCOMMODATION
≠
SOCIAL-PROTECTION BENEFIT
```

---

# 24. Young workers and apprentices

## J34-047 — Enter apprenticeship / industrial training

```text
TRAINEE
→ TRAINING / EMPLOYER
→ AGREEMENT
→ TRAINING
→ SKILL
→ EMPLOYMENT
```

---

## J34-048 — Protect young worker

```text
YOUNG WORKER
→ WORKPLACE
→ AGE / TASK / HOURS REQUIREMENTS
→ PROTECTION
```

---

# 25. Domestic work

## J34-049 — Enter domestic employment

```text
WORKER
→ HOUSEHOLD EMPLOYER
→ TERMS
→ WORK
→ WAGES / RIGHTS
```

Domestic workers require separate research because the workplace, inspection and enforcement context can differ materially from conventional workplaces.

---

# 26. Agricultural and seasonal employment

## J34-050 — Navigate seasonal agricultural employment

```text
WORKER
→ FARM / AGGREGATOR / CONTRACTOR
→ SEASONAL WORK
→ WAGES
→ EXIT
```

This links directly to Wave 33.

---

# 27. Informal work

## J34-051 — Navigate informal employment

```text
WORKER
→ INFORMAL EMPLOYMENT
→ WORK
→ INCOME
→ RISK
```

Research should avoid assuming that informal work means “no services.” Instead identify:

- registration options;
- social protection;
- finance;
- skills;
- occupational safety;
- dispute mechanisms;
- local-government interfaces.

---

# 28. Platform and gig work

## J34-052 — Obtain platform/gig work

```text
WORKER
→ PLATFORM
→ ACCOUNT
→ TASK
→ PERFORMANCE
→ PAYMENT
```

---

## J34-053 — Challenge platform suspension/payment problem

```text
WORKER
→ PLATFORM DECISION
→ INTERNAL REVIEW
→ CONTRACT / LABOUR / CONSUMER / OTHER ROUTE
```

The legal classification of platform workers must be researched rather than assumed.

---

# 29. Migrant and foreign workers

## J34-054 — Obtain lawful work authorisation

```text
WORKER
→ IMMIGRATION / WORK AUTHORISATION
→ EMPLOYER
→ WORK
```

Cross-links to migration and identity systems.

---

## J34-055 — Challenge exploitation in migrant employment

```text
WORKER
→ EMPLOYER / RECRUITER
→ ABUSE / NON-PAYMENT / DOCUMENT PROBLEM
→ LABOUR / IMMIGRATION / JUSTICE / OTHER REDRESS
```

The appropriate pathway depends on the facts.

---

# 30. Labour inspection and enforcement

## J34-056 — Request labour inspection / intervention

```text
WORKPLACE PROBLEM
→ LABOUR AUTHORITY
→ COMPLAINT
→ INSPECTION / CONCILIATION
→ OUTCOME
```

---

## J34-057 — Employer responds to enforcement

```text
INSPECTION
→ FINDING
→ EMPLOYER
→ CORRECTIVE ACTION / PENALTY / DISPUTE
```

Inspection is a regulatory interaction, not merely a worker-facing service.

---

# 31. Labour dispute resolution

## J34-058 — Resolve individual employment dispute

```text
WORKER
→ EMPLOYER
→ INTERNAL PROCESS
→ LABOUR ADMINISTRATION / CONCILIATION
→ COURT / OTHER APPROPRIATE FORUM
```

---

## J34-059 — Prepare employment dispute evidence

Evidence may include:

- contract;
- payslips;
- attendance records;
- messages;
- employer notices;
- medical records;
- workplace reports;
- contribution records;
- witness evidence.

Evidence requirements should be verified for each pathway.

---

## J34-060 — Obtain legal assistance for labour dispute

```text
WORKER
→ LEGAL AID / UNION / ADVISER
→ CASE ASSESSMENT
→ REPRESENTATION / ADVICE
→ REDRESS
```

This links to Wave 12.

---

# 32. Employment redress architecture

Employment problems should be classified before assigning a remedy.

```text
PROBLEM
├── RECRUITMENT
├── CONTRACT
├── WAGES
├── WORKING TIME
├── LEAVE
├── DISCRIMINATION
├── HARASSMENT
├── SAFETY
├── INJURY
├── OCCUPATIONAL DISEASE
├── SOCIAL CONTRIBUTION
├── PENSION
├── TERMINATION
├── REDUNDANCY
├── COLLECTIVE LABOUR
├── RECRUITMENT AGENCY
├── MIGRANT WORK
└── PLATFORM / INFORMAL WORK
```

Possible redress channels:

```text
EMPLOYER
→ UNION
→ LABOUR OFFICE / LABOUR ADMINISTRATION
→ SPECIALIST REGULATOR
→ INSURER / BENEFIT ADMINISTRATOR
→ CONCILIATION
→ TRIBUNAL / COURT
```

The applicable route must be established from current law.

---

# 33. Institutional interaction matrix

| Worker need/problem | Primary interaction | Related actors | Key dependency |
|---|---|---|---|
| Find work | Employer / employment channel | Recruiters, public/private employment services | Identity/skills |
| Recruitment | Employer/recruiter | Labour authorities | Vacancy |
| Contract | Employer | Worker representative | Employment offer |
| Wages | Employer/payroll | Labour authority | Work performed |
| Leave | Employer | Labour authority | Employment status |
| Safety | Employer | Safety/inspection authority | Workplace |
| Injury | Employer/health service | Compensation system | Evidence |
| Social contributions | Employer + scheme | Social-security institution | Employment record |
| Pension | Employer/scheme | Pension administrator | Contributions |
| Union representation | Trade union | Employer | Membership |
| Dispute | Employer/labour administration | Court/tribunal | Evidence |
| Termination | Employer | Labour administration/court | Contract |
| Redundancy | Employer | Labour authorities | Procedure |
| Migrant work | Immigration/employer | Labour authorities | Work authorisation |
| Apprenticeship | Training institution/employer | NITA/sector actors | Training agreement |
| Informal work | Worker/local ecosystem | County/private actors | Income/work |
| Platform work | Platform | Labour/legal actors | Worker classification |

---

# 34. Cross-wave dependency network

## Wave 15 — Education and skills

```text
EDUCATION / TVET
→ SKILLS
→ JOB SEARCH
→ EMPLOYMENT
```

---

## Wave 12 — Justice and redress

```text
EMPLOYMENT DISPUTE
→ LABOUR REDRESS
→ COURT / LEGAL AID WHERE REQUIRED
```

---

## Wave 31 — Communications

Employment increasingly depends on:

- online recruitment;
- digital payroll;
- platform work;
- electronic records;
- communications with employers.

---

## Wave 30 — Transport

Workers depend on transport to reach workplaces.

Transport failure can become:

```text
TRANSPORT FAILURE
→ LATE / ABSENT
→ PAY / DISCIPLINARY CONSEQUENCE
```

---

## Wave 33 — Agriculture

Agricultural employment may involve:

- seasonal work;
- informal work;
- farm labour;
- livestock employment;
- plantation/agricultural value chains.

---

## Health ecosystem

Workplace injury and occupational disease depend on:

```text
WORKPLACE
→ MEDICAL CARE
→ DIAGNOSIS
→ EVIDENCE
→ COMPENSATION / REDRESS
```

---

# 35. Friction hypotheses

These are **research hypotheses**, not established findings:

- **FR-034-01 Job-information fragmentation:** workers may rely on multiple recruitment channels.
- **FR-034-02 Recruitment risk:** job seekers may face fraudulent recruitment or unlawful fees.
- **FR-034-03 Contract opacity:** workers may begin work without clear written terms.
- **FR-034-04 Wage non-payment:** workers may face delays or non-payment.
- **FR-034-05 Deduction uncertainty:** workers may not understand payroll deductions.
- **FR-034-06 Records dependency:** lack of employment records may weaken later claims.
- **FR-034-07 Safety reporting risk:** workers may fear retaliation for reporting hazards.
- **FR-034-08 Injury evidence burden:** establishing workplace causation may require evidence workers struggle to obtain.
- **FR-034-09 Contribution gaps:** workers may discover missing statutory contributions only later.
- **FR-034-10 Redress complexity:** workers may not know whether to approach employer, labour administration, regulator, insurer, union or court.
- **FR-034-11 Geographic access:** labour offices and dispute-resolution services may be unevenly accessible.
- **FR-034-12 Informality:** informal workers may have weaker access to formal protections.
- **FR-034-13 Domestic-work invisibility:** enforcement may be difficult where the workplace is a private household.
- **FR-034-14 Seasonal vulnerability:** agricultural workers may have short employment periods and weak bargaining power.
- **FR-034-15 Platform classification:** uncertainty about worker status may affect rights and redress.
- **FR-034-16 Migrant dependency:** work authorisation may create additional dependencies.
- **FR-034-17 Discrimination reporting:** fear of retaliation may suppress complaints.
- **FR-034-18 Harassment reporting:** confidentiality and evidence requirements may affect reporting.
- **FR-034-19 Exit friction:** termination can trigger simultaneous wage, benefits, pension and social-protection issues.
- **FR-034-20 Childcare/family dependency:** leave and return-to-work outcomes can depend on childcare and household support.
- **FR-034-21 Disability accommodation:** workplace accommodation may depend on employer capacity and institutional support.
- **FR-034-22 Transport dependency:** commuting conditions can affect attendance and job retention.
- **FR-034-23 Digital dependency:** digital recruitment and platform work can exclude workers lacking connectivity or digital literacy.
- **FR-034-24 Legal-assistance gap:** workers may face difficulty understanding or pursuing formal remedies.
- **FR-034-25 Cross-system cascade:** one workplace event can trigger health, income, insurance, family and justice journeys.

---

# 36. Evidence hierarchy

## Tier 1 — Constitutional and legal authority

Prioritise current versions of:

- Constitution of Kenya;
- Employment Act;
- Labour Relations Act;
- Labour Institutions Act;
- Occupational Safety and Health Act;
- Work Injury Benefits Act;
- National Social Security Fund legislation;
- Social Health Insurance legislation where employment contributions are relevant;
- Pensions and retirement-benefits legislation;
- Persons with Disabilities legislation;
- laws governing equality/non-discrimination;
- Children's law where young workers are involved;
- immigration/work-permit legislation;
- industrial training legislation;
- applicable regulations and orders;
- relevant county legislation.

## Tier 2 — Official procedures

Research:

- labour-office complaint procedures;
- conciliation procedures;
- labour inspection;
- workplace registration;
- accident notification;
- injury-compensation claims;
- employment-service procedures;
- social-security registration/contributions;
- pension claims;
- industrial training;
- work authorisation;
- union registration/industrial relations procedures.

## Tier 3 — Operational evidence

Use:

- labour statistics;
- employment surveys;
- wage data;
- labour-inspection statistics;
- workplace accident data;
- occupational disease evidence;
- court/tribunal decisions;
- social-security contribution data where available;
- pension/benefit statistics;
- dispute-resolution caseloads.

## Tier 4 — User experience

Research:

- job seekers;
- formal employees;
- informal workers;
- domestic workers;
- agricultural workers;
- platform workers;
- migrant workers;
- workers with disabilities;
- young workers;
- unionised workers;
- employers;
- labour officers;
- unions;
- legal-aid providers.

---

# 37. Source-of-truth discipline

Maintain strict separation:

```text
EMPLOYMENT LAW
≠
EMPLOYER POLICY
≠
CONTRACT
≠
ADMINISTRATIVE PROCEDURE
≠
ACTUAL WORKPLACE PRACTICE
≠
WORKER EXPERIENCE
```

Likewise:

```text
LEGAL ENTITLEMENT
≠
ACTUAL ACCESS
```

and:

```text
COMPLAINT CHANNEL
≠
EFFECTIVE REDRESS
```

The gap between formal entitlement and lived access is itself a research finding.

---

# 38. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

Wave 34 reinforces:

1. Employment is a lifecycle journey, not a list of labour services.
2. Job seeking, hiring, work, wages, safety, benefits and exit are connected.
3. Employer obligations must be distinguished from state services.
4. Labour inspection is regulatory; worker complaints are service-navigation interactions.
5. Workplace injury requires linked health, compensation and employment journeys.
6. Social-security contributions are dependencies for later benefits.
7. Pension participation should not be conflated with ordinary labour redress.
8. Collective labour relations require a separate pathway from individual disputes.
9. Informal, domestic, seasonal, migrant and platform work require differentiated journeys.
10. Legal classification should never be inferred merely from a person's job title.
11. Evidence and documentation are dependencies in many redress journeys.
12. Geographic variation must include access to labour offices, legal assistance and dispute resolution.
13. Employment events can trigger cross-wave consequences in health, housing, transport, finance and family life.

---

# 39. Research gaps

1. Current national labour institutional configuration.
2. County-level labour-office coverage.
3. Employment-service channels.
4. Recruitment-agency regulation in practice.
5. Recruitment fraud and complaint routes.
6. Contract/document access.
7. Wage enforcement.
8. Minimum-wage implementation.
9. Payroll-deduction disputes.
10. Working-time enforcement.
11. Leave enforcement.
12. Workplace inspection coverage.
13. Accident-reporting journey.
14. Occupational-disease recognition.
15. Work-injury compensation claims.
16. Social-security contribution visibility.
17. Missing-contribution correction.
18. Pension claims and disputes.
19. Labour conciliation timelines.
20. Employment court/tribunal navigation.
21. Legal-aid availability.
22. Union access.
23. Collective bargaining.
24. Redundancy practice.
25. Termination disputes.
26. Workplace discrimination redress.
27. Harassment reporting.
28. Disability accommodation.
29. Domestic-worker protection.
30. Agricultural/seasonal labour.
31. Informal worker protection.
32. Platform-worker legal status and redress.
33. Migrant-worker employment protections.
34. Young-worker/apprenticeship pathways.
35. Digital employment channels.
36. Gender differences in employment journeys.
37. Accessibility barriers.
38. Regional differences in enforcement and redress.

---

# 40. Master ecosystem contribution

Wave 34 establishes employment as a **livelihood and rights network**:

```text
EDUCATION / SKILLS
        ↓
JOB SEARCH
        ↓
RECRUITMENT
        ↓
CONTRACT
        ↓
WORK
        ↓
WAGES + BENEFITS
        ↓
SAFETY + SOCIAL PROTECTION
        ↓
LIFE EVENT / DISPUTE / INJURY
        ↓
CLAIM / REDRESS
        ↓
EXIT / TRANSITION
```

The critical analytical distinction is:

```text
EMPLOYMENT OUTCOME
=
LEGAL RIGHTS
+
EMPLOYER PRACTICE
+
STATE ADMINISTRATION
+
SOCIAL INSURANCE
+
WORKER CAPACITY
+
ACCESS TO REDRESS
```

A person may have a legal entitlement but still experience:

```text
INFORMATION GAP
→ ACCESS GAP
→ DOCUMENT GAP
→ CHANNEL GAP
→ ENFORCEMENT GAP
→ REDRESS GAP
```

This is central to the service-navigation model.

---

# 41. Next dependency

## Wave 35 — Business Formation, Enterprise Operations, Licensing, Tax, Compliance, Procurement, Finance, MSMEs & Business Redress

Core journey:

```text
PERSON / ENTREPRENEUR
→ BUSINESS IDEA
→ FORMATION / REGISTRATION
→ LICENSING
→ TAX / COMPLIANCE
→ FINANCE
→ OPERATIONS
→ EMPLOYMENT
→ MARKETS / PROCUREMENT
→ DISPUTE / FAILURE
→ REDRESS / EXIT
```

Key cross-wave dependencies:

- identity;
- land and premises;
- finance;
- tax;
- employment;
- transport;
- communications;
- environment;
- agriculture;
- justice;
- local government.

**Programme status: CONTINUING — no user input required.**
