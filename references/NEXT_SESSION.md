# NEXT_SESSION.md — Haki Navigator
<!-- Auto-updated by seed script workflow. Do not edit manually. -->

## Architecture Status: FROZEN

> The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is implementation governed by the frozen architecture. Future work is categorised as Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening — not architectural phases.

---

## Last Completed: Knowledge Population 04 — Employment & Labour

**Script:** `scripts/seed-kp04-employment-labour.mjs`
**Commit:** See git log
**Status:** Complete — audited and pushed

### KP04 Summary

| Layer | Count |
|---|---|
| Taxonomy categories | 9 |
| Organisations | 5 (NSSF, SHA, MoL, NEA, ELRC) |
| Locations | 6 |
| Contacts | 7 |
| Laws | 5 |
| Workflows | 7 |
| Workflow steps | 28 |
| Services | 7 |
| Life events | 5 |
| Knowledge articles | 5 |
| Offline pack | 1 (ke-employment-offline-pack, kp04.0.0) |

---

## Next Task: Knowledge Population 05 — Justice & Legal Services

**Script to create:** `scripts/seed-kp05-justice-legal.mjs`
**Canonical reference:** `scripts/seed-kp04-employment-labour.mjs`

### Scope

| Layer | Content |
|---|---|
| Taxonomy | `justice` + sub-categories: `legal-aid`, `court-filing`, `bail-bond`, `police-complaint`, `witness-protection`, `small-claims`, `succession-court`, `consumer-protection` |
| Organisations | Judiciary of Kenya, Director of Public Prosecutions (DPP), Kenya National Human Rights Commission (KNCHR), Legal Aid Service (LASO), Law Society of Kenya (LSK), Consumer Federation of Kenya (COFEK) |
| Laws | Legal Aid Act 2016, Magistrates' Courts Act 2015, Small Claims Court Act 2016, Victims Protection Act 2014, Consumer Protection Act 2012 |
| Workflows | Legal aid application (LASO), filing a case in magistrate court, applying for bail, filing a police complaint (OB), small claims court filing, succession cause (High Court), consumer complaint (CAK/COFEK) |
| Articles | Legal aid guide, how to file a court case, bail rights guide, police complaint guide, small claims guide, consumer rights guide |

### Engineering Pre-Flight Checklist (from ENGINEERING-STANDARDS.md)

Before writing a single line of the seed script:
1. Read `drizzle/schema.ts` — confirm all column names and enum values
2. Use `seed-kp04-employment-labour.mjs` as the structural template
3. Resolve all FK references via `SELECT id ... WHERE slug = ?` after each INSERT
4. Confirm `expiresAt` and `version` are proper columns in the offline pack INSERT
5. Run `node --input-type=module --check < script.mjs` before committing
6. Run stale-field grep and enum audit before committing

---

## Knowledge Population Queue

| Track | Domain | Status |
|---|---|---|
| KP 01 | Transport & NTSA | Complete (`seed-phase30-transport-ntsa.mjs`) |
| KP 02 | Land & Housing | Complete (`seed-kp02-land-housing.mjs`) |
| KP 03 | Education & Skills | Complete (`seed-kp03-education-skills.mjs`) |
| KP 04 | Employment & Labour | **Complete** (`seed-kp04-employment-labour.mjs`) |
| KP 05 | Justice & Legal Services | **Next** |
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

---

## Governance Stack

| Document | File | Status |
|---|---|---|
| Architecture Constitution | `references/IMPLEMENTATION-CONSTITUTION.md` | Frozen |
| Developer Handover | `handover.md` | Current |
| Knowledge Operations Manual | `references/KNOWLEDGE-OPERATIONS-MANUAL.md` | Current |
| Engineering Standards (HES) | `references/ENGINEERING-STANDARDS.md` | Current |
| Documentation Index | `references/PROJECT-DOCUMENTATION-INDEX.md` | Current |
| **This file** | `references/NEXT_SESSION.md` | **Current** |
