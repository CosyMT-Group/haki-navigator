# Next Session — Knowledge Population 13: Utilities & Infrastructure

## Architecture Freeze Notice
The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is Knowledge Population governed by the frozen architecture. Do not redesign, extend, or modify any table, router, or UI component.

## Current Status
- **Last completed:** Knowledge Population 12 — Public Finance & Revenue (`seed-kp12-public-finance-revenue.mjs`)
- **Canonical reference pattern:** `scripts/seed-kp12-public-finance-revenue.mjs`
- **Commit:** pushed to `main`

## Knowledge Population Progress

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
| KP 11 | County Government | Complete |
| KP 12 | Public Finance & Revenue | **Complete** |
| **KP 13** | **Utilities & Infrastructure** | **Next** |
| KP 14 | Tourism, Culture & Heritage | Queued |
| KP 15 | Elections & Democracy | Queued |

## Next Task: Knowledge Population 13 — Utilities & Infrastructure

### Script to create
`scripts/seed-kp13-utilities-infrastructure.mjs`

### Canonical reference
`scripts/seed-kp12-public-finance-revenue.mjs`

### Scope

**Taxonomy slug:** `utilities`

**Sub-categories:**
- `utilities.electricity` — KPLC new connection, billing dispute, power outage
- `utilities.gas` — LPG safety, gas connection
- `utilities.telecoms` — SIM registration, number portability, CA complaint
- `utilities.roads` — KeNHA road complaint, road works permit
- `utilities.housing` — NHC affordable housing, Boma Yangu registration
- `utilities.postal` — Posta Kenya services
- `utilities.broadband` — CA broadband complaint, fibre connection

**Organisations (6):**
- Kenya Power & Lighting Company (KPLC)
- Kenya National Highways Authority (KeNHA)
- Communications Authority of Kenya (CA)
- National Housing Corporation (NHC)
- Kenya Pipeline Company (KPC)
- Posta Kenya

**Workflows (7):**
1. KPLC new electricity connection (4 steps)
2. KPLC billing dispute (3 steps)
3. CA consumer complaint — telecoms (4 steps)
4. SIM card registration (3 steps)
5. Boma Yangu affordable housing registration (4 steps)
6. KeNHA road defect complaint (3 steps)
7. NHC housing application (4 steps)

**Laws (4):**
- Energy Act 2019
- Kenya Information and Communications Act 1998 (Cap. 411A)
- Housing Act Cap. 117
- Kenya Roads Act 2007

**Life events (4):**
- Moving to new premises (electricity connection)
- Overcharged on electricity bill
- Mobile network/internet service complaint
- Applying for affordable housing

**Articles (5):**
- KPLC connection and billing rights guide
- CA telecoms complaint guide
- Boma Yangu affordable housing guide
- SIM registration guide
- KeNHA road complaint guide

**Offline pack:** `ke-utilities-offline-pack` (version kp13.0.0)

## Engineering Pre-Flight Checklist (mandatory before writing)
1. Read `drizzle/schema.ts` — do not rely on memory
2. Verify all `orgType`, `locationType`, `contactType`, `lawType`, `actionType`, `serviceType`, `urgency` enum values
3. Resolve all FK integers via `SELECT id FROM ... WHERE slug = ?` — never use slug strings as FK values
4. Confirm `version` and `expiresAt` are proper columns in offline pack INSERT (both `notNull()`)
5. Run Node.js syntax check before committing
6. Run stale-field grep before committing
7. Run enum audit before committing

## Governance Stack
| Document | File |
|---|---|
| Architecture Constitution | `references/IMPLEMENTATION-CONSTITUTION.md` |
| Engineering Standards (HES) | `references/ENGINEERING-STANDARDS.md` |
| Developer Handover | `handover.md` |
| Knowledge Operations Manual | `references/KNOWLEDGE-OPERATIONS-MANUAL.md` |
| Platform Operations Manual | `references/PLATFORM-OPERATIONS-MANUAL.md` |
| Documentation Index | `references/PROJECT-DOCUMENTATION-INDEX.md` |
