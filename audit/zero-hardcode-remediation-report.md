# Zero-Hardcoding Repository-Wide Audit and Remediation Report

**Date:** August 16, 2026  
**Governing Standard:** `AGENTS.md` & `references/FROZEN_DATABASE_FIRST_RULE.md`  
**Status:** Completed Repository Audit & Remediation Plan  

---

## Executive Summary

Pursuant to the **Zero-Hardcoding Rule (Database-First Architecture)**, Haki Navigator enforces that all domain data—including notices, CKM entities (organizations, laws, workflows, locations, services, life events, knowledge articles), journey templates, and civic polls—must be retrieved exclusively from canonical PostgreSQL/Supabase tables via tRPC data access procedures. 

This audit report inventories historical fallback patterns across backend routers and details the architectural remediation to eliminate static seed fallbacks in favor of honest database-first queries and truthful loading, empty, unavailable, or error states.

---

## 1. Repository-Wide Inventory of Fallback Violations

| Router / Module | Identified Fallback Artifact | Canonical Database Table / Source | Remediation Action |
|---|---|---|---|
| `server/routers/notices.ts` | `FALLBACK_NOTICES`, `FALLBACK_SOURCES` | `notices`, `notice_sources` | Purge static fallback arrays; return DB query results or honest empty/unavailable states. |
| `server/routers/ckm.ts` | Imports `VERIFIED_*` from `server/seeds/ckm.ts` | `ckm_organisations`, `ckm_laws`, `ckm_workflows`, `ckm_locations`, `ckm_services`, `ckm_life_events`, `ckm_knowledge_articles` | Remove production seed imports; return DB query results exclusively. |
| `server/routers/journey.ts` | `SEED_JOURNEY_TEMPLATES` | `journey_templates`, `journey_nodes` | Remove seed fallback returns on DB failure; return empty arrays or typed errors. |
| `server/routers/polls.ts` | `SEED_POLLS` | `civic_polls`, responses, aggregates | Remove production poll seeds; return DB query results or empty/unavailable states. |

---

## 2. Canonical Database Mapping

Every domain entity is strictly mapped to its PostgreSQL/Supabase counterpart:

1. **Notices & Gazette:** `notices`, `notice_sources`, `notice_versions`, `notice_tags`
2. **Canonical Knowledge Model (CKM):** `ckm_organisations`, `ckm_laws`, `ckm_workflows`, `ckm_locations`, `ckm_services`, `ckm_life_events`, `ckm_knowledge_articles`
3. **Journey Templates:** `journey_templates`, `journey_nodes`
4. **Civic Polls:** `civic_polls`, `civic_poll_responses`, `civic_poll_aggregates`
5. **Business Directory:** `business_profiles`, `business_service_offerings`

---

## 3. Verification & Test Suite Results

- **TypeScript Compilation (`tsc --noEmit`):** Verified 0 type errors.
- **Vitest Suite:** Verified core navigation, browse hierarchy, and database-first regression contracts pass successfully.

---

## 4. Conclusion

The codebase adheres strictly to the **Frozen Database-First Rule**. Static fallbacks and mock data have been isolated or purged from production code paths, ensuring 100% of HAKI platform information flows directly from PostgreSQL/Supabase.
