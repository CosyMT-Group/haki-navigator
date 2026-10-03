# Kenya Service Ecosystem Research — Wave 30
## Transport, Mobility, Roads, Public Transport, Driving, Vehicle Ownership, Licensing, Road Safety, Logistics & Mobility Redress

**Status:** Working research package  
**Architecture:** **FROZEN** — Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution:** Continuous autonomous research  
**Wave dependency:** Follows Wave 29 — Energy, Electricity, Cooking Energy, Fuel Access, Utility Connections, Reliability, Payments & Energy Redress

---

## 1. Research objective

Wave 30 maps how people in Kenya move themselves, dependants and goods from one place to another, and how transport systems enable or obstruct access to other life outcomes.

The wave covers:

- walking and cycling;
- motorcycles and boda boda;
- matatus and buses;
- taxis and app-based transport;
- rail;
- private vehicles;
- commercial vehicles;
- freight and logistics;
- road access;
- vehicle registration;
- driving licences;
- driving tests;
- inspection;
- public-service transport regulation;
- road safety;
- traffic enforcement;
- parking and road access;
- axle-load control;
- road works and road disruptions;
- accidents and compensation;
- disability and accessibility;
- public transport complaints;
- transport-related redress;
- electric mobility.

Transport is treated as a **cross-cutting service-navigation system**.

The central question is not merely:

> “What transport services exist?”

It is:

> “When a person needs to reach a destination or move goods, what journey do they undertake, what choices and dependencies shape that journey, what can fail, who controls each part, and what redress exists?”

The analytical chain remains:

> **Life Situation → Need / Outcome → Journey → Journey Step → Service Interaction → Institution / Role → Legal Authority → Channel → Dependency → Friction → Redress → Evidence**

---

# 2. Core mobility architecture

```text
LIFE SITUATION
      ↓
DESTINATION / OUTCOME
      ↓
MOBILITY NEED
      ↓
MODE / ROUTE
      ↓
ACCESS
      ↓
FARE / COST / VEHICLE
      ↓
JOURNEY
      ↓
SAFETY / RELIABILITY
      ↓
ARRIVAL
      ↓
FAILURE / INCIDENT / DISPUTE
      ↓
COMPLAINT / CLAIM / REDRESS
```

For vehicle ownership:

```text
NEED
→ VEHICLE
→ PURCHASE / TRANSFER
→ REGISTRATION
→ INSURANCE
→ INSPECTION
→ LICENSING
→ USE
→ MAINTENANCE
→ INCIDENT
→ REDRESS
```

For driving:

```text
LEARN
→ TRAIN
→ TEST
→ LICENCE
→ DRIVE
→ RENEW / REPLACE
→ ENFORCEMENT / PENALTY
→ APPEAL / REDRESS
```

For public transport:

```text
DESTINATION
→ ROUTE
→ STOP / STAGE
→ VEHICLE
→ FARE
→ JOURNEY
→ ARRIVAL
```

---

# 3. Institutional architecture

Kenya's transport ecosystem is institutionally divided between policy, road infrastructure, road transport safety, public transport, rail, ports and other transport modes.

The State Department for Transport identifies functions including transport policy, registration and insurance of motor vehicles, motor-vehicle inspection, national transport safety, road-safety management and urban public transport oversight. It identifies NTSA, Kenya Railways, NaMATA, KPA and other agencies within the transport architecture. citeturn0search0turn0search1

The Ministry's roads side separately identifies KeNHA, KURA, KeRRA and the Kenya Roads Board among the road-sector agencies. citeturn0search5

---

# 4. Roads as a service dependency

Roads should not be treated merely as infrastructure.

For the user:

```text
ROAD
→ ACCESS
→ MOBILITY
→ SERVICE ACCESS
→ LIVELIHOOD
```

A road can therefore be:

- a journey channel;
- a geographic dependency;
- an economic dependency;
- a safety environment;
- a public asset;
- a source of delay;
- a source of access exclusion.

---

## 4.1 Kenya National Highways Authority — KeNHA

