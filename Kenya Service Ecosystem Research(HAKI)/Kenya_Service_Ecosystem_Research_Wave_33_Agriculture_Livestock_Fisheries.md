# Kenya Service Ecosystem Research — Wave 33
## Agriculture, Livestock, Fisheries, Food Production, Inputs, Markets, Extension, Veterinary Services, Farmer Registration & Agricultural Redress

**Status:** Working research package  
**Architecture:** **FROZEN** — Kenya Service Ecosystem Research Schema v1.0 and Taxonomy & Ontology Register v1.0  
**Execution:** Continuous autonomous research  
**Wave dependency:** Follows Wave 32 — Environment, Climate, Waste, Pollution, Natural Resources, Disaster Risk, Environmental Permits & Environmental Redress

---

## 1. Research objective

Wave 33 maps the agricultural and rural-production service ecosystem from the perspective of people and organisations trying to produce, protect, process, move, sell and derive livelihoods from agricultural, livestock and fisheries activity.

The wave covers:

- farmer identification and registration;
- agricultural extension;
- farm inputs;
- seeds;
- fertiliser;
- pesticides and crop-protection products;
- mechanisation;
- irrigation;
- soil and crop information;
- crop production;
- livestock production;
- veterinary services;
- animal identification and movement;
- livestock markets;
- fisheries and aquaculture;
- agricultural cooperatives;
- aggregation;
- storage;
- cold chain;
- transport;
- agricultural markets;
- commodity marketing;
- food-safety interfaces;
- agricultural insurance;
- agricultural finance;
- climate and drought impacts;
- pests and diseases;
- post-harvest losses;
- fisheries licensing;
- farmer disputes;
- producer redress.

The unit of analysis is not “agricultural services” as a list. It is the production and livelihood journey:

```text
PERSON / FARMER / PRODUCER
        ↓
LAND / WATER / RESOURCES
        ↓
REGISTRATION / ELIGIBILITY
        ↓
INPUTS / KNOWLEDGE / FINANCE
        ↓
PRODUCTION
        ↓
HEALTH / PEST / CLIMATE MANAGEMENT
        ↓
HARVEST / OUTPUT
        ↓
STORAGE / AGGREGATION
        ↓
TRANSPORT
        ↓
MARKET
        ↓
PAYMENT
        ↓
LOSS / DISPUTE / CLAIM
        ↓
REDRESS
```

---

# 2. Core agricultural-navigation architecture

Agricultural journeys should be modelled around the **production cycle**, not institutional boundaries.

```text
PRE-PRODUCTION
→ PRODUCTION
→ PROTECTION
→ HARVEST
→ POST-HARVEST
→ MARKETING
→ PAYMENT
→ REINVESTMENT
```

At each stage:

```text
NEED
→ SERVICE INTERACTION
→ ACTOR
→ AUTHORITY
→ CHANNEL
→ DEPENDENCY
→ FRICTION
→ OUTCOME
```

---

# 3. Producer categories

The research should distinguish:

- smallholder farmer;
- commercial farmer;
- pastoralist;
- agro-pastoralist;
- livestock keeper;
- fisher;
- fish farmer/aquaculture producer;
- agricultural worker;
- cooperative member;
- producer organisation;
- agribusiness;
- processor;
- trader;
- aggregator;
- input supplier.

Do not assume that one agricultural journey applies equally to all producer types.

---

# 4. Institutional architecture

## 4.1 National agricultural policy institutions

The responsible national agriculture ministry establishes national agricultural policy and coordinates the sector.

Research must distinguish:

```text
POLICY
≠
REGULATION
≠
EXTENSION
≠
MARKET SUPPORT
≠
IMPLEMENTATION
```

## 4.2 Agriculture and Food Authority — AFA

AFA is an important regulatory and development institution within Kenya's agricultural-sector architecture.

Its directorates and functions span specified agricultural commodities and related regulatory functions.

Commodity journeys must therefore be mapped separately where regulation differs.

## 4.3 Kenya Agricultural and Livestock Research Organization — KALRO

KALRO is relevant to:

- agricultural research;
- technology development;
- crop/livestock knowledge;
- seed and production technologies;
- extension linkages.

Research should distinguish research outputs from frontline extension.

## 4.4 County governments

Counties are major delivery actors in:

