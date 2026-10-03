# Kenya Service Ecosystem Research — Wave 26
## Employment, Labour, Wages, Workplace Rights, Social Security, Pensions & Worker Redress

**Status:** Working research package  
**Architecture:** **FROZEN** — Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution:** Continuous autonomous research  
**Wave dependency:** Follows Wave 25 — Financial Services, Banking, Mobile Money, Credit, Insurance, Payments, Consumer Finance & Financial Redress

---

## 1. Research objective

Wave 26 maps the service-navigation system through which people seek, obtain, maintain, exercise rights within, exit and obtain redress from employment and work relationships in Kenya.

It covers:

- job search and recruitment;
- employment contracts;
- onboarding;
- wages and payroll;
- working time and leave;
- workplace rights;
- discrimination and harassment;
- maternity/paternity-related employment rights;
- occupational safety and health;
- workplace injury and disease;
- social-security registration and contributions;
- retirement savings and pensions;
- trade-union membership and collective bargaining;
- industrial disputes;
- redundancy and termination;
- unemployment and income interruption;
- migrant-worker employment;
- informal and self-employed workers where statutory systems apply;
- worker complaints and labour inspection;
- employment and labour litigation;
- pension and retirement-benefit redress.

The unit remains:

> **Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence**

This is **not** a catalogue of employers, jobs or labour institutions. The focus is how a person navigates work-related outcomes and where the system requires interaction with employers, labour institutions, regulators, social-security funds, retirement schemes, unions and courts.

---

# 2. Employment ecosystem architecture

```text
PERSON
 ↓
WORK / INCOME NEED
 ↓
JOB SEARCH / RECRUITMENT
 ↓
EMPLOYMENT RELATIONSHIP
 ↓
CONTRACT / TERMS
 ↓
WORK
 ↓
WAGES + RIGHTS + SAFETY
 ↓
SOCIAL SECURITY / PENSION
 ↓
DISPUTE / INJURY / TERMINATION
 ↓
INTERNAL / LABOUR / UNION REDRESS
 ↓
COURT / TRIBUNAL / STATUTORY AUTHORITY
```

A parallel protection layer runs throughout:

```text
EMPLOYMENT
 ├── PAY
 ├── WORKING TIME
 ├── LEAVE
 ├── EQUALITY / NON-DISCRIMINATION
 ├── SAFETY / HEALTH
 ├── SOCIAL SECURITY
 ├── RETIREMENT
 └── COLLECTIVE RIGHTS
```

---

# 3. Institutional architecture

The employment system is distributed across several institutions.

Key actors include:

- Ministry responsible for labour and employment;
- labour officers and labour administration;
- National Labour Board;
- Director of Employment;
- trade unions;
- employers and employers' organisations;
- Employment and Labour Relations Court (ELRC);
- Occupational Safety and Health institutions;
- Directorate of Occupational Safety and Health Services;
- National Social Security Fund (NSSF);
- Retirement Benefits Authority (RBA);
- retirement-benefits schemes, trustees and service providers;
- Retirement Benefits Appeals Tribunal;
- relevant social-protection institutions;
- National Industrial Training Authority where training/apprenticeship intersects with employment;
- county institutions where devolved functions or local access matter;
- National Employment Authority / employment-service channels where applicable.

The Labour Institutions Act establishes labour institutions and defines functions and powers including the National Labour Board and labour administration. citeturn1search2

The Employment and Labour Relations Court Act establishes the ELRC to hear and determine employment and labour-relations disputes. citeturn1search1

---

# 4. Legal architecture

The principal legal layers include:

- Employment Act, 2007;
- Labour Institutions Act;
- Labour Relations Act;
- Occupational Safety and Health Act;
- Work Injury Benefits Act;
- Employment and Labour Relations Court Act;
- National Social Security Fund Act;
- Retirement Benefits Act;
- applicable wage orders;
- applicable regulations and subsidiary legislation;
- constitutional labour rights;
- laws governing discrimination, disability, children and migrant workers where relevant.

The Employment Act establishes fundamental employment rights and basic conditions of employment. citeturn0search14turn1search6

The Labour Relations Act governs trade unions, employers' organisations, collective bargaining and trade disputes. citeturn1search3

The Occupational Safety and Health Act provides for the safety, health and welfare of workers and persons lawfully present at workplaces. citeturn0search7

The Work Injury Benefits Act provides compensation for employees for work-related injuries and occupational diseases. citeturn1search0

---

# 5. Journey inventory

## J26-001 — Look for work

```text
INCOME / WORK NEED
→ INFORMATION
→ JOB SEARCH
→ EMPLOYER / RECRUITER
→ APPLICATION
→ SCREENING
→ INTERVIEW
→ SELECTION / REJECTION
```

