# Haki Navigator Engineering Standards (HES)

**Status:** Permanent Governance Document

This becomes one of the permanent constitutional documents alongside:
- Architecture Constitution
- Implementation Constitution
- Developer Handover
- Knowledge Operations Manual

This new document becomes the engineering bible. It doesn't introduce architecture. It tells every future developer exactly how to work inside the frozen architecture.

---

## Purpose

The Haki Navigator Core Architecture is complete and frozen.

This document defines the engineering standards that govern every implementation, every pull request, every knowledge population exercise, every UI enhancement, every workflow, and every production deployment.

It complements the Architecture Constitution by defining how work is performed, not how the architecture is designed. These standards apply to every contributor regardless of role.

---

## Part I — The Engineering Constitution

Every implementation must satisfy five principles.

### Principle 1 — Architecture is Frozen
No contributor may introduce:
- new architectural layers
- new platform engines
- new foundational database models
- duplicate sources of truth

If a requirement cannot be implemented using **CKM**, **Governance**, **OPS**, **UDRE**, or **PCP**, then an Architecture Review is mandatory.

### Principle 2 — Canonical Source Rule
Never infer structure. The only authoritative sources for implementation are:
- `drizzle/schema.ts`
- Shared types (`shared/`)
- Current routers (`server/routers/`)

Never use old seed scripts as schema documentation. Never invent fields. Never guess enums.

### Principle 3 — Zero Hardcoding
Nothing civic may be hardcoded. Everything must originate from one of the platform pillars:

| Information | Source |
|---|---|
| Workflows | CKM |
| Rules | UDRE |
| Feature flags | PCP |
| Configuration | PCP |
| Operational signals | OPS |
| Knowledge | CKM |
| Sources | Governance |
| Permissions | tRPC |

### Principle 4 — Data First
Every feature follows:
**Knowledge → Rules → Rendering → Experience**

Never:
**UI → Business Logic → Database**

### Principle 5 — Explainability
Every citizen-visible decision must be explainable.
- No hidden rules.
- No invisible eligibility.
- No unexplained failures.

---

## Part II — Canonical Source Rule

Developers must never infer schema. The only authoritative references are:
- `drizzle/schema.ts`
- `shared/*`
- `server/routers/*`

Historical seed scripts must never be treated as schema documentation. Developers must verify column names, enum values, foreign keys, and `notNull` fields against the canonical schema before implementation.

---

## Part III — Database Standards

The schema is canonical. Never invent columns or enums. Always verify against `drizzle/schema.ts` before writing migrations, seed scripts, routers, or queries.

### Foreign Keys
Never use slugs when integer IDs are required. Resolve IDs first via `SELECT`, then insert.

### Enums
Enums must never be invented. Always use schema enums exactly as defined in `drizzle/schema.ts`.

### JSON
Human-readable metadata belongs inside the `metadata` JSON column where designed. Never create parallel columns for description, taxonomy slugs, or content slugs if the schema uses a JSON blob.

### Idempotency
All seed scripts must safely rerun. Preferred patterns are `INSERT IGNORE` and `ON DUPLICATE KEY UPDATE` where appropriate.

---

## Part IV — Knowledge Standards

Knowledge follows the Knowledge Operations Manual. Implementation teams may not bypass the governance flow:

**Research → Editorial → Legal Review → Verification → Publication**

Knowledge is never inserted directly into production without governance. No shortcut is permitted.

---

## Part V — Feature Implementation Standards

Every feature must begin with an Implementation Declaration. It must specify:
- CKM entities
- Taxonomy location
- UDRE decision keys and rules
- OPS telemetry and events
- PCP feature flags
- Permissions
- Offline behaviour
- Analytics

**No declaration → No implementation.**

---

## Part VI — UI Standards

React is a rendering engine. React contains no civic logic.

React consumes:
**CKM → UDRE → OPS → PCP**

All pages should automatically adapt when knowledge changes. The UI renders data. It never determines policy.

---

## Part VII — API Standards

