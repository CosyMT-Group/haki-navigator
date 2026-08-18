import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

const projectFile = (...segments: string[]) => readFileSync(resolve(process.cwd(), ...segments), "utf8");

function makePublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// MASTER/10: CIPE identity verification (used to enforce "One Verified
// Person, One Participation" on official government consultations)
// previously claimed "OTP sent successfully" when no SMS gateway is
// integrated anywhere in this codebase, and offered a "Use Demo
// Credentials" shortcut that fake-filled a real citizen's National ID
// field in a live civic-participation flow. Fixed to disclose the real
// limitation instead of claiming false delivery.
describe("CIPE identity verification OTP honesty", () => {
  it("does not claim the OTP was sent, and discloses SMS delivery is not configured", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const result = await caller.cipe.requestIdentityOtp({
      nationalId: "12345678",
      phoneNumber: "0712345678",
    });

    expect(result.message).not.toMatch(/sent successfully/i);
    expect(result.smsDispatchConfigured).toBe(false);
    expect(result.otpCode).toBeDefined();
    expect((result as any).devOtp).toBeUndefined();
  });

  it("does not blame the user's mobile messages for an invalid OTP, since none was sent", async () => {
    const caller = appRouter.createCaller(makePublicContext());
    const requested = await caller.cipe.requestIdentityOtp({
      nationalId: "87654321",
      phoneNumber: "0700000000",
    });

    await expect(
      caller.cipe.confirmIdentityOtp({
        verificationId: requested.verificationId,
        otpCode: "000000",
      })
    ).rejects.toThrow(/re-check the code/i);
  });

  it("no longer offers a fake-identity demo-credentials shortcut in the verification modal", () => {
    const source = projectFile("client", "src", "components", "CipeIdentityVerificationModal.tsx");

    expect(source).not.toContain("Use Demo Credentials");
    expect(source).not.toContain("handlePrefillDemo");
    expect(source).not.toContain("Dev/Demo OTP Code");
  });
});