Channels:

- employer;
- recruitment agency;
- employment platform;
- public employment service;
- informal networks;
- professional networks.

Capture fraud and recruitment-fee risks separately.

---

## J26-002 — Apply for a job

```text
VACANCY
→ ELIGIBILITY
→ APPLICATION
→ DOCUMENTS
→ INTERVIEW / ASSESSMENT
→ DECISION
```

Dependencies may include:

- education/skills;
- identity;
- references;
- professional registration;
- work authorization;
- digital access.

Connect to Wave 15 and Wave 24.

---

## J26-003 — Verify an employment opportunity

```text
JOB OFFER
→ EMPLOYER IDENTITY
→ CONTRACT / TERMS
→ RECRUITMENT CONDITIONS
→ VERIFY LEGITIMACY
→ ACCEPT / DECLINE
```

Critical for detecting:

- recruitment fraud;
- unlawful recruitment fees;
- false job offers;
- exploitative terms;
- migration-related recruitment risks.

---

## J26-004 — Enter an employment contract

```text
JOB OFFER
→ TERMS
→ CONTRACT
→ EMPLOYEE UNDERSTANDING
→ ACCEPTANCE
→ START WORK
```

The Employment Act defines contracts of service and establishes basic minimum employment conditions. citeturn0search14

---

## J26-005 — Start a new job

```text
CONTRACT
→ ONBOARDING
→ IDENTITY / PAYROLL
→ WORKPLACE ACCESS
→ ROLE
→ SUPERVISION
→ PAY
```

Dependencies:

- employer records;
- payroll;
- bank/mobile-money access;
- statutory contributions;
- workplace safety orientation.

---

## J26-006 — Receive wages

```text
WORK
→ PAYROLL
→ WAGE CALCULATION
→ STATUTORY DEDUCTIONS
→ PAYMENT
→ PAYSLIP / RECORD
```

Connect to Wave 25.

---

## J26-007 — Challenge unpaid wages

```text
WORK PERFORMED
→ WAGES NOT PAID / UNDERPAID
→ EMPLOYER
→ INTERNAL COMPLAINT
→ LABOUR OFFICER / OTHER REDRESS
→ ELRC WHERE APPROPRIATE
```

---

## J26-008 — Challenge unlawful deduction

```text
PAYSLIP
→ DEDUCTION IDENTIFIED
→ EMPLOYER
→ REQUEST EXPLANATION
→ CORRECTION / DISPUTE
→ LABOUR / COURT REDRESS
```

---

## J26-009 — Understand statutory deductions

```text
GROSS PAY
→ DEDUCTIONS
→ TAX
→ SOCIAL SECURITY
→ OTHER STATUTORY / AUTHORISED DEDUCTIONS
→ NET PAY
```

Connect to financial services and social-protection waves.

---

## J26-010 — Obtain employment records

```text
EMPLOYMENT
→ CONTRACT / PAYSLIPS / CONTRIBUTION RECORDS
→ REQUEST
→ EMPLOYER / FUND / SCHEME
→ RECORD
```

Records are evidence dependencies for later redress.

---

## J26-011 — Take annual leave

```text
LEAVE ENTITLEMENT
→ REQUEST
→ EMPLOYER APPROVAL / SCHEDULING
→ LEAVE
→ RETURN TO WORK
```

The Employment Act provides basic minimum conditions including annual leave and working-time provisions. citeturn1search6

---

## J26-012 — Access sick leave

```text
ILLNESS
→ MEDICAL EVIDENCE WHERE REQUIRED
→ EMPLOYER
→ SICK LEAVE
→ PAY / RECORD
→ RETURN TO WORK
```

Connect to health services.

---

## J26-013 — Access maternity-related employment rights

```text
PREGNANCY / BIRTH
→ EMPLOYER
→ LEAVE / WORKPLACE RIGHTS
→ BENEFITS / PAY
→ RETURN TO WORK
```

Do not collapse maternity rights into health services; employment, health and social-protection journeys interact but remain distinct.

---

## J26-014 — Access paternity-related employment rights

```text
BIRTH
→ EMPLOYER
→ LEAVE REQUEST
→ LEAVE
→ RETURN TO WORK
```

---

## J26-015 — Report workplace discrimination

```text
DISCRIMINATION
→ DOCUMENT INCIDENT
→ EMPLOYER / INTERNAL PROCESS
→ LABOUR / APPROPRIATE COMMISSION OR AUTHORITY
→ ELRC / OTHER REDRESS
```

Research the precise jurisdiction according to the type of discrimination.

---

