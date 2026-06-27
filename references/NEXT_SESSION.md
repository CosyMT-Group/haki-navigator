# NEXT_SESSION.md — Phase 30 Handover

**Last completed phase:** Phase 29A — Engineering Standards & Governance Consolidation
**Date:** June 2026
**Status:** Architecture frozen. Governance stack complete. All future work is Category 1 (Knowledge Population), Category 2 (Feature Implementation), Category 3 (UX Refinement), or Category 4 (Production Hardening).

---

## What Was Done in Phase 29A

Phase 29A is a documentation-only phase. It introduces zero architecture changes, zero new tables, zero new routers, and zero new UI pages.

### Deliverables

| File | Action | Description |
|---|---|---|
| `references/ENGINEERING-STANDARDS.md` | **Created** | Permanent 12-part engineering governance document (HES) |
| `handover.md` | **Updated** | Added Engineering Standards section (§3A) and updated §6 to reference the correct canonical seed script |
| `references/NEXT_SESSION.md` | **Updated** | This file |

### What the Engineering Standards Document Contains

The Haki Navigator Engineering Standards (HES) is a 12-part permanent governance document:

| Part | Title | Key Rule |
|---|---|---|
| I | Engineering Constitution | Architecture is frozen; five principles govern all work |
| II | Canonical Source Rule | `drizzle/schema.ts` is the only authoritative schema reference |
| III | Database Standards | Never invent columns or enums; resolve FKs; idempotent seeds |
| IV | Knowledge Standards | Research → Editorial → Legal → Verification → Publication |
| V | Feature Implementation Standards | Implementation Declaration required before any feature |
| VI | UI Standards | React renders; React never contains civic logic |
| VII | API Standards | Routers expose data; policy belongs in UDRE |
| VIII | Seed Script Standards | Lessons from Phase 27 forensic analysis codified permanently |
| IX | Testing Standards | 8 verification gates before merge |
| X | Pull Request Standards | 8 mandatory PR questions |
| XI | Documentation Standards | Documentation is part of every deliverable |
| XII | Golden Rule | Consult the 6-document hierarchy when uncertain |

### Why This Phase Was Necessary

The Phase 27 forensic analysis (completed in the same session as Phase 29) proved that historical seed scripts can contain authoring errors — field names that never existed in the schema. The Engineering Standards document permanently codifies the lessons learned so that no future contributor repeats the same mistakes.

---

## Governance Stack Status

The Haki Navigator governance stack is now **complete**. All six permanent documents are in place:

| Document | File | Status |
|---|---|---|
| Architecture Constitution | `references/IMPLEMENTATION-CONSTITUTION.md` | Complete |
| Developer Handover | `handover.md` | Updated (Phase 29A) |
| Knowledge Operations Manual | `references/KNOWLEDGE-OPERATIONS-MANUAL.md` | Complete |
| Platform Operations Manual | `references/PLATFORM-OPERATIONS-MANUAL.md` | Complete |
| **Engineering Standards** | `references/ENGINEERING-STANDARDS.md` | **New (Phase 29A)** |
| Documentation Index | `references/PROJECT-DOCUMENTATION-INDEX.md` | Requires update (see below) |

---

## Next Task: Phase 30 — Transport & NTSA Vertical Slice

**Priority:** High
**Effort:** Same as Phase 29 (one seed script, no code changes)
**Reference pattern:** `scripts/seed-phase29-health-business.mjs`

### Scope

Create `scripts/seed-phase30-transport-ntsa.mjs` following the exact same pattern as Phase 29.

#### Taxonomy Categories to Add
- `transport` (top-level)
- `transport.driving-licence` — Driving licence application and renewal
- `transport.vehicle-transfer` — Motor vehicle ownership transfer
- `transport.logbook` — Logbook search and replacement
- `transport.ntsa-inspection` — Motor vehicle inspection (MVIL)
- `transport.psv-licence` — PSV licence for commercial drivers

#### Organisations to Add
- `ntsa-kenya` — National Transport and Safety Authority (NTSA)
- `kra-customs` — KRA Customs (for vehicle importation) — check if `kra-kenya` already covers this

