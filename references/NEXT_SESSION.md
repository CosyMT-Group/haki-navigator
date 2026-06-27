# NEXT_SESSION.md — Haki Navigator
<!-- Auto-updated by seed script workflow. Do not edit manually. -->

## Architecture Status: FROZEN

> The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is implementation governed by the frozen architecture. Future work is categorised as Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening — not architectural phases.

---

## Last Completed: Knowledge Population 05 — Justice & Legal Services

**Script:** `scripts/seed-kp05-justice-legal.mjs`
**Status:** Complete — audited and pushed

### KP05 Summary

| Layer | Count |
|---|---|
| Taxonomy categories | 9 |
| Organisations | 6 (Judiciary, ODPP, KNCHR, LASO, IPOA, CAK) |
| Locations | 7 |
| Contacts | 8 |
| Laws | 6 |
| Workflows | 7 |
| Workflow steps | 22 |
| Services | 7 |
| Life events | 6 |
| Knowledge articles | 6 |
| Offline pack | 1 (ke-justice-offline-pack, kp05.0.0) |

---

## Next Task: Knowledge Population 06 — Agriculture

**Script to create:** `scripts/seed-kp06-agriculture.mjs`
**Canonical reference:** `scripts/seed-kp05-justice-legal.mjs`

### Scope

| Layer | Content |
|---|---|
| Taxonomy | `agriculture` + sub-categories: `crop-insurance`, `fertiliser-subsidy`, `land-clearing`, `agri-loan`, `export-permit`, `livestock-registration`, `agri-extension`, `warehouse-receipt` |
| Organisations | Ministry of Agriculture & Livestock, Kenya Agricultural & Livestock Research Organisation (KALRO), Agriculture Finance Corporation (AFC), Kenya Plant Health Inspectorate Service (KEPHIS), Kenya Veterinary Board, Kenya Farmers Association |
| Laws | Agriculture Act Cap. 318, Crops Act 2013, Livestock Act 2012, KEPHIS Act, Agriculture Finance Corporation Act |
| Workflows | Crop insurance registration (AFA/KLIP), fertiliser subsidy application, AFC agricultural loan, KEPHIS export permit, livestock registration, agri-extension services, warehouse receipt system |
| Articles | Crop insurance guide, fertiliser subsidy guide, AFC loan guide, KEPHIS export guide, livestock registration guide |

### Engineering Pre-Flight Checklist (from ENGINEERING-STANDARDS.md)

Before writing a single line of the seed script:
1. Read `drizzle/schema.ts` — confirm all column names and enum values
2. Use `seed-kp05-justice-legal.mjs` as the structural template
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
| KP 04 | Employment & Labour | Complete (`seed-kp04-employment-labour.mjs`) |
| KP 05 | Justice & Legal Services | **Complete** (`seed-kp05-justice-legal.mjs`) |
| KP 06 | Agriculture | **Next** |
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
