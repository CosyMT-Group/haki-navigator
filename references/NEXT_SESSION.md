# Next Session — Feature Implementation 01: UDRE Citizen-Facing Query Interface

## Status at Session End

**All 15 Knowledge Population tracks are complete.** The Civic Knowledge Map (CKM) is fully
populated. The architecture is frozen. The Implementation Declaration for Feature Implementation
01 has been written and saved. The Stage 1 Global Trust & Organizational Intelligence Research
has been completed and saved. The next category of work per the Implementation Constitution is
**Feature Implementation 01 — UDRE Citizen-Facing Query Interface (NOT YET STARTED)**.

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

## Session Work Completed

| Task | File | Status |
|---|---|---|
| Implementation Declaration FI-01 | `references/IMPLEMENTATION-DECLARATION-FI-01.md` | Complete |
| Stage 1 Global Trust Research | `references/STAGE-1-GLOBAL-TRUST-RESEARCH.md` | Complete |
| Stage 2 Trust Infrastructure Research | `references/STAGE-2-GLOBAL-TRUST-INFRASTRUCTURE-REPORT.md` | Complete |
| GTI 13-Stage Research Programme | `references/GTI-STAGE-01` through `GTI-STAGE-13` + `GTI-FINAL-VALIDATION.md` | Complete — All 13 Stages ACCEPTED |
| CDF 14-Gate Capability Programme | `references/CDF-GATE-01` through `CDF-GATE-14` | Complete — FULLY CERTIFIED |
| FI-01 Implementation Audit | Codebase audit | NOT STARTED — confirmed |
| Machine Handover Package | `references/NEXT_SESSION.md` | Updated |

---

## Implementation Audit Result

A full codebase audit was conducted. **Feature Implementation 01 has NOT been started.**

- No `udre.query` tRPC procedure exists in `server/routers/udre.ts`.
- No `UDREResultRenderer` component exists in `client/src/components/`.
- No citizen-facing UDRE query route is registered in `client/src/App.tsx`.
- The existing `ckm.search` procedure (Phase 18) and `UniversalSearch.tsx` are separate from the declared UDRE citizen query interface.

The next session must begin Feature Implementation 01 from scratch.

---

## Next Task: Feature Implementation 01 — UDRE Citizen-Facing Query Interface

### What Is the UDRE?

The **Universal Decision & Rules Engine (UDRE)** is the core citizen-facing interface of Haki
Navigator. It allows citizens to describe their situation in plain language and receive a
structured, step-by-step response drawn from the CKM.

### Scope of Feature Implementation 01

Per the Implementation Constitution (Category 2: Feature Implementation), the next task is to
implement the UDRE query interface. This includes:

1. **UDRE Query API endpoint** — a new tRPC router procedure `udre.query` that accepts a plain
   language query string, matches it against CKM workflows, and returns structured results.
2. **UDRE Result Renderer** — a React component that renders the UDRE response as a citizen-
   friendly step-by-step guide, using the existing `WorkflowRenderer` as the base.
3. **Search integration** — the UDRE query must search across `ckmWorkflows`, `ckmLifeEvents`,
   `ckmKnowledgeArticles`, and `ckmTaxonomy` to surface the most relevant content.
4. **Offline support** — UDRE results must be cacheable via the existing offline pack system.

### Implementation Rules (from Engineering Standards §V)

- An **Implementation Declaration** must be written before any code is committed. (DONE — see `references/IMPLEMENTATION-DECLARATION-FI-01.md`)
- The declaration must specify: feature name, affected tables (read-only), new router procedures,
  new React components, and acceptance criteria.
- No new tables may be created without an Architecture Constitution amendment.
- The UDRE must not contain civic logic — all policy belongs in the CKM data layer.

### Canonical Reference

The canonical seed script pattern is `scripts/seed-kp15-elections-democracy.mjs`. The canonical
feature implementation pattern will be established by Feature Implementation 01.

### Engineering Standards Pre-Flight Checklist

Before writing any Feature Implementation code, read and comply with:
- `references/ENGINEERING-STANDARDS.md` — Part V (Feature Implementation Standards)
- `references/IMPLEMENTATION-CONSTITUTION.md` — Category 2 rules
- `references/IMPLEMENTATION-DECLARATION-FI-01.md` — Pre-written declaration (use this)
- `handover.md` — Architecture overview and frozen component list

---

## Strategic Research Context

Two strategic research reports have been completed:

- **Stage 1** (`references/STAGE-1-GLOBAL-TRUST-RESEARCH.md`): Global Trust & Organizational Intelligence — overview of the trust crisis, competitive landscape, and Haki's strategic fit.
- **Stage 2** (`references/STAGE-2-GLOBAL-TRUST-INFRASTRUCTURE-REPORT.md`): Trust as Civilizational Infrastructure — deep analysis of the friction tax ($15T+/year), the structural failure of all existing reputation systems (provenance gap), the DPI model (India Stack, W3C Verifiable Credentials), and the precise architectural mapping of Haki's five pillars to the Global Trust Intelligence Platform (GTIP) blueprint.

