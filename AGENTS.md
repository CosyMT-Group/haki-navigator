# HAKI Navigator — Mandatory Development Instruction

## Database-First / Zero-Hardcoded-Information Rule

**Status:** Mandatory repository-level development rule.  
**Scope:** The entire HAKI Navigator repository and every future coding task.

HAKI Navigator is a database-driven platform. Code defines application behavior, structure, presentation, and interaction. **Supabase/PostgreSQL is the authoritative source for HAKI platform information.**

If information represents real-world HAKI knowledge or database-managed platform data, it **MUST** be retrieved from the canonical database and data architecture. Developers and AI agents **MUST NOT** create hardcoded duplicates of database information or a second source of truth.

The detailed architectural reference remains [`references/FROZEN_DATABASE_FIRST_RULE.md`](references/FROZEN_DATABASE_FIRST_RULE.md). This file is the mandatory repository-level instruction that applies that reference before implementation work begins.

## Project-wide coverage

This rule applies to all HAKI Navigator work, including frontend, backend, React, tRPC, APIs, Supabase, PostgreSQL, organizations, businesses, institutions, services, locations, contacts, journeys, emergency, public participation, polls, announcements, notices, directories, search, dashboards, metrics, notifications, AI, knowledge, relationships, and all future domains and features.

## Required development gate

Before **any** HAKI Navigator implementation, fix, refactor, feature, page, component, router, schema-adjacent change, integration, or UI change, the developer or AI agent must complete this sequence:

1. **CHECK RULE** — Read and follow this instruction and the detailed frozen rule.
2. **IDENTIFY DATA** — Identify every piece of information the requested feature will display, calculate, store, or use.
3. **CLASSIFY INFORMATION** — Distinguish legitimate static UI from database-managed or real-world HAKI information.
4. **IDENTIFY CANONICAL SOURCE** — Locate the authoritative Supabase/PostgreSQL table, relation, canonical service, or approved external source path.
5. **CHECK EXISTING DATA PATH** — Inspect existing schema, data-access helpers, backend/API/tRPC procedures, and typed frontend queries.
6. **REUSE** — Reuse the existing canonical architecture whenever it meets the need; do not create a duplicate record, list, map, count, or data path.
7. **IMPLEMENT** — Connect the UI through the canonical flow: `Supabase/PostgreSQL → backend/data access → API/tRPC → React query → UI`.
8. **REMOVE HARDCODED DUPLICATES** — Do not introduce or retain contradictory production information in source code.
9. **VERIFY DATABASE FLOW** — Verify loading, empty, unavailable, and error states; prove that a database create, update, or removal is reflected in the UI after reload.
10. **PERFORM HARDCODE AUDIT** — Search the changed path for static data, sample records, mock metrics, duplicate facts, and silent fallback behavior before declaring the task complete.

If a canonical source cannot be identified, **STOP and investigate**. Do not invent, fabricate, seed into runtime behavior, hardcode, or substitute the information. A data-contract or migration proposal requires separate explicit approval before it is implemented.

## Prohibited production behavior

The following production pattern is prohibited:

> **Database/API failure or zero rows → hardcoded HAKI information**

Database failure, missing data, or unavailable source material must produce an appropriate loading, empty, unavailable, or error state. It must not silently render fabricated or static HAKI records, including organizations, products, services, locations, contacts, requirements, journeys, notices, polls, announcements, events, metrics, counts, badges, verification state, reviews, rankings, or real-world knowledge.

## Static UI exception

Legitimate static UI may remain hardcoded when it does not represent HAKI-managed or real-world information. This includes headings, labels, buttons, navigation labels, generic instructions, generic loading/error/empty messages, styling, layout, icons, presentation behavior, and technical constants.

The exception never permits embedding HAKI platform information that belongs in the canonical architecture.

## Completion standard

No implementation is complete until its canonical source is documented or self-evident in the existing data architecture, its data flow is verified end-to-end, contradictory hardcoded information is absent, and a focused hardcode audit has been performed.

## Future-session rule

For every future request of the form **“Continue HAKI Navigator and build/fix X,”** begin with this gate:

> **CHECK DATABASE-FIRST RULE → IDENTIFY DATA → IDENTIFY CANONICAL SOURCE → CHECK EXISTING DATA PATH → REUSE → IMPLEMENT → REMOVE HARDCODED DUPLICATES → VERIFY DATABASE FLOW → PERFORM HARDCODE AUDIT**

No database source identified means no hardcoded information and no implementation until the source is investigated.
