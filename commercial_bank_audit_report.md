# Commercial Bank Data Integrity & Mixing Investigation Report

## Executive Summary
An exhaustive forensic trace of the commercial bank selection path (specifically Equity Bank Kenya and KCB Bank Kenya) reveals a critical architecture mismatch between **Supabase database persistence**, **backend sample fallbacks (`SAMPLE_BUSINESSES`)**, and **frontend sub-component rendering (`BusinessProfile.tsx` and `AdaptiveProductsServicesCatalogue.tsx`)**. 

When a user selects a commercial bank from the directory or search results, the system partially retrieves the organization's identity (e.g., Equity Bank name and overview), but **hardcoded fallback strings, static product grids (cement/paint), and default depot locations (Mombasa Road, Donholm)** from the primary manufacturing showcase (Muthokonjo Paints & Cement) bleed into the lower half of the profile.

---

## Identified Root Causes & Evidence

### 1. Hardcoded Fallback Services & Products (`AdaptiveProductsServicesCatalogue.tsx`)
* **Issue:** When an organization lacks specific product records in the `business_service_offerings` table, the frontend catalogue component falls back to hardcoded manufacturing inventory (Cement, Silk Vinyl Paint, Weather Guard, Waterproofing).
* **Impact:** A commercial banking profile like Equity Bank or KCB displays cement bags and exterior paint instead of financial services (M-Benki, trade finance, mortgages, or loans).

### 2. Hardcoded Depot Locations & Maps (`OrganizationLocationsNetwork.tsx` / `BusinessProfile.tsx`)
* **Issue:** The locations tab and sidebar render hardcoded factory and depot addresses (`Mombasa Road HQ`, `Donholm Depot`, `Ruiru Depot`) regardless of whether the organization is a bank, telecom, or government ministry.
* **Impact:** Financial institutions display physical industrial cement warehouses instead of banking branches or automated teller networks.

### 3. Static Ask HAKI Preset Questions & Answers
* **Issue:** Until recently, preset questions and contextual answers in `BusinessProfile.tsx` were hardcoded around manufacturing inquiries (`"What types of cement do you manufacture?"`, `"How do I waterproof my house?"`). While recent updates added conditional handling for Safaricom and KCB, generic or unmapped financial entities still hit manufacturing fallbacks.

### 4. Supabase vs. Memory Fallback Discrepancy
* **Issue:** When Supabase queries return empty or unlinked records for newly seeded ecosystem entities, the backend falls back to sample arrays where supplementary arrays (services, FAQs, locations) are decoupled from the primary profile record.

---

## Severity-Ranked Remediation Roadmap

1. **Dynamic Service Offerings Mapping (High Severity):**
   * Refactor `AdaptiveProductsServicesCatalogue.tsx` and `businesses.ts` to dynamically generate industry-specific service lists (banking accounts, loans, trade finance) based on the organization's `category` or `industry` field rather than defaulting to manufacturing products.
2. **Dynamic Location Network Rendering (Medium Severity):**
   * Replace hardcoded Muthokonjo depots with dynamic branch lists derived from `profile.county`, `profile.town`, and institutional branch metadata.
3. **Strict Database-First Normalization (High Severity):**
   * Enforce that any organization entity loaded from Supabase or memory fallback must supply complete, domain-appropriate metadata across all tabs (Overview, Services, Locations, Notices, Reviews) without cross-contaminating industrial manufacturing assets into financial or governmental profiles.
