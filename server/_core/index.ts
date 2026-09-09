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
import { registerNotificationStream } from "./realtimeNotifications";
import { registerRealtimeFeedStream } from "./realtimeFeed";
import { registerPaymentWebhooks } from "./paymentWebhooks";
import { registerUssdGateway } from "./ussdGateway";
import { serveStatic, setupVite } from "./vite";
import { getDb } from "../db";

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
  // Kick off the DB connection (Postgres pool, or the PGlite fallback +
  // full re-seed) during boot instead of leaving it lazy. getDb() memoizes
  // via _initializingPromise either way -- previously the very first
  // request to touch the database was the one that paid the multi-second
  // connect/retry/reseed cost synchronously, which reads as "the app is
  // slow" to whoever's first page load happens to trigger it.
  getDb().catch(() => {});

  const app = express();
  const server = createServer(app);
  // Payment webhooks MUST be registered before the app-wide json() parser
  // below -- Stripe's signature verification needs the raw request body,
  // and once express.json() has consumed the stream there's no getting it
  // back for a later route.
  registerPaymentWebhooks(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  registerNotificationStream(app);
  registerRealtimeFeedStream(app);
  registerUssdGateway(app);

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
