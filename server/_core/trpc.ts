import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import type { TrpcContext } from "./context";
import type { User } from "../../drizzle/schema";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

// Mock user for bypassed authentication
const MOCK_ADMIN_USER: User = {
  id: 1,
  openId: "anonymous-admin",
  name: "Anonymous Admin",
  email: "admin@hakinavigator.org",
  loginMethod: "manus",
  role: "admin",
  county: "Nairobi",
  lifeStage: "Adult",
  preferredLanguage: "en",
  phoneNumber: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

export const router = t.router;
export const publicProcedure = t.procedure;

// Bypass authentication: Always provide a mock admin user
const bypassAuth = t.middleware(async opts => {
  const { ctx, next } = opts;
  return next({
    ctx: {
      ...ctx,
      user: ctx.user || MOCK_ADMIN_USER,
    },
  });
});

export const protectedProcedure = t.procedure.use(bypassAuth);
export const adminProcedure = t.procedure.use(bypassAuth);
