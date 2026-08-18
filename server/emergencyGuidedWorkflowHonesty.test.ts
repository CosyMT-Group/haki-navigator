import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

// MASTER/10: Emergency.tsx's Missing Child and Road Accident guided
// workflows previously claimed real-world safety-critical actions
// occurred — "Community Alert Broadcasted", "Police OB Number recorded
// into tracking dossier", "Pre-arrival alert transmitted to receiving
// hospital ER" — while every button was purely local React state with
// zero backend, SMS, police, or hospital integration anywhere in the
// codebase. A parent/guardian in an active emergency could believe
// critical real-world notifications had gone out when nothing happened.
// Fixed to never claim an action occurred that didn't, and to route real
// share/copy actions through actual working browser mechanisms
// (Web Share API / clipboard) instead of a fabricated broadcast network.
describe("Emergency guided workflow honesty", () => {
  it("never claims a community alert was broadcast, an OB number was police-logged, or a hospital was notified", () => {
    const source = projectFile("client", "src", "pages", "Emergency.tsx");

    expect(source).not.toMatch(/Community Alert Broadcasted/i);
    expect(source).not.toMatch(/recorded into tracking dossier/i);
    expect(source).not.toMatch(/transmitted to receiving hospital ER/i);
    expect(source).not.toMatch(/Transmit Pre-Arrival Notification/i);
    expect(source).not.toMatch(/Attached photo:|Attached video:|Attached voice note:/);
  });

  it("routes the alert message through a real share mechanism instead of a fabricated broadcast", () => {
    const source = projectFile("client", "src", "pages", "Emergency.tsx");

    expect(source).toContain("navigator.share");
    expect(source).toContain("navigator.clipboard");
    expect(source).toContain("HAKI does not operate a broadcast network");
  });
});
