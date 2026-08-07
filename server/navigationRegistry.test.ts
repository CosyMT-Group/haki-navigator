import { describe, expect, it } from "vitest";
import { MOBILE_BOTTOM_NAV_HREFS, NAV_CONFIG } from "../client/src/components/AppLayout";

describe("shared civic navigation registry", () => {
  it("exposes participation, polls, notices, and pulse-capable entry points", () => {
    const hrefs = NAV_CONFIG.map((item) => item.href);
    expect(hrefs).toContain("/cipe");
    expect(hrefs).toContain("/polls");
    expect(hrefs).toContain("/notices");
    expect(MOBILE_BOTTOM_NAV_HREFS).toEqual(["/", "/navigate", "/cipe", "/polls"]);
  });
});
