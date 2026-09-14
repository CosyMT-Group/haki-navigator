import "dotenv/config";
import { getDb } from "../server/db";
import { civicPolls, consultations, cipeMemoranda } from "../drizzle/schema";
import { inArray, eq } from "drizzle-orm";

// Revised approach after discovering this DB enforces a real, deliberate
// constitutional immutability rule on CIPE response/audit-trail tables
// (civic_poll_responses/receipts/aggregates/audit_events/corrections,
// cipe_memoranda, consultation_audit_events/corrections, etc. -- verified
// via pg trigger inspection, not assumed). Those tables cannot be touched
// through any path, by design. The PARENT civic_polls/consultations
// tables are NOT under that trigger, so the correct, non-destructive move
// is the same one this platform already uses elsewhere to retire content
// (status change), not deletion -- except for the one row that has zero
// real history behind it, which is safe to remove outright.
//
// - civic_polls #10, #11 ("2027 Presidential Preference (CIPE System
//   Test)", "2027 Opposition & Coalition Flagbearer Preference (CIPE
//   System Test)"): archived, matching the status already used for the
//   other retired presidential-preference test variants (#4, #6, #46).
// - consultations #11 ("CIPE Consultation Self-Test Scratch"): has a real
//   immutable memorandum attached (memorandaCount:1) -- closed, not
//   deleted, so that memorandum stays correctly contextualized.
// - consultations #12 ("home"/"ehome"): confirmed zero memoranda, never
//   left draft status (never published) -- deleted outright, nothing to
//   orphan.

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  // Already run once this pass: polls #10/#11 archived, consultation #11
  // closed. Only #12 remains, and even consultations itself turns out to
  // be delete-protected (own immutability trigger, message says to use
  // status='archived' instead -- verified via the actual error, not
  // guessed) -- so this is now purely a status update, no delete.
  console.log("=== Archiving consultation #12 (zero real content/history, delete-protected) ===");
  const archived12 = await db.update(consultations).set({ status: "archived" } as any)
    .where(eq(consultations.id, 12))
    .returning({ id: consultations.id, title: consultations.title, status: (consultations as any).status });
  for (const c of archived12) console.log(`  #${c.id} -> ${c.status}: ${c.title}`);

  console.log("\nDone.");
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
