# NEXT_SESSION.md — Haki Navigator Developer Handover

**Last completed phase:** Phase 30 — Transport & NTSA Vertical Slice  
**Date:** June 2026  
**Status:** Architecture frozen. Governance stack complete. All future work is Category 1 (Knowledge Population) only.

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

## Completed Phases Summary

| Phase | Deliverable | Seed Script |
|---|---|---|
| 27 | Identity vertical (ID, Birth Cert, KRA PIN) | `seed-phase27-identity.mjs` (corrected Phase 29A) |
| 28 | Universal Vertical Validation Report | — |
| 29 | Healthcare & Business verticals | `seed-phase29-health-business.mjs` |
| 29A | Engineering Standards governance document; Phase 27 seed script corrected | — |
| 30 | Transport & NTSA vertical | `seed-phase30-transport-ntsa.mjs` |

---

## What Was Done in Phase 30

Phase 30 populated the Transport & NTSA domain of the Canonical Knowledge Model with zero architecture changes.

### Deliverables

| Layer | Count | Detail |
|---|---|---|
| Taxonomy categories | 8 | `transport` + 7 sub-categories |
| Organisations | 3 | NTSA, Ministry of Roads and Transport, KRA |
| Locations | 6 | NTSA HQ Nairobi, NTSA Mombasa, Kisumu, Nakuru, Eldoret, Huduma Centre Nairobi |
| Contacts | 6 | NTSA toll-free 0800 723 723, TIMS portal, eCitizen, NTSA email, Kenya Police 999, road safety hotline |
| Laws | 4 | Traffic Act Cap. 403, NTSA Act 2012, Traffic Regulations 2012, Road Transport Safety Regulations |
| Workflows | 14 | Driving licence application, renewal, duplicate, smart upgrade, vehicle registration, transfer, logbook search, logbook replacement, vehicle inspection, number plate replacement, PSV licensing, driving test booking, vehicle ownership search, TIMS account registration |
| Services | 14 | One per workflow, all linked to NTSA org and workflow FK |
| Life events | 4 | Driving licence expiring, buying second-hand vehicle, vehicle inspection due, first driving licence |
| Knowledge articles | 6 | Licence renewal guide, buying used vehicle safely, understanding TIMS, vehicle transfer fraud guide, road safety rights, lost logbook guidance |
| Offline pack | 1 | `ke-transport-offline-pack` (version 30.0.0) |

### Engineering Audit Results

| Check | Result |
|---|---|
| Node.js syntax check | PASSED |
| Stale-field grep | CLEAN |
| Enum audit (all tables) | PASSED |
| notNull() field audit | PASSED (expiresAt fixed during audit) |

---

## Next Task: Phase 31 — Land & Housing Vertical Slice

**Priority:** High  
**Effort:** Same as Phase 30 (one seed script, no code changes)  
**Reference pattern:** `scripts/seed-phase30-transport-ntsa.mjs`

### Scope

Create `scripts/seed-phase31-land-housing.mjs` following the exact Phase 30 pattern.

| Layer | Land & Housing Content |
|---|---|
| **Taxonomy** | `land`, `land.title-search`, `land.title-deed`, `land.nlc-complaint`, `land.eviction`, `land.land-rates`, `land.succession` |
| **Organisations** | Ministry of Lands & Physical Planning, National Land Commission (NLC), Kenya Revenue Authority (already exists) |
| **Locations** | Ardhi House Nairobi, NLC HQ Nairobi, County Land Registries (Mombasa, Kisumu, Nakuru) |
| **Contacts** | Ardhi House helpline, NLC toll-free, eCitizen portal (land services) |
| **Laws** | Land Registration Act 2012, Land Act 2012, National Land Commission Act 2012, Community Land Act 2016 |
| **Workflows** | Land Title Search (3 steps), Title Deed Application (5 steps), NLC Complaint (4 steps), Eviction Defence (5 steps), Land Rates Payment (3 steps), Succession/Inheritance (5 steps) |
| **Articles** | Land title search guide, eviction rights guide, NLC complaint guide, land succession guide |
| **Offline Pack** | `ke-land-offline-pack` |

### Mandatory Pre-Flight Checklist (Engineering Standards Part VIII)

Before writing a single line of the seed script:

1. Read `drizzle/schema.ts` — the authoritative schema source.
2. Read `scripts/seed-phase30-transport-ntsa.mjs` — the canonical reference pattern.
3. Read `references/ENGINEERING-STANDARDS.md` — the 12-part governance document.
4. Verify every column name against the schema before use.
5. Verify every enum value against the schema before use.
6. Confirm all `notNull()` fields are present in every INSERT.
7. Run `node --input-type=module --check < scripts/seed-phase31-land-housing.mjs` before committing.
8. Run the stale-field grep before committing.

### Canonical Pattern Rules

- **FK resolution:** `SELECT id FROM ckm_organisations WHERE slug = ?` after every org insert. Never assume auto-increment IDs.
- **Workflow steps:** `INSERT IGNORE` with numeric `workflowId` FK.
- **Offline pack:** Always include `expiresAt` as a proper column (not just in metadata). It is `notNull()`.
- **Metadata:** All human-readable labels, descriptions, tags go in the `metadata` JSON column.
- **orgType enum:** `"government"` | `"private"` | `"ngo"` | `"healthcare"` | `"judicial"` | `"educational"` | `"financial"` | `"utility"` | `"police"` | `"huduma"` | `"professional"`.
- **locationType enum:** `"office"` | `"hospital"` | `"court"` | `"police_station"` | `"school"` | `"bank"` | `"utility"` | `"huduma_centre"` | `"ngo"` | `"other"`.
- **urgency enum:** `"immediate"` | `"within_30_days"` | `"within_90_days"` | `"anytime"`.

---

## Remaining Domains After Phase 31

| Phase | Domain | Key Workflows |
|---|---|---|
| 32 | Employment & Labour | NSSF registration, unfair dismissal, ELRC, work permit |
| 33 | Education | KCSE registration, HELB loan, university admission |
| 34 | Legal Aid | Free legal aid, court filing, bail application, small claims |
| 35 | Immigration | Work permit, alien ID, citizenship, refugee status |
| 36 | Finance & Banking | Mobile money disputes, CRB clearance, SACCO |
| 37 | Agriculture | Land registration, crop insurance, subsidies |
| 38 | Social Protection | Inua Jamii, NHIF indigent, disability benefits |

---

## Architecture Constraints (Non-Negotiable)

The architecture is frozen. The following are permanently prohibited:

- New database tables
- New tRPC routers
- New UI pages or components
- Changes to `drizzle/schema.ts`
- Changes to existing routers or UI components

All work is Category 1 (Knowledge Population) only. The existing `WorkflowRenderer`, `KnowledgeBase`, and `WorkflowDetail` components render all new content automatically.

The canonical seed script reference is `scripts/seed-phase30-transport-ntsa.mjs`. Do not copy from `seed-phase27-identity.mjs` (it was an authoring error, now corrected, but Phase 30 is the most recent and cleanest reference).
