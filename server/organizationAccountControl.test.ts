import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("organization-aware account control", () => {
  it("derives organization identity from the existing authenticated claimed-business contract", async () => {
    const source = await readFile(new URL("../client/src/components/AccountIdentityMenu.tsx", import.meta.url), "utf8");

    expect(source).toContain("trpc.businesses.getMyBusinessDashboard.useQuery");
    expect(source).toContain("enabled: isAuthenticated");
    expect(source).toContain("const profile = ownedOrganization.data?.profile");
    expect(source).toContain("profile?.logoUrl");
    expect(source).toContain("profile?.primaryColor");
    expect(source).toContain('href="/business/dashboard"');
  });

  it("keeps the personal account surface available to every authenticated identity", async () => {
    const source = await readFile(new URL("../client/src/components/AccountIdentityMenu.tsx", import.meta.url), "utf8");

    expect(source).toContain('href="/profile"');
    expect(source).toContain('href="/household"');
    expect(source).toContain("onLogout");
    expect(source).not.toContain("SAMPLE_BUSINESSES");
    expect(source).not.toContain("Muthokonjo Paints & Cement");
  });

  it("uses one shared control from both global header variants", async () => {
    const source = await readFile(new URL("../client/src/components/AppLayout.tsx", import.meta.url), "utf8");

    expect(source).toContain('import { AccountIdentityMenu } from "@/components/AccountIdentityMenu"');
    expect(source.match(/<AccountIdentityMenu /g)).toHaveLength(2);
  });
});
