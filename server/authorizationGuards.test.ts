import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";
import { adminProcedure, protectedProcedure, router } from "./_core/trpc";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

const protectedHandler = vi.fn(() => "protected-result");
const adminHandler = vi.fn(() => "admin-result");

const authorizationGuardRouter = router({
  protectedEcho: protectedProcedure.query(() => protectedHandler()),
  adminEcho: adminProcedure.query(() => adminHandler()),
});

function makeContext(user: AuthenticatedUser | null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function makeUser(role: AuthenticatedUser["role"]): AuthenticatedUser {
  return {
    id: role === "admin" ? 1 : 2,
    openId: `${role}-user`,
    name: `${role} user`,
    email: `${role}@example.test`,
    loginMethod: "manus",
    role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
}

describe("authorization procedure guards", () => {
  it("denies an anonymous protected procedure call with UNAUTHORIZED", async () => {
    const caller = authorizationGuardRouter.createCaller(makeContext(null));

    await expect(caller.protectedEcho()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(protectedHandler).not.toHaveBeenCalled();
  });

  it("denies an anonymous administrator procedure call with UNAUTHORIZED", async () => {
    const caller = authorizationGuardRouter.createCaller(makeContext(null));

    await expect(caller.adminEcho()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(adminHandler).not.toHaveBeenCalled();
  });

  it("denies a real non-administrator with FORBIDDEN", async () => {
    const caller = authorizationGuardRouter.createCaller(makeContext(makeUser("user")));

    await expect(caller.adminEcho()).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(adminHandler).not.toHaveBeenCalled();
  });

  it("allows a real administrator to reach an administrator procedure", async () => {
    const caller = authorizationGuardRouter.createCaller(makeContext(makeUser("admin")));

    await expect(caller.adminEcho()).resolves.toBe("admin-result");
    expect(adminHandler).toHaveBeenCalledTimes(1);
  });
});
