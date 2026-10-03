# Kenya Service Ecosystem Research — Wave 11
## Transport, Mobility, Travel, Roads, Vehicles & Public Transit

**Date:** 2026-08-30  
**Status:** Working research package  
**Architecture:** FROZEN — Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution:** Continuous autonomous research

## 1. Research objective

Map how people in Kenya navigate mobility and transport to achieve outcomes such as reaching work, school, health facilities, government offices, markets, family, or other destinations.

The object is the **person's journey through a mobility situation**, not a catalogue of roads, vehicles, operators or agencies.

Core unit:

> Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence

```text
LIFE SITUATION
 ↓
DESTINATION / OUTCOME
 ↓
MOBILITY NEED
 ↓
MODE / ROUTE DECISION
 ↓
ACCESS / BOOK / PAY
 ↓
TRAVEL
 ↓
ARRIVAL
 ↓
INCIDENT / FAILURE IF ANY
 ↓
CLAIM / COMPLAINT / REDRESS
```

Transport is a cross-cutting enabling layer:

```text
HOME → TRANSPORT → WORK / SCHOOL / HEALTH / MARKETS / GOVERNMENT / FAMILY
```

## 2. Institutional architecture

Keep distinct:

```text
POLICY / REGULATION
≠
ROAD / INFRASTRUCTURE MANAGEMENT
≠
PUBLIC TRANSIT OPERATIONS
≠
VEHICLE REGISTRATION
≠
DRIVER LICENSING
≠
ENFORCEMENT
≠
INSURANCE
≠
ACCIDENT / CLAIM REDRESS
```

Potential actors include national transport and road institutions, county governments, traffic enforcement, vehicle/driver administration, public and private operators, insurers, courts, emergency/health services and border/immigration authorities.

Specific mandates must be established from current primary sources before being treated as authoritative.

## 3. Journey T01 — Need to travel

```text
LIFE SITUATION
 ↓
DESTINATION
 ↓
TIME / COST / ACCESSIBILITY CONSTRAINTS
 ↓
MOBILITY NEED
```

Examples include commuting, school attendance, health visits, government access, family visits, business travel, freight and cross-border movement.

## 4. Journey T02 — Plan a trip

```text
DESTINATION
 ↓
ROUTE / MODE OPTIONS
 ↓
COMPARE TIME / COST / RELIABILITY / SAFETY
 ↓
SELECT JOURNEY
```

Channels may include physical information, phone, web, apps, operators and local knowledge.

## 5. Journey T03 — Choose transport mode

```text
MOBILITY NEED
 ↓
WALK / CYCLE / PUBLIC TRANSPORT / TAXI / PRIVATE VEHICLE / OTHER
 ↓
MODE SELECTION
```

Decision factors can include income, distance, disability/accessibility, time, safety, availability, weather, cargo and destination.

## 6. Journey T04 — Access public transport

```text
TRIP
 ↓
IDENTIFY STOP / TERMINAL / STATION
 ↓
REACH ACCESS POINT
 ↓
WAIT / QUEUE
 ↓
BOARD
```

Capture access distance, reliability, crowding, accessibility, information and safety as potential friction points requiring evidence.

## 7. Journey T05 — Pay for public transport

```text
TRIP
 ↓
FARE / PAYMENT REQUIREMENT
 ↓
CASH / DIGITAL / CARD / OTHER
 ↓
PAYMENT
 ↓
BOARD / CONTINUE
```

This links to the financial ecosystem.

## 8. Journey T06 — Use booked/app-based transport

```text
TRAVEL NEED
 ↓
APP / PHONE / BOOKING
 ↓
SELECT RIDE
 ↓
PRICE / ETA
 ↓
BOOK
 ↓
DRIVER / VEHICLE MATCH
 ↓
TRAVEL
 ↓
PAY
```

Distinguish platform, driver, vehicle owner and regulator roles.

## 9. Journey T07 — Own a vehicle

```text
DECISION TO OWN
 ↓
PURCHASE / TRANSFER
 ↓
OWNERSHIP RECORD
 ↓
REGISTRATION
 ↓
INSURANCE
 ↓
ROAD-USE REQUIREMENTS
 ↓
MAINTENANCE
```

