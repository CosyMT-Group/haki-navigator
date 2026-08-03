import { describe, expect, it } from "vitest";
import { shouldShowGlobalNavigationTrail } from "../shared/navigationUtility";

describe("global navigation utility route policy", () => {
  it("renders a global trail for primary journey, search, emergency, offline, and accessibility routes", () => {
    ["/navigate", "/search", "/journey/42", "/resume/KE-01", "/offline", "/emergency", "/accessibility"].forEach(path => {
      expect(shouldShowGlobalNavigationTrail(path)).toBe(true);
    });
  });

  it("suppresses the global trail where a page-specific CKM breadcrumb is authoritative", () => {
    ["/knowledge/identity", "/knowledge/workflows/workflow-a", "/knowledge/organisations/org-a", "/trust/organisations/org-a", "/admin/ops"].forEach(path => {
      expect(shouldShowGlobalNavigationTrail(path)).toBe(false);
    });
  });
});