## J26-016 — Report workplace harassment

```text
HARASSMENT
→ SAFETY / EVIDENCE
→ INTERNAL REPORT
→ RESPONSIBLE AUTHORITY
→ INVESTIGATION
→ PROTECTION / REMEDY
```

Separate sexual harassment, bullying, violence and other forms of workplace misconduct.

---

## J26-017 — Report unsafe workplace

```text
HAZARD
→ WORKER
→ EMPLOYER
→ INTERNAL SAFETY RESPONSE
→ OCCUPATIONAL SAFETY AUTHORITY
→ INSPECTION / ENFORCEMENT
```

The Occupational Safety and Health Act establishes a statutory framework for workplace safety, health and welfare. citeturn0search7

---

## J26-018 — Report occupational disease

```text
SYMPTOMS / EXPOSURE
→ MEDICAL ASSESSMENT
→ WORKPLACE
→ OCCUPATIONAL HEALTH PROCESS
→ REPORT / DETERMINATION
→ BENEFIT / COMPENSATION
```

Connect to health and WIBA journeys.

---

## J26-019 — Respond to workplace injury

```text
WORKPLACE INJURY
→ IMMEDIATE MEDICAL CARE
→ EMPLOYER NOTIFICATION
→ INCIDENT RECORD
→ CLAIM / COMPENSATION PROCESS
→ DECISION
→ DISPUTE IF NECESSARY
```

WIBA specifically addresses compensation for work-related injury and occupational disease. citeturn1search0

---

## J26-020 — Claim work-injury compensation

```text
INJURY / DISEASE
→ EVIDENCE
→ EMPLOYER / RELEVANT PROCESS
→ CLAIM
→ ASSESSMENT
→ COMPENSATION
→ DISPUTE / APPEAL
```

---

## J26-021 — Register for NSSF

```text
WORKER
→ EMPLOYMENT / SELF-EMPLOYMENT
→ NSSF REGISTRATION
→ MEMBER NUMBER / RECORD
→ CONTRIBUTIONS
```

NSSF states that its statutory role includes social-security protection for workers and self-employed persons and their dependants. citeturn0search3turn0search15

---

## J26-022 — Employer register for NSSF

```text
EMPLOYER
→ EMPLOYER REGISTRATION
→ NSSF
→ CONTRIBUTION ACCOUNT
→ MONTHLY RETURNS / CONTRIBUTIONS
```

NSSF provides employer-registration and member-registration channels. citeturn0search10

---

## J26-023 — Check NSSF contribution record

```text
WORKER
→ NSSF SELF-SERVICE
→ IDENTITY
→ CONTRIBUTION RECORD
→ REVIEW
```

Potential friction:

- missing contributions;
- employer mismatch;
- identity mismatch;
- delayed updates.

---

## J26-024 — Challenge missing NSSF contributions

```text
PAYSLIP / EXPECTED CONTRIBUTION
→ NSSF RECORD
→ MISMATCH
→ EMPLOYER / NSSF
→ CORRECTION / RECOVERY
→ ESCALATION
```

---

## J26-025 — Make voluntary NSSF contributions

```text
SELF-EMPLOYED / VOLUNTARY MEMBER
→ NSSF
→ CONTRIBUTION
→ RECORD
→ LONG-TERM BENEFIT
```

NSSF provides voluntary contribution and top-up facilities. citeturn0search10

---

## J26-026 — Claim NSSF benefit

```text
ELIGIBLE EVENT
→ NSSF RECORD
→ CLAIM
→ DOCUMENTATION
→ PROCESSING
→ BENEFIT
```

Research each benefit category separately rather than creating one generic pension journey.

---

## J26-027 — Join an employer retirement scheme

```text
EMPLOYMENT
→ EMPLOYER SCHEME
→ MEMBER REGISTRATION
→ CONTRIBUTIONS
→ BENEFIT RECORD
```

---

## J26-028 — Join an individual retirement scheme

```text
RETIREMENT NEED
→ SCHEME SELECTION
→ REGISTRATION
→ CONTRIBUTION
→ MEMBER RECORD
```

RBA regulates and supervises retirement-benefit schemes and protects scheme members and sponsors. citeturn0search2

---

## J26-029 — Check pension benefit statement

```text
MEMBERSHIP
→ SCHEME
→ BENEFIT STATEMENT
→ CONTRIBUTIONS / RETURNS
→ REVIEW
```

RBA identifies access to annual benefit statements and scheme documentation among member rights. citeturn0search5turn0search11

---

## J26-030 — Transfer retirement benefits

```text
JOB / SCHEME CHANGE
→ TRANSFER OPTION
→ NOTICE
→ OLD SCHEME
→ NEW SCHEME
→ TRANSFER
→ MEMBER RECORD
```