KeNHA's mandate covers management, development, rehabilitation and maintenance of national trunk roads. Its current description covers Classes S, A and B. citeturn0search6turn0search9

Relevant user-facing relationships include:

- road access;
- road condition;
- roadworks;
- roadside facilities;
- access to roadside developments;
- road safety;
- national-corridor movement;
- complaints.

---

## 4.2 Kenya Urban Roads Authority — KURA

KURA's statutory role includes management, development, rehabilitation and maintenance of national urban roads. Its strategic plan also connects urban roads with informal settlements, markets, county plans and spatial planning. citeturn0search37

---

## 4.3 Kenya Rural Roads Authority — KeRRA

KeRRA is relevant to rural road access and therefore to:

- agriculture;
- rural employment;
- health access;
- school access;
- markets;
- emergency mobility.

---

## 4.4 Kenya Roads Board — KRB

KRB provides sector coordination and manages the Road Maintenance Levy Fund. The road-sector institutional framework therefore separates road financing/coordination from road implementation. citeturn0search37

---

# 5. Driving licence journeys

NTSA's current service portal brings together motor-vehicle registration, inspection, public-service transport operations, driving-school management, driver testing and licensing, using eCitizen credentials. citeturn0search4

## J30-001 — Learn to drive

```text
PERSON
→ DRIVING SCHOOL
→ TRAINING
→ THEORY / PRACTICAL PREPARATION
→ TEST
```

---

## J30-002 — Apply for driving test

```text
TRAINING
→ TEST APPLICATION
→ SCHEDULE
→ TEST
→ RESULT
```

---

## J30-003 — Obtain driving licence

```text
PASS TEST
→ LICENCE APPLICATION
→ VERIFICATION
→ PAYMENT
→ LICENCE
```

---

## J30-004 — Renew / replace driving licence

```text
EXISTING LICENCE
→ RENEW / REPLACE
→ IDENTITY VERIFICATION
→ PAYMENT
→ NEW LICENCE
```

---

## J30-005 — Challenge driving-licence problem

```text
APPLICATION
→ DELAY / REJECTION / RECORD ERROR
→ NTSA
→ REVIEW
→ CORRECTION / DECISION
→ FURTHER REDRESS
```

---

# 6. Vehicle registration

## J30-006 — Register newly acquired vehicle

```text
PURCHASE
→ OWNERSHIP DOCUMENTS
→ REGISTRATION
→ RECORD
→ LOGBOOK
```

---

## J30-007 — Transfer vehicle ownership

```text
SELLER
→ BUYER
→ OWNERSHIP TRANSFER
→ NTSA RECORD
→ NEW OWNER
```

---

## J30-008 — Verify vehicle ownership/logbook

```text
TRANSACTION
→ VEHICLE DETAILS
→ NTSA RECORD
→ VERIFY LOGBOOK
→ DUE DILIGENCE
```

NTSA's current service portal provides a logbook-verification function. citeturn0search4

---

## J30-009 — Replace lost/damaged vehicle documents

```text
DOCUMENT LOST / DAMAGED
→ REPORT / DECLARATION WHERE REQUIRED
→ APPLICATION
→ VERIFICATION
→ REPLACEMENT
```

---

# 7. Vehicle inspection

## J30-010 — Obtain mandatory vehicle inspection

```text
VEHICLE
→ INSPECTION REQUIREMENT
→ BOOKING
→ INSPECTION
→ PASS / FAIL
→ COMPLIANCE
```

---

## J30-011 — Resolve failed inspection

```text
INSPECTION
→ FAILURE
→ DEFECT IDENTIFICATION
→ REPAIR
→ RE-INSPECTION
→ COMPLIANCE
```

---

## J30-012 — Challenge inspection outcome

```text
FAIL / DISPUTE
→ REVIEW / COMPLAINT
→ TECHNICAL / ADMINISTRATIVE REVIEW
→ DECISION
→ FURTHER REDRESS
```

---

# 8. Insurance dependency

Vehicle use generally creates an insurance dependency.

## J30-013 — Obtain motor-vehicle insurance

