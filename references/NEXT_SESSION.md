# NEXT_SESSION.md — Haki Navigator
<!-- Auto-updated by seed script workflow. Do not edit manually. -->

## Architecture Status: FROZEN

> The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is implementation governed by the frozen architecture. Future work is categorised as Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening — not architectural phases.

---

## Last Completed: Knowledge Population 06 — Agriculture

**Script:** `scripts/seed-kp06-agriculture.mjs`
**Status:** Complete — audited and pushed

### KP06 Summary

| Layer | Count |
|---|---|
| Taxonomy categories | 8 |
| Organisations | 6 (MoALD, KALRO, AFC, KEPHIS, DVS, NCPB) |
| Locations | 6 |
| Contacts | 8 |
| Laws | 5 |
| Workflows | 7 |
| Workflow steps | 26 |
| Services | 7 |
| Life events | 5 |
| Knowledge articles | 5 |
| Offline pack | 1 (ke-agriculture-offline-pack, kp06.0.0) |

---

## Next Task: Knowledge Population 07 — Environment & Climate

**Script to create:** `scripts/seed-kp07-environment-climate.mjs`
**Canonical reference:** `scripts/seed-kp06-agriculture.mjs`

### Scope

| Layer | Content |
|---|---|
| Taxonomy | `environment` + sub-categories: `nema-permit`, `eia`, `waste-management`, `water-permit`, `forest-permit`, `climate-finance`, `carbon-credits`, `wildlife-permit` |
| Organisations | National Environment Management Authority (NEMA), Kenya Forest Service (KFS), Kenya Wildlife Service (KWS), Ministry of Environment & Forestry, Water Resources Authority (WRA), Kenya Meteorological Department |
| Laws | Environmental Management & Coordination Act 1999 (EMCA), Forest Conservation & Management Act 2016, Wildlife Conservation & Management Act 2013, Water Act 2016, Climate Change Act 2016 |
| Workflows | NEMA EIA licence (Environmental Impact Assessment), NEMA waste discharge permit, KFS forest utilisation permit, KWS wildlife damage compensation, WRA water abstraction permit, NEMA noise/air pollution complaint, climate finance application (KCCF) |
| Articles | EIA guide for developers, waste management rights, forest permit guide, wildlife compensation guide, water permit guide |

### Engineering Pre-Flight Checklist (from ENGINEERING-STANDARDS.md)

Before writing a single line of the seed script:
1. Read `drizzle/schema.ts` — confirm all column names and enum values
2. Use `seed-kp06-agriculture.mjs` as the structural template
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
| KP 05 | Justice & Legal Services | Complete (`seed-kp05-justice-legal.mjs`) |
| KP 06 | Agriculture | **Complete** (`seed-kp06-agriculture.mjs`) |
| KP 07 | Environment & Climate | **Next** |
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
