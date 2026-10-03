# Kenya Service Ecosystem Research — Wave 24
## Communications, Telecoms, Internet, Digital Identity, Digital Public Services, Postal Services & Digital Redress

**Status:** Working research package  
**Architecture:** **FROZEN** — Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution:** Continuous autonomous research  
**Wave dependency:** Follows Wave 23 — Energy, Electricity, Fuels, Cooking Energy, Utilities & Energy Redress

---

## 1. Research objective

Wave 24 maps the service-navigation system through which people obtain and use:

- mobile telecommunications;
- fixed and mobile internet;
- SIM cards and subscriber registration;
- telephone numbers;
- devices and communications equipment;
- data services;
- digital government services;
- digital identity and authentication;
- electronic transactions;
- online accounts;
- digital payments as a service dependency;
- postal and courier services;
- cybersecurity and cyber-fraud reporting;
- privacy and personal-data rights;
- digital-service complaints and regulatory redress.

The unit remains:

> **Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence**

This wave is therefore **not a catalogue of telecom products or websites**. It asks how a person navigates a digitally mediated service journey, where the journey can fail, which institution controls each step, and what redress exists.

---

# 2. Core architecture

The communications ecosystem can be represented as:

```text
PERSON / ORGANISATION
        ↓
IDENTITY
        ↓
DEVICE
        ↓
CONNECTIVITY
        ↓
ACCOUNT / NUMBER / CREDENTIAL
        ↓
DIGITAL SERVICE
        ↓
AUTHENTICATION
        ↓
TRANSACTION / INFORMATION / APPLICATION
        ↓
OUTCOME
        ↓
FAILURE / FRAUD / DISPUTE / PRIVACY ISSUE
        ↓
PROVIDER
        ↓
REGULATOR / DATA PROTECTION / OTHER AUTHORITY
        ↓
REDRESS
```

A second layer runs underneath:

```text
NETWORK
→ SPECTRUM
→ NUMBERING
→ INFRASTRUCTURE
→ SERVICE PROVIDER
→ DEVICE
→ USER
```

And a third layer cuts across the whole system:

```text
IDENTITY
+ DATA
+ PAYMENT
+ AUTHENTICATION
+ CYBERSECURITY
+ ACCESSIBILITY
+ DIGITAL LITERACY
```

---

# 3. Institutional architecture

The Communications Authority of Kenya (CA) is the principal communications-sector regulator. Its mandate covers telecommunications, broadcasting, cybersecurity, multimedia, electronic commerce, postal and courier services; licensing; spectrum and numbering; type approval; consumer protection; competition; tariffs; universal access; and enforcement. citeturn0search1turn0search2

Relevant institutional roles include:

- Ministry responsible for ICT and the Digital Economy;
- Communications Authority of Kenya;
- telecommunications operators;
- internet service providers;
- postal and courier operators;
- device manufacturers and distributors;
- electronic-certification providers;
- digital-government service operators;
- eCitizen platform/service ecosystem;
- National Registration Bureau and other identity authorities;
- Office of the Data Protection Commissioner;
- cybersecurity and law-enforcement institutions;
- courts and other dispute-resolution bodies;
- county and public-service access points where applicable.

**Important distinction:**

```text
POLICY
≠ REGULATION
≠ NETWORK OPERATION
≠ INTERNET SERVICE
≠ DIGITAL GOVERNMENT PLATFORM
≠ IDENTITY AUTHORITY
≠ DATA PROTECTION
≠ CYBERCRIME ENFORCEMENT
≠ CONSUMER REDRESS
```

---

# 4. Regulatory architecture

CA identifies the Kenya Information and Communications Act as the framework for the communications sector and lists regulations covering, among other areas:

- telecommunications subscriber registration;
- consumer protection;
- dispute resolution;
- electronic certification and domain-name administration;
- fair competition and equality of treatment;
- interconnection and fixed links;
- licensing and quality of service;
- numbering.

The current CA sector-regulations page lists the **Kenya Information and Communications (Registration of Telecommunications Services Subscriber) Regulations 2025** among the sector regulations. citeturn0search8