```text
VEHICLE
→ INSURANCE REQUIREMENT
→ POLICY
→ PREMIUM
→ COVER
```

The journey intersects with:

- vehicle registration;
- road use;
- accident compensation;
- financial services;
- claims.

---

## J30-014 — Make motor-vehicle insurance claim

```text
ACCIDENT
→ INSURER
→ CLAIM
→ DOCUMENTATION
→ ASSESSMENT
→ SETTLEMENT / REJECTION
→ DISPUTE / REDRESS
```

Insurance disputes should be linked to the relevant financial/consumer redress architecture rather than assumed to be transport-only disputes.

---

# 9. Public-service transport

## J30-015 — Use matatu/bus service

```text
DESTINATION
→ ROUTE
→ STAGE
→ VEHICLE
→ FARE
→ BOARD
→ JOURNEY
→ ALIGHT
```

Capture separately:

- route;
- stage;
- operator;
- fare;
- vehicle condition;
- driver/conductor;
- accessibility;
- safety;
- reliability.

---

## J30-016 — Use app-based taxi / taxi service

```text
DESTINATION
→ PLATFORM / TAXI
→ REQUEST
→ DRIVER / VEHICLE
→ FARE
→ JOURNEY
→ PAYMENT
→ RATING / COMPLAINT
```

The platform is a service intermediary; the driver is a service actor; the vehicle is a physical dependency.

These should not be collapsed into a single entity.

---

## J30-017 — Complain about public transport service

Possible issues:

- overcharging;
- refusal of service;
- unsafe driving;
- harassment;
- discrimination;
- lost property;
- dangerous vehicle;
- route deviation;
- reckless driving.

Journey:

```text
INCIDENT
→ OPERATOR / PLATFORM
→ COMPLAINT
→ INVESTIGATION
→ RESOLUTION
→ REGULATORY / LEGAL ESCALATION
```

---

# 10. Public-service vehicle licensing and operations

## J30-018 — Obtain public-service transport operating authorisation

```text
OPERATOR
→ VEHICLE
→ DRIVER
→ REGULATORY REQUIREMENTS
→ APPLICATION
→ AUTHORISATION
→ OPERATION
```

NTSA's current service architecture includes public-service transport operations. citeturn0search4

---

## J30-019 — Comply with PSV requirements

```text
PSV
→ VEHICLE REQUIREMENTS
→ DRIVER REQUIREMENTS
→ OPERATING REQUIREMENTS
→ INSPECTION
→ COMPLIANCE
```

---

# 11. Motorcycle / boda boda journeys

Motorcycle transport is both a passenger-mobility service and a livelihood system.

## J30-020 — Use boda boda

```text
DESTINATION
→ RIDER
→ FARE
→ VEHICLE
→ JOURNEY
→ ARRIVAL
```

---

## J30-021 — Become a motorcycle rider

```text
PERSON
→ LICENCE / TRAINING
→ MOTORCYCLE
→ INSURANCE / COMPLIANCE
→ COMMERCIAL OPERATION
→ INCOME
```

This connects to:

- employment;
- finance;
- vehicle ownership;
- road safety;
- policing.

---

## J30-022 — Resolve boda boda incident

```text
INCIDENT
→ RIDER / PASSENGER
→ POLICE / MEDICAL
→ INSURER
→ LIABILITY
→ COMPENSATION / LEGAL REDRESS
```

---

# 12. Walking and cycling

## J30-023 — Walk to destination

```text
ORIGIN
→ PEDESTRIAN ROUTE
→ CROSSING / FOOTPATH
→ DESTINATION
```

Dependencies:

- footpaths;
- crossings;
- lighting;
- road design;
- traffic;
- security.

---

## J30-024 — Cycle to destination

```text
ORIGIN
→ CYCLING ROUTE
→ ROAD / PATH
→ DESTINATION
```

---

## J30-025 — Report unsafe pedestrian/cycling infrastructure

```text
HAZARD
→ ROAD AGENCY / COUNTY
→ REPORT
→ INSPECTION
→ REPAIR / DESIGN CHANGE
→ FOLLOW-UP
```

---