RBA states that members have a right to transfer between pension schemes subject to applicable requirements and timelines. citeturn0search5

---

## J26-031 — Claim retirement benefits

```text
RETIREMENT / ELIGIBLE EVENT
→ CLAIM
→ DOCUMENTS
→ SCHEME
→ VERIFICATION
→ PAYMENT
```

RBA states that a completely filed claim is generally entitled to payment within 30 days, subject to the applicable scheme and legal conditions. citeturn0search5

---

## J26-032 — Claim survivor benefits

```text
MEMBER DEATH
→ BENEFICIARY / DEPENDANT
→ CLAIM
→ IDENTITY / BENEFICIARY EVIDENCE
→ SCHEME
→ DECISION
→ PAYMENT / DISPUTE
```

---

## J26-033 — Resolve pension benefit delay

```text
CLAIM
→ DELAY
→ SCHEME / TRUSTEE / SERVICE PROVIDER
→ INTERNAL COMPLAINT
→ RBA
→ DECISION
→ APPEAL WHERE AVAILABLE
```

RBA investigates disputes concerning management of retirement-benefit schemes and has a formal complaints procedure. citeturn0search0turn0search1

---

## J26-034 — Challenge pension scheme decision

```text
SCHEME DECISION
→ MEMBER REQUESTS REVIEW
→ TRUSTEE / MANAGER / CUSTODIAN
→ RBA
→ DECISION
→ RETIREMENT BENEFITS APPEALS TRIBUNAL
→ COURT WHERE APPLICABLE
```

RBA states that members dissatisfied with scheme decisions may seek review and that RBA decisions may be appealed to the Retirement Benefits Appeals Tribunal. citeturn0search0turn0search11

---

## J26-035 — Join a trade union

```text
EMPLOYEE
→ UNION ELIGIBILITY
→ MEMBERSHIP
→ DUES
→ REPRESENTATION
```

The Labour Relations Act protects and regulates trade-union and collective-bargaining relationships. citeturn1search3

---

## J26-036 — Seek trade-union representation

```text
WORKPLACE ISSUE
→ UNION
→ REPRESENTATION
→ EMPLOYER
→ NEGOTIATION / DISPUTE PROCESS
```

---

## J26-037 — Collective bargaining

```text
UNION
→ RECOGNITION
→ EMPLOYER
→ NEGOTIATION
→ COLLECTIVE AGREEMENT
→ IMPLEMENTATION
```

---

## J26-038 — Resolve individual employment dispute

```text
DISPUTE
→ EMPLOYER / INTERNAL PROCESS
→ LABOUR OFFICER / CONCILIATION WHERE APPLICABLE
→ SETTLEMENT / FAILURE
→ ELRC
```

The labour-relations framework provides mechanisms for dispute settlement, while the ELRC has jurisdiction over employment and labour-relations disputes. citeturn1search3turn1search1

---

## J26-039 — Resolve collective labour dispute

```text
TRADE DISPUTE
→ UNION / EMPLOYER
→ INTERNAL / CONCILIATION
→ STATUTORY DISPUTE PROCESS
→ COURT / OTHER OUTCOME
```

---

## J26-040 — Respond to disciplinary action

```text
ALLEGATION
→ EMPLOYER PROCESS
→ NOTICE / HEARING
→ DECISION
→ SANCTION
→ REVIEW / DISPUTE
```

---

## J26-041 — Challenge unfair termination

```text
TERMINATION
→ REASONS / PROCEDURE
→ EMPLOYER
→ LABOUR / CONCILIATION WHERE APPLICABLE
→ ELRC
→ REMEDY
```

---

## J26-042 — Respond to redundancy

```text
REDUNDANCY PROPOSAL
→ NOTICE / CONSULTATION
→ EMPLOYER
→ EMPLOYEE / UNION
→ TERMINATION
→ TERMINAL PAYMENTS
→ DISPUTE IF NECESSARY
```

The Labour Relations Act defines redundancy as involuntary loss of employment initiated by the employer where the employee's services are superfluous. citeturn1search3

---

## J26-043 — Obtain terminal benefits

```text
TERMINATION
→ FINAL PAY
→ LEAVE / OTHER ENTITLEMENTS
→ EMPLOYER
→ PAYMENT
→ DISPUTE IF UNPAID
```

Keep terminal employment benefits distinct from regulated retirement benefits; RBA expressly notes that some terminal benefits governed by employment law are outside its mandate. citeturn0search0

---

## J26-044 — Resign from employment

