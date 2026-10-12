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
  // SESSION_SECRET is the app-owned JWT signing secret. JWT_SECRET is kept
  // only as an alternate name for the same value -- there is no separate
  // signing mechanism, just two accepted env var names for one secret.
  get cookieSecret() {
    return process.env.SESSION_SECRET ?? process.env.JWT_SECRET ?? "";
  },
  // Not currently read anywhere -- server/db.ts and server/_core/eventBus.ts
  // each resolve DATABASE_URL vs. the deprecated CANONICAL_DATABASE_URL
  // alias themselves, preferring whichever one actually looks like a
  // Postgres URL (a plain `??`/`||` here would let a non-Postgres
  // auto-injected DATABASE_URL shadow a valid CANONICAL_DATABASE_URL on
  // hosts that inject their own). Kept only so a future caller doesn't have
  // to reinvent ENV's getter pattern; mirror db.ts's resolution if you wire
  // this up rather than reintroducing a plain fallback.
  get databaseUrl() {
    return process.env.DATABASE_URL ?? "";
  },
  // Optional legacy external-OAuth sign-in. Unset = local email/password
  // auth only (see server/routers/localAuth.ts), which is the real,
  // fully-functional sign-in path in this deployment.
  get oAuthServerUrl() {
    return process.env.OAUTH_SERVER_URL ?? "";
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
  // Optional: AI assistant features (Ask HAKI, CIPE drafting assistance,
  // situation guidance) call an OpenAI-compatible chat completions API.
  // Bring your own key -- OPENAI_API_KEY talks to the real OpenAI API by
  // default; LLM_API_BASE_URL may point at any other OpenAI-compatible
  // provider instead. Features that call invokeLLM() throw a clear
  // "not configured" error when unset rather than silently failing.
  get llmApiKey() {
    return process.env.OPENAI_API_KEY ?? process.env.LLM_API_KEY ?? "";
  },
  get llmApiBaseUrl() {
    return process.env.LLM_API_BASE_URL ?? "https://api.openai.com/v1";
  },
  // Optional: confidential task-evidence file uploads (server/routers/founder.ts)
  // use S3-compatible object storage via the user's own credentials. Works
  // with real AWS S3 or any S3-compatible provider (Cloudflare R2, Backblaze
  // B2, MinIO, ...) by also setting S3_ENDPOINT.
  get s3AccessKeyId() {
    return process.env.AWS_ACCESS_KEY_ID ?? "";
  },
  get s3SecretAccessKey() {
    return process.env.AWS_SECRET_ACCESS_KEY ?? "";
  },
  get s3Region() {
    return process.env.AWS_REGION ?? "us-east-1";
  },
  get s3Bucket() {
    return process.env.S3_BUCKET_NAME ?? "";
  },
  get s3Endpoint() {
    return process.env.S3_ENDPOINT ?? "";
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