- agricultural extension;
- livestock services;
- veterinary services;
- local markets;
- fisheries functions assigned to counties;
- local agricultural programmes;
- water/irrigation functions where applicable;
- cooperatives and local producer support depending on mandate.

A county agricultural journey should identify the specific county department/office rather than simply recording “county government.”

## 4.5 Veterinary institutions

Veterinary journeys can involve:

- county veterinary officers;
- national veterinary services;
- veterinary laboratories;
- registered veterinary professionals;
- animal-health facilities;
- regulatory institutions.

## 4.6 Fisheries institutions

Fisheries and aquaculture involve national and county responsibilities depending on the activity and applicable law.

Potential interactions include:

- fisher registration;
- vessel/gear requirements;
- fishing licences;
- landing-site interactions;
- fish inspection;
- aquaculture regulation;
- fisheries management.

---

# 5. Farmer registration and identification

## J33-001 — Register / identify as agricultural producer

```text
PRODUCER
→ REGISTRATION SYSTEM
→ IDENTITY / FARM INFORMATION
→ PRODUCER RECORD
→ ELIGIBILITY FOR SPECIFIC SERVICES
```

Do not treat “farmer registration” as a universal single register without verifying the actual programme or legal context.

## J33-002 — Update farmer/producer information

```text
PRODUCER RECORD
→ CHANGE
→ REGISTRATION CHANNEL
→ VERIFICATION
→ UPDATED RECORD
```

## J33-003 — Use farmer record to access support

```text
PRODUCER
→ IDENTIFICATION / REGISTRATION
→ PROGRAMME
→ ELIGIBILITY
→ SUPPORT
```

Registration can therefore become a **dependency** for programme access.

---

# 6. Agricultural extension

## J33-004 — Obtain agricultural extension advice

```text
PRODUCER
→ PRODUCTION PROBLEM
→ EXTENSION CHANNEL
→ ADVISORY INTERACTION
→ RECOMMENDATION
→ IMPLEMENTATION
```

Channels may include county officers, field visits, farmer groups, demonstration sites, digital channels, private advisers and producer organisations.

## J33-005 — Seek advice for crop problem

```text
CROP PROBLEM
→ DIAGNOSIS
→ ADVICE
→ INPUT / PRACTICE CHANGE
→ MONITORING
```

## J33-006 — Seek livestock-production advice

```text
LIVESTOCK NEED
→ EXTENSION / VETERINARY ADVICE
→ MANAGEMENT CHANGE
→ MONITORING
```

---

# 7. Seeds and farm inputs

## J33-007 — Obtain seed

```text
PRODUCTION PLAN
→ SEED REQUIREMENT
→ SUPPLIER / APPROVED CHANNEL
→ PURCHASE
→ PLANTING
```

Research should distinguish certified seed, planting material and informal/local seed systems.

## J33-008 — Challenge poor-quality seed

```text
SEED
→ POOR PERFORMANCE / SUSPECTED DEFECT
→ SUPPLIER
→ EVIDENCE
→ COMPLAINT / REGULATORY ROUTE
→ REMEDY
```

## J33-009 — Obtain fertiliser

```text
CROP PLAN
→ SOIL / NUTRIENT NEED
→ INPUT SOURCE
→ PURCHASE / PROGRAMME
→ APPLICATION
```

## J33-010 — Obtain soil information/testing

```text
FARM
→ SOIL NEED
→ TESTING / ADVISORY SERVICE
→ RESULT
→ INPUT DECISION
```

## J33-011 — Obtain crop-protection product

```text
PEST / DISEASE
→ DIAGNOSIS
→ APPROPRIATE INPUT
→ PURCHASE
→ APPLICATION
```

## J33-012 — Report suspected unsafe/ineffective agricultural input

```text
INPUT
→ PROBLEM
→ SUPPLIER / REGULATOR
→ INVESTIGATION
→ REMEDY / ENFORCEMENT
```

Pesticide and plant-health regulation should remain distinct from general agricultural extension.

---

# 8. Mechanisation and irrigation

## J33-013 — Obtain agricultural mechanisation service

```text
PRODUCTION NEED
→ MACHINE / EQUIPMENT
→ OWNER / HIRE SERVICE
→ SCHEDULING
→ FIELD OPERATION
```

## J33-014 — Access irrigation

```text
PRODUCTION NEED
→ WATER SOURCE
→ IRRIGATION INFRASTRUCTURE
→ AUTHORISATION / SERVICE WHERE REQUIRED
→ WATER DELIVERY
→ PRODUCTION
```