```text
DECISION TO LEAVE
→ NOTICE
→ EMPLOYER
→ HANDOVER
→ FINAL PAY / RECORDS
→ EXIT
```

---

## J26-045 — Become unemployed after job loss

```text
JOB LOSS
→ INCOME INTERRUPTION
→ FINANCIAL NEED
→ JOB SEARCH
→ SOCIAL / FAMILY SUPPORT
→ CREDIT / SAVINGS
→ NEW EMPLOYMENT
```

Connect to Wave 25 and social-protection journeys.

---

## J26-046 — Find another job after termination

```text
TERMINATION
→ RECORDS / REFERENCES
→ JOB SEARCH
→ APPLICATION
→ RECRUITMENT
→ NEW EMPLOYMENT
```

---

## J26-047 — Access employment service

```text
JOB SEEKER
→ EMPLOYMENT SERVICE
→ REGISTRATION
→ VACANCIES / MATCHING
→ APPLICATION
→ PLACEMENT
```

Research public and private employment-service channels separately.

---

## J26-048 — Access apprenticeship / learnership

```text
SKILLS NEED
→ TRAINING / EMPLOYER
→ APPRENTICESHIP / LEARNERSHIP
→ CONTRACT
→ TRAINING
→ ASSESSMENT
→ EMPLOYMENT / CERTIFICATION
```

Connect to Wave 15.

---

## J26-049 — Work as a migrant worker

```text
WORK OPPORTUNITY
→ EMPLOYMENT CONTRACT
→ WORK AUTHORIZATION / IMMIGRATION
→ EMPLOYER
→ WORK
→ RIGHTS / PROTECTION
→ EXIT / RENEWAL
```

Connect to immigration and justice waves.

---

## J26-050 — Resolve recruitment exploitation

```text
RECRUITMENT
→ FEE / FALSE PROMISE / COERCION
→ EVIDENCE
→ RECRUITER / EMPLOYER
→ LABOUR / LAW-ENFORCEMENT / OTHER AUTHORITY
→ REDRESS
```

---

# 6. Employment life-cycle meta-journey

```text
WORK NEED
 ↓
SEARCH
 ↓
RECRUITMENT
 ↓
CONTRACT
 ↓
ONBOARDING
 ↓
WORK
 ↓
PAY
 ↓
RIGHTS
 ↓
SAFETY
 ↓
SOCIAL SECURITY
 ↓
RETIREMENT SAVING
 ↓
PROMOTION / JOB CHANGE
 ↓
DISPUTE / INJURY / TERMINATION
 ↓
EXIT
 ↓
RETIREMENT / NEW WORK / UNEMPLOYMENT
```

This should become a major backbone of the master ecosystem graph.

---

# 7. Worker-protection architecture

```text
EMPLOYMENT RELATIONSHIP
 ├── CONTRACT
 ├── PAY
 ├── HOURS
 ├── LEAVE
 ├── EQUALITY
 ├── SAFETY
 ├── SOCIAL SECURITY
 ├── RETIREMENT
 ├── ASSOCIATION
 └── REDRESS
```

Each branch is a distinct service-navigation relationship.

---

# 8. Workplace injury architecture

```text
WORK
 ↓
HAZARD / EXPOSURE
 ↓
INJURY / DISEASE
 ↓
MEDICAL CARE
 ↓
EMPLOYER REPORTING
 ↓
WIBA CLAIM
 ↓
ASSESSMENT
 ↓
COMPENSATION
 ↓
DISPUTE / APPEAL
```

This connects three systems:

```text
WORKPLACE
+
HEALTHCARE
+
COMPENSATION / LEGAL REDRESS
```

Do not treat workplace injury as purely a health-service problem.

---

# 9. Retirement architecture

```text
EMPLOYMENT
 ↓
NSSF / OCCUPATIONAL SCHEME / INDIVIDUAL SCHEME
 ↓
CONTRIBUTIONS
 ↓
MEMBERSHIP RECORD
 ↓
INVESTMENT / FUND MANAGEMENT
 ↓
RETIREMENT / ELIGIBLE EVENT
 ↓
CLAIM
 ↓
PAYMENT
 ↓
COMPLAINT
 ↓
RBA / APPEAL TRIBUNAL
```

RBA's mandate includes regulation and supervision of retirement-benefit schemes and protection of members and sponsors. citeturn0search2

---

# 10. Redress architecture

## Employment dispute

```text
EMPLOYEE
 ↓
EMPLOYER
 ↓
INTERNAL PROCESS
 ↓
LABOUR OFFICER / CONCILIATION WHERE APPLICABLE
 ↓
ELRC
```

## Trade dispute

