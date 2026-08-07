import { describe, expect, it } from "vitest";
import { getTaxonomyQueryAliases, taxonomyValueMatchesBrowseSlug } from "../shared/taxonomyCompatibility";

describe("taxonomy compatibility", () => {
  it("maps business Browse children to legacy commercial workflow labels", () => {
    expect(getTaxonomyQueryAliases("biz-register")).toEqual(
      expect.arrayContaining(["biz-register", "business", "commercial"])
    );
  });

  it("maps identity passport Browse selections to legacy immigration workflows", () => {
    expect(taxonomyValueMatchesBrowseSlug("immigration", "identity-passport")).toBe(true);
  });

  it("does not match unrelated legacy labels", () => {
    expect(taxonomyValueMatchesBrowseSlug("taxation", "identity-passport")).toBe(false);
  });
});