Cross-links: water resources, land, energy, environment and county government.

## J33-015 — Resolve irrigation failure

```text
IRRIGATION SYSTEM
→ FAILURE
→ PROVIDER / AUTHORITY
→ REPAIR
→ RESTORATION
```

---

# 9. Crop production, harvest and post-harvest

## J33-016 — Establish crop

```text
LAND
→ INPUTS
→ PREPARATION
→ PLANTING
→ CROP MANAGEMENT
```

## J33-017 — Protect crop from pests/disease

```text
OBSERVATION
→ DIAGNOSIS
→ ADVICE
→ TREATMENT
→ MONITORING
```

## J33-018 — Manage climate-related crop loss

```text
DROUGHT / FLOOD / EXTREME WEATHER
→ CROP DAMAGE
→ RESPONSE
→ RECOVERY / REPLANTING
→ INSURANCE / SUPPORT WHERE AVAILABLE
```

## J33-019 — Harvest agricultural output

```text
MATURITY
→ HARVEST
→ COLLECTION
→ GRADING / HANDLING
```

## J33-020 — Store agricultural output

```text
HARVEST
→ STORAGE
→ QUALITY CONTROL
→ RELEASE TO MARKET
```

## J33-021 — Reduce post-harvest loss

```text
HARVEST
→ HANDLING
→ STORAGE / TRANSPORT
→ LOSS CONTROL
```

Post-harvest loss is a system outcome rather than a single service.

---

# 10. Aggregation, cooperatives and markets

## J33-022 — Engage an aggregation system

```text
PRODUCER
→ PRODUCER GROUP / COOPERATIVE / AGGREGATOR
→ COLLECTION
→ BULK OUTPUT
→ MARKET
```

## J33-023 — Join agricultural cooperative

```text
PRODUCER
→ COOPERATIVE
→ MEMBERSHIP
→ CONTRIBUTION / RECORD
→ SERVICES / MARKET
```

## J33-024 — Resolve cooperative dispute

```text
MEMBER
→ DISPUTE
→ COOPERATIVE
→ INTERNAL PROCESS
→ APPROPRIATE EXTERNAL REDRESS
```

## J33-025 — Find market for produce

```text
OUTPUT
→ MARKET INFORMATION
→ BUYER
→ PRICE / TERMS
→ SALE
```

## J33-026 — Sell agricultural produce

```text
PRODUCER
→ BUYER / MARKET
→ QUALITY / GRADE
→ PRICE
→ DELIVERY
→ PAYMENT
```

## J33-027 — Resolve produce-payment dispute

```text
SALE
→ PAYMENT FAILURE / DISPUTE
→ BUYER
→ CONTRACT / MARKET MECHANISM
→ DISPUTE RESOLUTION
```

## J33-028 — Obtain agricultural market information

```text
PRODUCER
→ PRICE / DEMAND INFORMATION
→ INFORMATION CHANNEL
→ SALES DECISION
```

---

# 11. Transport and cold chain

## J33-029 — Transport produce to market

```text
HARVEST
→ PACKING
→ TRANSPORT
→ MARKET
```

Dependencies: roads, vehicles, fuel, cold chain where necessary and market timing.

Wave 30 remains the primary mobility architecture.

## J33-030 — Access cold-chain service

```text
PERISHABLE OUTPUT
→ COOLING
→ STORAGE
→ REFRIGERATED TRANSPORT
→ MARKET
```

Failure can produce:

```text
COLD-CHAIN FAILURE
→ SPOILAGE
→ INCOME LOSS
→ FOOD-SAFETY RISK
```

---

# 12. Livestock and veterinary services

## J33-031 — Obtain livestock production support

```text
LIVESTOCK
→ BREEDING / FEED / HOUSING / MANAGEMENT
→ EXTENSION
→ PRODUCTION
```

## J33-032 — Obtain animal feed

```text
LIVESTOCK
→ FEED NEED
→ SUPPLIER
→ PURCHASE
→ FEEDING
```

## J33-033 — Obtain veterinary treatment

```text
ANIMAL
→ ILLNESS / INJURY
→ VETERINARY SERVICE
→ DIAGNOSIS
→ TREATMENT
→ FOLLOW-UP
```

## J33-034 — Report livestock disease

```text
SUSPECTED DISEASE
→ REPORT
→ VETERINARY AUTHORITY
→ DIAGNOSIS / TEST
→ CONTROL MEASURES
```

