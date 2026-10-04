import { describe, expect, it } from "vitest";
import express from "express";
import { createServer } from "http";
import { applyApiCors } from "./_core/apiCors";

describe("API CORS preflight handling", () => {
  it("responds to OPTIONS requests for /api/trpc with the required CORS headers", async () => {
    const app = express();
    applyApiCors(app);
    app.get("/api/trpc/test", (_req, res) => res.json({ ok: true }));

    const server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Failed to bind test server");
    const baseUrl = `http://127.0.0.1:${address.port}`;

    try {
      const res = await fetch(`${baseUrl}/api/trpc/test`, {
        method: "OPTIONS",
        headers: {
          Origin: "https://example.com",
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "Authorization, Content-Type",
        },
      });

      expect(res.status).toBe(204);
      expect(res.headers.get("access-control-allow-origin")).toBe("https://example.com");
      expect(res.headers.get("access-control-allow-credentials")).toBe("true");
      expect(res.headers.get("access-control-allow-methods") || "").toContain("POST");
      expect(res.headers.get("access-control-allow-headers") || "").toContain("Authorization");
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
