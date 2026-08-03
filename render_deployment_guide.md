# Haki Navigator Render Deployment & Data Population Guide

This guide addresses the issues where navigation, data, and authentication are missing in the Render deployment.

## 1. Branch Configuration
Ensure Render is deploying the correct branch.
- **Current Feature Branch:** `feature/nav-search-ux-overhaul`
- **Action:** In the Render dashboard, go to **Settings** > **Branch** and set it to `feature/nav-search-ux-overhaul`.

## 2. Environment Variables
Authentication and some features rely on these variables. Ensure they are set in **Settings** > **Environment Variables**:
- `DATABASE_URL`: Your MySQL connection string.
- `JWT_SECRET`: A random secure string for session signing.
- `VITE_APP_ID`: Your application ID.
- `VITE_OAUTH_PORTAL_URL`: The URL of the OAuth portal.
- `OWNER_OPEN_ID`: Your OpenID to grant admin access to your account.

## 3. Database Migrations
The database schema must be updated to include new tables for Phases 5-9.
- **Action:** Run the following command via the Render "Shell" or as part of your build command:
  ```bash
  pnpm drizzle-kit migrate
  ```
- **Recommended Build Command:**
  ```bash
  pnpm install && pnpm build && pnpm drizzle-kit migrate
  ```

## 4. Data Population (Seeding)
The application will appear empty without seed data.
- **Action:** I have created a consolidated seed script. Run this in the Render Shell:
  ```bash
  node scripts/seed-all.mjs
  ```
- This will populate:
  - Taxonomy Categories (Navigation)
  - CKM Kenya Data (Offices, Workflows)
  - Emergency Rules
  - Journey Templates
  - Knowledge Base Articles (Phases 27-30)

## 5. Authentication & Login
If you cannot log in:
1. Ensure `VITE_OAUTH_PORTAL_URL` and `VITE_APP_ID` are correct.
2. Check that `JWT_SECRET` is consistent across restarts.
3. If the "Back" navigation is missing, it is likely because the `AppLayout` or `ContextualBackButton` changes from the feature branch are not yet deployed. Switching the branch (Step 1) will fix this.

## 6. Verification Checklist
After following the steps above, verify:
- [ ] Home page shows the "Trusted Notice Board" and "Business Directory" sections.
- [ ] Universal Search (Cmd+K) is functional.
- [ ] Navigation menu contains all taxonomy categories.
- [ ] "Back" buttons appear on detail pages.