## J33-035 — Respond to livestock disease outbreak

```text
OUTBREAK
→ SURVEILLANCE
→ NOTIFICATION
→ CONTAINMENT
→ TREATMENT / VACCINATION / MOVEMENT CONTROL
→ RECOVERY
```

## J33-036 — Obtain animal vaccination

```text
ANIMAL
→ VACCINATION NEED
→ VETERINARY / CAMPAIGN SERVICE
→ VACCINATION
→ RECORD
```

---

# 13. Animal identification, movement and livestock markets

## J33-037 — Identify livestock

```text
ANIMAL
→ IDENTIFICATION SYSTEM
→ RECORD
→ TRACEABILITY
```

## J33-038 — Move livestock lawfully

```text
LIVESTOCK
→ MOVEMENT
→ HEALTH / IDENTIFICATION REQUIREMENTS
→ AUTHORISATION / DOCUMENTATION
→ TRANSPORT
```

Movement rules can vary by species, disease status and location.

## J33-039 — Sell livestock

```text
LIVESTOCK
→ MARKET
→ BUYER
→ INSPECTION / HEALTH REQUIREMENTS
→ PRICE
→ SALE
→ PAYMENT
```

---

# 14. Fisheries and aquaculture

## J33-040 — Register/authorise fishing activity

```text
FISHER / VESSEL / GEAR
→ REGULATORY REQUIREMENTS
→ LICENCE / REGISTRATION WHERE REQUIRED
→ FISHING
```

## J33-041 — Land fish

```text
CATCH
→ LANDING SITE
→ INSPECTION / RECORD
→ SALE / TRANSPORT
```

## J33-042 — Obtain fisheries market access

```text
CATCH
→ HANDLING
→ STORAGE
→ BUYER
→ PAYMENT
```

## J33-043 — Establish aquaculture activity

```text
PRODUCER
→ SITE
→ WATER
→ AQUACULTURE REQUIREMENTS
→ INPUTS
→ STOCKING
→ PRODUCTION
→ MARKET
```

Cross-links: land, water, environment, fisheries and food safety.

---

# 15. Agricultural finance and insurance

## J33-044 — Finance agricultural production

```text
PRODUCER
→ FINANCING NEED
→ ELIGIBILITY
→ APPLICATION
→ LOAN / FINANCE
→ PRODUCTION
→ REPAYMENT
```

Potential sources include banks, SACCOs, cooperatives, government programmes, development-finance mechanisms and informal finance.

## J33-045 — Obtain agricultural/livestock insurance

```text
PRODUCER
→ RISK
→ INSURANCE PRODUCT
→ PREMIUM / SUBSIDY WHERE APPLICABLE
→ COVER
```

## J33-046 — Make agricultural insurance claim

```text
LOSS
→ NOTIFICATION
→ EVIDENCE / ASSESSMENT
→ CLAIM
→ DECISION
→ PAYMENT / DISPUTE
```

---

# 16. Climate, food safety and processing

## J33-047 — Respond to agricultural climate warning

```text
WARNING
→ PRODUCER
→ INTERPRETATION
→ ACTION
→ LOSS AVOIDANCE
```

This connects Wave 32 climate information + Wave 31 communications + Wave 33 agriculture.

## J33-048 — Comply with food-safety requirements

```text
PRODUCTION
→ HANDLING
→ PROCESSING
→ INSPECTION / STANDARDS
→ MARKET
```

Food safety may involve multiple sector regulators. Do not treat food safety as equivalent to agricultural production.

## J33-049 — Process agricultural output

```text
RAW OUTPUT
→ PROCESSOR
→ QUALITY / SAFETY REQUIREMENTS
→ PROCESSING
→ PACKAGING
→ MARKET
```

## J33-050 — Access producer-group support

```text
PRODUCER
→ GROUP
→ COLLECTIVE ACTION
→ INPUT / KNOWLEDGE / MARKET
```

---

# 17. Agricultural redress

## J33-051 — Challenge agricultural regulatory decision

```text
DECISION
→ PRODUCER
→ INTERNAL REVIEW / ADMINISTRATIVE ROUTE
→ TRIBUNAL / COURT WHERE APPLICABLE
→ OUTCOME
```

## J33-052 — Resolve input-supplier dispute

