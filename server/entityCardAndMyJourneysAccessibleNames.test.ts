import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 7 (accessibility): same WCAG 4.1.2 gap already fixed on
// NoticeDetail.tsx and NoticeInbox.tsx — icon-only interactive controls
// relying solely on `title` for identification. EntityCard.tsx is shared
// across all 7 KnowledgeBase.tsx tabs (organisations, workflows, laws,
// offices, articles, services, life events), so this fix has outsized
// reach beyond a single page.
describe("EntityCard and MyJourneys icon-only button accessible names", () => {
  it("EntityCard's Share button has an explicit aria-label", () => {
    const source = projectFile("client", "src", "components", "EntityCard.tsx");
    expect(source).toContain('aria-label="Share"');
  });

  it("MyJourneys's Archive button has an explicit aria-label", () => {
    const source = projectFile("client", "src", "pages", "MyJourneys.tsx");
    expect(source).toContain('aria-label="Archive journey"');
  });
});
