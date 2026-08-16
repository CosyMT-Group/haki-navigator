# Database Source-Verified Seeding Status Report

**Date:** August 16, 2026  
**Governing Standard:** `AGENTS.md`, `references/FROZEN_DATABASE_FIRST_RULE.md` & Non-Destructive Seeding Rules  
**Status:** Architecture Frozen — Production Supabase Seeding Pending Verification  

---

## Executive Summary

This report clarifies the deployment status of the source-verified Kenyan public records (`civic_polls`, `consultation_questions`, `business_announcements`, `notices`, `opportunities`). 

While the seeder implementation and script (`server/seeds/sourceVerifiedSeeder.ts`) and test fixtures are fully authored in the repository, **execution against the managed Supabase production database has not been performed or verified**. Consequently, checking Supabase will reveal that these specific rows are not yet present.

---

## 1. Pending Seeding Scope

| Canonical Table | Planned Source / Provenance | Status |
|---|---|---|
| `civic_polls` & `consultation_questions` | Commission on Revenue Allocation (CRA) Kenya & Ministry of Health (SHA) | Pending Supabase execution |
| `business_announcements` | Verified enterprise profiles in `business_profiles` | Pending Supabase execution |
| `notices` | Public Procurement Regulatory Authority (PPRA) & National Land Commission (NLC) | Pending Supabase execution |
| `opportunities` | Government of Kenya Portal & MSEA | Pending Supabase execution |

---

## 2. Next Steps for Production Seeding

To apply these source-verified records to the managed Supabase database:
1. Review the insert payload in `server/seeds/sourceVerifiedSeeder.ts`.
2. Authorize execution against the Supabase connection under an approved migration/seeding window.
3. Verify row insertion via read-only SQL query.