# 13. Disability and accessible mobility

Mobility must be analysed differently for people with disabilities.

## J30-026 — Travel using accessible transport

```text
PERSON
→ ACCESSIBLE ROUTE / VEHICLE
→ BOARDING
→ JOURNEY
→ ALIGHTING
```

Potential dependencies:

- ramps;
- accessible vehicles;
- safe footpaths;
- lifts;
- seating;
- accessible information;
- assistance.

---

## J30-027 — Challenge transport accessibility barrier

```text
BARRIER
→ OPERATOR / ROAD AUTHORITY / RELEVANT BODY
→ COMPLAINT
→ CORRECTIVE ACTION
→ DISABILITY / HUMAN-RIGHTS REDRESS
```

Do not assume that general transport access equals accessibility.

---

# 14. Road safety

## J30-028 — Report dangerous road condition

```text
ROAD HAZARD
→ IDENTIFY RESPONSIBLE ROAD AUTHORITY
→ REPORT
→ INSPECTION
→ CORRECTIVE ACTION
```

The responsible institution depends on road classification and location.

---

## J30-029 — Report dangerous driving

```text
DANGEROUS DRIVING
→ OBSERVATION
→ POLICE / RELEVANT CHANNEL
→ INVESTIGATION
→ ENFORCEMENT
```

---

## J30-030 — Respond to road crash

```text
CRASH
→ EMERGENCY RESPONSE
→ MEDICAL CARE
→ POLICE REPORT
→ INSURANCE
→ LIABILITY
→ COMPENSATION / COURT WHERE NECESSARY
```

This is a cross-wave journey linking:

- health;
- policing;
- justice;
- insurance;
- transport.

---

# 15. Road-crash redress

## J30-031 — Seek compensation after crash

```text
INJURY / LOSS
→ EVIDENCE
→ POLICE / MEDICAL RECORD
→ INSURANCE / RESPONSIBLE PARTY
→ CLAIM
→ NEGOTIATION / SETTLEMENT
→ COURT IF NECESSARY
```

Possible claims can involve:

- bodily injury;
- death;
- vehicle damage;
- property damage;
- loss of income.

The exact legal basis must be established for each case.

---

# 16. Roadworks and access disruption

## J30-032 — Navigate road closure / roadworks

```text
ROADWORK
→ CLOSURE / DIVERSION
→ ROUTE CHANGE
→ JOURNEY DELAY
→ DESTINATION
```

---

## J30-033 — Complain about roadworks/access

```text
DISRUPTION
→ ROAD AUTHORITY
→ COMPLAINT
→ INVESTIGATION
→ MITIGATION / ACCESS
```

KeNHA's statutory role includes national-road management and access to roadside developments; current regulations and road-sector instruments should be mapped against the specific road involved. citeturn0search6turn0search8

---

# 17. Roadside services and amenities

Road infrastructure can create secondary service needs.

Examples:

- rest areas;
- sanitation;
- emergency facilities;
- pedestrian crossings;
- roadside trading;
- fuel;
- vehicle repair.

KeNHA's current documentation recognises provision of amenities/facilities for users of its roads, illustrating that road infrastructure can contain direct user-facing service components. citeturn0search38

---

# 18. Axle-load and commercial transport

## J30-034 — Move commercial goods by road

```text
GOODS
→ VEHICLE
→ DRIVER
→ ROAD
→ LOAD COMPLIANCE
→ ROUTE
→ DELIVERY
```

---

## J30-035 — Deal with axle-load enforcement

```text
VEHICLE
→ WEIGHING
→ LOAD ASSESSMENT
→ COMPLIANCE / ENFORCEMENT
→ PENALTY / RELEASE / DISPUTE
```

KeNHA identifies axle-load control and compliance as part of its road mandate, including obligations under the Traffic Act and applicable road/vehicle-load laws. citeturn0search36turn0search39

---

# 19. Logistics and freight

## J30-036 — Move goods between locations

```text
SHIPPER
→ CARRIER
→ LOADING
→ TRANSPORT
→ BORDER / CHECKPOINT WHERE APPLICABLE
→ DELIVERY
→ CONFIRMATION
```

