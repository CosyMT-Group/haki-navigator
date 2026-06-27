# NEXT_SESSION.md — Haki Navigator

> The architectural phase sequence concluded with Phase 28 (Architecture Freeze). All subsequent work is Knowledge Population governed by the frozen architecture and the Engineering Standards (HES).

## Session Status

| Item | Value |
|---|---|
| Last completed | Knowledge Population 11 — County Government |
| Seed script | `scripts/seed-kp11-county-government.mjs` |
| Commit | latest on `main` |
| Canonical reference | `scripts/seed-kp11-county-government.mjs` |

## Next Task: Knowledge Population 12 — Public Finance & Revenue

**Script to create:** `scripts/seed-kp12-public-finance-revenue.mjs`

**Canonical reference pattern:** `scripts/seed-kp11-county-government.mjs`

### Scope

| Layer | Content |
|---|---|
| Taxonomy | `public-finance` + sub-categories: `kra-pin`, `income-tax`, `vat`, `customs`, `excise`, `tax-dispute`, `government-procurement` |
| Organisations | Kenya Revenue Authority (KRA), National Treasury, Public Procurement Regulatory Authority (PPRA), Auditor General, Controller of Budget |
| Locations | KRA Times Tower HQ, KRA Mombasa, KRA Kisumu, National Treasury HQ (Treasury Building), PPRA HQ |
| Contacts | KRA Contact Centre 020 4999999, iTax portal, KRA toll-free 0800 720 469, National Treasury website, PPRA website |
| Laws | Kenya Revenue Authority Act 1995, Income Tax Act Cap. 470, VAT Act 2013, Tax Procedures Act 2015, Public Procurement and Asset Disposal Act 2015 |
| Workflows | KRA PIN registration (3 steps), income tax return filing (4 steps), VAT registration (3 steps), customs import declaration (4 steps), tax dispute/objection (4 steps), government tender application (5 steps), tax compliance certificate (3 steps) |
| Articles | KRA PIN guide, income tax guide, VAT guide, tax dispute rights guide, government procurement guide |
| Offline pack | `ke-public-finance-offline-pack` (version kp12.0.0) |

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
| KP 11 | County Government | Complete |
| **KP 12** | **Public Finance & Revenue** | **Next** |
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
