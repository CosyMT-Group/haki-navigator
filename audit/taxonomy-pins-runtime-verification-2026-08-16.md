# Taxonomy Pins Runtime Verification — 2026-08-16

The live preview was opened at `/?from_webdev=1` after the taxonomy pin projection fix. The global header and Browse trigger rendered normally. The browser console showed no output after reload, including no `Failed to load pins` or `Unable to transform response from server` error.

The underlying failure was the router's `select()` projection from `taxonomy_user_pins`, which requested the Drizzle `createdAt` field while the live runtime table exposes only `id`, `userId`, `categorySlug`, and `pinnedAt`. The fix uses an explicit `categorySlug` projection in `getPinned`, `getPins`, and `getPinnedCategories` without changing schema, data, Browse UI, or navigation routes.
