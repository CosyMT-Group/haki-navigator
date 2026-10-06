import { initTRPC } from "@trpc/server";
import { TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";
import { recordProcedure } from "./metrics";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;

/**
 * Times every procedure call and records success/failure into the metrics
 * registry (server/_core/metrics.ts). Applied to the *base* procedure below
 * so public/protected/admin all inherit it -- including routers that build
 * their own procedure on top of `protectedProcedure` (e.g. admin.ts).
 *
 * Deliberately the outermost middleware: it must observe the real end-to-end
 * cost including auth checks and any failure thrown by inner middleware,
 * which is exactly the latency a client actually experiences. Recording is
 * wrapped so a metrics bug can never fail a real request.
 */
const withMetrics = t.middleware(async ({ path, next }) => {
  const start = Date.now();
  const result = await next();
  try {
    recordProcedure(
      path,
      Date.now() - start,
      result.ok,
      result.ok ? undefined : (result.error as TRPCError | undefined)?.code,
    );
  } catch {
    // Never let instrumentation break request handling.
  }
  return result;
});

export const publicProcedure = t.procedure.use(withMetrics);

const requireAuthenticatedUser = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

const requireAdministrator = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN" });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(withMetrics).use(requireAuthenticatedUser);
export const adminProcedure = t.procedure.use(withMetrics).use(requireAdministrator);