Vehicle ownership is multi-institutional.

## 10. Journey T08 — Register / transfer vehicle

```text
VEHICLE ACQUIRED
 ↓
OWNERSHIP / DOCUMENTATION
 ↓
REGISTRATION
 ↓
OFFICIAL RECORD
 ↓
REGISTRATION DOCUMENT / PLATE WHERE APPLICABLE
```

Potential dependencies include identity, ownership evidence and import/customs history where relevant.

## 11. Journey T09 — Obtain driver licence

```text
DECISION TO DRIVE
 ↓
TRAINING
 ↓
TEST / ASSESSMENT
 ↓
LICENSING
 ↓
LICENCE RECORD
 ↓
RENEWAL / UPDATE
```

Keep driver licensing separate from vehicle registration.

## 12. Journey T10 — Learn / qualify to drive

```text
LEARNER
 ↓
DRIVING SCHOOL / INSTRUCTOR
 ↓
TRAINING
 ↓
TEST
 ↓
LICENCE
```

Distinguish legal requirements from the practical route people take.

## 13. Journey T11 — Obtain vehicle insurance

```text
VEHICLE
 ↓
INSURANCE NEED
 ↓
INSURER / PRODUCT
 ↓
UNDERWRITING / DOCUMENTATION
 ↓
POLICY
 ↓
PREMIUM / RENEWAL
```

Insurance is a separate financial-service interaction.

## 14. Journey T12 — Maintain roadworthiness

```text
VEHICLE
 ↓
MAINTENANCE
 ↓
INSPECTION / TESTING WHERE REQUIRED
 ↓
REPAIR / COMPLIANCE
 ↓
ROAD USE
```

Distinguish voluntary maintenance from mandatory inspection.

## 15. Journey T13 — Use roads

```text
DRIVER / PEDESTRIAN / CYCLIST
 ↓
ROAD
 ↓
TRAFFIC RULES
 ↓
MOVEMENT
 ↓
DESTINATION
```

Road condition becomes journey friction where it materially affects the user's outcome.

## 16. Journey T14 — Traffic stop / enforcement

```text
ROAD USE
 ↓
TRAFFIC ENCOUNTER
 ↓
IDENTIFICATION / DOCUMENT CHECK
 ↓
OBSERVATION / ALLEGED OFFENCE
 ↓
WARNING / PENALTY / CHARGE / OTHER ACTION
 ↓
PAY / CHALLENGE / COURT WHERE APPLICABLE
```

The exact pathway must be established from current law and procedures.

## 17. Journey T15 — Receive traffic penalty

```text
ALLEGED OFFENCE
 ↓
NOTICE / PENALTY
 ↓
PAYMENT OR CHALLENGE
 ↓
RESOLUTION
```

Do not assume every traffic penalty has the same remedy.

## 18. Journey T16 — Vehicle accident

```text
ACCIDENT
 ↓
IMMEDIATE SAFETY
 ↓
EMERGENCY / MEDICAL RESPONSE
 ↓
POLICE / INCIDENT REPORT WHERE REQUIRED
 ↓
INSURANCE / THIRD-PARTY PROCESS
 ↓
REPAIR / COMPENSATION / DISPUTE
```

Cross-domain:

```text
TRANSPORT → HEALTH → POLICING → INSURANCE → FINANCE → LEGAL REDRESS
```

## 19. Journey T17 — Make motor-insurance claim

```text
ACCIDENT / LOSS
 ↓
NOTIFY INSURER
 ↓
DOCUMENTATION / ASSESSMENT
 ↓
CLAIM DECISION
 ↓
REPAIR / PAYMENT / REJECTION
 ↓
COMPLAINT / DISPUTE WHERE AVAILABLE
```

Actual procedures require evidence from current insurer/regulatory sources.

## 20. Journey T18 — Passenger experiences transport harm

```text
TRAVEL
 ↓
ACCIDENT / HARASSMENT / THEFT / OVERCHARGE / OTHER HARM
 ↓
REPORT / COMPLAINT
 ↓
OPERATOR RESPONSE
 ↓
REGULATORY / POLICE / LEGAL ROUTE WHERE APPLICABLE
 ↓
REDRESS
```

