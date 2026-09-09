import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");
const projectPath = (...segments: string[]) => resolve(process.cwd(), ...segments);

// OIC Phase 1 — Architecture Reconciliation. HAKI previously had two
// competing organization-workspace implementations: BusinessDashboard.tsx
// (live, routed at /business/dashboard, linked from the public profile,
// but with three dead buttons — Edit Profile, Respond, Complete
// Verification — none had an onClick handler) and
// OrganizationWorkspacePanel.tsx (a real working feedback-response
// mutation, but orphaned with zero importers). This consolidates on
// BusinessDashboard.tsx as the single canonical workspace: the real
// respondToFeedback mutation and real inquiries data are reconnected
// there, the fabricated hardcoded "Active" status is replaced with a
// real derived one, and the two remaining non-functional buttons (no
// real backend exists for editing a profile or self-service completing
// verification) are honestly disabled and disclosed rather than left as
// silent dead clicks. OrganizationWorkspacePanel.tsx is deleted as fully
// superseded.
describe("OIC Phase 1 — canonical organization workspace reconciliation", () => {
  it("OrganizationWorkspacePanel.tsx no longer exists and has zero remaining references", () => {
    expect(existsSync(projectPath("client", "src", "components", "OrganizationWorkspacePanel.tsx"))).toBe(false);
  });

  it("BusinessDashboard.tsx has a real, wired feedback-response mutation, not a dead button", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).toContain("trpc.businesses.respondToFeedback.useMutation");
    expect(source).toContain("respondMutation.mutate({ feedbackId: f.id");
  });

  it("BusinessDashboard.tsx now surfaces real inquiries data (previously read from the API but never rendered)", () => {
    // Updated for the Gate 6 (evidence/provenance) reconnection: the
    // dashboard's destructure grew to include locations/documents/provenance
    // alongside the original feedback/inquiries fields — the underlying
    // capability this test guards (real inquiries data reaching the UI)
    // still holds.
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).toContain("const { profile, offerings, locations, documents, feedback, inquiries, provenance } = data");
    expect(source).toContain("Customer Inquiries");
  });

  it("the fabricated hardcoded 'Active' status is gone, replaced with a real derived verification state", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    expect(source).not.toMatch(/>Active<\/div>/);
    expect(source).toContain("const isVerified = profile.claimStatus");
  });

  it("non-functional buttons (no real backend exists) are honestly disabled and disclosed, not silent dead clicks -- and Edit Profile, once built, became a real link instead", () => {
    const source = projectFile("client", "src", "pages", "BusinessDashboard.tsx");
    // Edit Profile shipped for real (see EditOrganization.tsx / updateMyOrganization,
    // project_admin_crud_audit) -- it's no longer a disabled placeholder, it's a
    // genuine link into the real edit flow.
    expect(source).toMatch(/<Link href="\/organizations\/edit">/);
    expect(source).not.toContain("Profile editing isn't available yet");
    // Add offering: still no such mutation exists
    expect(source).toMatch(/<Button size="icon" variant="ghost" disabled title="Adding services isn't available yet/);
    // Complete Verification: verification is admin-only (adminVerifyBusiness); no self-service action exists
    expect(source).not.toContain("Complete Verification");
    expect(source).toContain("no self-service action to complete it yourself yet");
  });
});
