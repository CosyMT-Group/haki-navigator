# NEXT_SESSION.md — Haki Navigator
<!-- Auto-updated by seed script workflow. Do not edit manually. -->

## Architecture Status: FROZEN

> The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is implementation governed by the frozen architecture. Future work is categorised as Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening — not architectural phases.

---

## Last Completed: Knowledge Population 07 — Environment & Climate

**Script:** `scripts/seed-kp07-environment-climate.mjs`
**Status:** Complete — audited and pushed

### KP07 Summary

| Layer | Count |
|---|---|
| Taxonomy categories | 8 |
| Organisations | 6 (NEMA, KFS, KWS, WRA, Ministry of Environment, KCCF) |
| Locations | 6 |
| Contacts | 8 |
| Laws | 5 |
| Workflows | 7 |
| Workflow steps | 28 |
| Services | 7 |
| Life events | 5 |
| Knowledge articles | 5 |
| Offline pack | 1 (ke-environment-offline-pack, kp07.0.0) |

---

## Next Task: Knowledge Population 08 — Water & Sanitation

**Script to create:** `scripts/seed-kp08-water-sanitation.mjs`
**Canonical reference:** `scripts/seed-kp07-environment-climate.mjs`

### Scope

| Layer | Content |
|---|---|
| Taxonomy | `water` + sub-categories: `water-connection`, `water-billing`, `sewerage`, `borehole`, `water-quality`, `sanitation`, `water-complaint` |
| Organisations | Water Services Regulatory Board (WASREB), Nairobi City Water & Sewerage Company (NCWSC), Ministry of Water & Sanitation, Kenya Water Institute (KEWI), county water utilities |
| Laws | Water Act 2016, Water Services Act 2016, Public Health Act Cap. 242 (sanitation provisions) |
| Workflows | New water connection (NCWSC), water billing dispute, sewerage connection, borehole registration (WRA), water quality complaint, pit latrine/sanitation permit (county), WASREB consumer complaint |
| Articles | Water connection guide, billing dispute guide, borehole registration guide, water quality rights guide, sanitation standards guide |

### Engineering Pre-Flight Checklist (from ENGINEERING-STANDARDS.md)

Before writing a single line of the seed script:
1. Read `drizzle/schema.ts` — confirm all column names and enum values
2. Use `seed-kp07-environment-climate.mjs` as the structural template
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
| KP 06 | Agriculture | Complete (`seed-kp06-agriculture.mjs`) |
| KP 07 | Environment & Climate | **Complete** (`seed-kp07-environment-climate.mjs`) |
| KP 08 | Water & Sanitation | **Next** |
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
