# NEXT_SESSION.md — Haki Navigator
**Last updated:** Knowledge Population 03 complete  
**Architecture status:** FROZEN — no new tables, routers, or UI pages  
**Canonical seed reference:** `scripts/seed-kp03-education-skills.mjs`

---

## Transition Statement

The architectural phase sequence concluded with the Architecture Freeze. All subsequent work is implementation governed by the frozen architecture. Future work is categorised according to the Implementation Constitution (Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening) rather than architectural phases.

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

---

## Completed Knowledge Population

| Track | Domain | Seed Script | Status |
|---|---|---|---|
| KP 01 | Transport & NTSA | `seed-phase30-transport-ntsa.mjs` | Complete |
| KP 02 | Land & Housing | `seed-kp02-land-housing.mjs` | Complete |
| KP 03 | Education & Skills | `seed-kp03-education-skills.mjs` | Complete |

---

## Next Task: Knowledge Population 04 — Employment & Labour

**Seed script to create:** `scripts/seed-kp04-employment-labour.mjs`  
**Canonical reference:** `scripts/seed-kp03-education-skills.mjs`

### Scope

| Layer | Content |
|---|---|
| **Taxonomy** | `employment` + sub-categories: `employment.job-search`, `employment.work-permit`, `employment.nssf`, `employment.nhif`, `employment.labour-dispute`, `employment.redundancy`, `employment.internship`, `employment.self-employment` |
| **Organisations** | Ministry of Labour & Social Protection, National Employment Authority (NEA), National Social Security Fund (NSSF), National Hospital Insurance Fund (NHIF / SHA), Federation of Kenya Employers (FKE), Central Organisation of Trade Unions (COTU) |
| **Laws** | Employment Act 2007, Labour Relations Act 2007, Work Injury Benefits Act 2007, National Social Security Fund Act 2013, Occupational Safety and Health Act 2007 |
| **Workflows** | NSSF registration, NHIF/SHA registration, work permit application (Class G), redundancy/termination rights, labour dispute filing (ELRC), internship agreement registration, NEA job placement |
| **Articles** | Employee rights guide, NSSF guide, work permit guide, redundancy rights guide, labour dispute guide |
| **Offline Pack** | `ke-employment-offline-pack` (version kp04.0.0) |

### Engineering Checklist (mandatory before committing)
1. Read `drizzle/schema.ts` — do not rely on memory
2. Verify every column name against the schema
3. Verify every enum value against the schema
4. Confirm all `notNull()` fields are present in every INSERT
5. Run `node --input-type=module --check < scripts/seed-kp04-employment-labour.mjs`
6. Run stale-field grep
7. Run enum audit script

---

## Full Knowledge Population Queue

| Track | Domain | Status |
|---|---|---|
| KP 01 | Transport & NTSA | Complete |
| KP 02 | Land & Housing | Complete |
| KP 03 | Education & Skills | Complete |
| **KP 04** | **Employment & Labour** | **Next** |
| KP 05 | Justice & Legal Services | Queued |
| KP 06 | Agriculture | Queued |
| KP 07 | Environment & Climate | Queued |
| KP 08 | Water & Sanitation | Queued |
| KP 09 | Social Protection | Queued |
| KP 10 | Immigration & Foreign Affairs | Queued |
| KP 11 | County Government | Queued |
| KP 12 | Public Finance & Revenue | Queued |
| KP 13 | Utilities & Infrastructure | Queued |
| KP 14 | Tourism, Culture & Heritage | Queued |
| KP 15 | Elections & Democracy | Queued |