```text
INPUT
→ DEFECT / LOSS
→ SUPPLIER
→ COMPLAINT
→ REGULATORY / CONSUMER / CONTRACT ROUTE
```

## J33-053 — Resolve market dispute

```text
SALE
→ DISPUTE
→ BUYER / MARKET ACTOR
→ CONTRACT / COOPERATIVE / REGULATORY / LEGAL ROUTE
→ REMEDY
```

## J33-054 — Resolve veterinary-service dispute

```text
ANIMAL SERVICE
→ COMPLAINT
→ SERVICE PROVIDER / REGULATORY BODY
→ INVESTIGATION
→ REMEDY
```

---

# 18. Agricultural loss architecture

Agricultural loss should be classified before assigning a redress route.

```text
LOSS
├── WEATHER / CLIMATE
├── PEST / DISEASE
├── INPUT FAILURE
├── LIVESTOCK DISEASE
├── THEFT
├── POST-HARVEST
├── STORAGE
├── TRANSPORT
├── MARKET
├── PAYMENT
└── REGULATORY / ADMINISTRATIVE
```

Each category has different actors, evidence and remedies.

---

# 19. Institutional interaction matrix

| Need / problem | Primary interaction | Related actors | Key dependency |
|---|---|---|---|
| Farmer identification | Registration programme / authority | County, national agencies | Identity/data |
| Extension | County / provider | Research institutions | Local presence |
| Seed | Supplier/regulatory system | AFA/sector actors | Quality |
| Fertiliser | Supplier/programme | Regulators | Availability |
| Crop protection | Supplier/regulator | Extension | Diagnosis |
| Mechanisation | Contractor/provider | County/private sector | Equipment |
| Irrigation | Water/irrigation actors | County | Water |
| Veterinary care | Vet/service | County/national vet system | Animal |
| Animal disease | Veterinary authority | Labs, county | Reporting |
| Livestock movement | Veterinary/regulatory system | Transport | Health/ID |
| Fisheries licence | Fisheries authority | County/landing site | Vessel/activity |
| Aquaculture | Fisheries/environment/water actors | County | Water/site |
| Cooperative | Cooperative | Members/regulator | Membership |
| Market | Buyer/market | Aggregator | Produce |
| Storage | Warehouse/cooperative/private provider | County/private sector | Output |
| Insurance | Insurer | Producer, subsidy/programme | Policy |
| Finance | Financial provider | Government/private | Eligibility |
| Food safety | Relevant regulator | Processor/producer | Product |
| Dispute | Provider/authority | Tribunal/court as applicable | Evidence |

---

# 20. Redress architecture

## A. Service-level complaint

```text
PRODUCER
→ SERVICE PROVIDER
→ COMPLAINT
→ CORRECTION
```

## B. Regulatory complaint

```text
PROBLEM
→ REGULATOR
→ INVESTIGATION
→ ENFORCEMENT / REMEDY
```

## C. Contract/market dispute

```text
PRODUCER
→ BUYER / SUPPLIER
→ CONTRACTUAL PROCESS
→ APPROPRIATE DISPUTE ROUTE
```

## D. Insurance dispute

```text
CLAIM
→ INSURER
→ INTERNAL REVIEW
→ APPROPRIATE EXTERNAL REDRESS
```

## E. Administrative decision

```text
DECISION
→ REVIEW / APPEAL
→ TRIBUNAL / COURT WHERE AVAILABLE
```

---

# 21. Friction hypotheses

These remain **hypotheses**, not established findings:

