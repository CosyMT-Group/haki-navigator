export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Generate login URL at runtime so redirect URI reflects the current origin.
//
// Fell back to "/auth-not-configured" / "/auth-error" whenever external
// OAuth wasn't configured -- neither route was ever registered in
// App.tsx, so every one of this function's ~18 call sites across the app
// (Register Organization, the OIC "Sign in" screen, Emergency, Profile,
// etc.) 404'd in this deployment, which runs local email/password auth
// (server/routers/localAuth.ts) instead of external OAuth. The real,
// working sign-in entry point here is the "/login" route (Login.tsx),
// which already supports both methods -- falling back to it here fixes
// every call site centrally rather than special-casing each one.
export const getLoginUrl = (next?: string) => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;

  if (!oauthPortalUrl || oauthPortalUrl.startsWith('%')) {
    // Login.tsx already reads and honors ?next= -- without this, every
    // "sign in to continue" prompt (Workspace, Profile, Household, etc.)
    // dropped the user back at Home after signing in instead of returning
    // them to the page they were actually trying to reach.
    return next ? `/login?next=${encodeURIComponent(next)}` : "/login";
  }

  const redirectUri = `${window.location.origin}/api/oauth/callback`;
  const state = btoa(redirectUri);

  try {
    const url = new URL(`${oauthPortalUrl.replace(/\/$/, "")}/app-auth`);
    url.searchParams.set("appId", appId);
    url.searchParams.set("redirectUri", redirectUri);
    url.searchParams.set("state", state);
    url.searchParams.set("type", "signIn");
    return url.toString();
  } catch (e) {
    console.error("Failed to construct login URL:", e);
    return "/login";
  }
};
