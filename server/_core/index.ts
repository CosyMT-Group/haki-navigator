import dotenv from "dotenv";
dotenv.config({ override: true });
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { subscribeRealtimeNotifications } from "./realtimeNotifications";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // Additive realtime notification stream. Durable platform_notifications remain
  // the source of truth; SSE only delivers newly dispatched user-scoped events.
  app.get("/api/notifications/stream", async (req, res) => {
    const context = await createContext({ req, res } as any);
    if (!context.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    let closed = false;
    const writeEvent = (eventName: string, payload: unknown) => {
      if (closed || res.writableEnded) return;
      res.write(`event: ${eventName}\\ndata: ${JSON.stringify(payload)}\\n\\n`);
    };

    const unsubscribe = subscribeRealtimeNotifications(context.user.id, (event) => {
      writeEvent("notification", event);
    });
    const heartbeat = setInterval(() => writeEvent("heartbeat", { at: new Date().toISOString() }), 25000);
    writeEvent("ready", { at: new Date().toISOString() });

    const close = () => {
      if (closed) return;
      closed = true;
      clearInterval(heartbeat);
      unsubscribe();
    };
    req.on("close", close);
    res.on("close", close);
  });

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // Prevent API requests from falling through to SPA HTML fallback
  app.use("/api/*", (req, res) => {
    res.status(404).json({
      error: {
        message: `API endpoint ${req.originalUrl} not found`,
        code: -32004,
      }
    });
  });
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = 3000;

  server.listen(port, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${port}/`);
  });
}

startServer().catch(console.error);
