import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Mail } from "lucide-react";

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
    onError: (err) => setError(err.message),
  });

  return (
    <AppLayout hideHeader>
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <Card className="w-full max-w-md rounded-2xl border-slate-200 shadow-xl">
          <CardContent className="p-8 space-y-6">
            <div className="space-y-1">
              <h1 className="text-2xl font-black text-slate-900">Sign in</h1>
              <p className="text-sm text-slate-500">Use your HAKI account email and password.</p>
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
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" placeholder="you@example.com" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link href="/forgot-password" className="text-xs font-semibold text-blue-600 hover:underline">Forgot password?</Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" placeholder="••••••••" />
                </div>
              </div>

              {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

              <Button type="submit" disabled={loginMutation.isPending} className="w-full bg-blue-600 hover:bg-blue-700">
                {loginMutation.isPending ? "Signing in…" : "Sign in"}
              </Button>
            </form>

            <p className="text-sm text-center text-slate-500">
              Don't have an account? <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-blue-600 hover:underline">Create one</Link>
            </p>

            {/* Only shown when external OAuth is genuinely configured --
                otherwise this promised a specific capability ("Google /
                Apple / Microsoft") the deployment doesn't actually have,
                and clicking it just reloaded this same page. */}
            {oauthConfigured && (
              <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                  <div className="relative flex justify-center text-xs"><span className="bg-white px-2 text-slate-400">or</span></div>
                </div>

                <Button variant="outline" className="w-full" onClick={() => (window.location.href = getLoginUrl())}>
                  Continue with Google / Apple / Microsoft
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
