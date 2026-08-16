import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("taxonomy pin persistence contract", () => {
  it("projects only live taxonomy_user_pins columns in every pin read path", () => {
    const source = readFileSync(resolve(process.cwd(), "server/routers/taxonomy.ts"), "utf8");

    expect(source).toContain("select({ categorySlug: taxonomyUserPins.categorySlug })");
    expect(source).not.toContain("const pins = await db.select().from(taxonomyUserPins)");
    expect(source).not.toContain(".select()\n      .from(taxonomyUserPins)");
  });
});
