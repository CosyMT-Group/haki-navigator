import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Mail, Lock } from "lucide-react";

// A raw fetch/network failure surfaces as something like "Failed to fetch"
// -- not a real validation problem with the submitted fields, so it
// shouldn't read like one.
function friendlyAuthError(message: string): string {
  return /network|failed to fetch|fetch failed|timeout/i.test(message)
    ? "Connection problem — check your internet and try again."
    : message;
}

export default function Register() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const next = new URLSearchParams(search).get("next");
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const registerMutation = trpc.auth.register.useMutation({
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
              <h1 className="text-2xl font-black text-foreground">Create your account</h1>
              <p className="text-sm text-muted-foreground">Sign up with your email and a password.</p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setError(null);
                if (password !== confirmPassword) {
                  setError("Passwords don't match.");
                  return;
                }
                registerMutation.mutate({ name, email, password });
              }}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="name">Full name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} className="pl-9" placeholder="Jane Wanjiru" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" placeholder="you@example.com" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" placeholder="At least 8 characters" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="confirmPassword" type="password" required autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="pl-9" placeholder="Repeat your password" />
                </div>
              </div>

              {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

              <Button type="submit" disabled={registerMutation.isPending} className="w-full">
                {registerMutation.isPending ? "Creating account…" : "Create account"}
              </Button>
            </form>

            <p className="text-sm text-center text-muted-foreground">
              Already have an account? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-primary hover:underline">Sign in</Link>
            </p>
          </CardContent>
        </Card>
      </div>

  );
}
