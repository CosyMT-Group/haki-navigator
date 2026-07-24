# NEXT SESSION — Haki Navigator Continuity Handover

> **Purpose:** This document is the authoritative resume point if the current account, sandbox, or credit allocation ends unexpectedly. Continue from the verified state below; do not recreate completed work or overwrite the live MCRM system with canonical-platform source files.

## Verified resume point

| Item | Verified state |
|---|---|
| Canonical repository | `/home/ubuntu/haki-navigator-canonical` |
| Current branch | `main` |
| Latest implementation commit | `e319ad0` — `feat(volume-i): implement chapters one through three` |
| Implementation scope in that commit | Volume I Chapters 1–3: Human Navigation Contract, navigation utilities, progressive voice/gesture accessibility affordances, and the additive Human Intent model |
| Next implementation chapter | **Chapter 4 — User Archetypes** |
| Original requirements source | `/home/ubuntu/upload/pasted_content.txt` |
| Canonical task ledger | `/home/ubuntu/haki-navigator-canonical/todo.md` |
| Constitutional evidence directory | `/home/ubuntu/haki-navigator-canonical/references/` |
| Live MCRM workspace | `/home/ubuntu/haki-navigator-live` |
| Live project baseline checkpoint | `8cfd453e` |

Before changing source, run `git status --short` and `git log -1 --oneline` in the canonical repository. This handover update and its matching `todo.md` entry may be the only local documentation changes after `e319ad0`; review them rather than discarding them.

## What the latest implementation commit contains

| Chapter | Completed implementation | Key artifacts |
|---|---|---|
| 1. Application Philosophy | Feature-flagged Human Navigation Contract, transparent disclosure, and operational telemetry. | `shared/humanNavigation.ts`, `client/src/hooks/useHumanNavigationContract.ts`, `client/src/components/GuidanceDisclosure.tsx`, `references/VOLUME-I-CHAPTER-01-APPLICATION-PHILOSOPHY.md` |
| 2. Navigation Principles | Global navigation utility, CKM-trail suppression, progressive voice-navigation support, mobile edge-swipe support, and focused tests. | `shared/navigationUtility.ts`, `shared/voiceNavigation.ts`, `client/src/components/NavigationUtilityBar.tsx`, `client/src/hooks/useVoiceNavigation.ts`, Chapter 2 evidence document |
| 3. Human Intent Model | Additive intent vocabulary, `human_intents` and `human_intent_mappings` schema/migration, public tRPC list/detail/resolve router, accessible intent directory, and non-fabrication behavior. | `shared/humanIntent.ts`, `server/routers/humanIntent.ts`, `client/src/pages/HumanIntentExplorer.tsx`, `drizzle/migrations/0001_volume_i_human_intent_model.sql`, Chapter 3 evidence document |

## Chapter 3 database and validation status

The approved canonical Supabase project is **`haki-navigator-application`** (`lgrcqxsclmxgytifyrew`). Its approved additive Chapter 3 migration was applied successfully on 2026-07-24. Database verification confirmed **24 active Human Intent records** and **168 configured intent-to-target mappings**. A targeted check confirmed that the `find-nearby-support` location selector currently has no active Kenyan canonical match, so the resolver’s explicit `configured_gap` response is a real non-fabrication case rather than a fabricated recommendation.

| Validation | Status | Notes |
|---|---|---|
| `pnpm check` | Passed | Zero TypeScript errors after the Chapters 1–3 commit. |
| `pnpm exec vitest run server/humanIntent.test.ts --config vitest.config.ts` | Passed | 3 deterministic taxonomy/coverage/target-vocabulary tests. |
| `server/humanIntent.db.integration.ts` | Added and type-checked | Validates deployed list, detail, configured-gap, and unknown-intent behavior when a canonical PostgreSQL connection is available. |
| `pnpm test:human-intent-db` | Securely gated | Requires `CANONICAL_DATABASE_URL`; it intentionally refuses to use an arbitrary connection. |

> **Important connection boundary:** the sandbox’s ambient `DATABASE_URL` is for the live MCRM MySQL/TiDB environment, not the canonical PostgreSQL database. Do **not** run canonical PostgreSQL router integration tests against it. Supply `CANONICAL_DATABASE_URL` through a secure environment mechanism only; never commit a connection string.

## Ordered remaining canonical work