Different harms may require different authorities and remedies.

## 21. Journey T19 — Accessibility barrier

```text
MOBILITY NEED
 ↓
TRANSPORT ACCESS POINT
 ↓
PHYSICAL / INFORMATION / COMMUNICATION BARRIER
 ↓
DELAY / EXCLUSION / ALTERNATIVE ROUTE
 ↓
COMPLAINT / ACCOMMODATION / REDRESS WHERE AVAILABLE
```

Analyse disability, age, pregnancy/caregiving and temporary mobility limitations.

## 22. Journey T20 — Move goods

```text
GOODS
 ↓
ORIGIN
 ↓
TRANSPORT PROVIDER / VEHICLE
 ↓
ROUTE
 ↓
CHECKPOINTS / CUSTOMS WHERE RELEVANT
 ↓
DESTINATION
 ↓
DELIVERY
```

Connect to Business and Trade journeys.

## 23. Journey T21 — Cross-county travel

```text
ORIGIN COUNTY
 ↓
TRANSPORT SERVICE
 ↓
ROAD / TERMINAL / ROUTE
 ↓
DESTINATION COUNTY
```

Capture differences in infrastructure and access without assuming different legal systems.

## 24. Journey T22 — International road travel

```text
TRAVEL NEED
 ↓
PASSPORT / TRAVEL DOCUMENT
 ↓
TRANSPORT
 ↓
BORDER
 ↓
IMMIGRATION / CUSTOMS / OTHER CHECKS
 ↓
ENTRY
 ↓
DESTINATION
```

Connect to Identity/Immigration.

## 25. Journey T23 — Air travel

```text
TRAVEL NEED
 ↓
BOOKING
 ↓
IDENTITY / TRAVEL DOCUMENT
 ↓
AIRPORT ACCESS
 ↓
CHECK-IN
 ↓
SECURITY
 ↓
BOARDING
 ↓
FLIGHT
 ↓
ARRIVAL / BORDER PROCESS WHERE APPLICABLE
```

Separate airline, airport, security, immigration and customs roles.

## 26. Journey T24 — Rail travel

```text
TRAVEL NEED
 ↓
ROUTE / SERVICE
 ↓
BOOKING / PAYMENT
 ↓
STATION
 ↓
SECURITY / BOARDING
 ↓
TRAVEL
 ↓
ARRIVAL
```

Separate operator and infrastructure roles.

## 27. Journey T25 — Transport service disruption

```text
PLANNED JOURNEY
 ↓
CANCELLATION / DELAY / BREAKDOWN / ROAD CLOSURE
 ↓
ALTERNATIVE
 ↓
ADDITIONAL COST / DELAY
 ↓
COMPLAINT / REFUND / REDRESS WHERE AVAILABLE
```

Downstream effects may include missed work, school, health appointments or financial loss.

## 28. Journey T26 — Lost / stolen travel or vehicle documents

```text
DOCUMENT LOST
 ↓
REPORT / DECLARATION WHERE REQUIRED
 ↓
IDENTITY / OWNERSHIP VERIFICATION
 ↓
REPLACEMENT
 ↓
RESTORED MOBILITY
```

The exact route depends on the document type.

## 29. Journey T27 — Vehicle ownership dispute

```text
OWNERSHIP CLAIM
 ↓
DOCUMENT / RECORD REVIEW
 ↓
ADMINISTRATIVE PROCESS
 ↓
DISPUTE
 ↓
LEGAL / COURT PROCESS WHERE REQUIRED
```

An administrative record does not necessarily resolve every underlying private dispute.

## 30. Journey T28 — Dispose of / transfer vehicle

```text
DECISION TO SELL / TRANSFER / SCRAP
 ↓
TRANSACTION
 ↓
OWNERSHIP RECORD UPDATE
 ↓
INSURANCE / TAX / OTHER CONSEQUENCES
 ↓
NEW STATUS
```

## 31. Journey T29 — Transport operator enters market

