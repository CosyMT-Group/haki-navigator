# Next Session — Knowledge Population 14: Tourism, Culture & Heritage

## Architecture Freeze Notice
The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is Knowledge Population governed by the frozen architecture. Do not redesign, extend, or modify any table, router, or UI component.

## Current Status
- **Last completed:** Knowledge Population 13 — Utilities & Infrastructure (`seed-kp13-utilities-infrastructure.mjs`)
- **Canonical reference pattern:** `scripts/seed-kp13-utilities-infrastructure.mjs`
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
| KP 12 | Public Finance & Revenue | Complete |
| KP 13 | Utilities & Infrastructure | **Complete** |
| **KP 14** | **Tourism, Culture & Heritage** | **Next** |
| KP 15 | Elections & Democracy | Queued |

## Next Task: Knowledge Population 14 — Tourism, Culture & Heritage

### Script to create
`scripts/seed-kp14-tourism-culture-heritage.mjs`

### Canonical reference
`scripts/seed-kp13-utilities-infrastructure.mjs`

### Scope

**Taxonomy slug:** `tourism`

**Sub-categories:**
- `tourism.visa-tourist` — Tourist visa, e-visa application
- `tourism.national-parks` — KWS park entry, wildlife permits
- `tourism.cultural-sites` — NMK cultural site permits, heritage site visits
- `tourism.tour-operator` — Tour operator licensing (TRA)
- `tourism.hotel-licensing` — Hotel/restaurant licensing (TRA)
- `tourism.arts-culture` — Kenya Film Classification Board, arts licensing
- `tourism.sports` — Sports Kenya facility booking, sports federation registration

**Organisations (5):**
- Tourism Regulatory Authority (TRA)
- Kenya Wildlife Service (KWS)
- National Museums of Kenya (NMK)
- Kenya Tourism Board (KTB)
- Kenya Film Classification Board (KFCB)

**Workflows (7):**
1. Kenya e-Visa application (4 steps)
2. KWS national park entry permit (3 steps)
3. Tour operator licence application (4 steps)
4. Hotel/restaurant classification (4 steps)
5. NMK cultural site visit/research permit (3 steps)
6. KFCB film classification certificate (4 steps)
7. Tourist complaint to TRA (3 steps)

**Laws (4):**
- Tourism Act 2011
- Wildlife Conservation & Management Act 2013
- National Museums and Heritage Act 2006
- Kenya Film and Stage Plays Act Cap. 222

**Life events (4):**
- Visiting Kenya as a tourist (visa, parks)
- Starting a tour operator business
- Filming in Kenya (documentary, commercial)
- Reporting a tourism-related complaint

**Articles (5):**
- Kenya e-Visa guide for tourists
- KWS national parks entry guide
- Tour operator licensing guide
- KFCB film classification guide
- Tourist rights and complaint guide

**Offline pack:** `ke-tourism-offline-pack` (version kp14.0.0)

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