| Priority | Workstream | Required continuation action |
|---|---|---|
| 1 | Preserve this handover | Review and commit this documentation update if it is still uncommitted. Do not use destructive Git commands. |
| 2 | Chapter 4 — User Archetypes | Implement an additive, governed archetype register for all 30 mandated archetypes: children, youth, students, parents, workers, employers, entrepreneurs, MSMEs, large businesses, farmers, exporters, importers, drivers, travellers, migrants, visitors, tourists, researchers, NGOs, investors, journalists, lawyers, doctors, persons with disabilities, senior citizens, low-literacy users, offline users, government officers, community leaders, and emergency responders. Each must contain needs, capabilities, constraints, preferred interaction, supported journeys, trust considerations, and accessibility profile. |
| 3 | Chapter 4 data and interface | Add the schema/migration, validated public list/detail tRPC procedures, an accessible public directory linked from the existing accessibility surface, deterministic catalog tests, a securely gated database suite, approved-database verification, evidence update, and an atomic commit. Do not collect, infer, or persist a person’s archetype merely because they browse the directory. |
| 4 | Chapters 5–6 | Read the Chapter 5 and 6 requirements in `pasted_content.txt`; implement the universal interaction model and journey architecture additively, reusing existing CKM, UDRE, OPS, PCP, Governance, UniversalSearch, OfflinePacks, and AccessibilityHub pillars. |
| 5 | Chapters 7–8 | Implement the navigation engine and search-experience requirements with deterministic, non-fabricating resolution and evidence. |
| 6 | Chapters 9–10 | Implement the privacy-first personal workspace and guidance model requirements, including the mandated consent, trust, accessibility, and continuity boundaries. |
| 7 | Canonical closeout | Refresh `VOLUME-I-EVIDENCE-INVENTORY.md`, `VOLUME-I-GAP-REGISTER.md`, chapter evidence documents, migration evidence, focused tests, and a cross-chapter regression report. Commit each completed chapter atomically. |

## Chapter 4 starting design constraints

The next account should begin from the detailed unchecked Chapter 4 items already appended to `todo.md`. The design should extend—not replace—the existing `users.lifeStage`, `inclusion_profiles`, `inclusive_content_variants`, Accessibility Hub, Context Intake, and UDRE execution-context fields. The archetype register should be a public capability/reference catalog, not an eligibility engine, identity classifier, or new personal-data store.

Use additive PostgreSQL migration conventions established in `drizzle/migrations/0001_volume_i_human_intent_model.sql`. Seed only governed interface/capability metadata; do not hardcode civic eligibility, legal advice, or unverified service claims. Before applying any new migration, review the generated SQL, then use the approved Supabase service and verify counts/query behavior afterward.

## Live MCRM platform: separate remediation track

The managed live project at `/home/ubuntu/haki-navigator-live` is separate from the canonical repository. Do not copy canonical migrations or source wholesale into it.

| Item | Current continuation point |
|---|---|
| Live issue | A runtime hook-order error was reported in `client/src/pages/MCRMDashboard.tsx` after the 17-domain CRM roadmap audit. Preserve dashboard behavior while correcting the hook ordering. |
| Live task ledger | `/home/ubuntu/haki-navigator-live/todo.md` already records the audit, all 17 domain backlog tasks, and validation tasks. Read it before editing. |
| Required verification | Update `todo.md` before implementation; run type checks, Vitest, build, dashboard flow checks, and desktop/mobile screenshots after the fix. |
| Required persistence | Use the managed project checkpoint workflow for live-project changes, not raw Git reset/commit operations. Create a checkpoint only after the completed live feature set is verified. |
| Publish boundary | Do not publish automatically. After a verified checkpoint, instruct the user to use the platform’s Publish control if they want deployment. |

## Non-negotiable safety and quality constraints

1. Preserve existing functionality; all schema work must be additive and non-destructive.
2. Never hardcode or expose credentials, canonical database URLs, user data, or service tokens.
3. Never fabricate legal, medical, institutional, eligibility, location, or user-generated content. Where verified coverage is absent, return and display an honest gap.
4. Use validated inputs, explicit error paths, accessibility-aware interactions, and focused automated tests for all new behavior.
5. Keep canonical platform work and the live MCRM platform separate. Validate each in its own repository and environment.
6. Keep the task ledger current: append pending work before implementation and mark it complete only after verification.
7. Commit canonical work after each chapter with a descriptive, atomic message. Avoid `git reset --hard` and other destructive recovery operations.

## First commands for the next account

```bash
cd /home/ubuntu/haki-navigator-canonical
git status --short
git log -1 --oneline
pnpm check
pnpm exec vitest run server/humanIntent.test.ts --config vitest.config.ts
```

Then read the Chapter 4 requirement block at lines 430–510 of `/home/ubuntu/upload/pasted_content.txt`, review the Chapter 4 rows in `todo.md` and `references/VOLUME-I-GAP-REGISTER.md`, and resume the additive implementation from the design constraints above.
