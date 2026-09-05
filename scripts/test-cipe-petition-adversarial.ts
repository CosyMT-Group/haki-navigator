/**
 * CIPE PETITION domain -- adversarial database-level security test
 * (migration 0081). Mirrors the POLL/CONSULTATION/SURVEY adversarial
 * scripts. Uses a dedicated, clearly-labelled isDemo=true scratch
 * petition.
 *
 * Run manually: npx tsx scripts/test-cipe-petition-adversarial.ts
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

  const [anyUser] = ((await db.execute(sql`SELECT id FROM users LIMIT 1;`)) as any).rows;

  const scratchSlug = "cipe-petition-selftest-scratch";
  let [scratch] = ((await db.execute(sql`SELECT id FROM civic_petitions WHERE slug = ${scratchSlug};`)) as any).rows;
  if (!scratch) {
    [scratch] = ((await db.execute(sql`
      INSERT INTO civic_petitions (slug, title, "summaryOfIssue", "fullPetitionText", "initiatingCitizenUserId", "addressedToBody", "signatureThreshold", "isDemo", status)
      VALUES (${scratchSlug}, 'CIPE Petition Self-Test Scratch', 'Self-test summary', 'Self-test full text', ${anyUser.id}, 'Self-Test Body', 1000, true, 'collecting')
      RETURNING id;
    `)) as any).rows;
    console.log(`Created scratch petition id=${scratch.id}`);
  } else {
    console.log(`Reusing existing scratch petition id=${scratch.id}`);
  }

  console.log("\n=== 1. Direct database-level tamper attempts (bypassing the app/UI entirely) ===\n");

  const [otherUser] = ((await db.execute(sql`SELECT id FROM users OFFSET 1 LIMIT 1;`)) as any).rows;
  const signerId = otherUser?.id ?? anyUser.id;
  await db.execute(sql`DELETE FROM civic_petition_signatures WHERE "petitionId" = ${scratch.id} AND "signerUserId" = ${signerId};`).catch(() => {});
  const [insertedSig] = ((await db.execute(sql`
    INSERT INTO civic_petition_signatures ("petitionId", "signerUserId") VALUES (${scratch.id}, ${signerId}) RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a submitted petition signature directly via SQL",
    sql`UPDATE civic_petition_signatures SET comment = 'tampered' WHERE id = ${insertedSig.id};`);
  await expectBlocked(db, "DELETE a submitted petition signature directly via SQL",
    sql`DELETE FROM civic_petition_signatures WHERE id = ${insertedSig.id};`);

  await expectBlocked(db, "DELETE a petition directly via SQL",
    sql`DELETE FROM civic_petitions WHERE id = ${scratch.id};`);

  console.log("\n=== 2. Legitimate operations must still work (the trigger must be surgical) ===\n");

  try {
    const before = ((await db.execute(sql`SELECT "totalSignatures" FROM civic_petitions WHERE id = ${scratch.id};`)) as any).rows[0];
    await db.execute(sql`UPDATE civic_petitions SET "totalSignatures" = "totalSignatures" + 1 WHERE id = ${scratch.id};`);
    const after = ((await db.execute(sql`SELECT "totalSignatures" FROM civic_petitions WHERE id = ${scratch.id};`)) as any).rows[0];
    record("Legitimate UPDATE of civic_petitions.totalSignatures still succeeds", after.totalSignatures === before.totalSignatures + 1);
  } catch (e: any) {
    record("Legitimate UPDATE of civic_petitions.totalSignatures still succeeds", false, String(e?.message ?? e));
  }

  try {
    const [inserted] = ((await db.execute(sql`
      INSERT INTO civic_petition_signatures ("petitionId", "signerUserId") VALUES (${scratch.id}, ${anyUser.id})
      ON CONFLICT ("petitionId", "signerUserId") DO NOTHING RETURNING id, "integrityHash";
    `)) as any).rows;
    if (inserted) {
      record("Legitimate INSERT of a new petition signature still succeeds", !!inserted.id);
      record("New signature gets a real Postgres-computed integrityHash (not app-supplied, not null)", typeof inserted.integrityHash === "string" && inserted.integrityHash.length === 64);
    } else {
      // Already signed in a prior run -- fetch and verify the existing row instead.
      const [existing] = ((await db.execute(sql`SELECT "integrityHash" FROM civic_petition_signatures WHERE "petitionId" = ${scratch.id} AND "signerUserId" = ${anyUser.id};`)) as any).rows;
      record("Legitimate INSERT of a new petition signature still succeeds", true, "(already signed in a prior run, verified existing row instead)");
      record("New signature gets a real Postgres-computed integrityHash (not app-supplied, not null)", typeof existing.integrityHash === "string" && existing.integrityHash.length === 64);
    }
  } catch (e: any) {
    record("Legitimate INSERT of a new petition signature still succeeds", false, String(e?.message ?? e));
  }

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  if (fail > 0) process.exit(1);
  process.exit(0);
}
main().catch((e) => { console.error("SCRIPT FAILED:", e); process.exit(1); });
