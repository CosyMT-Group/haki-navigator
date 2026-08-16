import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function source(relativePath: string) {
  return readFileSync(resolve(process.cwd(), relativePath), "utf8");
}

describe("P1 database-first remediation guard", () => {
  it("keeps participation, emergency, and Phase 5 routers free of fallback datasets and demo flags", () => {
    const participation = source("server/routers/participation.ts");
    const emergency = source("server/routers/emergency.ts");
    const phase5 = source("server/routers/phase5Intelligence.ts");

    expect(participation).not.toMatch(/isDemo\s*:/i);
    expect(emergency).toContain("taxonomyCategories");
    expect(phase5).not.toMatch(/Aggregated Organization Intent Volume|kcb-journey-interactions-30d/i);
  });
});
