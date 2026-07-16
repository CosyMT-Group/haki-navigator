# Next Session — Feature Implementation 01: UDRE Citizen-Facing Query Interface

## Status at Session End

**All 15 Knowledge Population tracks are complete.** The Civic Knowledge Map (CKM) is fully populated. The architecture is frozen. The next category of work per the Implementation Constitution is **Feature Implementation**.

We have completed the **Implementation Declaration** for Feature Implementation 01 (UDRE) and the **Stage 1 Research Report** on the Global Trust Economy.

---

## Knowledge Population — Complete Summary

| Track | Domain | Seed Script | Status |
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
| KP 15 | Elections & Democracy | `seed-kp15-elections-democracy.mjs` | Complete |

---

## Next Task: Feature Implementation 01 — UDRE Citizen-Facing Query Interface

### What Is the UDRE?

The **Universal Data Resolution Engine (UDRE)** is the core citizen-facing interface of Haki Navigator. It allows citizens to describe their situation in plain language and receive a structured, step-by-step response drawn from the CKM.

### Scope of Feature Implementation 01

Per the Implementation Constitution (Category 2: Feature Implementation), the next task is to implement the UDRE query interface. This includes:

1. **UDRE Query API endpoint** — a new tRPC router procedure `udre.query` that accepts a plain language query string, matches it against CKM workflows, and returns structured results.
2. **UDRE Result Renderer** — a React component that renders the UDRE response as a citizen-friendly step-by-step guide, using the existing `WorkflowRenderer` as the base.
3. **Search integration** — the UDRE query must search across `ckmWorkflows`, `ckmLifeEvents`, `ckmKnowledgeArticles`, and `ckmTaxonomy` to surface the most relevant content.
4. **Offline support** — UDRE results must be cacheable via the existing offline pack system.

### Implementation Rules (from Engineering Standards §V)

- An **Implementation Declaration** must be written before any code is committed. (Completed in `references/FEATURE-IMPLEMENTATION-01-UDRE-DECLARATION.md`)
- No new tables may be created without an Architecture Constitution amendment.
- The UDRE must not contain civic logic — all policy belongs in the CKM data layer.
- The query is read-only — no mutations.

### Pre-Flight Checklist for Next Agent

Before writing any Feature Implementation code, the next agent MUST read and comply with:
1. `references/FEATURE-IMPLEMENTATION-01-UDRE-DECLARATION.md` (The Implementation Declaration)
2. `references/ENGINEERING-STANDARDS.md` — Part V (Feature Implementation Standards)
3. `references/RESEARCH-STAGE1-TRUST-ECONOMY.md` (Stage 1 Research Report - for strategic context)
4. `references/IMPLEMENTATION-CONSTITUTION.md` — Category 2 rules
5. `handover.md` — Architecture overview and frozen component list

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
