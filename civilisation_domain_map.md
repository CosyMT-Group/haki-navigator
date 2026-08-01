# Haki Navigator — Civilisational Domain Map

## The 20 Domains of Human Civilisation

1. **Human Civilization** (Identity, Life Events, Demographics)
2. **Society & Communities** (Social groups, Civic participation, NGOs)
3. **Government & Public Administration** (Executive, Legislative, Local Gov, Public Services)
4. **Law, Justice & Rights** (Courts, Police, Human Rights, Dispute Resolution)
5. **Economy & Commerce** (Macroeconomy, Trade, Markets, Consumer Protection)
6. **Business & Organizations** (Corporate registry, B2B, Employment, Taxation)
7. **Infrastructure & Utilities** (Power, Water, Waste, Public Works)
8. **Health & Wellbeing** (Hospitals, Public Health, Mental Health, Insurance)
9. **Education & Knowledge** (Schools, Universities, Research, Libraries)
10. **Science, Technology & Innovation** (R&D, Patents, Tech Policy)
11. **Environment & Natural Resources** (Climate, Conservation, Mining, Forestry)
12. **Agriculture & Food Systems** (Farming, Food Safety, Supply Chains)
13. **Transport & Mobility** (Roads, Aviation, Maritime, Public Transit)
14. **Housing & Human Settlements** (Urban Planning, Real Estate, Land Registry)
15. **Security, Safety & Emergency** (Defense, Disaster Response, Fire, Rescue)
16. **Culture, Heritage & Religion** (Arts, Museums, Religious Institutions)
17. **Media, Information & Communication** (Telecom, Broadcasting, Journalism)
18. **International Affairs** (Diplomacy, Immigration, Visas, Treaties)
19. **Planetary & Global Systems** (Space, Oceans, Global Treaties)
20. **Digital Civilization** (Cybersecurity, Data Privacy, AI Governance, Digital Identity)

## Universal Service Architecture

To survive 50 years without structural changes, we DO NOT create tables like `health_services` or `business_licenses`. Instead, we use an **Entity-Attribute-Value (EAV) + Taxonomy + Graph** model.

### Core Primitives

1. **Entities (Nodes):** Humans, Organisations, Locations, Assets (Vehicles, Land, IP)
2. **Taxonomies (Categories):** The 20 domains, sub-domains, and service types
3. **Services (Offerings):** What an organisation provides to a human/asset
4. **Journeys (Workflows):** The step-by-step process to consume a service
5. **Interactions (Edges):** A human applying for, receiving, or disputing a service
6. **Knowledge (Context):** Laws, policies, and articles explaining the service

By modelling the *ontology* rather than the *implementation*, the database can accommodate a new Mars Colony Visa (Domain 19) exactly the same way it handles a local birth certificate (Domain 1).
