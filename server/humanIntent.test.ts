import { describe, expect, it } from "vitest";
import {
  HUMAN_INTENT_CATALOG,
  HUMAN_INTENT_TARGET_TYPES,
  humanIntentMappingBlueprints,
  isHumanIntentTargetType,
} from "../shared/humanIntent";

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