- **FR-033-01 Registration dependency:** programme eligibility may depend on producer registration.
- **FR-033-02 Institutional fragmentation:** farmers may interact with national agencies, counties, cooperatives and private providers for one production cycle.
- **FR-033-03 Extension access:** advisory services may be uneven geographically.
- **FR-033-04 Input quality:** producers may struggle to distinguish legitimate inputs from poor-quality or inappropriate products.
- **FR-033-05 Input affordability:** price may prevent adoption of recommended inputs.
- **FR-033-06 Information asymmetry:** producers may have weaker market information than buyers.
- **FR-033-07 Payment risk:** produce may be delivered before payment is secured.
- **FR-033-08 Transport dependency:** road and transport failures can convert a production success into a market loss.
- **FR-033-09 Cold-chain dependency:** perishables are highly sensitive to infrastructure failure.
- **FR-033-10 Post-harvest loss:** storage and handling can materially alter producer outcomes.
- **FR-033-11 Veterinary access:** timely animal-health support may vary by geography.
- **FR-033-12 Disease reporting:** delayed detection may increase livestock losses.
- **FR-033-13 Movement restrictions:** animal-health controls may interrupt market journeys.
- **FR-033-14 Fisheries complexity:** fishing permissions may depend on species, location, vessel and gear requirements.
- **FR-033-15 Climate vulnerability:** weather shocks can propagate through multiple livelihood dependencies.
- **FR-033-16 Insurance friction:** loss evidence and assessment may be difficult for producers.
- **FR-033-17 Finance friction:** seasonal cash flows may not align with standard credit structures.
- **FR-033-18 Cooperative governance:** collective institutions can create both support and dispute dependencies.
- **FR-033-19 Market concentration:** producers may have limited buyer choice in some markets.
- **FR-033-20 Redress fragmentation:** the appropriate remedy may depend on whether the problem is regulatory, contractual, service-related, insurance-related or criminal.
- **FR-033-21 Gender/accessibility barriers:** access to land, finance, extension, markets and information may differ by user group.
- **FR-033-22 Digital dependency:** market, registration, finance and advisory services may increasingly require connectivity.
- **FR-033-23 Water dependency:** irrigation and livestock production depend on water availability and rights.
- **FR-033-24 Energy dependency:** irrigation, refrigeration, processing and storage may depend on electricity/fuel.
- **FR-033-25 Cross-wave cascade:** one failure can propagate from climate → production → transport → market → finance → household livelihood.

---

# 22. Evidence hierarchy

## Tier 1 — Formal legal authority

Prioritise:

- Constitution of Kenya;
- Agriculture and Food Authority Act;
- Crops Act;
- relevant agricultural commodity regulations;
- Seeds and Plant Varieties Act;
- Pest Control Products Act;
- Animal Health Act;
- Veterinary Surgeons and Veterinary Para-professionals Act;
- livestock identification/movement requirements;
- Fisheries Management and Development Act;
- aquaculture regulations;
- Cooperative Societies Act;
- Water Act;
- environmental/climate legislation;
- food-safety legislation;
- agricultural insurance/financial regulation where applicable;
- county legislation.

## Tier 2 — Official procedures

Prioritise:

- farmer registration procedures;
- extension procedures;
- seed certification/access procedures;
- input licensing;
- veterinary reporting;
- vaccination campaigns;
- livestock movement documentation;
- fisheries licensing;
- landing-site procedures;
- aquaculture approvals;
- market/warehouse procedures;
- cooperative procedures;
- agricultural-insurance claims;
- government agricultural programmes.

## Tier 3 — Operational evidence

Use:

- agricultural statistics;
- crop production data;
- livestock disease reports;
- fisheries statistics;
- market-price data;
- extension coverage;
- input availability;
- post-harvest-loss data;
- insurance claims;
- climate-loss records;
- county agricultural reports.

## Tier 4 — User experience

Research:

- smallholders;
- pastoralists;
- women farmers;
- youth producers;
- persons with disabilities;
- commercial producers;
- fishers;
- aquaculture operators;
- livestock keepers;
- cooperatives;
- traders;
- aggregators;
- processors.

---

# 23. Source-of-truth discipline

Maintain:

```text
AGRICULTURAL POLICY
≠
AGRICULTURAL LAW
≠
PROGRAMME RULES
≠
SERVICE PROVIDER PRACTICE
≠
MARKET CONDITION
≠
PRODUCER EXPERIENCE
```

And:

```text
PRODUCTION FAILURE
≠
MARKET FAILURE
≠
SERVICE FAILURE
≠
REGULATORY FAILURE
```

A poor harvest should not automatically be classified as a service failure.

---

# 24. Architecture assessment

**No change to Schema v1.0 or Taxonomy & Ontology Register v1.0 is proposed.**

Wave 33 reinforces that:

1. Agricultural journeys should follow production and livelihood cycles.
2. Producer registration should be treated as a dependency only where actually required.
3. Extension is distinct from agricultural research.
4. Input supply is distinct from input regulation.
5. Crop health and animal health require separate journey structures.
6. Fisheries require their own institutional and geographic logic.
7. Market access is a journey, not merely a list of markets.
8. Storage, transport and cold chain are separate dependencies.
9. Agricultural loss must be classified by cause before assigning redress.
10. Climate shocks should link to agriculture rather than be duplicated.
11. Finance and insurance are enabling services with distinct institutions and redress.
12. Cooperatives are actors and governance structures, not simply service providers.
13. Food safety is connected to agriculture but should remain analytically distinct.
14. County-level variation is essential.
15. Agricultural outcomes are shaped by interactions across land, water, climate, finance, transport, energy and communications.