#### Key Workflows to Implement

1. **Driving Licence Renewal** (`ke-driving-licence-renewal`)
   - Steps: Check expiry on NTSA portal → Book appointment → Attend NTSA office → Pay fee → Collect licence
   - Fee: KES 3,000 (3-year licence)
   - Official URL: https://ntsa.go.ke

2. **Motor Vehicle Transfer** (`ke-vehicle-transfer`)
   - Steps: Agree on sale → Obtain logbook → Conduct NTSA search → Sign transfer forms → Pay transfer fee → Collect new logbook
   - Fee: KES 3,000 (transfer fee)
   - Official URL: https://ntsa.go.ke

3. **Logbook Search** (`ke-logbook-search`)
   - Steps: Visit NTSA portal or office → Pay search fee → Receive vehicle history report
   - Fee: KES 300
   - Official URL: https://ntsa.go.ke

#### Laws to Add
- `traffic-act-cap-403` — Traffic Act, Cap. 403 (driving licences, vehicle registration)
- `ntsa-act-2012` — National Transport and Safety Authority Act, 2012

#### Contacts to Add
- NTSA toll-free: 0800 723 723
- NTSA portal: https://ntsa.go.ke

#### Articles to Add
- `ntsa-citizen-rights-guide` — Your rights when dealing with NTSA
- `vehicle-transfer-fraud-guide` — How to avoid vehicle transfer fraud in Kenya

### Implementation Rules (Mandatory — from Engineering Standards)

1. Use ONLY column names from `drizzle/schema.ts` — verify before writing
2. Use `ON DUPLICATE KEY UPDATE` on all inserts — safe to re-run
3. Use `INSERT IGNORE` for workflow steps (no unique slug column)
4. Fetch workflow IDs with raw SQL `SELECT` after insert — do not assume auto-increment values
5. Zero new tables, zero new routers, zero new UI pages
6. All JSON fields must be serialisable arrays or objects
7. Store human-readable metadata (name, label, description) inside the `metadata` JSON column for tables that do not have those columns
8. Valid `orgType` enum values: `"government"` | `"private"` | `"ngo"` | `"healthcare"` | `"judicial"` | `"educational"` | `"financial"` | `"utility"` | `"police"` | `"huduma"` | `"professional"`

### Files to Create
- `scripts/seed-phase30-transport-ntsa.mjs`

### Files to Update
- `todo.md` — add Phase 30 section
- `references/NEXT_SESSION.md` — update to Phase 31 after completion
- `references/PROJECT-DOCUMENTATION-INDEX.md` — add Engineering Standards row

---

## Remaining Domains After Phase 30

| Phase | Domain | Key Workflows |
|---|---|---|
| 31 | Land & Property | Title deed search, land rates, mutation |
| 32 | Education | KCSE registration, HELB loan, university admission |
| 33 | Employment & Labour | NSSF registration, unfair dismissal, ELRC |
| 34 | Legal Aid | Free legal aid, court filing, bail application |
| 35 | Immigration | Work permit, alien ID, citizenship |
| 36 | Finance & Banking | Mobile money disputes, CRB clearance, SACCO |
| 37 | Agriculture | Land registration, crop insurance, subsidies |
| 38 | Social Protection | Inua Jamii, NHIF indigent, disability benefits |

---

## Architecture Constraints (Non-Negotiable)

- **Architecture is frozen.** Do not add new tables, routers, or UI pages.
- **All content is rendered by existing components:** `WorkflowRenderer`, `KnowledgeBase`, `WorkflowDetail`, `OrganisationDetail`, `LocationFinder`, `EmergencyEngine`.
- **Column names must match `drizzle/schema.ts` exactly.** The canonical reference is `scripts/seed-phase29-health-business.mjs`. Do NOT copy from `seed-phase27-identity.mjs` (it was an authoring error, now corrected, but Phase 29 remains the cleaner reference).
- **No hardcoded data in application code.** All navigation, workflows, and organisations are driven by database rows.
- **Consult the Engineering Standards** (`references/ENGINEERING-STANDARDS.md`) before writing any seed script, router, or UI component.
