# Next Session: Knowledge Population 15 — Elections & Democracy

## Status at End of This Session

| Track | Domain | Script | Status |
|---|---|---|---|
| KP 01 | Transport & NTSA | `seed-phase30-transport-ntsa.mjs` | Complete |
| KP 02 | Land & Housing | `seed-kp02-land-housing.mjs` | Complete |
| KP 03 | Education & Skills | `seed-kp03-education-skills.mjs` | Complete |
| KP 04 | Employment & Labour | `seed-kp04-employment-labour.mjs` | Complete |
| KP 05 | Justice & Legal Services | `seed-kp05-justice-legal.mjs` | Complete |
| KP 06 | Agriculture | `seed-kp06-agriculture.mjs` | Complete |
| KP 07 | Environment & Climate | `seed-kp07-environment-climate.mjs` | Complete |
| KP 08 | Water & Sanitation | `seed-kp08-water-sanitation.mjs` | Complete |
| KP 09 | Social Protection | `seed-kp09-social-protection.mjs` | Complete |
| KP 10 | Immigration & Foreign Affairs | `seed-kp10-immigration-foreign-affairs.mjs` | Complete |
| KP 11 | County Government | `seed-kp11-county-government.mjs` | Complete |
| KP 12 | Public Finance & Revenue | `seed-kp12-public-finance-revenue.mjs` | Complete |
| KP 13 | Utilities & Infrastructure | `seed-kp13-utilities-infrastructure.mjs` | Complete |
| KP 14 | Tourism, Culture & Heritage | `seed-kp14-tourism-culture-heritage.mjs` | Complete |
| **KP 15** | **Elections & Democracy** | `seed-kp15-elections-democracy.mjs` | **Next** |

---

## Transition Statement

The architectural phase sequence concludes with the Architecture Freeze. All subsequent work is implementation governed by the frozen architecture. Future work is categorized according to the Implementation Constitution (Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening) rather than architectural phases.

---

## Next Task: Knowledge Population 15 — Elections & Democracy

### Script to Create
`scripts/seed-kp15-elections-democracy.mjs`

### Canonical Reference Pattern
`scripts/seed-kp14-tourism-culture-heritage.mjs`

### Pre-flight Checklist (Engineering Standards §VIII)
1. Read `drizzle/schema.ts` — do NOT use any previous seed script as the schema reference
2. Verify every column name, enum value, and notNull field against the live schema
3. Run Node.js syntax check before committing
4. Run stale-field grep before committing
5. Run enum audit before committing
6. Run notNull audit before committing

### Domain Scope

**Organisations**
- IEBC (Independent Electoral and Boundaries Commission)
- Office of the Registrar of Political Parties (ORPP)
- National Cohesion and Integration Commission (NCIC)
- Ethics and Anti-Corruption Commission (EACC)
- Supreme Court of Kenya

**Workflows to Cover**
1. Voter registration (IEBC) — 3 steps
2. Voter transfer (change of polling station) — 3 steps
3. Political party registration (ORPP) — 5 steps
4. Candidate nomination (IEBC) — 4 steps
5. Election petition filing (courts) — 5 steps
6. Hate speech complaint (NCIC) — 3 steps
7. Civic education / observer accreditation (IEBC) — 3 steps

**Laws to Include**
- Elections Act 2011 (No. 24)
- Political Parties Act 2011 (No. 11)
- IEBC Act 2011 (No. 9)
- National Cohesion and Integration Act 2008 (No. 12)
- Constitution of Kenya 2010 — Chapter 7 (Representation of the People)

**Knowledge Articles**
- Voter registration complete guide
- How to file an election petition
- Political party registration guide
- NCIC hate speech complaint guide
- Your rights as a voter guide

**Offline Pack**
- Slug: `ke-elections-offline-pack`
- Version: `kp15.0.0`
- expiresAt: +1 year from seed date

### Taxonomy Sub-categories
`elections` + sub-categories: `voter-registration`, `voter-transfer`, `party-registration`, `candidate-nomination`, `election-petition`, `hate-speech`, `civic-education`

---

## After KP 15 — All 15 Tracks Complete

Once KP 15 is committed, the full 15-track Knowledge Population queue will be complete. The next category of work per the Implementation Constitution is:

**Feature Implementation** — the first recommended feature is the **UDRE (Universal Decision & Routing Engine)** citizen-facing query interface, which allows citizens to describe their situation in plain language and receive a ranked list of relevant workflows. This is already scaffolded in the codebase.

---

## Governance Stack

| Document | File | Status |
|---|---|---|
| Architecture Constitution | `references/IMPLEMENTATION-CONSTITUTION.md` | Frozen |
| Developer Handover | `handover.md` | Current |
| Knowledge Operations Manual | `references/KNOWLEDGE-OPERATIONS-MANUAL.md` | Current |
| Platform Operations Manual | `references/PLATFORM-OPERATIONS-MANUAL.md` | Current |
| Engineering Standards (HES) | `references/ENGINEERING-STANDARDS.md` | Current |
| Documentation Index | `references/PROJECT-DOCUMENTATION-INDEX.md` | Current |
