// Every field below is a getter, not a static value. ES module import
// execution order runs the entire dependency graph (which transitively
// imports this file) BEFORE index.ts's own top-level `dotenv.config()` call
// fires, even though that call appears textually first in index.ts's source.
// A plain object literal here would permanently bake in `undefined`/`false`
// for anything supplied only via .env (not a real OS/shell env var) --
// discovered via a real-database test where ORGANIZATION_ANALYTICS_DEV_ACCESS
// from .env never took effect despite being set correctly. Getters read
// process.env at access time instead, after dotenv has already run --
// matching the lazy-read pattern server/db.ts already used correctly.
export const ENV = {
  get appId() {
    return process.env.VITE_APP_ID ?? "";
  },
  // Use SESSION_SECRET (Replit-managed) or JWT_SECRET as fallback
  get cookieSecret() {
    return process.env.SESSION_SECRET ?? process.env.JWT_SECRET ?? "";
  },
  get databaseUrl() {
    return process.env.DATABASE_URL ?? "";
  },
  get oAuthServerUrl() {
    return process.env.OAUTH_SERVER_URL ?? "";
  },
  get ownerOpenId() {
    return process.env.OWNER_OPEN_ID ?? "";
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
  get forgeApiUrl() {
    return process.env.BUILT_IN_FORGE_API_URL ?? "";
  },
  get forgeApiKey() {
    return process.env.BUILT_IN_FORGE_API_KEY ?? "";
  },
  // Development-only path for an admin to open ANY organization's Intelligence
  // Center for investigation/testing, bypassing the real membership/claim
  // check. Force-disabled in production regardless of the env var value, so
  // this can never become a live authentication bypass by misconfiguration
  // alone — see server/_core/orgAccess.ts's resolveOicViewTarget.
  get orgAnalyticsDevAccessEnabled() {
    return (
      process.env.NODE_ENV !== "production" &&
      process.env.ORGANIZATION_ANALYTICS_DEV_ACCESS === "true"
    );
  },
};
