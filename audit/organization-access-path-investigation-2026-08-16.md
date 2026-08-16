# Organization Access Path Investigation — 2026-08-16

This read-only report investigates how organizations such as KCB Bank, Safaricom, and Muthokinju are accessed across the platform under the database-first architecture.

## 1. Access Route & Component Architecture
- **Route Definition**: Individual organization profiles are served via `/directory/:slug` in `client/src/App.tsx`, mapped to the `BusinessProfile` component (`client/src/pages/BusinessProfile.tsx`).
- **Data Fetching Contract**: The page invokes `trpc.businesses.getBusinessProfile.useQuery({ slug })`, which queries the canonical `business_profiles` PostgreSQL table by slug or ID.
- **Directory Discovery**: Users discover organizations through the Business Directory landing page (`/directory`), sector explore views (`/directory/explore`), or global search suggestions.

## 2. Database-First Integrity & Fallbacks
- **No Hardcoded Fallbacks**: Per project governance, organization data (logos, offerings, announcements, branches) is fetched directly from the database without index-0 fallback leakage or Muthokinju homogenization.
- **Slugs**: Organizations are accessed using unique URL slugs stored in the database (e.g., `kcb-bank-kenya`, `safaricom-plc`, `muthokinju-hardware`).

## 3. Conclusion
The access path for KCB, Safaricom, and other organizations is fully operational through standard directory routing and database queries. No code changes are required.
