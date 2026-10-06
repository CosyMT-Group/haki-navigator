-- Scale directive (HAKI_SCALE_ARCHITECTURE.md §4): platform_notifications had
-- NO indexes at all beyond its primary key on id -- verified directly against
-- production. Every per-user notification read was therefore a sequential scan
-- over the whole table, on the table the capacity model (§1) predicts will grow
-- fastest of any in HAKI (one row per recipient per event, so 100M+ rows is a
-- realistic 1-2 year trajectory at the 10M-DAU target).
--
-- Two indexes, matching the two real query shapes in server/routers/notifications.ts:
--
-- 1. listNotifications: WHERE "userId" = $1 ORDER BY "createdAt" DESC LIMIT n.
--    A composite on (userId, createdAt DESC) lets Postgres satisfy both the
--    filter and the ordering from the index and stop after LIMIT rows, instead
--    of scanning + sorting the user's entire history.
--
-- 2. getUnreadCounts: WHERE "userId" = $1 AND "isRead" = false
--    AND "isArchived" = false GROUP BY category.
--    A PARTIAL index is the right tool rather than a plain composite: unread
--    and unarchived rows are a small, shrinking minority of the table (read
--    notifications accumulate forever), so indexing only that subset keeps the
--    index small and cheap to maintain while still covering the query
--    completely. "category" is included so the GROUP BY can be served from the
--    index too.
--
-- Both are additive and created IF NOT EXISTS. No data is modified.

CREATE INDEX IF NOT EXISTS idx_platform_notifications_user_created
  ON public.platform_notifications ("userId", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS idx_platform_notifications_user_unread
  ON public.platform_notifications ("userId", category)
  WHERE "isRead" = false AND "isArchived" = false;
