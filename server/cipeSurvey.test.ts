import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { organizations, businessProfiles, organizationMemberships, users, civicSurveys } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./_core/password";
import { randomUUID } from "crypto";

function makeContext(user: TrpcContext["user"] = null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

async function makeTestOrgWithOwner(db: any, name: string) {
  const [user] = await db.insert(users).values({
    openId: `local_${randomUUID()}`,
    name: `${name} owner`,
    email: `${randomUUID()}@cipe-test.local`,
    loginMethod: "password",
    passwordHash: await hashPassword("Test-password-123!"),
  }).returning();
  const [org] = await db.insert(organizations).values({ canonicalName: name, orgType: "business", verificationStatus: "verified" }).returning();
  await db.insert(businessProfiles).values({
    organizationId: org.id, name, slug: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomUUID().slice(0, 6)}`,
    category: "Legal, Professional & Business Services", area: "Nairobi", contactPersonName: name, isActive: true,
  });
  await db.insert(organizationMemberships).values({ organizationId: org.id, userId: user.id, role: "owner", status: "active", scopeType: "organization" });
  return { user, organizationId: org.id as number };
}

const twoQuestions = [
  { questionText: "How satisfied are you with local services?", questionType: "single_choice" as const, optionsJson: [{ id: "high", label: "High" }, { id: "low", label: "Low" }] },
  { questionText: "Any additional comments?", questionType: "text" as const },
];

describe("CIPE SURVEY -- application-layer authorization and multi-question shape", () => {
  it("a survey only accepts responses once open, and a submission covers multiple questions in one record", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Survey Lifecycle Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));

    const draft = await caller.surveys.createSurvey({ organizationId: org.organizationId, title: "Lifecycle test survey", questions: twoQuestions });
    expect(draft.status).toBe("draft");

    const anon = appRouter.createCaller(makeContext(null));
    await expect(anon.surveys.submitSurveyResponse({ surveyId: draft.id, consentGiven: true, answers: [{ questionId: 1, answerText: "x" }] }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });

    const published = await caller.surveys.publishSurvey({ surveyId: draft.id });
    expect(published.status).toBe("open");

    const { survey, questions } = await anon.surveys.getSurveyBySlug({ slug: draft.slug });
    expect(questions.length).toBe(2);

    const result = await anon.surveys.submitSurveyResponse({
      surveyId: survey.id, consentGiven: true,
      answers: [
        { questionId: questions[0].id, answerChoicesJson: ["high"] },
        { questionId: questions[1].id, answerText: "Great work overall." },
      ],
    });
    expect(result.success).toBe(true);

    const [afterVote] = await db.select({ totalResponses: civicSurveys.totalResponses }).from(civicSurveys).where(eq(civicSurveys.id, survey.id));
    expect(afterVote.totalResponses).toBe(1);

    const closed = await caller.surveys.closeSurvey({ surveyId: draft.id });
    expect(closed.status).toBe("closed");
    await expect(anon.surveys.submitSurveyResponse({ surveyId: survey.id, consentGiven: true, answers: [{ questionId: questions[0].id, answerChoicesJson: ["high"] }] }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });
  }, 60000);

  it("an editor-rank creator can draft a survey but cannot publish it -- only an admin/owner-rank member can", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Survey Approval Org ${randomUUID().slice(0, 6)}`);
    const [editorUser] = await db.insert(users).values({
      openId: `local_${randomUUID()}`, name: "Editor creator", email: `${randomUUID()}@cipe-test.local`,
      loginMethod: "password", passwordHash: await hashPassword("Test-password-123!"),
    }).returning();
    await db.insert(organizationMemberships).values({ organizationId: org.organizationId, userId: editorUser.id, role: "editor", status: "active", scopeType: "organization" });
    const editorCaller = appRouter.createCaller(makeContext(editorUser));

    const draft = await editorCaller.surveys.createSurvey({ organizationId: org.organizationId, title: "Editor-drafted survey", questions: twoQuestions });
    await expect(editorCaller.surveys.publishSurvey({ surveyId: draft.id })).rejects.toMatchObject({ code: "FORBIDDEN" });

    const ownerCaller = appRouter.createCaller(makeContext(org.user));
    const published = await ownerCaller.surveys.publishSurvey({ surveyId: draft.id });
    expect(published.status).toBe("open");
  }, 30000);

  it("an organization cannot configure, publish, or read the audit trail of another organization's survey", async () => {
    const db = await getDb();
    const a = await makeTestOrgWithOwner(db, `Survey Org A ${randomUUID().slice(0, 6)}`);
    const b = await makeTestOrgWithOwner(db, `Survey Org B ${randomUUID().slice(0, 6)}`);
    const callerA = appRouter.createCaller(makeContext(a.user));
    const callerB = appRouter.createCaller(makeContext(b.user));

    const bSurvey = await callerB.surveys.createSurvey({ organizationId: b.organizationId, title: "Org B's own survey", questions: twoQuestions });

    await expect(callerA.surveys.updateSurveyConfiguration({ surveyId: bSurvey.id, reason: "hostile", title: "Hijacked" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.surveys.publishSurvey({ surveyId: bSurvey.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerA.surveys.getSurveyAuditTrail({ surveyId: bSurvey.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }, 30000);

  it("publishSurveyAggregate produces a per-question distribution -- something a single-question POLL cannot structurally produce", async () => {
    const db = await getDb();
    const org = await makeTestOrgWithOwner(db, `Survey Aggregate Org ${randomUUID().slice(0, 6)}`);
    const caller = appRouter.createCaller(makeContext(org.user));
    const draft = await caller.surveys.createSurvey({ organizationId: org.organizationId, title: "Aggregate test survey", questions: twoQuestions });
    await caller.surveys.publishSurvey({ surveyId: draft.id });
    const { questions } = await caller.surveys.getSurveyBySlug({ slug: draft.slug });

    const anon = appRouter.createCaller(makeContext(null));
    for (const choice of ["high", "high", "low"]) {
      await anon.surveys.submitSurveyResponse({
        surveyId: draft.id, consentGiven: true,
        answers: [{ questionId: questions[0].id, answerChoicesJson: [choice] }, { questionId: questions[1].id, answerText: "note" }],
      });
    }
    const aggregate = await caller.surveys.publishSurveyAggregate({ surveyId: draft.id });
    expect(aggregate.totalResponses).toBe(3);
    const perQuestion = aggregate.perQuestionJson as any[];
    expect(perQuestion.length).toBe(2);
    const q1 = perQuestion.find(q => q.questionId === questions[0].id);
    expect(q1.distribution.find((d: any) => d.optionId === "high").count).toBe(2);
    expect(q1.distribution.find((d: any) => d.optionId === "low").count).toBe(1);
    const q2 = perQuestion.find(q => q.questionId === questions[1].id);
    expect(q2.responseCount).toBe(3);
    expect(q2.distribution).toBeUndefined();
  }, 30000);
});
