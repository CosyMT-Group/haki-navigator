# NEXT_SESSION.md — Haki Navigator Developer Handover

**Last completed implementation:** Knowledge Population 02 — Land & Housing
**Date:** June 2026
**Status:** Architecture frozen. Governance stack complete. All future work is Category 1 (Knowledge Population) only.

> The architectural phase sequence concludes with the Architecture Freeze. All subsequent work is
> implementation governed by the frozen architecture. Future work is categorised according to the
> Implementation Constitution (Knowledge Population, Feature Implementation, UX Refinement, or
> Production Hardening) rather than architectural phases.

---

## Governance Stack: Complete (6 Documents)

| Document | File | Status |
|---|---|---|
| Architecture Constitution | `references/IMPLEMENTATION-CONSTITUTION.md` | Frozen |
| Developer Handover | `handover.md` | Current |
| Knowledge Operations Manual | `references/KNOWLEDGE-OPERATIONS-MANUAL.md` | Current |
| Platform Operations Manual | `references/PLATFORM-OPERATIONS-MANUAL.md` | Current |
| Engineering Standards (HES) | `references/ENGINEERING-STANDARDS.md` | Current |
| Documentation Index | `references/PROJECT-DOCUMENTATION-INDEX.md` | Current |

**Mandatory pre-flight for every new session:** Read all six documents before writing a single line of code or seed script.

---

## Completed Knowledge Population Summary

| Track | Deliverable | Seed Script | Audit |
|---|---|---|---|
| Phase 27 | Identity vertical (ID, Birth Cert, KRA PIN) | `seed-phase27-identity.mjs` (corrected Phase 29A) | PASSED |
| Phase 28 | Universal Vertical Validation Report | — | — |
| Phase 29 | Healthcare & Business verticals | `seed-phase29-health-business.mjs` | PASSED |
| Phase 29A | Engineering Standards governance; Phase 27 corrected | — | — |
| KP 01 | Transport & NTSA | `seed-phase30-transport-ntsa.mjs` | PASSED |
| KP 02 | Land & Housing | `seed-kp02-land-housing.mjs` | PASSED |

---

## What Was Done in Knowledge Population 02 (Land & Housing)

Knowledge Population 02 populated the Land & Housing domain of the Canonical Knowledge Model
with zero architecture changes.

### Deliverables

| Layer | Count | Detail |
|---|---|---|
| Taxonomy categories | 8 | `land` + 7 sub-categories |
| Organisations | 3 | Ministry of Lands, National Land Commission, Kenya Revenue Authority |
| Locations | 6 | Ardhi House Nairobi, NLC HQ Nairobi, Mombasa/Kisumu/Nakuru Land Registries, Huduma Centre |
| Contacts | 6 | MoL toll-free 0800 723 225, Ardhisasa portal, eCitizen, NLC main line, NLC email, NLC website |
| Laws | 5 | Land Registration Act 2012, Land Act 2012, NLC Act 2012, Community Land Act 2016, Constitution Art 60-68 |
| Workflows | 8 | Title search, title deed application/replacement, NLC complaint, eviction defence, land rates payment, succession/inheritance, land subdivision/mutation, land caution registration |
| Workflow steps | 33 | All steps with requiredDocumentsJson, feesJson, actionType, institution |
| Services | 8 | One per workflow, all linked to correct org and workflow FK |
| Life events | 4 | Buying land, facing eviction, inheriting land, land dispute |
| Knowledge articles | 5 | Title search guide, eviction rights guide, NLC complaint guide, land succession guide, land fraud prevention guide |
| Offline pack | 1 | `ke-land-offline-pack` (version kp02.0.0) |

### Engineering Audit Results

| Check | Result |
|---|---|
| Node.js syntax check | PASSED |
| Stale-field grep | CLEAN |
| Enum audit (7 enum fields) | PASSED |
| notNull() field audit | PASSED (expiresAt and version confirmed as proper columns) |

---

## Next Task: Knowledge Population 03 — Education & Skills

**Priority:** High
**Effort:** Same as KP 02 (one seed script, no code changes)
**Reference pattern:** `scripts/seed-kp02-land-housing.mjs`

