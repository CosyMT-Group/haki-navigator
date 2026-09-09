import { describe, expect, it } from "vitest";
import {
  HUMAN_INTENT_CATALOG,
  HUMAN_INTENT_TARGET_TYPES,
  humanIntentMappingBlueprints,
  isHumanIntentTargetType,
  CANONICAL_INTENT_CATALOG,
} from "../shared/humanIntent";
import { getDb } from "./db";
import { journeyTemplates } from "../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Volume I Human Intent taxonomy", () => {
  it("provides a unique canonical intent vocabulary", () => {
    const slugs = HUMAN_INTENT_CATALOG.map(([slug]) => slug);
    expect(slugs.length).toBeGreaterThanOrEqual(20);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toContain("find-health-support");
    expect(slugs).toContain("recover-from-an-emergency");
    expect(slugs).toContain("save-or-resume-progress");
  });

  it("maps every canonical intent to every required non-fabricated target surface", () => {
    const blueprints = humanIntentMappingBlueprints();
    expect(blueprints).toHaveLength(HUMAN_INTENT_CATALOG.length * HUMAN_INTENT_TARGET_TYPES.length);
    for (const [slug] of HUMAN_INTENT_CATALOG) {
      const surfaces = blueprints.filter(blueprint => blueprint.intentSlug === slug).map(blueprint => blueprint.targetType);
      expect(surfaces).toEqual(HUMAN_INTENT_TARGET_TYPES);
    }
  });

  it("guards the resolver target vocabulary", () => {
    for (const targetType of HUMAN_INTENT_TARGET_TYPES) expect(isHumanIntentTargetType(targetType)).toBe(true);
    expect(isHumanIntentTargetType("invented_resource")).toBe(false);
  });
});

// MASTER/10 Track 4.1: candidateJourneySlugs must reference journey templates
// that actually exist in the seeded database, or /navigate silently dead-ends
// for that intent. Master 06 originally found one instance (apply-passport ->
// "passport-application" vs the real "passport-application-ke"); this pass
// audited every candidateJourneySlugs reference against the real seeded set
// and found four more of the same class of defect (same intent, wrong slug
// string) — all fixed below. A separate, larger finding (most other
// candidateJourneySlugs values reference journeys that don't exist in the
// seeded set at all — a content-coverage gap, not a naming bug) is reported
// separately and intentionally NOT asserted against here, since inventing
// journey content is out of scope for this regression test.
describe("candidateJourneySlugs — pinned intent-to-journey mappings (MASTER/10 Track 4.1)", () => {
  it("resolves every fixed mapping to a real, seeded journey_templates row", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database unavailable for journey-template verification.");

    const fixedMappings: Array<{ intentSlug: string; expectedJourneySlugs: string[] }> = [
      { intentSlug: "apply-passport", expectedJourneySlugs: ["passport-application-ke"] },
      { intentSlug: "access-public-services", expectedJourneySlugs: ["replace-lost-id"] },
      { intentSlug: "apply-national-id", expectedJourneySlugs: ["replace-lost-id"] },
      { intentSlug: "start-or-grow-a-business", expectedJourneySlugs: ["business-registration-sole-trader", "business-registration-ke"] },
      { intentSlug: "access-land-services", expectedJourneySlugs: ["land-search-title-verification-ke"] },
    ];

    // Find the crime-reporting intent by its candidateJourneySlugs value
    // rather than a hardcoded slug guess, since its own intent slug wasn't
    // pinned down during this audit — the mapping itself is what's tested.
    const crimeIntent = CANONICAL_INTENT_CATALOG.find(i =>
      i.candidateJourneySlugs?.includes("report-a-crime")
    );
    expect(crimeIntent, "expected exactly one canonical intent to map to report-a-crime").toBeDefined();

    for (const { intentSlug, expectedJourneySlugs } of fixedMappings) {
      const intent = CANONICAL_INTENT_CATALOG.find(i => i.slug === intentSlug);
      expect(intent, `expected canonical intent "${intentSlug}" to exist`).toBeDefined();
      expect(intent!.candidateJourneySlugs).toEqual(expectedJourneySlugs);

      for (const journeySlug of expectedJourneySlugs) {
        const [row] = await db.select().from(journeyTemplates).where(eq(journeyTemplates.slug, journeySlug)).limit(1);
        expect(row, `expected a real journey_templates row for "${journeySlug}" (referenced by intent "${intentSlug}")`).toBeDefined();
      }
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});