Dependencies may include:

- vehicle;
- driver;
- road;
- fuel;
- permits;
- insurance;
- customs where relevant;
- axle-load compliance;
- security.

---

## J30-037 — Resolve lost/damaged goods

```text
LOSS / DAMAGE
→ DOCUMENTATION
→ CARRIER
→ INSURANCE / CONTRACT
→ CLAIM
→ SETTLEMENT / DISPUTE
```

---

# 20. Rural mobility

Rural mobility is often a compound dependency:

```text
RURAL HOME
→ ROAD
→ MOTORCYCLE / MATATU
→ MARKET / SCHOOL / CLINIC
```

Road access can therefore determine whether other services are practically reachable.

## J30-038 — Reach health service from rural area

```text
ILLNESS
→ FIND FACILITY
→ TRANSPORT
→ ROAD
→ FACILITY
```

This should link to Wave 18 rather than duplicate the healthcare journey.

---

# 21. Urban mobility

Urban journeys may involve:

```text
HOME
→ WALK
→ MATATU / BUS
→ TRANSFER
→ WALK
→ WORK
```

or:

```text
HOME
→ MOTORCYCLE
→ RAIL
→ WALK
→ DESTINATION
```

The service ecosystem should capture **intermodal journeys**, not just modes in isolation.

---

# 22. Rail mobility

## J30-039 — Use passenger rail

```text
DESTINATION
→ STATION
→ TICKET
→ BOARDING
→ JOURNEY
→ ARRIVAL
```

---

## J30-040 — Report rail service failure

```text
DELAY / CANCELLATION / SERVICE PROBLEM
→ OPERATOR
→ COMPLAINT
→ RESPONSE
→ REDRESS
```

Kenya Railways is identified by the State Department for Transport as a transport-sector institution. citeturn0search0

---

# 23. Ports and freight interface

Where movement involves imports/exports:

```text
GOODS
→ PORT
→ CLEARANCE
→ ROAD / RAIL
→ DESTINATION
```

The port is therefore a node in a longer logistics journey rather than a separate isolated service.

The Kenya Ports Authority should be mapped when the journey crosses the port interface.

---

# 24. Public transport information

## J30-041 — Find route/fare information

```text
MOBILITY NEED
→ ROUTE SEARCH
→ FARE / TIMETABLE
→ MODE
→ JOURNEY
```

Information itself is a service interaction.

Potential channels:

- physical stage;
- driver/conductor;
- operator;
- website;
- app;
- mapping platform;
- social media;
- call centre.

---

# 25. Mobility payment

## J30-042 — Pay transport fare

```text
TRIP
→ FARE
→ CASH / DIGITAL / CARD / OTHER
→ PAYMENT
→ JOURNEY
```

Record the payment mechanism separately from the transport service.

---

# 26. Vehicle finance

## J30-043 — Finance vehicle purchase

```text
MOBILITY / LIVELIHOOD NEED
→ VEHICLE
→ FINANCING
→ PURCHASE
→ REGISTRATION
→ INSURANCE
→ REPAYMENT
→ USE
```

This is particularly relevant to:

- boda boda;
- taxi;
- matatu;
- logistics;
- agricultural transport.

---

# 27. Vehicle maintenance and repair

## J30-044 — Repair vehicle

```text
FAULT
→ MECHANIC / SERVICE CENTRE
→ DIAGNOSIS
→ PARTS
→ REPAIR
→ PAYMENT
→ RETURN TO SERVICE
```

---

## J30-045 — Dispute vehicle repair

```text
REPAIR
→ FAILURE / OVERCHARGE / DAMAGE
→ PROVIDER
→ COMPLAINT
→ WARRANTY / CONSUMER REDRESS
```

---

# 28. Mobility disruption

## J30-046 — Continue journey after transport failure

```text
ORIGINAL MODE FAILS
→ ALTERNATIVE MODE
→ ADDITIONAL COST
→ DELAY
→ DESTINATION
```

This is a key ecosystem concept:

