import dotenv from "dotenv";
dotenv.config({ override: true });
import express from "express";
import { createServer } from "http";
import net from "net";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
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
import { getDb, checkCanonicalDatabaseConnection, getDatabaseRuntimeStatus } from "../db";
import { getEventBus } from "./eventBus";
import { ensureCacheInvalidationSubscription } from "./cache";
import { ENV } from "./env";

// Every session cookie is an HMAC-signed JWT keyed on this secret (see
// sdk.ts's getSessionSecret/signSession/verifySession) -- an unset secret
// silently signs with an empty key, which is forgeable. Fail loudly instead
// of starting an app that looks like it has working auth but doesn't.
if (Buffer.byteLength(ENV.cookieSecret, "utf8") < 32) {
  throw new Error(
    "SESSION_SECRET (or JWT_SECRET) must contain at least 32 bytes. Generate a strong secret with: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\" and set it as SESSION_SECRET.",
  );
}

if (!ENV.appId) {
  throw new Error("VITE_APP_ID is required to bind authenticated sessions to this application.");
}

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
  // Production must never serve traffic without the authoritative PostgreSQL
  // database. PGlite is an isolated development/test fixture, not a production
  // failover: serving against it would split writes from canonical HAKI data.
  const database = await getDb();
  if (!database) {
    console.error("[Startup] Refusing to start: authoritative PostgreSQL is unavailable.");
    process.exit(1);
  }

  // Establish the cross-instance event bus's LISTEN connection at boot, not
  // lazily on first dispatch -- this is the documented Postgres startup
  // pattern (LISTEN must be active before anything relies on it), and it
  // means the health check reflects real connection state from the moment
  // the process starts handling traffic rather than "not started yet".
  getEventBus().catch((error) => console.warn("[EventBus] Startup failed, will retry lazily:", (error as Error).message));
  // Subscribe to cache-invalidation broadcasts at boot. Needed even on an
  // instance that never writes: it must still receive evictions published by
  // instances that do, or it would serve pre-write data for a full TTL.
  ensureCacheInvalidationSubscription().catch((error) =>
    console.warn("[Cache] Invalidation subscription failed at boot:", (error as Error).message),
  );

  const app = express();
  // Trust the first reverse-proxy hop (nginx / Cloud Run) so req.ip reflects
  // the real client IP from X-Forwarded-For without allowing arbitrary header
  // spoofing (`trust proxy: true` triggers ERR_ERL_PERMISSIVE_TRUST_PROXY).
  app.set("trust proxy", 1);
  const server = createServer(app);

  // Liveness only confirms that the process is running. Readiness performs a
  // real SELECT against the one canonical Supabase PostgreSQL pool.
  app.get("/health/live", (_req, res) => {
    res.status(200).json({ status: "live" });
  });
  app.get("/health/ready", async (_req, res) => {
    const databaseReady = await checkCanonicalDatabaseConnection();
    const runtime = getDatabaseRuntimeStatus();
    res.status(databaseReady ? 200 : 503).json({
      status: databaseReady ? "ready" : "not_ready",
      database: databaseReady ? "connected" : "unavailable",
      databaseMode: runtime.mode,
      reason: databaseReady ? "ready" : runtime.reason,
    });
  });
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

  // Rate limiting -- found missing entirely during a production-readiness
  // audit (no protection anywhere on login/register/password-reset or any
  // other public mutation). tRPC batches multiple procedure calls into one
  // HTTP request (httpBatchLink client-side), so a batched request's path
  // is a comma-joined list of every procedure name it contains (e.g.
  // "/api/trpc/localAuth.login,someOther.query") -- matching on whether
  // that path *contains* an auth procedure name, rather than an exact
  // match, is what correctly catches auth calls regardless of what else
  // happens to be batched alongside them.
  const getForwardedClientIp = (forwardedHeader: string | undefined): string | undefined => {
    if (!forwardedHeader) return undefined;
    // RFC 7239 lists hops left-to-right; inspect rightmost-first so a trusted
    // proxy-appended entry takes precedence over any client-supplied prefix.
    const hops = forwardedHeader.split(",");
    for (let i = hops.length - 1; i >= 0; i--) {
      const match = hops[i].match(/(?:^|;)\s*for\s*=\s*"?(\[[^\]]+\]|[^;,\s"]+)"?/i);
      if (!match) continue;
      let candidate = match[1].trim();
      if (candidate.startsWith("[")) {
        const closingBracket = candidate.indexOf("]");
        if (closingBracket === -1) continue;
        candidate = candidate.slice(1, closingBracket);
      } else if (candidate.includes(":") && candidate.indexOf(":") === candidate.lastIndexOf(":")) {
        // Strip optional IPv4 :port suffix
        candidate = candidate.slice(0, candidate.lastIndexOf(":"));
      }
      if (net.isIP(candidate)) {
        return candidate;
      }
    }
    return undefined;
  };
  const getRateLimitKey = (req: express.Request): string => {
    const remoteAddress = req.socket?.remoteAddress;
    const ip =
      req.ip && req.ip !== remoteAddress
        ? req.ip
        : getForwardedClientIp(
            Array.isArray(req.headers.forwarded) ? req.headers.forwarded.join(",") : req.headers.forwarded,
          ) ??
          req.ip ??
          remoteAddress ??
          "unknown";
    return net.isIP(ip) ? ipKeyGenerator(ip) : ip;
  };

  const AUTH_PATH_FRAGMENTS = ["auth.login", "auth.register", "auth.requestPasswordReset", "auth.resetPassword"];
  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
    skip: (req) => !AUTH_PATH_FRAGMENTS.some((f) => req.path.includes(f)),
    message: { error: { message: "Too many attempts. Please wait a few minutes and try again.", code: -32029 } },
  });
  const generalApiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
    message: { error: { message: "Too many requests. Please slow down and try again shortly.", code: -32029 } },
  });
  app.use("/api/trpc", authRateLimiter, generalApiRateLimiter);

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

  const port = Number(process.env.PORT) || 3000;

  server.listen(port, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${port}/`);
  });
}

startServer().catch(console.error);