Key Stage 2 conclusions:
1. The global friction tax exceeds $15 trillion/year across corruption, cybercrime, and fake review fraud.
2. All existing platforms (Yelp, Glassdoor, Amazon, LinkedIn, Airbnb) share the same fatal flaw: behavioral inference without provenance.
3. The 2026 Edelman Trust Barometer confirms the institutional trust crisis is accelerating globally.
4. Haki Navigator's five-pillar architecture natively solves the provenance and verification failures of legacy platforms.

This is **research only** — no implementation or architecture changes are proposed. The next session should focus exclusively on Feature Implementation 01.

### GTI 13-Stage Foundational Research Programme (COMPLETE)

A complete 13-stage foundational research programme has been executed and validated. All 13 stages passed their acceptance reviews. The Final Validation (`references/GTI-FINAL-VALIDATION.md`) confirms the programme is complete, coherent, and validated against the 10 Golden Rules of Global Trust Architecture. The research establishes Haki Navigator as the Global Trust Intelligence Platform (GTIP) — the foundational layer of trust for the digital economy. The 30-year projection (Stage 12) and the Founding Manifesto (Stage 13) provide the civilizational vision. This research is **complete and requires no further action** — the next session must focus on Feature Implementation 01.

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
| Implementation Declaration FI-01 | `references/IMPLEMENTATION-DECLARATION-FI-01.md` | New |
| Stage 1 Trust Research | `references/STAGE-1-GLOBAL-TRUST-RESEARCH.md` | New |
| Stage 2 Trust Infrastructure Report | `references/STAGE-2-GLOBAL-TRUST-INFRASTRUCTURE-REPORT.md` | New |
| GTI Stage 1: Trust Constitution | `references/GTI-STAGE-01-TRUST-CONSTITUTION.md` | New |
| GTI Stage 2: Measurement Framework | `references/GTI-STAGE-02-MEASUREMENT-FRAMEWORK.md` | New |
| GTI Stage 3: Global Trust Index | `references/GTI-STAGE-03-GLOBAL-TRUST-INDEX.md` | New |
| GTI Stage 4: Org Trust Intelligence | `references/GTI-STAGE-04-ORGANIZATIONAL-TRUST-INTELLIGENCE.md` | New |
| GTI Stage 5: Citizen Trust Experience | `references/GTI-STAGE-05-CITIZEN-TRUST-EXPERIENCE.md` | New |
| GTI Stage 6: Business Trust Experience | `references/GTI-STAGE-06-BUSINESS-TRUST-EXPERIENCE.md` | New |
| GTI Stage 7: Public Sector Trust | `references/GTI-STAGE-07-PUBLIC-SECTOR-TRUST.md` | New |
| GTI Stage 8: Global Trust Graph | `references/GTI-STAGE-08-GLOBAL-TRUST-GRAPH.md` | New |
| GTI Stage 9: Trust Economy | `references/GTI-STAGE-09-TRUST-ECONOMY.md` | New |
| GTI Stage 10: Global Expansion | `references/GTI-STAGE-10-GLOBAL-EXPANSION.md` | New |
| GTI Stage 11: Ethical Charter | `references/GTI-STAGE-11-ETHICAL-CHARTER.md` | New |
| GTI Stage 12: 30-Year Future | `references/GTI-STAGE-12-30-YEAR-FUTURE.md` | New |
| GTI Stage 13: Founding Manifesto | `references/GTI-STAGE-13-FOUNDING-MANIFESTO.md` | New |
| GTI Final Validation | `references/GTI-FINAL-VALIDATION.md` | New |
| CDF Gate 01: Discovery | `references/CDF-GATE-01-DISCOVERY.md` | New |
| CDF Gate 02: Vision | `references/CDF-GATE-02-VISION.md` | New |
| CDF Gate 03: Global Landscape | `references/CDF-GATE-03-GLOBAL-LANDSCAPE.md` | New |
| CDF Gate 04: First Principles | `references/CDF-GATE-04-FIRST-PRINCIPLES.md` | New |
| CDF Gate 05: Capability Model | `references/CDF-GATE-05-CAPABILITY-MODEL.md` | New |
| CDF Gate 06: Measurement Framework | `references/CDF-GATE-06-MEASUREMENT-FRAMEWORK.md` | New |
| CDF Gate 07: Abuse Analysis | `references/CDF-GATE-07-ABUSE-ANALYSIS.md` | New |
| CDF Gate 08: Ethics Charter | `references/CDF-GATE-08-ETHICS-CHARTER.md` | New |
| CDF Gate 09: Global Readiness | `references/CDF-GATE-09-GLOBAL-READINESS.md` | New |
| CDF Gate 10: Long-Term Evolution | `references/CDF-GATE-10-LONG-TERM-EVOLUTION.md` | New |
| CDF Gate 11: Architecture Compatibility | `references/CDF-GATE-11-ARCHITECTURE-COMPATIBILITY.md` | New |
| CDF Gate 12: Implementation Readiness | `references/CDF-GATE-12-IMPLEMENTATION-READINESS.md` | New |
| CDF Gate 13: Final Acceptance | `references/CDF-GATE-13-FINAL-ACCEPTANCE.md` | New |
| CDF Gate 14: Certification | `references/CDF-GATE-14-CERTIFICATION.md` | FULLY CERTIFIED |