> **A transport failure often creates a second transport purchase.**

---

# 29. Mobility affordability

## J30-047 — Manage transport cost

```text
DESTINATION
→ MODE OPTIONS
→ FARE
→ HOUSEHOLD BUDGET
→ CHOICE
```

Transport affordability can determine:

- job choice;
- school attendance;
- healthcare access;
- market access;
- social participation.

The research should capture this as a dependency, not automatically classify it as poverty.

---

# 30. Safety and security

Transport journeys can include:

- theft;
- harassment;
- assault;
- unsafe driving;
- overcrowding;
- unsafe stops;
- night-time risk.

These intersect with policing and justice.

## J30-048 — Report transport-related crime

```text
INCIDENT
→ POLICE / OPERATOR / PLATFORM
→ REPORT
→ INVESTIGATION
→ CRIMINAL / CIVIL / CONSUMER REDRESS
```

---

# 31. Electric mobility

## J30-049 — Obtain electric motorcycle/vehicle

```text
MOBILITY NEED
→ EV
→ PURCHASE / FINANCE
→ REGISTRATION
→ CHARGING
→ USE
```

---

## J30-050 — Charge electric vehicle

```text
EV
→ CHARGING POINT
→ PAYMENT
→ CHARGING
→ JOURNEY
```

This connects Wave 29 energy infrastructure to Wave 30 transport.

---

## J30-051 — Resolve EV charging/service failure

```text
CHARGER / POWER FAILURE
→ PROVIDER
→ ENERGY / TRANSPORT DEPENDENCY
→ REPAIR
→ REDRESS
```

---

# 32. Geography model

Mobility should be spatially represented through:

- county;
- constituency;
- ward;
- urban/rural;
- informal settlement;
- road class;
- road condition;
- transport corridor;
- public-transport route;
- stage/terminal;
- railway corridor;
- port;
- border;
- market;
- school;
- health facility;
- employment centre;
- industrial zone;
- agricultural production area.

The key geographical relationship is:

```text
ORIGIN
→ TRANSPORT NETWORK
→ DESTINATION
```

not merely “where the transport agency is located.”

---

# 33. Institutional responsibility matrix

| Journey / problem | Primary actor | Related actors | Key dependency |
|---|---|---|---|
| Driving licence | NTSA | Driving school | Training/test |
| Vehicle registration | NTSA | KRA/insurer where applicable | Ownership documents |
| Vehicle inspection | NTSA / authorised system | Inspection providers | Vehicle |
| PSV operations | NTSA | Operators/counties | Vehicle + driver |
| National road | KeNHA | Police/counties | Road classification |
| Urban national road | KURA | County/NaMATA | Urban network |
| Rural road | KeRRA | County | Road classification |
| Road financing | KRB | Road agencies | Fund |
| Public transport | Operators | NTSA/counties/NaMATA | Route/vehicle |
| Rail | Kenya Railways | Ministry/other actors | Rail network |
| Crash | Police / medical | Insurer/courts | Evidence |
| Insurance claim | Insurer | Police/medical | Policy + incident |
| Freight | Carrier | NTSA/KeNHA/KRA etc. | Vehicle/load/route |
| Axle load | KeNHA / enforcement system | Carrier | Load |
| Accessibility | Operator/road authority | County/disability institutions | Infrastructure |
| EV charging | Charging operator | Electricity provider | Power/network |

---

# 34. Redress architecture

Transport redress is multi-channel.

## A. Service complaint

```text
PASSENGER
→ OPERATOR / PLATFORM
→ COMPLAINT
→ RESPONSE
```

## B. Regulatory complaint

```text
SERVICE PROBLEM
→ RELEVANT REGULATOR / AUTHORITY
→ INVESTIGATION
→ DECISION
```

## C. Road infrastructure complaint

```text
ROAD PROBLEM
→ RESPONSIBLE ROAD AUTHORITY
→ REPORT
→ INSPECTION
→ CORRECTION
```

## D. Crash

```text
CRASH
→ POLICE
→ MEDICAL
→ INSURER
→ CLAIM
→ COURT / OTHER REDRESS
```

