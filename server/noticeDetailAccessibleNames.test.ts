import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 7 (accessibility): the "Save notice" (bookmark) and
// "Share link" icon-only buttons on /notices/:slug — a real, public,
// high-traffic government-notice page — previously relied solely on a
// `title` attribute for identification. `title` is not a reliable
// accessible-name source (inconsistently announced by screen readers),
// which fails WCAG 4.1.2 (Name, Role, Value) as the sole identifier for
// an interactive icon-only control.
describe("NoticeDetail icon-only button accessible names", () => {
  it("the Save and Share buttons have an explicit aria-label, not just a title", () => {
    const source = projectFile("client", "src", "pages", "NoticeDetail.tsx");

    expect(source).toContain('aria-label={(notice as any).isSaved ? "Saved to your binder" : "Save notice"}');
    expect(source).toContain('aria-label="Share link"');
  });
});
