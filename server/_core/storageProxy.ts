import type { Express } from "express";
import { ENV } from "./env";
import { createContext } from "./context";
import { getDb } from "../db";
import { taskEvidence } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { assertWorkspaceAccess } from "../routers/founder";
import type { User } from "../../drizzle/schema";

export type StorageAuthorizationResult =
  | { ok: true }
  | { ok: false; status: 401 | 403 | 404; message: string };

/**
 * Decides whether `user` may fetch the file stored under `key`.
 *
 * CLOSED BY DEFAULT: there is currently no legitimate public-asset storage
 * path anywhere in this codebase (business_profiles.logoUrl/coverImageUrl are
 * plain external URL strings, never written via storagePut; imageGeneration.ts's
 * generateImage() has zero callers). The only real, live consumer of storagePut
 * output is server/routers/founder.ts's task_evidence feature, which is
 * confidential-by-default and workspace-scoped. So: a key is only ever
 * authorized if it resolves to a real task_evidence row AND the requesting
 * user has access to that row's workspace (same assertWorkspaceAccess check
 * founder.getTaskEvidence already applies at the tRPC layer). Any future
 * public-asset feature must add its own explicit, reviewed branch here —
 * never widen this to an open-by-default fallback.
 */
export async function resolveStorageAuthorization(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  user: User | null,
  key: string,
): Promise<StorageAuthorizationResult> {
  if (!user) {
    return { ok: false, status: 401, message: "Authentication required" };
  }

  const [owner] = await db
    .select({ workspaceId: taskEvidence.workspaceId })
    .from(taskEvidence)
    .where(eq(taskEvidence.storageKey, key))
    .limit(1);

  if (!owner) {
    // Unknown key — not a recognized confidential asset, and there is no
    // public-asset registry to fall back to. Reject rather than serve.
    return { ok: false, status: 404, message: "Storage key not found" };
  }

  try {
    await assertWorkspaceAccess(db, owner.workspaceId, user.id);
    return { ok: true };
  } catch (err) {
    if (err instanceof TRPCError) {
      const status = err.code === "FORBIDDEN" ? 403 : err.code === "NOT_FOUND" ? 404 : 403;
      return { ok: false, status, message: err.message || "Access denied" };
    }
    return { ok: false, status: 403, message: "Access denied" };
  }
}

export function registerStorageProxy(app: Express) {
  app.get("/manus-storage/*", async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }

    const context = await createContext({ req, res } as any);
    const db = await getDb();
    if (!db) {
      res.status(500).send("Storage proxy database unavailable");
      return;
    }

    const authorization = await resolveStorageAuthorization(db, context.user, key);
    if (!authorization.ok) {
      res.status(authorization.status).send(authorization.message);
      return;
    }

    if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
      res.status(500).send("Storage proxy not configured");
      return;
    }

    try {
      const forgeUrl = new URL(
        "v1/storage/presign/get",
        ENV.forgeApiUrl.replace(/\/+$/, "") + "/",
      );
      forgeUrl.searchParams.set("path", key);

      const forgeResp = await fetch(forgeUrl, {
        headers: { Authorization: `Bearer ${ENV.forgeApiKey}` },
      });

      if (!forgeResp.ok) {
        const body = await forgeResp.text().catch(() => "");
        console.error(`[StorageProxy] forge error: ${forgeResp.status} ${body}`);
        res.status(502).send("Storage backend error");
        return;
      }

      const { url } = (await forgeResp.json()) as { url: string };
      if (!url) {
        res.status(502).send("Empty signed URL from backend");
        return;
      }

      res.set("Cache-Control", "no-store");
      res.redirect(307, url);
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      res.status(502).send("Storage proxy error");
    }
  });
}
