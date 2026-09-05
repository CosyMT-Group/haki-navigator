/**
 * One-time backfill: civic_engagement_index (migration 0078) only gets
 * populated going forward, by publishPoll/closePoll's new upsert call.
 * The 8 real polls published earlier this session (before this table
 * existed) need a one-time catch-up so the index reflects true current
 * state. Safe to re-run -- upsertEngagementIndex is an idempotent upsert.
 *
 * Run manually: npx tsx scripts/backfill-civic-engagement-index.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { civicPolls } from "../drizzle/schema";
import { ne } from "drizzle-orm";
import { upsertEngagementIndex } from "../server/routers/polls";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("no db");
  const polls = await db.select().from(civicPolls).where(ne(civicPolls.status, "draft"));
  for (const poll of polls) {
    await upsertEngagementIndex(db, {
      domainType: "poll", domainEntityId: poll.id, organizationId: poll.organizationId,
      title: poll.title, slug: poll.slug, status: poll.status,
      county: poll.county, jurisdiction: poll.jurisdiction, category: poll.category,
      participationClosesAt: poll.closingDate,
    });
    console.log(`Indexed poll id=${poll.id} status=${poll.status} title="${poll.title}"`);
  }
  console.log(`\nBackfilled ${polls.length} poll rows into civic_engagement_index.`);
  process.exit(0);
}
main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