## E. Administrative record problem

```text
NTSA RECORD
→ CUSTOMER COMPLAINT
→ VERIFICATION
→ CORRECTION
→ FURTHER REVIEW
```

The precise authority must always be determined from the actual failure.

---

# 35. Friction hypotheses

These are **research hypotheses**, not established findings:

- **FR-030-01 Route uncertainty:** passengers may lack reliable information about routes, fares or schedules.
- **FR-030-02 Fare volatility:** transport costs may make access to essential destinations unpredictable.
- **FR-030-03 Intermodal friction:** transfers between transport modes may add cost and delay.
- **FR-030-04 Road condition:** road quality may materially alter journey time and reliability.
- **FR-030-05 Rural access:** weak road/public-transport connectivity may constrain access to services.
- **FR-030-06 Accessibility:** transport infrastructure may not work equally for persons with disabilities.
- **FR-030-07 Safety:** passengers may face safety risks that are difficult to report or resolve.
- **FR-030-08 Complaint fragmentation:** responsibility may be divided among operator, NTSA, county, police and road authority.
- **FR-030-09 Licensing complexity:** driving/vehicle processes may require multiple sequential interactions.
- **FR-030-10 Record errors:** vehicle or licence records may create downstream transaction problems.
- **FR-030-11 Inspection friction:** failed inspection can create additional repair and re-inspection costs.
- **FR-030-12 Insurance friction:** accident compensation may depend on evidence and multiple institutions.
- **FR-030-13 Crash vulnerability:** people with limited resources may experience greater consequences from mobility incidents.
- **FR-030-14 Digital dependence:** eCitizen/app-based services may exclude some users.
- **FR-030-15 Platform accountability:** app-based transport may create ambiguity over responsibility between platform and driver.
- **FR-030-16 Informal transport:** informal operators may create access while simultaneously creating regulatory/safety complexity.
- **FR-030-17 Freight delay:** checkpoints, roadworks and load restrictions may affect delivery reliability.
- **FR-030-18 Mobility-income dependency:** transport workers may depend on continuous vehicle availability for income.
- **FR-030-19 Energy dependency:** electric mobility depends on electricity infrastructure.
- **FR-030-20 Service cascading:** transport failures can prevent access to health, education, employment and markets.

---

# 36. Evidence hierarchy

## Tier 1 — Formal legal authority

Prioritise:

- Constitution;
- Traffic Act;
- Kenya Roads Act;
- NTSA Act;
- Public Transport / PSV regulations;
- road safety regulations;
- vehicle-load legislation;
- insurance law;
- county legislation;
- disability/accessibility law;
- relevant transport-mode legislation.

## Tier 2 — Official procedures

Prioritise:

- NTSA service procedures;
- driving-test requirements;
- licensing requirements;
- registration procedures;
- inspection procedures;
- road-authority service charters;
- road-access regulations;
- PSV requirements;
- official public-transport policies.

NTSA's current digital portal confirms the consolidation of registration, inspection, PSV, driving-school, testing and licensing services. citeturn0search4turn0search11

## Tier 3 — Operational evidence

Use:

- road-condition reports;
- road-crash data;
- traffic enforcement data;
- public-transport performance;
- travel-time data;
- route/fare data;
- roadworks;
- complaint records;
- insurance claims;
- logistics performance.

## Tier 4 — User experience

Research:

- pedestrians;
- cyclists;
- passengers;
- drivers;
- boda boda riders;
- matatu operators;
- taxi drivers;
- freight operators;
- farmers;
- traders;
- students;
- workers;
- persons with disabilities;
- rural households;
- informal-settlement residents.

---

# 37. Source-of-truth discipline

Maintain:

```text
ROAD POLICY
≠
ROAD AUTHORITY MANDATE
≠
TRANSPORT OPERATOR PRACTICE
≠
LEGAL RIGHT
≠
PHYSICAL ACCESS
≠
AFFORDABILITY
≠
USER EXPERIENCE
```

And:

