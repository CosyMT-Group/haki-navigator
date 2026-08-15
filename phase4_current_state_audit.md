# HAKI Navigator Phase 4: Current State Audit

## Overview
This audit document captures the repository inventory, route mapping, and section classification for Phase 4 (Organization Knowledge Cards & Intelligence Profiles).

## Repository & Route Inventory
- **Route:** `/directory/:slug` → `client/src/pages/BusinessProfile.tsx`
- **Backend Router:** `server/routers/businesses.ts`
- **Database Schema:** `drizzle/schema.ts` (`business_profiles`, `business_service_offerings`, `business_feedback`, `business_locations`, etc.)
- **Seed Data:** `server/seeds/businesses.ts` (contains Co-operative Bank of Kenya, Muthokonjo Paints & Cement, Safaricom PLC, KCB Bank, etc.)

## Section Classification Matrix
| Profile Section | Implementation Type | Data Source | Scoping Mechanism | Status |
| --- | Database / API-Backed | `business_profiles` / `SAMPLE_BUSINESSES` | Route slug / ID | Verified |
| Products & Services | Database / Memory Fallback | `business_service_offerings` | Organization ID | Reconciled |
| Locations & Depots | Database / Memory Fallback | `business_locations` | Organization ID | Scoped |
| Ask HAKI Knowledge | API / Procedural | Router runtime helper | Organization slug / entity type | Scoped |
| Trust & Provenance | Database / Computed | `businessClaims` / Intelligence score | Organization ID | Verified |
| Analytics & Metrics | Computed | Aggregated runtime events | Organization ID | Verified |