The Authority also has adjudicative powers under KICA in relation to licensing and regulation of telecommunications, radiocommunications and postal services. citeturn0search6

---

# 5. Digital identity architecture

Digital ID is a separate service-navigation layer, not simply another government website.

The current Digital ID service describes the Digital ID as a digital representation of identity information held in government population databases and states that it can be used to verify identity and access digital government services. citeturn0search0turn0search4

The documented activation routes include:

```text
SELF-ONBOARDING
→ FACE / BIOMETRIC VERIFICATION
→ OTP
→ DIGITAL ID ACTIVATION
```

and an assisted route through Huduma Centres:

```text
HUDUMA CENTRE
→ ID SCAN
→ QR / APP INTERACTION
→ BIOMETRIC VERIFICATION
→ OTP
→ ACTIVATION
```

The Digital ID service also states that eCitizen users can apply and pay for government services through the platform. citeturn0search0turn0search4

This creates a critical dependency chain:

```text
PHYSICAL / POPULATION IDENTITY
        ↓
DIGITAL ID
        ↓
AUTHENTICATION
        ↓
ECITIZEN ACCOUNT
        ↓
GOVERNMENT SERVICE
```

A failure at any earlier layer can prevent access to a later service.

---

# 6. Journey inventory

## J24-001 — Obtain a mobile SIM

```text
COMMUNICATION NEED
→ SELECT PROVIDER
→ SUBSCRIBER REGISTRATION
→ IDENTITY VERIFICATION
→ SIM ACTIVATION
→ MOBILE SERVICE
```

Dependencies:

- acceptable identity credential;
- subscriber information;
- registration process;
- provider system;
- network availability.

---

## J24-002 — Replace a lost or damaged SIM

```text
SIM LOST / DAMAGED
→ REPORT / REQUEST REPLACEMENT
→ IDENTITY VERIFICATION
→ NUMBER RECOVERY
→ NEW SIM
→ SERVICE RESTORATION
```

Potential friction:

- identity mismatch;
- unavailable records;
- fraud controls;
- inability to access OTPs;
- travel/geographic constraints.

---

## J24-003 — Register or update subscriber information

```text
SUBSCRIBER
→ IDENTIFICATION
→ PROVIDER
→ RECORD UPDATE
→ CONFIRMATION
```

Connect to digital identity and data-protection journeys.

---

## J24-004 — Obtain a mobile number

```text
SUBSCRIBER
→ REGISTRATION
→ NUMBER ASSIGNMENT
→ ACTIVATION
```

The number itself is a service dependency for:

- authentication;
- mobile money;
- government services;
- business communication;
- recovery of digital accounts.

---

## J24-005 — Change mobile operator / port number

```text
EXISTING NUMBER
→ NEW PROVIDER
→ PORTING REQUEST
→ VERIFICATION
→ PORT
→ CONTINUED NUMBER USE
```

Capture failure points and dispute routes separately.

---

## J24-006 — Obtain mobile data

```text
DEVICE
→ SIM / ACCOUNT
→ DATA PLAN
→ PAYMENT
→ NETWORK
→ INTERNET ACCESS
```

---

## J24-007 — Obtain fixed internet

```text
PREMISES
→ ISP AVAILABILITY
→ SUBSCRIPTION
→ INSTALLATION
→ ROUTER / EQUIPMENT
→ ACTIVATION
→ INTERNET
```

Dependencies include physical network coverage, premises access, installation and equipment.

---

## J24-008 — Resolve poor network quality

```text
POOR SIGNAL / SPEED / COVERAGE
→ PROVIDER REPORT
→ NETWORK INVESTIGATION
→ TECHNICAL RESPONSE
→ RESTORATION / EXPLANATION
→ ESCALATION IF UNRESOLVED
```

CA's 2026 consumer complaints reporting identifies network quality among the leading ICT consumer grievances. citeturn0search9

---

## J24-009 — Report prolonged internet outage

```text
OUTAGE
→ PROVIDER
→ INCIDENT IDENTIFICATION
→ REPAIR
→ RESTORATION
→ COMPLAINT / ESCALATION
```

---

## J24-010 — Resolve disputed telecommunications bill