```text
BUSINESS / LIVELIHOOD
 ↓
CHOOSE OPERATING MODEL
 ↓
VEHICLE / DRIVER
 ↓
LICENSING / AUTHORISATION
 ↓
INSURANCE / SAFETY
 ↓
OPERATE
 ↓
INSPECTION / COMPLIANCE
```

Connect to Wave 10.

## 32. Journey T30 — Transport worker livelihood

```text
PERSON SEEKS INCOME
 ↓
DRIVER / CONDUCTOR / RIDER / OTHER ROLE
 ↓
QUALIFICATION / VEHICLE / PLATFORM / OPERATOR
 ↓
WORK
 ↓
PAYMENT
 ↓
EMPLOYMENT / SELF-EMPLOYMENT / SOCIAL-PROTECTION CONSEQUENCES
```

Worker status must be established rather than assumed.

## 33. Friction hypotheses

These remain hypotheses pending evidence:

- **FR-011-01 Cost barrier:** transport cost can limit access to work, education, health and government.
- **FR-011-02 Reliability barrier:** delays and cancellations can cause downstream life-event failures.
- **FR-011-03 Accessibility barrier:** physical or information barriers can exclude users.
- **FR-011-04 Information asymmetry:** passengers may not know routes, fares, responsibilities or complaint channels.
- **FR-011-05 Documentation burden:** vehicle/driver journeys depend on multiple records.
- **FR-011-06 Institutional fragmentation:** registration, licensing, insurance, enforcement and redress involve different actors.
- **FR-011-07 Payment dependency:** digital transport payment depends on financial access and network availability.
- **FR-011-08 Safety risk:** transport harm can trigger health, police, insurance and legal journeys.
- **FR-011-09 Geographic inequality:** rural and remote areas may have different route availability and infrastructure.
- **FR-011-10 Informality:** informal transport operations may create different compliance and redress pathways.

## 34. Redress architecture

```text
OPERATOR COMPLAINT
→ OPERATOR / CONTRACTUAL PROCESS

REGULATORY BREACH
→ RELEVANT REGULATORY CHANNEL

TRAFFIC OFFENCE
→ LEGALLY PROVIDED CHALLENGE / COURT ROUTE

ACCIDENT / INJURY
→ INSURANCE / COMPENSATION / LEGAL ROUTE

CRIMINAL HARM
→ POLICE / CRIMINAL JUSTICE

CONSUMER / PAYMENT DISPUTE
→ RELEVANT CONSUMER / FINANCIAL / CONTRACTUAL ROUTE
```

Do not create one generic transport complaints service.

## 35. Geography

Capture:

- origin and destination;
- county;
- urban/rural context;
- road network;
- public-transport availability;
- terminal/station access;
- border location;
- accessibility;
- travel time;
- service frequency;
- network coverage;
- seasonal/weather disruption.

Geography is part of the journey, not merely a map layer.

## 36. Cross-domain dependency map

### Work
`HOME → TRANSPORT → WORK`

### Education
`HOME → TRANSPORT → SCHOOL / COLLEGE`

### Health
`HOME → TRANSPORT → HEALTH FACILITY`

Emergency:
`ACCIDENT → EMERGENCY TRANSPORT → HEALTH SERVICE`

### Identity / Immigration
`TRAVEL DOCUMENT → TRANSPORT → BORDER / AIRPORT → IMMIGRATION`

### Finance / Insurance
`VEHICLE → INSURANCE / FINANCE → ROAD USE`

### Business
`GOODS → TRANSPORT → MARKET / CUSTOMER`

### Policing / Justice
`TRAFFIC / ACCIDENT / CRIME → POLICE → LEGAL / COURT / REDRESS`

## 37. Evidence hierarchy

### Primary authority
- transport and road legislation;
- driver licensing requirements;
- vehicle registration requirements;
- traffic law;
- public-transport regulatory instruments;
- insurance law;
- aviation/rail/border requirements where relevant;
- county legislation;
- official operator/regulator procedures.

### Institutional practice evidence
- licensing instructions;
- registration workflows;
- fare/payment information;
- operator terms;
- inspection procedures;
- enforcement notices;
- accident/claims procedures;
- passenger complaint channels.