---

# 25. Research gaps

1. Current producer-registration systems and interoperability.
2. County extension coverage.
3. Digital extension channels.
4. Seed-access journeys.
5. Input-quality complaint routes.
6. Fertiliser availability and distribution.
7. Pest-control regulation in practice.
8. Agricultural mechanisation access.
9. Irrigation access and water dependencies.
10. Crop-disease reporting.
11. Livestock disease reporting.
12. Veterinary-service availability.
13. Animal vaccination access.
14. Livestock identification.
15. Livestock movement documentation.
16. Livestock market journeys.
17. Fisheries licensing.
18. Landing-site processes.
19. Aquaculture registration/licensing.
20. Fish cold-chain access.
21. Cooperative membership and governance.
22. Warehouse/storage access.
23. Commodity aggregation.
24. Market-price information.
25. Produce-payment disputes.
26. Agricultural transport.
27. Post-harvest losses.
28. Agricultural insurance uptake and claims.
29. Agricultural finance.
30. Climate-loss response.
31. Food-safety compliance.
32. Agricultural regulatory enforcement.
33. Producer redress.
34. County variation.
35. Gender/accessibility differences.
36. Youth participation.
37. Digital dependency.
38. Smallholder-to-market transaction costs.

---

# 26. Master ecosystem contribution

Wave 33 establishes agriculture as a **livelihood-production network**, not simply a collection of farming programmes.

```text
LAND
 ↓
WATER
 ↓
INPUTS
 ↓
KNOWLEDGE
 ↓
PRODUCTION
 ↓
HEALTH / CLIMATE PROTECTION
 ↓
HARVEST
 ↓
STORAGE
 ↓
TRANSPORT
 ↓
MARKET
 ↓
PAYMENT
 ↓
HOUSEHOLD LIVELIHOOD
```

Failure can cascade:

```text
DROUGHT
→ CROP LOSS
→ LOWER INCOME
→ LOAN REPAYMENT PRESSURE
→ HOUSEHOLD FOOD / HEALTH PRESSURE
```

```text
ROAD FAILURE
→ DELAYED PRODUCE
→ SPOILAGE
→ MARKET LOSS
→ INCOME LOSS
```

```text
ANIMAL DISEASE
→ HERD LOSS
→ MARKET RESTRICTION
→ HOUSEHOLD INCOME LOSS
```

```text
INPUT FAILURE
→ LOW YIELD
→ REVENUE LOSS
→ DEBT / INSURANCE / REDRESS NEED
```

Agriculture should therefore be represented as a **production-and-livelihood dependency network**.

---

# 27. Cross-wave dependencies

### Wave 30 — Transport
Agricultural inputs, livestock and produce depend on roads and transport.

### Wave 31 — Communications
Market information, digital registration, mobile payments and early warnings depend on communications.

### Wave 32 — Environment / Climate
Drought, flooding, climate information, pollution and ecosystem conditions affect production.

### Land / Housing
Land access and tenure are foundational production dependencies.

### Water
Irrigation, livestock and fisheries depend on water availability and regulation.

### Finance
Production finance, insurance and payment systems affect agricultural resilience.

### Health
Food safety, zoonotic disease and environmental exposure can connect agriculture to human health.

### Justice / Redress
Contractual, regulatory, land, cooperative and compensation disputes may require formal redress.

---

# 28. Next dependency

## Wave 34 — Employment, Labour, Workplaces, Wages, Worker Rights, Occupational Safety, Social Insurance & Labour Redress

Core journey:

```text
PERSON
→ JOB SEARCH / ENTRY
→ CONTRACT
→ WORK
→ WAGES / BENEFITS
→ WORKPLACE RIGHTS / SAFETY
→ DISPUTE / INJURY / TERMINATION
→ CLAIM
→ LABOUR / INSURANCE / JUDICIAL REDRESS
```

Key cross-wave dependencies:

- education and skills;
- identity;
- transport;
- finance;
- health;
- social protection;
- housing;
- migration;
- business;
- justice.

**Programme status: CONTINUING — no user input required.**
