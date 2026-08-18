import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10 Track 7 (accessibility): the mark-read/unread, archive, and
// delete icon-only buttons on the real citizen-facing notification inbox
// (/notices/inbox, high-traffic — every notification a user receives
// routes through here) previously relied solely on a `title` attribute
// for identification, the same WCAG 4.1.2 gap already fixed on
// NoticeDetail.tsx.
describe("NoticeInbox icon-only button accessible names", () => {
  it("mark-read/unread, archive, and delete buttons have explicit aria-labels", () => {
    const source = projectFile("client", "src", "pages", "NoticeInbox.tsx");

    expect(source).toContain('aria-label={item.isRead ? "Mark as unread" : "Mark as read"}');
    expect(source).toContain('aria-label="Archive notification"');
    expect(source).toContain('aria-label="Delete notification"');
  });
});
