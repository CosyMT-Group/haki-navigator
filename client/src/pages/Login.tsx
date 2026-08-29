import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Mail } from "lucide-react";

// A raw fetch/network failure surfaces as something like "Failed to fetch"
// or a generic TRPCClientError network message -- that's not a credentials
// problem, and showing it next to the password field reads as "your
// password is wrong" when it's actually "we couldn't reach the server."
function friendlyAuthError(message: string): string {
  return /network|failed to fetch|fetch failed|timeout/i.test(message)
    ? "Connection problem — check your internet and try again."
    : message;
}

export default function Login() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const next = new URLSearchParams(search).get("next");
  const utils = trpc.useUtils();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const oauthConfigured = !!oauthPortalUrl && !oauthPortalUrl.startsWith("%");

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      navigate(next && next.startsWith("/") ? next : "/");
    },
    onError: (err) => setError(friendlyAuthError(err.message)),
  });

  return (

      <div className="min-h-screen bg-muted flex items-center justify-center px-6">
        <Card className="w-full max-w-md rounded-2xl border-border shadow-xl">
          <CardContent className="p-8 space-y-6">
            <div className="space-y-1">
              <h1 className="text-2xl font-black text-foreground">Sign in</h1>
              <p className="text-sm text-muted-foreground">Use your HAKI account email and password.</p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setError(null);
                loginMutation.mutate({ email, password });
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" placeholder="you@example.com" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href={next ? `/forgot-password?next=${encodeURIComponent(next)}` : "/forgot-password"} className="text-xs font-semibold text-primary hover:underline">Forgot password?</Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" placeholder="••••••••" />
                </div>
              </div>

              {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

              <Button type="submit" disabled={loginMutation.isPending} className="w-full">
                {loginMutation.isPending ? "Signing in…" : "Sign in"}
              </Button>
            </form>

            <p className="text-sm text-center text-muted-foreground">
              Don't have an account? <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-primary hover:underline">Create one</Link>
            </p>

            {/* Only shown when external OAuth is genuinely configured --
                otherwise this promised a specific capability ("Google /
                Apple / Microsoft") the deployment doesn't actually have,
                and clicking it just reloaded this same page. */}
            {oauthConfigured && (
              <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                  <div className="relative flex justify-center text-xs"><span className="bg-card px-2 text-muted-foreground">or</span></div>
                </div>

                <Button variant="outline" className="w-full" onClick={() => (window.location.href = getLoginUrl(next && next.startsWith("/") ? next : undefined))}>
                  Continue with Google / Apple / Microsoft
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>

  );
}