```text
EMPLOYEE / UNION
 ↓
EMPLOYER
 ↓
COLLECTIVE / CONCILIATION PROCESS
 ↓
ELRC / OTHER STATUTORY PROCESS
```

The Labour Relations Act is designed around trade unions, collective bargaining and orderly dispute settlement. citeturn1search3

## Workplace safety

```text
WORKER
 ↓
EMPLOYER
 ↓
OCCUPATIONAL SAFETY AUTHORITY
 ↓
INSPECTION / ENFORCEMENT
 ↓
OTHER LEGAL REDRESS
```

## Work injury

```text
WORKER
 ↓
EMPLOYER / WIBA PROCESS
 ↓
COMPENSATION
 ↓
DISPUTE / COURT WHERE APPLICABLE
```

WIBA establishes the statutory compensation framework for work-related injury and occupational disease. citeturn1search0

## Retirement benefits

```text
MEMBER
 ↓
SCHEME / TRUSTEE / SERVICE PROVIDER
 ↓
INTERNAL REVIEW
 ↓
RBA
 ↓
RETIREMENT BENEFITS APPEALS TRIBUNAL
 ↓
COURT WHERE APPLICABLE
```

RBA's formal procedure requires internal consideration first in applicable cases and provides an appeal route to the Retirement Benefits Appeals Tribunal. citeturn0search0turn0search1

---

# 11. Social-security dependency graph

```text
WORKER
 ↓
EMPLOYER / SELF-EMPLOYMENT
 ↓
NSSF REGISTRATION
 ↓
MONTHLY CONTRIBUTIONS
 ↓
MEMBER RECORD
 ↓
ELIGIBLE EVENT
 ↓
BENEFIT
```

Failure at contribution-record level can propagate into later benefit access.

NSSF describes its role as providing social-security benefits including retirement, survivor and invalidity benefits. citeturn0search15

---

# 12. Pension dependency graph

```text
EMPLOYMENT
 ↓
SCHEME MEMBERSHIP
 ↓
CONTRIBUTIONS
 ↓
BENEFIT STATEMENT
 ↓
VESTING / ELIGIBILITY
 ↓
CLAIM
 ↓
PAYMENT
```

Member rights include access to scheme documentation, benefit statements, beneficiary nomination and dispute-resolution mechanisms. citeturn0search5turn0search11

---

# 13. Employment redress jurisdiction matrix

| Problem | First relationship | Potential institutional route |
|---|---|---|
| Unpaid wages | Employer | Labour administration / ELRC |
| Unlawful deduction | Employer | Labour administration / ELRC |
| Leave dispute | Employer | Labour administration / ELRC |
| Discrimination | Employer | Appropriate statutory body / ELRC |
| Workplace harassment | Employer | Internal / labour / appropriate authority / court |
| Unsafe workplace | Employer | Occupational safety authority |
| Work injury | Employer / statutory process | WIBA / court where applicable |
| Trade-union dispute | Union / employer | Labour relations process / ELRC |
| Collective bargaining | Union / employer | Labour relations framework |
| Termination dispute | Employer | Labour process / ELRC |
| Redundancy | Employer | Labour relations / ELRC |
| Missing NSSF contributions | Employer / NSSF | NSSF / appropriate enforcement |
| NSSF benefit | NSSF | NSSF / applicable legal redress |
| Pension scheme complaint | Scheme | RBA |
| RBA decision | RBA | Retirement Benefits Appeals Tribunal |
| Terminal benefits | Employer | Employment/labour process |
| Recruitment fraud | Recruiter/employer | Labour / law enforcement / other authority |
| Migrant-worker issue | Employer / immigration | Labour / immigration / legal redress |

This matrix is a navigation aid, not a substitute for case-specific jurisdictional analysis.

---

# 14. Friction hypotheses

These remain hypotheses pending targeted evidence:

- **FR-026-01 Contract opacity:** workers may begin work without understanding their contractual rights.
- **FR-026-02 Informality:** workers outside formal payroll systems may have weaker access to statutory protections.
- **FR-026-03 Wage opacity:** workers may not understand gross pay, deductions and net pay.
- **FR-026-04 Records dependency:** missing employment records can make later claims difficult to prove.
- **FR-026-05 Employer dependency:** many rights initially require action by the employer before external redress can begin.
- **FR-026-06 Labour-access barrier:** workers may not know which labour office or institution has jurisdiction.
- **FR-026-07 Court escalation cost:** formal litigation can impose time, information and financial burdens.
- **FR-026-08 Workplace retaliation risk:** workers may fear consequences from reporting violations.
- **FR-026-09 Safety-reporting barrier:** unsafe conditions may be underreported.
- **FR-026-10 Injury evidence burden:** compensation can depend on medical and employment evidence.
- **FR-026-11 Contribution-record gaps:** missing statutory contributions can become visible only when benefits are needed.
- **FR-026-12 Pension fragmentation:** workers may hold multiple retirement relationships over a career.
- **FR-026-13 Redress fragmentation:** employment, safety, injury, pension and discrimination disputes can follow different routes.
- **FR-026-14 Informal-work exclusion:** self-employed and informal workers may interact differently with social-security and retirement systems.
- **FR-026-15 Recruitment fraud:** job seekers may encounter fraudulent recruiters and false employment opportunities.
- **FR-026-16 Migrant-worker dependency:** employment access may depend on immigration/work-authorisation processes.
- **FR-026-17 Digital dependency:** job search, payroll, social-security and pension access may depend on digital channels.
- **FR-026-18 Financial dependency:** wage-payment problems can immediately propagate into banking, housing, food, health and debt journeys.
- **FR-026-19 Benefit misunderstanding:** workers may confuse statutory social security, occupational pension and employment terminal benefits.
- **FR-026-20 Exit fragmentation:** termination may trigger simultaneous wage, leave, pension, NSSF, health-insurance and financial-service consequences.

---

# 15. Geography model

Capture:

- county;
- urban/peri-urban/rural;
- formal/informal employment environment;
- distance to labour offices;
- workplace location;
- industrial/agricultural/service sector;
- occupational hazards;
- access to health facilities;
- access to NSSF services;
- access to pension-scheme support;
- union presence;
- digital access;
- employment-service access;
- cross-border/migrant-worker corridors.

Geography should explain variation in the actual journey.

---

# 16. Evidence hierarchy

## Tier 1 — Legal authority

Prioritise:

- Constitution;
- Employment Act;
- Labour Institutions Act;
- Labour Relations Act;
- Occupational Safety and Health Act;
- Work Injury Benefits Act;
- Employment and Labour Relations Court Act;
- NSSF Act;
- Retirement Benefits Act;
- wage orders;
- applicable employment regulations.

## Tier 2 — Official procedures

Prioritise:

- labour administration;
- labour officers;
- NSSF;
- RBA;
- occupational safety institutions;
- employment-service institutions;
- ELRC;
- retirement-benefit schemes;
- trade unions;
- employers and employer organisations.

## Tier 3 — Regulatory and judicial evidence

Use:

- labour inspection reports;
- employment/labour determinations;
- ELRC judgments;
- NSSF reports;
- RBA determinations;
- Retirement Benefits Appeals Tribunal decisions;
- occupational-safety evidence;
- collective agreements;
- wage orders;
- administrative statistics.

## Tier 4 — User experience

Research:

- formal employees;
- informal workers;
- self-employed people;
- casual workers;
- domestic workers;
- agricultural workers;
- industrial workers;
- service-sector workers;
- gig/platform workers;
- young workers;
- older workers;
- persons with disabilities;
- migrant workers;
- unionised workers;
- workers who have experienced injury, termination or wage disputes.

---

# 17. Source-of-truth discipline

Maintain explicit distinctions:

```text
WHAT THE LAW PROVIDES
vs
WHAT THE EMPLOYER CONTRACT SAYS
vs
WHAT THE EMPLOYER ACTUALLY DOES
vs
WHAT LABOUR ADMINISTRATION REQUIRES
vs
WHAT THE WORKER EXPERIENCES
vs
WHAT REDRESS DELIVERS
```

For retirement:

```text
STATUTORY NSSF BENEFIT
≠
OCCUPATIONAL RETIREMENT SCHEME
≠
INDIVIDUAL RETIREMENT SCHEME
≠
EMPLOYMENT TERMINAL BENEFIT
```

RBA explicitly distinguishes retirement benefits from certain employment-law terminal benefits outside its mandate. citeturn0search0

---

# 18. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

Wave 26 reinforces:

1. Employment is a life-cycle journey rather than a single service.
2. Recruitment, employment, pay, rights, safety, social security, retirement and exit are linked but distinct.
3. Employer interaction is a service interaction even where the provider is not a public institution.
4. Labour administration is a redress and enforcement layer, not simply an institution.
5. ELRC is a distinct judicial escalation layer.
6. Occupational safety and work-injury compensation must remain distinct.
7. NSSF and retirement schemes must not be collapsed into one generic “pension” entity.
8. Employment terminal benefits must be separated from regulated retirement benefits.
9. Trade unions are actors within employment journeys, not merely institutions to catalogue.
10. Wage payment connects employment directly to financial-service journeys.
11. Job loss can trigger a multi-wave cascade involving finance, housing, health, education and social protection.
12. Employment records are evidence dependencies for multiple downstream journeys.
13. Geography can materially alter access to labour, safety, health and pension institutions.
14. Informal and self-employed workers require separate journey analysis rather than being treated as failed formal employees.
15. Migrant-worker journeys can cross employment, immigration and justice systems.