### Experience evidence still required
- commuters;
- public-transport passengers;
- pedestrians;
- cyclists;
- drivers;
- motorcycle/taxi operators;
- people with disabilities;
- rural residents;
- cross-border travellers;
- freight operators;
- accident victims;
- transport workers.

## 38. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

Confirmed implications:

1. Transport is a cross-cutting enabling ecosystem.
2. Mobility needs should be anchored in destination/outcome.
3. Public and private transport can share user steps while involving different actors.
4. Vehicle ownership, registration, driver licensing and insurance are distinct journeys.
5. Transport failures create downstream consequences.
6. Accident journeys connect health, policing, insurance and legal redress.
7. Accessibility is journey-wide.
8. Geography is structurally embedded in transport.
9. Enforcement and operator complaints require separate redress pathways.
10. International travel connects mobility to identity, immigration and customs.

## 39. Master journey inventory

| ID | Life situation / outcome | Journey |
|---|---|---|
| J-T001 | Person needs to travel | Mobility need |
| J-T002 | Person plans trip | Trip planning |
| J-T003 | Person chooses mode | Mode selection |
| J-T004 | Passenger accesses public transport | Public-transit access |
| J-T005 | Passenger pays fare | Transport payment |
| J-T006 | Passenger books app-based transport | Booked/private transport |
| J-T007 | Person owns vehicle | Vehicle ownership |
| J-T008 | Person registers/transfers vehicle | Vehicle registration |
| J-T009 | Person obtains driver licence | Driver licensing |
| J-T010 | Person learns to drive | Driver training |
| J-T011 | Vehicle is insured | Motor insurance |
| J-T012 | Vehicle maintains roadworthiness | Roadworthiness |
| J-T013 | Person uses road network | Road use |
| J-T014 | Driver encounters traffic enforcement | Traffic stop |
| J-T015 | Driver receives penalty | Traffic penalty |
| J-T016 | Person is involved in accident | Accident |
| J-T017 | Person makes insurance claim | Motor claim |
| J-T018 | Passenger experiences harm | Passenger harm |
| J-T019 | Person encounters accessibility barrier | Accessible mobility |
| J-T020 | Business moves goods | Freight |
| J-T021 | Person travels across county | Inter-county travel |
| J-T022 | Person crosses international land border | Road border travel |
| J-T023 | Person travels by air | Air travel |
| J-T024 | Person travels by rail | Rail travel |
| J-T025 | Planned transport is disrupted | Disruption |
| J-T026 | Travel/vehicle document is lost | Document replacement |
| J-T027 | Vehicle ownership is disputed | Ownership dispute |
| J-T028 | Person transfers/disposes vehicle | Vehicle exit |
| J-T029 | Transport operator enters market | Operator setup |
| J-T030 | Person earns income through transport | Transport livelihood |

## 40. Research gaps

1. Current national transport institutional mandates.
2. Current driver licensing workflow and requirements.
3. Vehicle registration and transfer workflow.
4. Roadworthiness and inspection requirements.
5. Public-transport regulatory architecture.
6. County-level transport responsibilities.
7. Traffic enforcement and penalty pathways.
8. Accident reporting and compensation pathways.
9. Motor-insurance claims and complaints architecture.
10. Accessibility standards and actual user experience.
11. Public-transport payment models and digital dependencies.
12. Air, rail and cross-border travel journeys.
13. Rural/urban mobility variation.
14. Transport-worker employment and informality.
15. Passenger and operator redress pathways.

These remain **research gaps**, not assumptions.

---

# Next Task

## Wave 12 — Justice, Policing, Courts, Legal Aid, Disputes & Redress

```text
PROBLEM / HARM / DISPUTE
→ INFORMATION / ADVICE
→ REPORT / CLAIM
→ INVESTIGATION / PROCESS
→ HEARING / DECISION
→ REMEDY
→ ENFORCEMENT
→ APPEAL / REVIEW
```

This will integrate redress across the service ecosystem rather than treating justice as an isolated institutional catalogue.

**Programme status: CONTINUING — no user input required.**
