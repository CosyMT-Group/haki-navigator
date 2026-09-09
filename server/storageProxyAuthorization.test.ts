import { describe, expect, it, afterAll } from "vitest";
import { createServer } from "http";
import express from "express";
import { getDb } from "./db";
import { founderWorkspaces, workspaceMembers, taskEvidence } from "../drizzle/schema";
import { registerStorageProxy, resolveStorageAuthorization } from "./_core/storageProxy";
import type { User } from "../drizzle/schema";

// Storage-proxy authorization gate, added per the MASTER/10-adjacent
// investigation into /manus-storage/* (approved 2026-08-18). Proves the real
// authorization decision function against real inserted rows in the same
// Postgres-compatible engine the rest of the suite uses (no mocking of the
// security-critical logic), plus a real end-to-end HTTP check that the
// registered Express route actually rejects anonymous callers.

async function makeWorkspace(db: any, ownerId: number, slugSuffix: string) {
  const [ws] = await db.insert(founderWorkspaces).values({
    ownerId, slug: `test-ws-${slugSuffix}-${Date.now()}`, title: "Test Workspace",
  }).returning();
  return ws;
}

async function makeEvidence(db: any, workspaceId: number, uploadedBy: number, storageKey: string) {
  const [ev] = await db.insert(taskEvidence).values({
    taskId: 1, workspaceId, uploadedBy, evidenceType: "document",
    title: "Confidential test document", storageKey, isConfidential: true,
  }).returning();
  return ev;
}

describe("storage-proxy authorization — resolveStorageAuthorization", () => {
  it("rejects an unauthenticated (null) user — 401, no open-by-default fallback", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const owner = { id: 90001 } as User;
    const ws = await makeWorkspace(db, owner.id, "anon");
    const key = `test/evidence/${Date.now()}-anon.pdf`;
    await makeEvidence(db, ws.id, owner.id, key);

    const result = await resolveStorageAuthorization(db, null, key);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(401);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("rejects an authenticated user with no relationship to the owning workspace — 403", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const owner = { id: 90002 } as User;
    const stranger = { id: 90003 } as User;
    const ws = await makeWorkspace(db, owner.id, "cross");
    const key = `test/evidence/${Date.now()}-cross.pdf`;
    await makeEvidence(db, ws.id, owner.id, key);

    const result = await resolveStorageAuthorization(db, stranger, key);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(403);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("authorizes the workspace owner", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const owner = { id: 90004 } as User;
    const ws = await makeWorkspace(db, owner.id, "owner");
    const key = `test/evidence/${Date.now()}-owner.pdf`;
    await makeEvidence(db, ws.id, owner.id, key);

    const result = await resolveStorageAuthorization(db, owner, key);
    expect(result.ok).toBe(true);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("authorizes an invited (non-owner) workspace member", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const owner = { id: 90005 } as User;
    const member = { id: 90006 } as User;
    const ws = await makeWorkspace(db, owner.id, "member");
    await db.insert(workspaceMembers).values({ workspaceId: ws.id, userId: member.id, role: "collaborator" });
    const key = `test/evidence/${Date.now()}-member.pdf`;
    await makeEvidence(db, ws.id, owner.id, key);

    const result = await resolveStorageAuthorization(db, member, key);
    expect(result.ok).toBe(true);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  it("rejects a key that matches no task_evidence row, even for a real authenticated user — proves closed-by-default, no public-asset fallback exists", async () => {
    const db = await getDb();
    if (!db) throw new Error("DB unavailable");
    const someUser = { id: 90007 } as User;
    const unknownKey = `test/nonexistent/${Date.now()}-ghost.pdf`;

    const result = await resolveStorageAuthorization(db, someUser, unknownKey);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(404);
    }
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)
});

describe("storage-proxy authorization — real HTTP route", () => {
  let server: ReturnType<typeof createServer>;
  let baseUrl: string;

  it("rejects an anonymous HTTP request to /manus-storage/* with 401, before any redirect", async () => {
    const app = express();
    registerStorageProxy(app);
    server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Failed to bind test server");
    baseUrl = `http://127.0.0.1:${address.port}`;

    const res = await fetch(`${baseUrl}/manus-storage/test/whatever.pdf`, { redirect: "manual" });
    expect(res.status).toBe(401);
  }, 60000); // pays the one-time PGlite master-reseed cost (see server/db.ts)

  afterAll(async () => {
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  });
});
