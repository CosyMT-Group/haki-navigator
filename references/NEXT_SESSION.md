# NEXT_SESSION.md — Haki Navigator

> The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is Knowledge Population governed by the frozen architecture and the Engineering Standards (HES).

## Session Status

| Item | Value |
|---|---|
| Last completed | Knowledge Population 10 — Immigration & Foreign Affairs |
| Seed script | `scripts/seed-kp10-immigration-foreign-affairs.mjs` |
| Commit | latest on `main` |
| Canonical reference | `scripts/seed-kp10-immigration-foreign-affairs.mjs` |

## Next Task: Knowledge Population 11 — County Government

**Script to create:** `scripts/seed-kp11-county-government.mjs`

**Canonical reference pattern:** `scripts/seed-kp10-immigration-foreign-affairs.mjs`

### Scope

| Layer | Content |
|---|---|
| Taxonomy | `county-govt` + sub-categories: `single-business-permit`, `county-rates`, `county-health`, `county-planning`, `county-complaint`, `devolution`, `ward-fund` |
| Organisations | Council of Governors (CoG), Commission on Revenue Allocation (CRA), Controller of Budget (CoB), Nairobi City County, Mombasa County, Kisumu County |
| Locations | CoG HQ (Nairobi), CRA HQ, CoB HQ, Nairobi City Hall, Mombasa County HQ, Kisumu County HQ |
| Contacts | CoG main line, CRA toll-free, CoB website, Nairobi County 020 2222111, eCitizen county portal |
| Laws | County Governments Act 2012, Urban Areas and Cities Act 2011, Public Finance Management Act 2012, Intergovernmental Relations Act 2012, Constitution Chapter 11 |
| Workflows | Single business permit renewal (4 steps), county land rates payment (3 steps), county health facility registration (4 steps), county planning permit (5 steps), county service complaint (3 steps), ward development fund application (4 steps), county budget participation (3 steps) |
| Articles | County services guide, single business permit guide, county rates guide, county complaint guide, devolution rights guide |
| Offline pack | `ke-county-govt-offline-pack` (version kp11.0.0) |

### Pre-flight Checklist (Engineering Standards §VIII)
- [ ] Read `drizzle/schema.ts` — do not rely on memory
- [ ] Use only confirmed column names as Drizzle insert keys
- [ ] Resolve all FK integers via `SELECT id FROM ... WHERE slug = ?`
- [ ] Verify all enum values against schema before writing
- [ ] Confirm `version` and `expiresAt` as proper columns in offline pack INSERT
- [ ] Run Node.js syntax check before committing
- [ ] Run stale-field grep before committing
- [ ] Run enum audit before committing

## Knowledge Population Queue

| Track | Domain | Status |
|---|---|---|
| KP 01 | Transport & NTSA | Complete |
| KP 02 | Land & Housing | Complete |
| KP 03 | Education & Skills | Complete |
| KP 04 | Employment & Labour | Complete |
| KP 05 | Justice & Legal Services | Complete |
| KP 06 | Agriculture | Complete |
| KP 07 | Environment & Climate | Complete |
| KP 08 | Water & Sanitation | Complete |
| KP 09 | Social Protection | Complete |
| KP 10 | Immigration & Foreign Affairs | Complete |
| **KP 11** | **County Government** | **Next** |
| KP 12 | Public Finance & Revenue | Queued |
| KP 13 | Utilities & Infrastructure | Queued |
| KP 14 | Tourism, Culture & Heritage | Queued |
| KP 15 | Elections & Democracy | Queued |

## Governance Stack

| Document | File | Status |
|---|---|---|
| Architecture Constitution | `references/IMPLEMENTATION-CONSTITUTION.md` | Frozen |
| Developer Handover | `handover.md` | Current |
| Knowledge Operations Manual | `references/KNOWLEDGE-OPERATIONS-MANUAL.md` | Current |
| Engineering Standards (HES) | `references/ENGINEERING-STANDARDS.md` | Current |
| Documentation Index | `references/PROJECT-DOCUMENTATION-INDEX.md` | Current |
| This file | `references/NEXT_SESSION.md` | Current |