```text
BILL
→ SUSPECTED ERROR
→ PROVIDER COMPLAINT
→ ACCOUNT REVIEW
→ CORRECTION / DECISION
→ REGULATORY ESCALATION
```

---

## J24-011 — Resolve unexpected data depletion

```text
DATA BALANCE
→ UNEXPECTED DEPLETION
→ USAGE / ACCOUNT REVIEW
→ PROVIDER COMPLAINT
→ DECISION / ADJUSTMENT
→ ESCALATION
```

---

## J24-012 — Report unwanted communications / spam

```text
UNWANTED MESSAGE / CALL
→ RECORD EVIDENCE
→ PROVIDER / RELEVANT AUTHORITY
→ INVESTIGATION
→ BLOCKING / ENFORCEMENT
```

---

## J24-013 — Report SIM-related fraud

```text
SUSPECTED SIM FRAUD
→ SECURE ACCOUNT
→ PROVIDER
→ IDENTITY / ACCOUNT INVESTIGATION
→ POSSIBLE LAW-ENFORCEMENT ROUTE
→ REDRESS
```

---

## J24-014 — Recover compromised mobile account

```text
ACCOUNT COMPROMISED
→ SECURE NUMBER / ACCOUNT
→ IDENTITY VERIFICATION
→ PROVIDER
→ ACCOUNT RECOVERY
→ CHANGE CREDENTIALS
```

---

## J24-015 — Report mobile-service fraud

```text
FRAUD
→ PRESERVE EVIDENCE
→ PROVIDER
→ APPROPRIATE AUTHORITY
→ INVESTIGATION
→ RECOVERY / ENFORCEMENT WHERE AVAILABLE
```

---

## J24-016 — Obtain a communications device

```text
COMMUNICATION NEED
→ DEVICE SELECTION
→ PURCHASE / FINANCE
→ DEVICE ACTIVATION
→ NETWORK COMPATIBILITY
→ USE
```

---

## J24-017 — Resolve defective communications device

```text
DEVICE FAILURE
→ SELLER / MANUFACTURER / WARRANTY
→ DIAGNOSIS
→ REPAIR / REPLACEMENT / REFUND
→ EXTERNAL REDRESS IF NECESSARY
```

Connect to consumer-protection and competition journeys.

---

## J24-018 — Verify whether a communications device is approved

```text
DEVICE
→ TYPE-APPROVAL STATUS
→ AUTHORISED USE
→ PURCHASE DECISION
```

CA identifies type approval of communications equipment as part of its mandate. citeturn0search1

---

## J24-019 — Obtain an internet domain

```text
BUSINESS / ORGANISATION / INDIVIDUAL
→ DOMAIN NEED
→ REGISTRAR / DOMAIN SYSTEM
→ REGISTRATION
→ PAYMENT
→ DOMAIN CONTROL
```

Connect to electronic certification and digital business journeys.

---

## J24-020 — Obtain electronic certification / digital signature capability

```text
IDENTITY
→ CERTIFICATION SERVICE
→ VERIFICATION
→ DIGITAL CREDENTIAL
→ SIGN / AUTHENTICATE
→ TRANSACTION
```

---

## J24-021 — Access eCitizen

```text
USER
→ ACCOUNT REGISTRATION
→ LOGIN
→ IDENTITY / AUTHENTICATION
→ SERVICE SEARCH
→ SERVICE APPLICATION
```

---

## J24-022 — Create an eCitizen account

```text
IDENTITY INFORMATION
→ ACCOUNT REGISTRATION
→ PHONE / EMAIL
→ VERIFICATION
→ ACCOUNT
```

---

## J24-023 — Activate Digital ID

```text
ECITIZEN APP
→ SELF-ACTIVATION
→ FACE / BIOMETRIC VERIFICATION
→ OTP
→ DIGITAL ID
```

Alternative:

```text
HUDUMA CENTRE
→ ASSISTED ACTIVATION
→ ID SCAN
→ BIOMETRIC VERIFICATION
→ OTP
→ DIGITAL ID
```

The current Digital ID service documents both self and assisted activation routes. citeturn0search0

---

## J24-024 — Recover eCitizen account

