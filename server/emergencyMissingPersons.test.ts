import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { getDb } from "./db";
import {
  users, emergencyScenarios, incidents, missingPersonCases, foundPersonCases,
  missingPersonCandidateMatches, reunifications,
} from "../drizzle/schema";
import { eq } from "drizzle-orm";

function makeUserContext(userId: number, role: string = "citizen"): TrpcContext {
  return {
    user: { id: userId, role, openId: `missing-person-test-${userId}`, name: "Missing Person Test User" } as any,
    req: { protocol: "https", headers: {}, cookies: {} } as unknown as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// Emergency Architecture: Missing Persons (migration 0048). Proves the
// checklist's real safety requirements as tested behavior: matches are
// always human-proposed (never algorithmic), rejected matches survive for
// audit, reunification requires a real verifier and guardian verification
// specifically for a minor, and cases are never directly public.
describe("Emergency missing persons (migration 0048)", () => {
  async function makeReporterAndSubject(db: NonNullable<Awaited<ReturnType<typeof getDb>>>) {
    const [reporter] = await db.insert(users).values({ openId: `test-only-mp-reporter-${Date.now()}`, name: "Test-only Reporter" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(reporter.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "missing_person")).limit(1);
    if (!scenario) throw new Error("missing_person scenario fixture unavailable");
    const { incident, subject } = await caller.emergency.reportIncident({ scenarioId: scenario.id, description: "Test-only missing-person fixture -- should never persist" });
    return { reporter, caller, incident, subject };
  }

  it("a stranger cannot report a missing person against someone else's incident; the incident owner can, marked isMinor with a guardian", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, subject } = await makeReporterAndSubject(db);
    const [guardian] = await db.insert(users).values({ openId: `test-only-mp-guardian-${Date.now()}`, name: "Test-only Guardian" } as any).returning();

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(995_100_100));
      await expect(strangerCaller.emergency.reportMissingPerson({ incidentSubjectId: subject.id, fullName: "Test-only Child" }))
        .rejects.toMatchObject({ code: "FORBIDDEN" });

      const missingCase = await caller.emergency.reportMissingPerson({
        incidentSubjectId: subject.id, fullName: "Test-only Child", isMinor: true, guardianUserId: guardian.id,
      });
      expect(missingCase.status).toBe("open");
      expect(missingCase.isMinor).toBe(true);

      await db.delete(missingPersonCases).where(eq(missingPersonCases.id, missingCase.id));
      await db.delete(users).where(eq(users.id, guardian.id));
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  it("a rejected candidate match is never deleted, and only involved parties or an admin can propose one", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, subject } = await makeReporterAndSubject(db);
    const missingCase = await caller.emergency.reportMissingPerson({ incidentSubjectId: subject.id, fullName: "Test-only Missing Person" });

    // The finder is someone with real standing to add to this incident
    // (here: an admin), not an arbitrary stranger -- addSubject/
    // reportFoundPerson are owner/admin/active-responder gated, same as
    // every other incident-management action.
    const [finder] = await db.insert(users).values({ openId: `test-only-mp-finder-${Date.now()}`, name: "Test-only Finder", role: "admin" } as any).returning();
    const finderCaller = appRouter.createCaller(makeUserContext(finder.id, "admin"));
    const foundSubject = await finderCaller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual", identificationStatus: "unidentified" });
    const foundCase = await finderCaller.emergency.reportFoundPerson({ incidentSubjectId: foundSubject.id, description: "Test-only found person" });

    try {
      const strangerCaller = appRouter.createCaller(makeUserContext(995_200_200));
      await expect(strangerCaller.emergency.proposeCandidateMatch({ missingPersonCaseId: missingCase.id, foundPersonCaseId: foundCase.id }))
        .rejects.toMatchObject({ code: "FORBIDDEN" });

      const match = await caller.emergency.proposeCandidateMatch({
        missingPersonCaseId: missingCase.id, foundPersonCaseId: foundCase.id, matchNotes: "Test-only: description matches",
      });
      expect(match.status).toBe("pending");

      const [adminUser] = await db.insert(users).values({ openId: `test-only-mp-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
      const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

      await expect(adminCaller.emergency.reviewCandidateMatch({ matchId: match.id, status: "rejected" }))
        .rejects.toMatchObject({ code: "BAD_REQUEST" });

      const reviewed = await adminCaller.emergency.reviewCandidateMatch({
        matchId: match.id, status: "rejected", rejectionReason: "Test-only: age does not match",
      });
      expect(reviewed.status).toBe("rejected");

      const [stillThere] = await db.select().from(missingPersonCandidateMatches).where(eq(missingPersonCandidateMatches.id, match.id)).limit(1);
      expect(stillThere).toBeTruthy();
      expect(stillThere!.rejectionReason).toBe("Test-only: age does not match");

      await db.delete(users).where(eq(users.id, adminUser.id));
    } finally {
      await db.delete(missingPersonCandidateMatches).where(eq(missingPersonCandidateMatches.missingPersonCaseId, missingCase.id));
      await db.delete(foundPersonCases).where(eq(foundPersonCases.id, foundCase.id));
      await db.delete(missingPersonCases).where(eq(missingPersonCases.id, missingCase.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, finder.id));
    }
  });

  it("a confirmed match is required before reunification, and a minor's reunification requires guardian verification", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, subject } = await makeReporterAndSubject(db);
    const [guardian] = await db.insert(users).values({ openId: `test-only-mp-guardian2-${Date.now()}`, name: "Test-only Guardian" } as any).returning();
    const missingCase = await caller.emergency.reportMissingPerson({
      incidentSubjectId: subject.id, fullName: "Test-only Minor", isMinor: true, guardianUserId: guardian.id,
    });
    const foundSubject = await caller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual", identificationStatus: "unidentified" });
    const foundCase = await caller.emergency.reportFoundPerson({ incidentSubjectId: foundSubject.id, description: "Test-only found minor" });
    const match = await caller.emergency.proposeCandidateMatch({ missingPersonCaseId: missingCase.id, foundPersonCaseId: foundCase.id });

    const [adminUser] = await db.insert(users).values({ openId: `test-only-mp-admin2-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

    try {
      // Reunification without a confirmed match is rejected.
      await expect(adminCaller.emergency.recordReunification({
        missingPersonCaseId: missingCase.id, foundPersonCaseId: foundCase.id, candidateMatchId: match.id,
      })).rejects.toMatchObject({ code: "BAD_REQUEST" });

      await adminCaller.emergency.reviewCandidateMatch({ matchId: match.id, status: "confirmed" });

      // Confirmed match, but no guardian verification for a minor -- still rejected.
      await expect(adminCaller.emergency.recordReunification({
        missingPersonCaseId: missingCase.id, foundPersonCaseId: foundCase.id, candidateMatchId: match.id,
      })).rejects.toMatchObject({ code: "BAD_REQUEST" });

      const reunion = await adminCaller.emergency.recordReunification({
        missingPersonCaseId: missingCase.id, foundPersonCaseId: foundCase.id, candidateMatchId: match.id,
        guardianVerifiedByUserId: guardian.id, notes: "Test-only: reunited at station",
      });
      expect(reunion.verifiedByUserId).toBe(adminUser.id);
      expect(reunion.guardianVerifiedByUserId).toBe(guardian.id);

      const [updatedMissing] = await db.select().from(missingPersonCases).where(eq(missingPersonCases.id, missingCase.id)).limit(1);
      const [updatedFound] = await db.select().from(foundPersonCases).where(eq(foundPersonCases.id, foundCase.id)).limit(1);
      expect(updatedMissing!.status).toBe("reunified");
      expect(updatedFound!.status).toBe("reunified");
    } finally {
      await db.delete(reunifications).where(eq(reunifications.missingPersonCaseId, missingCase.id));
      await db.delete(missingPersonCandidateMatches).where(eq(missingPersonCandidateMatches.id, match.id));
      await db.delete(foundPersonCases).where(eq(foundPersonCases.id, foundCase.id));
      await db.delete(missingPersonCases).where(eq(missingPersonCases.id, missingCase.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
      await db.delete(users).where(eq(users.id, guardian.id));
      await db.delete(users).where(eq(users.id, adminUser.id));
    }
  });

  it("duplicate cases merge without deleting the original, and a case is never readable by a stranger", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, subject } = await makeReporterAndSubject(db);
    const duplicateSubject = await caller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
    const caseA = await caller.emergency.reportMissingPerson({ incidentSubjectId: subject.id, fullName: "Test-only Person A" });
    const caseB = await caller.emergency.reportMissingPerson({ incidentSubjectId: duplicateSubject.id, fullName: "Test-only Person A duplicate" });

    const [adminUser] = await db.insert(users).values({ openId: `test-only-mp-admin3-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

    try {
      await expect(adminCaller.emergency.mergeMissingPersonCase({ caseId: caseA.id, mergeIntoId: caseA.id }))
        .rejects.toMatchObject({ code: "BAD_REQUEST" });

      const merged = await adminCaller.emergency.mergeMissingPersonCase({ caseId: caseB.id, mergeIntoId: caseA.id });
      expect(merged.status).toBe("merged");
      expect(merged.mergedIntoId).toBe(caseA.id);

      const [stillExists] = await db.select().from(missingPersonCases).where(eq(missingPersonCases.id, caseB.id)).limit(1);
      expect(stillExists).toBeTruthy();

      const strangerCaller = appRouter.createCaller(makeUserContext(995_300_300));
      await expect(strangerCaller.emergency.getMissingPersonCase({ id: caseA.id })).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(caller.emergency.getMissingPersonCase({ id: caseA.id })).resolves.toBeTruthy();

      await db.delete(users).where(eq(users.id, adminUser.id));
    } finally {
      await db.delete(missingPersonCases).where(eq(missingPersonCases.id, caseA.id));
      await db.delete(missingPersonCases).where(eq(missingPersonCases.id, caseB.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  // Mirrors the missing-case merge test above -- mergeFoundPersonCase had
  // no test coverage at all before this pass, and now backs the admin
  // console's "Merge into…" action on the Cases tab for found-person
  // duplicates too.
  it("duplicate found-person cases merge without deleting the original", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident } = await makeReporterAndSubject(db);
    const foundSubjectA = await caller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
    const foundSubjectB = await caller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
    const caseA = await caller.emergency.reportFoundPerson({ incidentSubjectId: foundSubjectA.id, description: "Test-only found Person A" });
    const caseB = await caller.emergency.reportFoundPerson({ incidentSubjectId: foundSubjectB.id, description: "Test-only found Person A duplicate" });

    const [adminUser] = await db.insert(users).values({ openId: `test-only-fp-admin-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

    try {
      await expect(adminCaller.emergency.mergeFoundPersonCase({ caseId: caseA.id, mergeIntoId: caseA.id }))
        .rejects.toMatchObject({ code: "BAD_REQUEST" });

      const merged = await adminCaller.emergency.mergeFoundPersonCase({ caseId: caseB.id, mergeIntoId: caseA.id });
      expect(merged.status).toBe("merged");
      expect(merged.mergedIntoId).toBe(caseA.id);

      const [stillExists] = await db.select().from(foundPersonCases).where(eq(foundPersonCases.id, caseB.id)).limit(1);
      expect(stillExists).toBeTruthy();

      await db.delete(users).where(eq(users.id, adminUser.id));
    } finally {
      await db.delete(foundPersonCases).where(eq(foundPersonCases.id, caseA.id));
      await db.delete(foundPersonCases).where(eq(foundPersonCases.id, caseB.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  // Backs FoundPersonGuidedWorkflow (client/src/pages/Emergency.tsx) -- a
  // bystander with zero prior incidents or standing anywhere must be able
  // to report someone they found. They can: reportIncident makes them the
  // owner of a brand-new incident (and its first subject), so
  // reportFoundPerson against that subject succeeds via ordinary owner
  // standing -- no special-cased "finder" authorization was ever needed.
  it("a bystander with no prior standing anywhere can file a found-person report against their own newly-created incident", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const [bystander] = await db.insert(users).values({ openId: `test-only-mp-bystander-${Date.now()}`, name: "Test-only Bystander" } as any).returning();
    const caller = appRouter.createCaller(makeUserContext(bystander.id));
    const [scenario] = await db.select().from(emergencyScenarios).where(eq(emergencyScenarios.key, "missing_person")).limit(1);
    if (!scenario) throw new Error("missing_person scenario fixture unavailable");

    const { incident, subject } = await caller.emergency.reportIncident({
      scenarioId: scenario.id, subjectType: "individual", locationDescription: "Test-only fixture -- should never persist", isMinor: false,
    });
    const foundCase = await caller.emergency.reportFoundPerson({
      incidentSubjectId: subject.id, description: "Test-only found-person fixture", foundLocationDescription: "Test-only location",
    });

    try {
      expect(foundCase.status).toBe("open");
      expect(foundCase.foundByUserId).toBe(bystander.id);

      const strangerCaller = appRouter.createCaller(makeUserContext(995_500_500));
      await expect(strangerCaller.emergency.reportFoundPerson({ incidentSubjectId: subject.id, description: "Test-only intrusion" }))
        .rejects.toMatchObject({ code: "FORBIDDEN" });

      await db.delete(foundPersonCases).where(eq(foundPersonCases.id, foundCase.id));
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, bystander.id));
    }
  });

  // Backs the admin console's "Propose New Match" form (client/src/pages/
  // AdminEmergency.tsx) -- an admin browsing open cases to link needs
  // these; a non-admin must not see the full case list.
  it("adminListMissingPersonCases and adminListFoundPersonCases are real, admin-only, full-fidelity lists", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, subject } = await makeReporterAndSubject(db);
    const missingCase = await caller.emergency.reportMissingPerson({ incidentSubjectId: subject.id, fullName: "Test-only Admin-List Case" });
    const foundSubject = await caller.emergency.addSubject({ incidentId: incident.id, subjectType: "individual" });
    const foundCase = await caller.emergency.reportFoundPerson({ incidentSubjectId: foundSubject.id, description: "Test-only found fixture" });

    const [adminUser] = await db.insert(users).values({ openId: `test-only-mp-adminlist-${Date.now()}`, name: "Test-only Admin", role: "admin" } as any).returning();
    const adminCaller = appRouter.createCaller(makeUserContext(adminUser.id, "admin"));

    try {
      const missingList = await adminCaller.emergency.adminListMissingPersonCases();
      expect(missingList.some((c) => c.id === missingCase.id)).toBe(true);
      const foundList = await adminCaller.emergency.adminListFoundPersonCases();
      expect(foundList.some((c) => c.id === foundCase.id)).toBe(true);

      const strangerCaller = appRouter.createCaller(makeUserContext(995_600_600));
      await expect(strangerCaller.emergency.adminListMissingPersonCases()).rejects.toMatchObject({ code: "FORBIDDEN" });
      await expect(strangerCaller.emergency.adminListFoundPersonCases()).rejects.toMatchObject({ code: "FORBIDDEN" });

      await db.delete(users).where(eq(users.id, adminUser.id));
    } finally {
      await db.delete(foundPersonCases).where(eq(foundPersonCases.id, foundCase.id));
      await db.delete(missingPersonCases).where(eq(missingPersonCases.id, missingCase.id));
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });

  // Backs the "My Emergency Reports" tracking page (client/src/pages/
  // MyEmergencyReports.tsx) -- the reporter and the represented guardian
  // both need to find their own cases without knowing case ids up front.
  it("listMyMissingPersonCases returns a reporter's and a guardian's own cases, and nothing for a stranger", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable");
    const { reporter, caller, incident, subject } = await makeReporterAndSubject(db);
    const [guardian] = await db.insert(users).values({ openId: `test-only-mp-list-guardian-${Date.now()}`, name: "Test-only Guardian" } as any).returning();
    const missingCase = await caller.emergency.reportMissingPerson({
      incidentSubjectId: subject.id, fullName: "Test-only Listed Case", isMinor: true, guardianUserId: guardian.id,
    });

    try {
      const reporterList = await caller.emergency.listMyMissingPersonCases();
      expect(reporterList.some((c) => c.id === missingCase.id)).toBe(true);
      const reporterEntry = reporterList.find((c) => c.id === missingCase.id)!;
      expect(reporterEntry.incidentId).toBe(incident.id);

      const guardianCaller = appRouter.createCaller(makeUserContext(guardian.id));
      const guardianList = await guardianCaller.emergency.listMyMissingPersonCases();
      expect(guardianList.some((c) => c.id === missingCase.id)).toBe(true);

      const strangerCaller = appRouter.createCaller(makeUserContext(995_400_400));
      const strangerList = await strangerCaller.emergency.listMyMissingPersonCases();
      expect(strangerList.some((c) => c.id === missingCase.id)).toBe(false);

      await db.delete(missingPersonCases).where(eq(missingPersonCases.id, missingCase.id));
      await db.delete(users).where(eq(users.id, guardian.id));
    } finally {
      await db.delete(incidents).where(eq(incidents.id, incident.id));
      await db.delete(users).where(eq(users.id, reporter.id));
    }
  });
});
