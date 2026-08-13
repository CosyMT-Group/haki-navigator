import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const { getDbMock } = vi.hoisted(() => ({
  getDbMock: vi.fn(),
}));

vi.mock("./db", () => ({
  getDb: getDbMock,
}));

import { appRouter } from "./routers";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

const user: AuthenticatedUser = {
  id: 1,
  openId: "support-reply-user",
  email: "user@example.com",
  name: "Support Reply User",
  loginMethod: "manus",
  role: "user",
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

function createContext(currentUser: TrpcContext["user"]): TrpcContext {
  return {
    user: currentUser,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createDbForTicket(ticket: { id: number; status: string } | undefined) {
  const insertValues = vi.fn().mockResolvedValue(undefined);
  const insert = vi.fn().mockReturnValue({ values: insertValues });
  const limit = vi.fn().mockResolvedValue(ticket ? [ticket] : []);
  const where = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });

  return {
    db: { select, insert },
    insert,
    insertValues,
  };
}

describe("support.replyToTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lets a ticket owner append a trimmed user reply to an open ticket", async () => {
    const { db, insert, insertValues } = createDbForTicket({ id: 9, status: "open" });
    getDbMock.mockResolvedValue(db);

    const result = await appRouter.createCaller(createContext(user)).support.replyToTicket({
      ticketId: 9,
      message: "  I need an update on this request.  ",
    });

    expect(result).toEqual({ success: true });
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insertValues).toHaveBeenCalledWith({
      ticketId: 9,
      senderId: user.id,
      message: "I need an update on this request.",
      isAdminMessage: false,
    });
  });

  it("rejects anonymous callers before database access", async () => {
    const caller = appRouter.createCaller(createContext(null));

    await expect(caller.support.replyToTicket({ ticketId: 9, message: "Please help." }))
      .rejects.toMatchObject({ code: "UNAUTHORIZED" });

    expect(getDbMock).not.toHaveBeenCalled();
  });

  it("does not disclose or modify another user's ticket", async () => {
    const { db, insert } = createDbForTicket(undefined);
    getDbMock.mockResolvedValue(db);

    await expect(
      appRouter.createCaller(createContext(user)).support.replyToTicket({
        ticketId: 11,
        message: "Please update me.",
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    expect(insert).not.toHaveBeenCalled();
  });

  it("rejects replies to resolved tickets without inserting a message", async () => {
    const { db, insert } = createDbForTicket({ id: 12, status: "resolved" });
    getDbMock.mockResolvedValue(db);

    await expect(
      appRouter.createCaller(createContext(user)).support.replyToTicket({
        ticketId: 12,
        message: "I have another question.",
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });

    expect(insert).not.toHaveBeenCalled();
  });

  it("rejects whitespace-only replies before database access", async () => {
    const caller = appRouter.createCaller(createContext(user));

    await expect(caller.support.replyToTicket({ ticketId: 9, message: "   " }))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(getDbMock).not.toHaveBeenCalled();
  });
});