```text
ACCOUNT ACCESS FAILURE
→ IDENTIFY USER
→ RECOVERY CHANNEL
→ OTP / AUTHENTICATION
→ ACCOUNT RESTORATION
```

---

## J24-025 — Recover digital identity access

```text
DIGITAL ID FAILURE
→ IDENTITY VERIFICATION
→ ASSISTED / TECHNICAL SUPPORT
→ RESTORATION
```

---

## J24-026 — Apply for a government service online

```text
LIFE SITUATION
→ ECITIZEN
→ AUTHENTICATION
→ SERVICE SELECTION
→ APPLICATION
→ DOCUMENTS
→ PAYMENT WHERE REQUIRED
→ SUBMISSION
→ PROCESSING
→ OUTCOME
```

This is a **cross-cutting meta-journey** connecting to virtually every government-service wave.

Current government service pages demonstrate this architecture: for example, immigration and NTSA services use eCitizen accounts for access, application and payment. citeturn0search13turn0search16

---

## J24-027 — Pay for a digital government service

```text
SERVICE
→ FEE
→ PAYMENT METHOD
→ TRANSACTION
→ RECEIPT
→ APPLICATION UPDATE
```

The eCitizen Digital ID service describes an eCitizen Wallet supporting electronic transactions and service payments. citeturn0search0

---

## J24-028 — Track an online government application

```text
APPLICATION
→ STATUS INFORMATION
→ PROCESSING
→ REQUEST FOR ACTION / DOCUMENT
→ DECISION
```

---

## J24-029 — Resolve failed government-service payment

```text
PAYMENT
→ NO CONFIRMATION / FAILED TRANSACTION
→ PAYMENT EVIDENCE
→ SERVICE PLATFORM / PAYMENT CHANNEL
→ RECONCILIATION
→ APPLICATION UPDATE / REFUND WHERE APPLICABLE
```

---

## J24-030 — Resolve eCitizen service failure

```text
SERVICE FAILURE
→ CAPTURE ERROR / EVIDENCE
→ PLATFORM SUPPORT / SERVICE AGENCY
→ TECHNICAL OR ADMINISTRATIVE REVIEW
→ RESOLUTION
```

---

## J24-031 — Resolve digital identity mismatch

```text
IDENTITY DATA
→ VERIFICATION FAILURE
→ IDENTIFY SOURCE OF MISMATCH
→ IDENTITY AUTHORITY / PLATFORM
→ CORRECTION
→ RE-VERIFICATION
```

---

## J24-032 — Correct identity information used by digital services

```text
INCORRECT DATA
→ IDENTIFY RECORD
→ RESPONSIBLE DATA / IDENTITY AUTHORITY
→ CORRECTION REQUEST
→ VERIFICATION
→ UPDATED RECORD
```

---

## J24-033 — Exercise personal-data rights

```text
PERSONAL DATA
→ IDENTIFY DATA CONTROLLER / PROCESSOR
→ DATA-SUBJECT REQUEST
→ ACCESS / CORRECTION / OTHER RIGHT
→ RESPONSE
→ ODPC REDRESS WHERE REQUIRED
```

ODPC's mandate includes complaints, investigations, enforcement and administrative action concerning violations of the Data Protection Act. citeturn0search14turn0search7

---

## J24-034 — Complain about misuse of personal data

```text
SUSPECTED MISUSE
→ PRESERVE EVIDENCE
→ DATA CONTROLLER / PROCESSOR
→ COMPLAINT
→ ODPC
→ INVESTIGATION
→ ENFORCEMENT / REMEDY
```

ODPC provides a formal data-subject complaint route and requires supporting documentation where available. citeturn0search3

---

## J24-035 — Report a personal-data breach

```text
DATA BREACH
→ IDENTIFY AFFECTED PARTY
→ CONTROLLER / PROCESSOR
→ REPORT / NOTIFICATION
→ ODPC / OTHER APPROPRIATE RESPONSE
```

---

## J24-036 — Report cybercrime / online fraud

```text
CYBER INCIDENT
→ SECURE ACCOUNT / DEVICE
→ PRESERVE EVIDENCE
→ PROVIDER
→ LAW-ENFORCEMENT / CYBERSECURITY CHANNEL
→ INVESTIGATION
```