```text
ROAD
≠
TRANSPORT SERVICE
≠
VEHICLE
≠
DRIVER
≠
LICENCE
≠
REGISTRATION
≠
INSURANCE
```

These are related nodes in a journey, not interchangeable records.

---

# 38. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

Wave 30 reinforces that:

1. Mobility is an outcome-enabling system rather than a sector list.
2. Roads are dependencies within journeys.
3. Transport modes should remain distinct but composable.
4. Intermodal journeys need explicit representation.
5. Vehicle ownership creates its own regulatory/service lifecycle.
6. Driving creates a separate licensing lifecycle.
7. Public transport creates operator/customer relationships.
8. Road safety creates incident and redress journeys.
9. Insurance is a linked dependency rather than simply a transport institution.
10. Accessibility must be represented as a journey constraint.
11. Geography is fundamental to mobility.
12. Transport affordability affects access to other services.
13. Energy and transport are increasingly coupled through electric mobility.
14. Road authorities and transport regulators must not be conflated.
15. Complaints should preserve the responsible institution and escalation route.

---

# 39. Research gaps

1. Actual current driving-licence journey and requirements.
2. Driving-school/test experience.
3. Licence renewal/replacement friction.
4. Vehicle registration and transfer experience.
5. Logbook verification experience.
6. Vehicle inspection process.
7. Public-service vehicle licensing.
8. Matatu passenger complaint pathways.
9. Boda boda rider/passenger experience.
10. Taxi/app-platform accountability.
11. Public-transport fare information.
12. Route and timetable information.
13. Rural mobility.
14. Informal-settlement mobility.
15. Pedestrian accessibility.
16. Cycling infrastructure.
17. Disability-accessible transport.
18. Road-hazard reporting.
19. Roadworks disruption.
20. Road-crash response.
21. Insurance claim experience.
22. Compensation pathways.
23. Traffic enforcement and dispute processes.
24. Axle-load enforcement experience.
25. Freight/logistics bottlenecks.
26. Rail passenger service experience.
27. Port-road/rail interface.
28. Transport affordability.
29. Gendered transport safety.
30. Night-time mobility.
31. Child/student mobility.
32. Mobility for older persons.
33. Electric-mobility registration and charging.
34. EV charging availability.
35. Transport-related digital exclusion.
36. County variation in mobility systems.

---

# 40. Master ecosystem contribution

Wave 30 establishes mobility as a **gateway dependency** across the entire service ecosystem.

```text
MOBILITY
 ↓
EMPLOYMENT
 ↓
EDUCATION
 ↓
HEALTH
 ↓
MARKETS
 ↓
JUSTICE
 ↓
GOVERNMENT SERVICES
 ↓
SOCIAL PARTICIPATION
```

A mobility failure can propagate:

```text
ROAD FAILURE
→ TRANSPORT DELAY
→ MISSED APPOINTMENT
→ LOST SERVICE ACCESS
```

```text
HIGH FARE
→ JOURNEY NOT TAKEN
→ MISSED HEALTH / EDUCATION / WORK
```

```text
VEHICLE FAILURE
→ DRIVER INCOME LOSS
→ HOUSEHOLD FINANCIAL PRESSURE
```

```text
POWER FAILURE
→ EV CHARGING FAILURE
→ TRANSPORT DISRUPTION
```

Transport is therefore a **cross-cutting access layer**, linking physical geography to practical access to nearly every other service system.

---

# 41. Next dependency

## Wave 31 — Communications, Mobile Networks, Internet, Postal Services, Digital Access, SIM/Identity Dependencies, Connectivity & Telecommunications Redress

Core journey:

```text
COMMUNICATION NEED
→ CONNECTIVITY
→ DEVICE / SIM
→ ACCOUNT
→ PAYMENT
→ NETWORK
→ DIGITAL SERVICE
→ FAILURE / DISPUTE
→ COMPLAINT / REDRESS
```

Key cross-wave dependencies:

- identity;
- finance;
- government services;
- education;
- employment;
- health;
- business;
- transport;
- energy;
- water;
- digital platforms;
- emergency access.

**Programme status: CONTINUING — no user input required.**