---

# 19. Research gaps

1. Current public employment-service journey.
2. Recruitment-agency regulation and user journey.
3. Job-search fraud and recruitment-fee complaints.
4. Contract formation and worker understanding.
5. Wage-payment dispute journey.
6. Wage-order awareness and application.
7. Leave-dispute redress.
8. Workplace discrimination pathways.
9. Workplace harassment pathways.
10. Occupational safety complaint process.
11. Work-injury compensation journey in practice.
12. Occupational-disease claims.
13. NSSF registration and record correction.
14. Missing-employer-contribution recovery.
15. NSSF benefit claims and disputes.
16. Occupational pension membership.
17. Pension transfer experience.
18. Retirement-benefit claims.
19. Pension complaint outcomes.
20. RBA-to-Tribunal escalation.
21. Trade-union recognition and representation.
22. Collective bargaining in practice.
23. Labour conciliation outcomes.
24. ELRC accessibility and cost.
25. Redundancy experience.
26. Termination and terminal-benefit recovery.
27. Informal-worker social-security access.
28. Self-employed retirement access.
29. Migrant-worker protection.
30. Gig/platform-worker classification and access to protections.
31. Rural/urban differences in labour redress.
32. Worker experience of retaliation or fear of complaint.
33. Disability and reasonable workplace accommodation.
34. Young-worker and apprenticeship journeys.
35. Women workers' employment and care-related rights.
36. Intersection between employment loss and financial distress.

---

# 20. Cross-wave relationship register

| Wave 26 domain | Connected waves | Relationship |
|---|---|---|
| Recruitment | 15, 24 | Skills and digital job search |
| Wages | 25 | Bank/mobile-money payment |
| Job loss | 25 | Credit, savings, financial distress |
| Workplace injury | 18 | Healthcare and compensation |
| Workplace housing | 13 | Housing affordability and employer accommodation |
| Education/skills | 15 | Qualifications and employability |
| Business | 20 | Employer/business ecosystem |
| Migration | relevant migration waves | Work authorization and worker rights |
| Justice | 12 | Employment disputes and court redress |
| Digital | 24 | Job search, payroll, NSSF and pension channels |
| Social protection | related social-protection waves | Income support after work interruption |
| Transport | 22 | Commute and occupational mobility |
| Insurance | 25 | Employer/individual insurance and injury |
| Agriculture | 19 | Agricultural employment and seasonal work |

---

# 21. Master dependency graph contribution

Wave 26 adds:

```text
WORK / INCOME NEED
       ↓
RECRUITMENT
       ↓
EMPLOYMENT
       ↓
WAGES
       ↓
FINANCIAL CAPACITY
       ↓
HOUSING / HEALTH / EDUCATION / FAMILY NEEDS
```

and:

```text
EMPLOYMENT
       ↓
NSSF / PENSION
       ↓
CONTRIBUTION RECORD
       ↓
RETIREMENT / ELIGIBLE EVENT
       ↓
BENEFIT
```

and:

```text
WORKPLACE HAZARD
       ↓
INJURY / DISEASE
       ↓
HEALTHCARE
       ↓
WIBA
       ↓
COMPENSATION / REDRESS
```

and:

```text
JOB LOSS
       ↓
INCOME SHOCK
       ↓
FINANCIAL DISTRESS
       ↓
CREDIT / SAVINGS
       ↓
HOUSING / FOOD / HEALTH / EDUCATION CONSEQUENCES
```

These relationships should be preserved in the master ecosystem graph.

---

# 22. Next dependency

## Wave 27 — Agriculture, Land-Based Livelihoods, Farmers, Livestock, Fisheries, Inputs, Markets, Extension & Agricultural Redress

Core journey:

```text
LIVELIHOOD NEED
→ LAND / RESOURCE ACCESS
→ INPUTS
→ PRODUCTION
→ EXTENSION / TECHNICAL SUPPORT
→ HARVEST / OUTPUT
→ STORAGE / TRANSPORT
→ MARKET
→ PAYMENT
→ INSURANCE / CREDIT
→ SHOCK / DISPUTE
→ REDRESS
```

Key cross-wave dependencies:

- land and property;
- water;
- environment;
- energy;
- transport;
- financial services;
- insurance;
- business;
- employment;
- county government;
- justice and dispute resolution.

**Programme status: CONTINUING — no user input required.**