Do not collapse cybercrime, telecom consumer complaints and data-protection complaints into one redress category.

---

## J24-037 — Complain about telecommunications service

```text
SERVICE FAILURE
→ SERVICE PROVIDER FIRST
→ COMPLAINT
→ PROVIDER RESPONSE
→ CA ESCALATION IF UNSATISFACTORY
```

CA states that consumers should first report a complaint to their service provider and may escalate unresolved complaints to CA, with evidence of the initial provider complaint. citeturn0search11

---

## J24-038 — Complain about postal/courier service

```text
POSTAL / COURIER PROBLEM
→ OPERATOR
→ COMPLAINT
→ CA ESCALATION
→ DETERMINATION / REMEDY
```

---

## J24-039 — Send a postal item

```text
ITEM
→ PACKAGING / ADDRESS
→ POSTAL OPERATOR
→ ACCEPTANCE
→ PAYMENT
→ TRACKING / DELIVERY
```

---

## J24-040 — Send a courier item

```text
ITEM
→ COURIER
→ COLLECTION / DROP-OFF
→ PAYMENT
→ TRACKING
→ DELIVERY
```

---

## J24-041 — Resolve lost postal/courier item

```text
MISSING ITEM
→ TRACKING
→ OPERATOR COMPLAINT
→ INVESTIGATION
→ COMPENSATION / RECOVERY WHERE APPLICABLE
→ REGULATORY ESCALATION
```

---

## J24-042 — Establish a digital business presence

```text
BUSINESS
→ DEVICE / CONNECTIVITY
→ DOMAIN
→ DIGITAL PAYMENT / COMMUNICATION
→ ONLINE PRESENCE
→ CUSTOMER INTERACTION
```

Connect to Wave 20.

---

## J24-043 — Obtain business internet / communications

```text
BUSINESS
→ REQUIREMENT
→ ISP / TELECOM PROVIDER
→ CONTRACT
→ INSTALLATION / ACTIVATION
→ USE
```

---

## J24-044 — Resolve business connectivity failure

```text
BUSINESS OUTAGE
→ PROVIDER
→ INCIDENT RESPONSE
→ RESTORATION
→ SERVICE-CREDIT / CONTRACTUAL / REGULATORY ISSUE
```

---

## J24-045 — Access a digital public service without reliable internet

```text
SERVICE NEED
→ DIGITAL REQUIREMENT
→ CONNECTIVITY BARRIER
→ ASSISTED CHANNEL
→ HUDUMA / SERVICE CENTRE / OTHER ACCESS POINT
→ SERVICE COMPLETION
```

This is critical because **digitalisation does not automatically equal access**.

---

## J24-046 — Access digital services using assisted support

```text
USER
→ ASSISTED CHANNEL
→ IDENTITY VERIFICATION
→ APPLICATION
→ PAYMENT
→ COMPLETION
```

---

## J24-047 — Resolve accessibility barrier in a digital service

```text
USER
→ ACCESSIBILITY FAILURE
→ PROVIDER / GOVERNMENT SERVICE
→ SUPPORT / ALTERNATIVE CHANNEL
→ CORRECTION / ACCOMMODATION
```

Research should examine disability, language, literacy, device, connectivity and digital-skills barriers separately.

---

## J24-048 — Obtain emergency communications access

```text
EMERGENCY
→ AVAILABLE COMMUNICATION CHANNEL
→ NETWORK / DEVICE
→ EMERGENCY SERVICE
→ RESPONSE
```

Connect to health, policing, disaster and transport waves.

---

# 7. Digital public-service meta-journey

This is one of the most important structures in Wave 24.

```text
LIFE SITUATION
      ↓
NEED
      ↓
GOVERNMENT SERVICE
      ↓
IDENTITY
      ↓
DIGITAL ID / ACCOUNT
      ↓
AUTHENTICATION
      ↓
SERVICE DISCOVERY
      ↓
APPLICATION
      ↓
DOCUMENTS / DATA
      ↓
PAYMENT
      ↓
SUBMISSION
      ↓
PROCESSING
      ↓
STATUS
      ↓
DECISION / DOCUMENT / BENEFIT
      ↓
APPEAL / COMPLAINT / REDRESS
```

