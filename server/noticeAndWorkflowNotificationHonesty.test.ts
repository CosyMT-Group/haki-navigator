import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10: NoticeDetail.tsx and WorkflowDetail.tsx previously promised
// future real-world notifications ("You are now following official
// updates", "Deadline reminder set! You will receive notifications before
// compliance date", "You'll be notified of updates to this workflow")
// backed by nothing but local component state — no subscription table, no
// reminder-delivery system, not even persisted across a page reload. A
// citizen could believe HAKI would warn them before a real regulatory
// deadline and miss it. Also removed a fabricated "Helpfulness & Community
// Feedback" vote widget that started every notice at a hardcoded count of
// 42 with no backing vote table, and a "99.8% Verified / Official Gazette
// / Real-time" trust badge that was identical for every notice regardless
// of its actual reviewed state — replaced with the real
// notices.verificationStatus/reviewedAt columns.
describe("Notice and workflow notification/trust claim honesty", () => {
  it("NoticeDetail no longer promises a follow subscription or deadline reminder delivery that doesn't exist", () => {
    const source = projectFile("client", "src", "pages", "NoticeDetail.tsx");

    expect(source).not.toMatch(/now following official updates/i);
    expect(source).not.toMatch(/Deadline reminder set/i);
    expect(source).not.toMatch(/Follow Source/);
    expect(source).not.toMatch(/Set Alert/);
  });

  it("NoticeDetail no longer shows a fabricated community-feedback vote count", () => {
    const source = projectFile("client", "src", "pages", "NoticeDetail.tsx");

    expect(source).not.toMatch(/helpfulCount/);
    expect(source).not.toMatch(/Helpfulness & Community Feedback/);
  });

  it("NoticeDetail's trust badge reflects the real per-notice verificationStatus, not a hardcoded universal claim", () => {
    const source = projectFile("client", "src", "pages", "NoticeDetail.tsx");

    expect(source).not.toMatch(/99\.8% Verified/);
    expect(source).not.toMatch(/Official Gazette<\/span>/);
    expect(source).toContain("(notice as any).verificationStatus");
  });

  it("WorkflowDetail no longer promises workflow-update notifications that don't exist", () => {
    const source = projectFile("client", "src", "pages", "WorkflowDetail.tsx");

    expect(source).not.toMatch(/be notified of updates to this workflow/i);
    expect(source).not.toMatch(/Notify me/);
  });
});
