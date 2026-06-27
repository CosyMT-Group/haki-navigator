# NEXT_SESSION.md — Haki Navigator
<!-- Auto-updated by seed script workflow. Do not edit manually. -->

## Architecture Status: FROZEN

> The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is implementation governed by the frozen architecture. Future work is categorised as Knowledge Population, Feature Implementation, UX Refinement, or Production Hardening — not architectural phases.

---

## Last Completed: Knowledge Population 08 — Water & Sanitation

**Script:** `scripts/seed-kp08-water-sanitation.mjs`
**Status:** Complete — audited and pushed

### KP08 Summary

| Layer | Count |
|---|---|
| Taxonomy categories | 8 |
| Organisations | 5 (WASREB, NCWSC, MoWS, WRA, NWSC) |
| Locations | 6 |
| Contacts | 8 |
| Laws | 4 |
| Workflows | 7 |
| Workflow steps | 27 |
| Services | 7 |
| Life events | 5 |
| Knowledge articles | 5 |
| Offline pack | 1 (ke-water-offline-pack, kp08.0.0) |

**Engineering audit:** Syntax OK · Stale-field CLEAN (zero hits) · All enums valid · notNull confirmed

---

## Next Task: Knowledge Population 09 — Social Protection

**Script to create:** `scripts/seed-kp09-social-protection.mjs`
**Canonical reference:** `scripts/seed-kp08-water-sanitation.mjs`

### Scope

| Layer | Content |
|---|---|
| Taxonomy | `social-protection` + sub-categories: `cash-transfer`, `disability-benefits`, `orphan-support`, `elderly-support`, `food-assistance`, `social-housing`, `social-complaint` |
| Organisations | Ministry of Labour & Social Protection, National Social Protection Secretariat (NSPS), Inua Jamii Programme, Persons with Disabilities (PWD) Fund, Kenya Red Cross, UNHCR Kenya |
| Laws | Social Assistance Act 2013, Persons with Disabilities Act 2003, Children Act 2022, Older Persons Act 2014 |
| Workflows | Inua Jamii cash transfer registration, PWD cash transfer, orphan/vulnerable children (OVC) support, elderly persons grant, food assistance (NDMA), social housing application, social protection complaint |
| Articles | Inua Jamii guide, PWD benefits guide, OVC support guide, elderly persons grant guide, social protection rights guide |

### Engineering Pre-Flight Checklist (from ENGINEERING-STANDARDS.md)

Before writing a single line of the seed script:
1. Read `drizzle/schema.ts` — confirm all column names and enum values
2. Use `seed-kp08-water-sanitation.mjs` as the structural template
3. Resolve all FK references via `SELECT id ... WHERE slug = ?` after each INSERT
4. Confirm `expiresAt` and `version` are proper columns in the offline pack INSERT
5. Run `node --input-type=module --check < script.mjs` before committing
6. Run stale-field grep (zero hits expected) and enum audit before committing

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
| KP 07 | Environment & Climate | Complete (`seed-kp07-environment-climate.mjs`) |
| KP 08 | Water & Sanitation | **Complete** (`seed-kp08-water-sanitation.mjs`) |
| KP 09 | Social Protection | **Next** |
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