This meta-journey should be linked to every relevant government-service journey rather than duplicated as a separate service catalogue.

---

# 8. Identity dependency graph

```text
PERSON
 ↓
CIVIL / POPULATION RECORD
 ↓
IDENTITY DOCUMENT
 ↓
DIGITAL ID
 ↓
AUTHENTICATION
 ↓
DIGITAL ACCOUNT
 ↓
SERVICE
```

Possible failure points:

```text
NO RECORD
↓
IDENTITY ERROR
↓
DOCUMENT UNAVAILABLE
↓
BIOMETRIC MISMATCH
↓
PHONE / EMAIL UNAVAILABLE
↓
OTP FAILURE
↓
ACCOUNT LOCKOUT
↓
SERVICE INACCESSIBILITY
```

Identity failures can therefore propagate into otherwise unrelated services.

---

# 9. Connectivity dependency graph

```text
DEVICE
 ↓
SIM / ACCOUNT
 ↓
NETWORK COVERAGE
 ↓
DATA / VOICE SERVICE
 ↓
INTERNET
 ↓
AUTHENTICATION
 ↓
DIGITAL SERVICE
```

A service may be legally available while practically inaccessible because one of these dependencies fails.

---

# 10. Data-protection architecture

Keep separate:

```text
DATA COLLECTION
≠ DATA PROCESSING
≠ DATA SHARING
≠ DATA ACCESS
≠ DATA CORRECTION
≠ DATA RETENTION
≠ DATA BREACH
≠ DATA MISUSE
≠ IDENTITY FRAUD
```

Potential actors:

- data subject;
- data controller;
- data processor;
- government agency;
- telecom provider;
- financial/digital-service provider;
- digital platform;
- ODPC;
- courts / other competent authorities.

ODPC provides a complaint route for data subjects and an investigation/enforcement function. citeturn0search3turn0search14

---

# 11. Communications consumer-redress architecture

Current CA guidance establishes a provider-first model:

```text
CONSUMER
 ↓
SERVICE PROVIDER
 ↓
INTERNAL COMPLAINT
 ↓
CA
 ↓
REGULATORY DETERMINATION / OTHER REMEDY
```

CA explicitly states that consumers should first complain to the provider and retain evidence of that complaint before escalating unresolved matters to the Authority. citeturn0search11

The current regulatory system also includes consumer-protection and dispute-resolution regulations. citeturn0search8

Recent CA reporting shows that consumer complaints are a material operational component of the sector: for April–June 2026, CA reported 670 escalated complaints, with telecommunications the largest category and network quality and fraud among leading grievances. citeturn0search9

---

# 12. Redress separation

Do not collapse these into one generic “digital complaint”:

| Problem | Primary relationship | Potential escalation |
|---|---|---|
| Network quality | Telecom/ISP | CA |
| Billing | Provider | CA |
| SIM/subscriber issue | Provider | CA / other authority |
| Postal/courier failure | Operator | CA |
| Personal-data misuse | Controller/processor | ODPC |
| Data breach | Controller/processor | ODPC / other authority |
| Cybercrime | Provider / victim | Law enforcement / cyber channels |
| Identity record error | Identity authority | Relevant identity authority |
| eCitizen technical failure | Platform/service agency | Platform / responsible agency |
| Government-service decision | Responsible agency | Statutory appeal / redress |
| Payment failure | Payment/service channel | Relevant provider / redress |
| Device defect | Seller/manufacturer | Consumer-protection route |
| Domain dispute | Registrar/domain system | Relevant dispute mechanism |

The exact jurisdiction must be established for each case rather than inferred.

---

# 13. Friction hypotheses

These remain hypotheses pending targeted evidence:

- **FR-024-01 Identity dependency:** digital services can fail because identity records are unavailable, inconsistent or not successfully matched.
- **FR-024-02 OTP dependency:** loss of phone/email access can prevent account recovery or authentication.
- **FR-024-03 Connectivity exclusion:** digital-only services may exclude users without reliable internet.
- **FR-024-04 Device exclusion:** service access may depend on smartphones or compatible devices.
- **FR-024-05 Digital-literacy barrier:** users may need assistance to navigate digital services.
- **FR-024-06 Assisted-channel fragmentation:** users may not know where to obtain assisted digital access.
- **FR-024-07 Platform fragmentation:** a single life situation may require several digital platforms.
- **FR-024-08 Payment dependency:** application completion can depend on successful electronic payment.
- **FR-024-09 Data-quality propagation:** one incorrect identity record can affect many services.
- **FR-024-10 Privacy asymmetry:** users may not understand which organisation controls or processes their data.
- **FR-024-11 Redress fragmentation:** telecom, data-protection, cybercrime and government-service complaints may follow different routes.
- **FR-024-12 Provider-first burden:** consumers may need evidence of an initial provider complaint before regulatory escalation.
- **FR-024-13 Rural coverage:** physical network coverage can determine digital service access.
- **FR-024-14 Accessibility:** disability, language and interface barriers can affect access independently of connectivity.
- **FR-024-15 Fraud vulnerability:** compromised SIMs, accounts or credentials can disrupt multiple services.
- **FR-024-16 Digital dependency:** failure of one digital infrastructure layer can cascade into unrelated life situations.
- **FR-024-17 Postal dependence:** people without reliable digital access may remain dependent on physical delivery.
- **FR-024-18 Commercial dependency:** businesses may experience communications failures as direct operational losses.
- **FR-024-19 Information asymmetry:** users may not know whether a failure belongs to the provider, platform, regulator or identity authority.
- **FR-024-20 Channel switching cost:** moving between online, phone, physical and assisted channels can itself create friction.

---

# 14. Geography model

Capture:

- county;
- urban/peri-urban/rural;
- mobile coverage;
- broadband availability;
- fixed-network availability;
- public Wi-Fi or community connectivity where relevant;
- device availability;
- electricity availability;
- Huduma/assisted-service access;
- postal/courier availability;
- language;
- accessibility;
- digital-literacy environment;
- distance to physical support;
- network reliability.

Geography should be treated as a determinant of the actual journey, not merely as metadata.

---

# 15. Evidence hierarchy

## Tier 1 — Legal authority

Prioritise:

- Constitution;
- Kenya Information and Communications Act;
- applicable telecommunications regulations;
- subscriber-registration regulations;
- consumer-protection regulations;
- dispute-resolution regulations;
- electronic-certification/domain regulations;
- Data Protection Act;
- relevant digital-government and identity legal instruments;
- postal/courier regulations;
- applicable cybercrime law.

## Tier 2 — Official operating procedures

Prioritise:

- CA;
- telecom operators;
- ISPs;
- eCitizen;
- Digital ID;
- identity authorities;
- ODPC;
- postal/courier operators;
- government service agencies;
- Huduma/assisted-service channels.

## Tier 3 — Regulatory evidence

Use:

- CA consumer complaint reports;
- CA determinations;
- quality-of-service reports;
- enforcement decisions;
- ODPC determinations;
- government digital-service performance evidence;
- court decisions.

## Tier 4 — User experience

Research:

- urban and rural users;
- people with disabilities;
- older users;
- low-digital-literacy users;
- people without smartphones;
- users with unstable connectivity;
- small businesses;
- informal businesses;
- migrants/residents where legally relevant;
- users navigating government services;
- users experiencing fraud or data misuse.

---

# 16. Cross-wave dependencies

| Wave 24 domain | Connected waves | Relationship |
|---|---|---|
| Digital identity | All government-service waves | Authentication dependency |
| Connectivity | All waves | Enables digital navigation |
| Digital government | All public-service waves | Common service channel |
| Payments | Finance/business/service waves | Transaction dependency |
| Telecoms | Transport, health, education, business | Communication dependency |
| Cybersecurity | Justice, policing, finance, identity | Fraud and enforcement |
| Data protection | All digital services | Cross-cutting rights |
| Postal/courier | Business, commerce, identity | Physical delivery |
| Electricity | Wave 23 | Connectivity infrastructure dependency |
| Accessibility | All waves | Inclusive access |
| Geography | All waves | Network and assisted-channel variation |

