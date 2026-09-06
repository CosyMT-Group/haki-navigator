/**
 * CIPE HEARING domain -- adversarial database-level security test
 * (migration 0082). Mirrors the POLL/CONSULTATION/SURVEY/PETITION
 * adversarial scripts. Note: unlike those domains, a hearing
 * REGISTRATION's status is genuinely mutable at the application layer
 * (attendance is recorded after the fact) -- so this script proves DELETE
 * is still blocked and every UPDATE is still audited, not that UPDATE
 * itself is blocked (see migration 0082's own comment for why).
 *
 * Run manually: npx tsx scripts/test-cipe-hearing-adversarial.ts
 */
import dotenv from "dotenv";
dotenv.config({ override: true });
import { getDb } from "../server/db";
import { sql } from "drizzle-orm";

let pass = 0;
let fail = 0;

function record(label: string, ok: boolean, detail?: string) {
  if (ok) { pass++; console.log(`  PASS  ${label}`); }
  else { fail++; console.log(`  FAIL  ${label}${detail ? " -- " + detail : ""}`); }
}

async function expectBlocked(db: any, label: string, query: any) {
  try {
    await db.execute(query);
    record(label, false, "operation SUCCEEDED -- it should have been rejected");
  } catch (e: any) {
    const fullMsg = `${e?.message ?? ""} ${e?.cause?.message ?? ""} ${e?.cause?.cause?.message ?? ""}`;
    const isImmutabilityBlock = fullMsg.includes("HAKI_IMMUTABLE_RECORD");
    record(label, isImmutabilityBlock, isImmutabilityBlock ? undefined : `blocked, but NOT by the expected trigger (got: ${fullMsg.slice(0, 300)})`);
  }
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("No DB connection");

  const sanity = await db.execute(sql`SELECT count(*)::int AS n FROM organizations;`);
  const orgCount = ((sanity as any).rows ?? sanity)[0].n;
  if (orgCount < 100) throw new Error(`Wrong database (organizations=${orgCount})`);

  const scratchSlug = "cipe-hearing-selftest-scratch";
  let [scratch] = ((await db.execute(sql`SELECT id FROM civic_hearings WHERE slug = ${scratchSlug};`)) as any).rows;
  if (!scratch) {
    [scratch] = ((await db.execute(sql`
      INSERT INTO civic_hearings (slug, title, "scheduledStart", "maxOralSubmissionSlots", "isDemo", status)
      VALUES (${scratchSlug}, 'CIPE Hearing Self-Test Scratch', now() + interval '7 days', 5, true, 'registration_open')
      RETURNING id;
    `)) as any).rows;
    console.log(`Created scratch hearing id=${scratch.id}`);
  } else {
    console.log(`Reusing existing scratch hearing id=${scratch.id}`);
  }

  console.log("\n=== 1. Direct database-level tamper attempts (bypassing the app/UI entirely) ===\n");

  await db.execute(sql`DELETE FROM civic_hearing_registrations WHERE "hearingId" = ${scratch.id} AND "registrantName" = 'Self-Test Registrant';`).catch(() => {});
  const [insertedReg] = ((await db.execute(sql`
    INSERT INTO civic_hearing_registrations ("hearingId", "registrantName") VALUES (${scratch.id}, 'Self-Test Registrant') RETURNING id;
  `)) as any).rows;
  // UPDATE is deliberately NOT blocked for registrations (attendance
  // tracking is a legitimate operational need) -- what must be proven is
  // that DELETE still is, and that the mechanical audit trigger fires.
  await expectBlocked(db, "DELETE a hearing registration directly via SQL",
    sql`DELETE FROM civic_hearing_registrations WHERE id = ${insertedReg.id};`);

  const [beforeAuditCount] = ((await db.execute(sql`SELECT count(*)::int AS n FROM civic_hearing_audit_events WHERE "hearingId" = ${scratch.id};`)) as any).rows;
  await db.execute(sql`UPDATE civic_hearing_registrations SET status = 'attended' WHERE id = ${insertedReg.id};`);
  const [afterAuditCount] = ((await db.execute(sql`SELECT count(*)::int AS n FROM civic_hearing_audit_events WHERE "hearingId" = ${scratch.id};`)) as any).rows;
  record("A registration status UPDATE is mechanically audited (not silent)", afterAuditCount.n === beforeAuditCount.n + 1);

  const [insertedMinutes] = ((await db.execute(sql`
    INSERT INTO civic_hearing_minutes ("hearingId", "transcriptText") VALUES (${scratch.id}, 'original transcript') RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE published hearing minutes directly via SQL",
    sql`UPDATE civic_hearing_minutes SET "transcriptText" = 'tampered' WHERE id = ${insertedMinutes.id};`);
  await expectBlocked(db, "DELETE published hearing minutes directly via SQL",
    sql`DELETE FROM civic_hearing_minutes WHERE id = ${insertedMinutes.id};`);

  await expectBlocked(db, "DELETE a hearing directly via SQL",
    sql`DELETE FROM civic_hearings WHERE id = ${scratch.id};`);

  console.log("\n=== 2. Legitimate operations must still work (the trigger must be surgical) ===\n");

  try {
    const [inserted] = ((await db.execute(sql`
      INSERT INTO civic_hearing_registrations ("hearingId", "registrantName") VALUES (${scratch.id}, 'Second Self-Test Registrant') RETURNING id, "integrityHash";
    `)) as any).rows;
    record("Legitimate INSERT of a new hearing registration still succeeds", !!inserted?.id);
    record("New registration gets a real Postgres-computed integrityHash (not app-supplied, not null)", typeof inserted.integrityHash === "string" && inserted.integrityHash.length === 64);
  } catch (e: any) {
    record("Legitimate INSERT of a new hearing registration still succeeds", false, String(e?.message ?? e));
  }

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  if (fail > 0) process.exit(1);
  process.exit(0);
}
main().catch((e) => { console.error("SCRIPT FAILED:", e); process.exit(1); });