### Scope

Create `scripts/seed-kp03-education-skills.mjs` following the exact KP 02 pattern.

| Layer | Education & Skills Content |
|---|---|
| **Taxonomy** | `education`, `education.helb`, `education.tvet`, `education.primary-secondary`, `education.university`, `education.adult-literacy`, `education.scholarships`, `education.recognition` |
| **Organisations** | Higher Education Loans Board (HELB), Kenya Universities and Colleges Central Placement Service (KUCCPS), Technical and Vocational Education and Training Authority (TVETA) |
| **Locations** | HELB HQ Nairobi (Upper Hill), KUCCPS offices, TVETA HQ, Huduma Centre Nairobi, HELB Mombasa, HELB Kisumu |
| **Contacts** | HELB toll-free 0800 724 352, HELB eCitizen portal, KUCCPS portal, TVETA helpline, HELB email, KUCCPS email |
| **Laws** | Higher Education Loans Board Act (Cap. 213A), Universities Act 2012, TVET Act 2013, Basic Education Act 2013 |
| **Workflows** | HELB loan application, HELB loan repayment, KUCCPS university placement, TVET registration and bursary, school enrolment, recognition of foreign qualifications, government scholarship application |
| **Articles** | HELB loan guide, KUCCPS placement guide, TVET opportunities guide, government scholarships guide, recognition of foreign qualifications guide |
| **Offline Pack** | `ke-education-offline-pack` (version kp03.0.0) |

### Mandatory Pre-Flight Checklist (Engineering Standards Part VIII)

Before writing a single line of the seed script:

1. Read `drizzle/schema.ts` — the authoritative schema source.
2. Read `scripts/seed-kp02-land-housing.mjs` — the canonical reference pattern.
3. Read `references/ENGINEERING-STANDARDS.md` — the 12-part governance document.
4. Verify every column name against the schema before use.
5. Verify every enum value against the schema before use.
6. Confirm all `notNull()` fields are present in every INSERT.
7. Run `node --input-type=module --check < scripts/seed-kp03-education-skills.mjs` before committing.
8. Run the stale-field grep before committing.

### Canonical Pattern Rules

- **FK resolution:** `SELECT id FROM ckm_organisations WHERE slug = ?` after every org insert.
- **Workflow steps:** `INSERT IGNORE` with numeric `workflowId` FK.
- **Offline pack:** Always include `expiresAt` as a proper column (not just in metadata). It is `notNull()`.
- **Metadata:** All human-readable labels, descriptions, tags go in the `metadata` JSON column.
- **orgType enum:** `"government"` | `"private"` | `"ngo"` | `"healthcare"` | `"judicial"` | `"educational"` | `"financial"` | `"utility"` | `"police"` | `"huduma"` | `"professional"`.
- **locationType enum:** `"office"` | `"hospital"` | `"court"` | `"police_station"` | `"school"` | `"bank"` | `"utility"` | `"huduma_centre"` | `"ngo"` | `"other"`.
- **urgency enum:** `"immediate"` | `"within_30_days"` | `"within_90_days"` | `"anytime"`.

---

## Knowledge Population Queue (Full 15-Track Roadmap)

| Track | Domain | Status |
|---|---|---|
| KP 01 | Transport & NTSA | Complete — `seed-phase30-transport-ntsa.mjs` |
| KP 02 | Land & Housing | Complete — `seed-kp02-land-housing.mjs` |
| KP 03 | Education & Skills | **Next** |
| KP 04 | Employment & Labour | Queued |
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

---

## Architecture Constraints (Non-Negotiable)

The architecture is frozen. The following are permanently prohibited:

- New database tables
- New tRPC routers
- New UI pages or components
- Changes to `drizzle/schema.ts`
- Changes to existing routers or UI components

All work is Category 1 (Knowledge Population) only. The existing `WorkflowRenderer`, `KnowledgeBase`,
and `WorkflowDetail` components render all new content automatically.

**Canonical seed script reference:** `scripts/seed-kp02-land-housing.mjs`
Do not copy from `seed-phase27-identity.mjs` (authoring error, now corrected).
