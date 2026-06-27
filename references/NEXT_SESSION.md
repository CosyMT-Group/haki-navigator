# NEXT_SESSION.md — Phase 30 Handover

**Last completed phase:** Phase 29 — Horizontal Knowledge Expansion: Healthcare & Business  
**Date:** June 2025  
**Status:** Architecture frozen. All future work is Category 1 (Knowledge Population only).

---

## What Was Done in Phase 29

Phase 29 created `scripts/seed-phase29-health-business.mjs`, a complete CKM knowledge population script for two new civic domains. It follows the exact Phase 27 pattern and uses only column names verified against `drizzle/schema.ts`.

| Layer | Healthcare (SHA) | Business & Trade |
|---|---|---|
| Taxonomy | 4 categories (health, sha-register, sha-claims, health.maternal) | 4 categories (business, biz-register, biz-permits, biz-tax) |
| Organisations | SHA, Ministry of Health, KEMSA | BRS (existing) |
| Locations | SHA HQ Nairobi, SHA Mombasa, SHA Kisumu, KNH | BRS Nairobi HQ |
| Contacts | SHA toll-free, SHA portal, SHA M-Pesa Paybill, MOH | BRS helpline, eCitizen portal |
| Laws | Social Health Insurance Act 2023, Public Health Act | Business Registration Service Act 2015, County Governments Act 2012 |
| Workflows | SHA Registration (4 steps), SHA Claims (3 steps), Maternal Health (4 steps) | Business Name Registration (5 steps), Single Business Permit (4 steps) |
| Articles | SHA citizen rights guide, Maternal health guide | Business compliance guide |
| Offline Packs | ke-health-offline-pack | ke-business-offline-pack |

**Zero architecture changes.** No new tables, routers, or UI pages. The existing `WorkflowRenderer`, `KnowledgeBase`, and `WorkflowDetail` pages render everything automatically.

---

## Next Task: Phase 30 — Transport & NTSA Vertical Slice

**Priority:** High  
**Effort:** Same as Phase 29 (one seed script, no code changes)

### Scope

Create `scripts/seed-phase30-transport-ntsa.mjs` following the exact same pattern as Phase 29.

#### Taxonomy Categories to Add
- `transport` (top-level)
- `transport.driving-licence` — Driving licence application and renewal
- `transport.vehicle-transfer` — Motor vehicle ownership transfer
- `transport.logbook` — Logbook search and replacement
- `transport.ntsa-inspection` — Motor vehicle inspection (MVIL)
- `transport.psvlicence` — PSV licence for commercial drivers

#### Organisations to Add
- `ntsa-kenya` — National Transport and Safety Authority (NTSA)
- `kra-customs` — KRA Customs (for vehicle importation) — may already exist as `kra-kenya`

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

### Implementation Rules (from Implementation Constitution)
1. Use ONLY column names from `drizzle/schema.ts` — verify before writing
2. Use `ON DUPLICATE KEY UPDATE` on all inserts — safe to re-run
3. Use `INSERT IGNORE` for workflow steps (no unique slug column)
4. Fetch workflow IDs with raw SQL after insert — do not assume auto-increment values
5. Zero new tables, zero new routers, zero new UI pages
6. All JSON fields must be serialisable arrays or objects

### Files to Create
- `scripts/seed-phase30-transport-ntsa.mjs`

### Files to Update
- `todo.md` — add Phase 30 section
- `references/NEXT_SESSION.md` — update to Phase 31 after completion

---

## Remaining Domains After Phase 30

The following domains are queued for subsequent phases, in recommended priority order:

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
- **Column names must match `drizzle/schema.ts` exactly.** The Phase 27 seed script (`seed-phase27-identity.mjs`) uses stale field names — do NOT copy from it. Use Phase 29 (`seed-phase29-health-business.mjs`) as the reference pattern.
- **No hardcoded data in application code.** All navigation, workflows, and organisations are driven by database rows.