Routers expose data. They never contain civic policy.
- Policy belongs in **UDRE**.
- Knowledge belongs in **CKM**.
- Operations belong in **OPS**.
- Configuration belongs in **PCP**.

---

## Part VIII — Seed Script Standards

This section is extremely important. Forensic analysis has proven that historical scripts can contain authoring errors.

The canonical schema is always `drizzle/schema.ts`. Never historical scripts.

Every seed script must:
- resolve foreign keys
- verify enums
- verify `notNull` columns
- support jurisdictions
- support governance
- support offline packs
- support translations
- be safely rerunnable
- never assume schema

The canonical reference implementation is always the latest verified seed script (e.g., `seed-phase29-health-business.mjs`).

---

## Part IX — Testing Standards

Every feature must verify the following before merge:
- TypeScript compilation
- Router contracts
- CKM rendering
- UDRE execution
- OPS telemetry and events
- PCP flags and evaluation
- Offline behaviour and support
- Accessibility

---

## Part X — Pull Request Standards

Every PR must answer:
- Architecture affected?
- Knowledge affected?
- Rules affected?
- Governance affected?
- OPS affected?
- PCP affected?
- Offline affected?
- Documentation updated?

If documentation changes are required, they are part of the same PR. No PR is complete without documentation updates where applicable.

---

## Part XI — Documentation Standards

Every completed phase must review and update:
- `NEXT_SESSION.md`
- `Developer Handover`
- `Knowledge Operations Manual` (if operational process changed)
- `Engineering Standards` (if implementation standards improved)
- `CHANGELOG` (if applicable)

Documentation is part of the deliverable.

---

## Part XII — Golden Rule

When uncertain, developers must consult, in this order:
1. Architecture Constitution
2. Implementation Constitution
3. Engineering Standards
4. Knowledge Operations Manual
5. Developer Handover
6. `drizzle/schema.ts`

Never copy historical implementations blindly. Never infer architecture. Never duplicate business logic.

---

## Part XIII — Trust Intelligence Infrastructure (TII)

**CAPABILITY STATUS: COMPLETE, CERTIFIED, AND FROZEN** *(EARB Certification: 2026-06-28)*

The Trust Intelligence Infrastructure (TII) is a fully certified, permanently frozen foundational capability operating within the frozen architecture. The EARB Final Acceptance Report (`references/TII-EARB-FINAL-ACCEPTANCE-REPORT.md`) granted certification on 2026-06-28 with an Overall Maturity Score of 4.4/5.0 and zero Critical or High severity gaps.

The 15-document Completion Constitution is fully satisfied. The master certification document is `references/TII-COMPLETION-15-FINAL-DECLARATION.md`.

When implementing or extending TII features, engineers MUST:
1. Consult the **Master Certification** (`references/TII-COMPLETION-15-FINAL-DECLARATION.md`) for a comprehensive overview of all certified compliance domains.
2. Consult the **TII Completion Constitution** (`references/TII-COMPLETION-01-CONSTITUTION.md`) for the governance lifecycle.
3. Consult the **Institutional Knowledge Guide** (`references/TII-COMPLETION-14-INSTITUTIONAL-KNOWLEDGE.md`) to understand the underlying mathematics and anti-patterns (e.g., prohibiting subjective text in score calculations).
4. Adhere to the blueprints established in `TII-ITERATION-01.md` through `TII-ITERATION-20.md`.
5. Ensure all Trust Signals are ingested with a cryptographic `provenanceHash` via the OPS pillar.
6. Ensure all scoring logic is executed asynchronously via the UDRE and never calculated on the fly in the React UI.

---

## Final Declaration

Haki Navigator is a permanent Civic Operating System.

The Haki Navigator Core Architecture is permanent and no longer evolving. Future success depends on:
- engineering discipline
- knowledge quality
- governance
- operational excellence

—not additional architecture.

Every contributor is a custodian of the architecture. No implementation may compromise the principles established by the Architecture Constitution.
