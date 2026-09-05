/**
 * CIPE SURVEY domain -- adversarial database-level security test
 * (migration 0080). Mirrors scripts/test-cipe-immutability-adversarial.ts
 * for POLL and scripts/test-cipe-consultation-adversarial.ts for
 * CONSULTATION. Uses a dedicated, clearly-labelled isDemo=true scratch
 * survey.
 *
 * Run manually: npx tsx scripts/test-cipe-survey-adversarial.ts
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

  const scratchSlug = "cipe-survey-selftest-scratch";
  let [scratch] = ((await db.execute(sql`SELECT id FROM civic_surveys WHERE slug = ${scratchSlug};`)) as any).rows;
  if (!scratch) {
    [scratch] = ((await db.execute(sql`
      INSERT INTO civic_surveys (slug, title, "isDemo", status)
      VALUES (${scratchSlug}, 'CIPE Survey Self-Test Scratch', true, 'open')
      RETURNING id;
    `)) as any).rows;
    console.log(`Created scratch survey id=${scratch.id}`);
  } else {
    console.log(`Reusing existing scratch survey id=${scratch.id}`);
  }

  let [question] = ((await db.execute(sql`SELECT id FROM civic_survey_questions WHERE "surveyId" = ${scratch.id} LIMIT 1;`)) as any).rows;
  if (!question) {
    [question] = ((await db.execute(sql`
      INSERT INTO civic_survey_questions ("surveyId", "questionNumber", "questionText", "questionType")
      VALUES (${scratch.id}, 1, 'Self-test question', 'text') RETURNING id;
    `)) as any).rows;
  }

  console.log("\n=== 1. Direct database-level tamper attempts (bypassing the app/UI entirely) ===\n");

  const [insertedResponse] = ((await db.execute(sql`
    INSERT INTO civic_survey_responses ("surveyId", "consentGiven") VALUES (${scratch.id}, true) RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a submitted survey response directly via SQL",
    sql`UPDATE civic_survey_responses SET "consentGiven" = false WHERE id = ${insertedResponse.id};`);
  await expectBlocked(db, "DELETE a submitted survey response directly via SQL",
    sql`DELETE FROM civic_survey_responses WHERE id = ${insertedResponse.id};`);

  const [insertedAnswer] = ((await db.execute(sql`
    INSERT INTO civic_survey_answers ("responseId", "questionId", "answerText") VALUES (${insertedResponse.id}, ${question.id}, 'original') RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a submitted survey answer directly via SQL",
    sql`UPDATE civic_survey_answers SET "answerText" = 'tampered' WHERE id = ${insertedAnswer.id};`);
  await expectBlocked(db, "DELETE a submitted survey answer directly via SQL",
    sql`DELETE FROM civic_survey_answers WHERE id = ${insertedAnswer.id};`);

  const [insertedReceipt] = ((await db.execute(sql`
    INSERT INTO civic_survey_receipts ("responseId", "receiptCode") VALUES (${insertedResponse.id}, 'SELFTEST-RECEIPT') RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a survey response receipt directly via SQL",
    sql`UPDATE civic_survey_receipts SET "receiptCode" = 'TAMPERED' WHERE id = ${insertedReceipt.id};`);
  await expectBlocked(db, "DELETE a survey response receipt directly via SQL",
    sql`DELETE FROM civic_survey_receipts WHERE id = ${insertedReceipt.id};`);

  const [insertedAgg] = ((await db.execute(sql`
    INSERT INTO civic_survey_aggregates ("surveyId", "totalResponses", "perQuestionJson") VALUES (${scratch.id}, 1, '[]'::json) RETURNING id;
  `)) as any).rows;
  await expectBlocked(db, "UPDATE a published survey aggregate directly via SQL",
    sql`UPDATE civic_survey_aggregates SET "totalResponses" = 999 WHERE id = ${insertedAgg.id};`);
  await expectBlocked(db, "DELETE a published survey aggregate directly via SQL",
    sql`DELETE FROM civic_survey_aggregates WHERE id = ${insertedAgg.id};`);

  await expectBlocked(db, "DELETE a survey directly via SQL",
    sql`DELETE FROM civic_surveys WHERE id = ${scratch.id};`);

  console.log("\n=== 2. Legitimate operations must still work (the trigger must be surgical) ===\n");

  try {
    const before = ((await db.execute(sql`SELECT "totalResponses" FROM civic_surveys WHERE id = ${scratch.id};`)) as any).rows[0];
    await db.execute(sql`UPDATE civic_surveys SET "totalResponses" = "totalResponses" + 1 WHERE id = ${scratch.id};`);
    const after = ((await db.execute(sql`SELECT "totalResponses" FROM civic_surveys WHERE id = ${scratch.id};`)) as any).rows[0];
    record("Legitimate UPDATE of civic_surveys.totalResponses still succeeds", after.totalResponses === before.totalResponses + 1);
  } catch (e: any) {
    record("Legitimate UPDATE of civic_surveys.totalResponses still succeeds", false, String(e?.message ?? e));
  }

  try {
    const [inserted] = ((await db.execute(sql`
      INSERT INTO civic_survey_responses ("surveyId", "consentGiven") VALUES (${scratch.id}, true) RETURNING id, "integrityHash";
    `)) as any).rows;
    record("Legitimate INSERT of a new survey response still succeeds", !!inserted?.id);
    record("New response gets a real Postgres-computed integrityHash (not app-supplied, not null)", typeof inserted.integrityHash === "string" && inserted.integrityHash.length === 64);
  } catch (e: any) {
    record("Legitimate INSERT of a new survey response still succeeds", false, String(e?.message ?? e));
  }

  console.log(`\n=== RESULT: ${pass} passed, ${fail} failed ===\n`);
  if (fail > 0) process.exit(1);
  process.exit(0);
}
main().catch((e) => { console.error("SCRIPT FAILED:", e); process.exit(1); });