---

# 17. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

Wave 24 confirms several architectural requirements:

1. **Digital access is a channel, not a service category.**
2. **Identity is a dependency layer across journeys.**
3. **Connectivity is a dependency across digital journeys.**
4. **eCitizen is a cross-cutting service-delivery channel rather than a flat list of government services.**
5. **Digital ID must be separated from the underlying identity authority and from individual government services.**
6. **Data protection is a rights/redress layer, not merely an institutional record.**
7. **Telecom consumer complaints and data-protection complaints are distinct.**
8. **Cybercrime and consumer-service failure are distinct even when they involve the same device or provider.**
9. **Assisted digital access is a legitimate journey channel and should not be treated as an exception.**
10. **Postal/courier services remain relevant where digital access is unavailable or where physical delivery is required.**
11. **Digital failures can cascade into multiple unrelated life situations.**
12. **A digitally available service is not necessarily practically accessible.**
13. **Provider-first redress requirements create a distinct dependency in telecom complaints.**
14. **Identity, authentication, payment and connectivity should be represented as dependencies rather than duplicated as separate services in every journey.**
15. **The project should distinguish platform failure from substantive government-service decisions.**

---

# 18. Research gaps

1. Current end-to-end SIM registration and replacement journeys.
2. Current subscriber-data correction procedures.
3. Number portability experience.
4. Network-quality complaint journey.
5. Mobile-data billing/depletion disputes.
6. Telecom fraud and SIM-related fraud redress.
7. Fixed broadband installation and repair.
8. Device type-approval user journey.
9. Domain-registration and dispute pathways.
10. Electronic-certification access.
11. eCitizen account creation and recovery.
12. Digital ID activation and recovery.
13. Identity mismatch across government databases.
14. eCitizen payment failure and reconciliation.
15. Government-service application failure.
16. Government-service status and escalation.
17. Assisted digital-service access.
18. Digital accessibility for persons with disabilities.
19. Language barriers.
20. Rural connectivity and digital-service access.
21. Data-subject rights in practice.
22. Data-correction requests.
23. Data-breach response.
24. ODPC complaint journey and outcomes.
25. Cybercrime reporting and recovery.
26. Postal/courier complaint journeys.
27. Digital-business connectivity.
28. Cross-platform authentication dependencies.
29. User experience of digital redress.
30. Actual differences between formal digital-service availability and practical access.

---

# 19. Cross-wave relationship register

The most important relationships to carry into the master ecosystem graph are:

```text
W24 CONNECTIVITY
      ↓
W24 DIGITAL IDENTITY
      ↓
W24 AUTHENTICATION
      ↓
ALL GOVERNMENT SERVICES
```

```text
W23 ELECTRICITY
      ↓
DEVICE / NETWORK
      ↓
W24 CONNECTIVITY
      ↓
ALL DIGITAL JOURNEYS
```

```text
W24 IDENTITY
      ↓
W24 DIGITAL SERVICES
      ↓
W24 DATA PROTECTION
      ↓
W24 REDRESS
```

```text
W24 TELECOM
      ↓
W22 TRANSPORT
W20 BUSINESS
W18 HEALTH
W15 EDUCATION
W12 JUSTICE
ALL OTHER WAVES
```

---

# 20. Next dependency

## Wave 25 — Financial Services, Banking, Mobile Money, Credit, Insurance, Payments, Consumer Finance & Financial Redress

Core journey:

```text
FINANCIAL NEED
→ IDENTITY / KYC
→ ACCOUNT / WALLET
→ FUNDING
→ TRANSACTION
→ CREDIT / SAVING / INSURANCE
→ FAILURE / FRAUD / DISPUTE
→ PROVIDER COMPLAINT
→ REGULATOR / OMBUD / COURT / OTHER REDRESS
```

Key cross-wave dependencies:

- Digital identity;
- mobile connectivity;
- eCitizen/payment systems;
- business;
- employment/income;
- housing;
- education;
- health;
- agriculture;
- transport;
- insurance;
- fraud and justice.

**Programme status: CONTINUING — no user input required.**
