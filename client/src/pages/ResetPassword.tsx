import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";

export default function ResetPassword() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const token = new URLSearchParams(search).get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const resetMutation = trpc.auth.resetPassword.useMutation({
    onSuccess: () => navigate("/login"),
    onError: (err) => setError(err.message),
  });

  return (
    <AppLayout hideHeader>
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <Card className="w-full max-w-md rounded-2xl border-slate-200 shadow-xl">
          <CardContent className="p-8 space-y-6">
            <div className="space-y-1">
              <h1 className="text-2xl font-black text-slate-900">Choose a new password</h1>
              <p className="text-sm text-slate-500">This link is single-use and expires an hour after it was requested.</p>
            </div>

            {!token ? (
              <p className="text-sm text-red-600">This reset link is missing its token. Request a new one from the forgot-password page.</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setError(null);
                  if (password !== confirmPassword) {
                    setError("Passwords don't match.");
                    return;
                  }
                  resetMutation.mutate({ token, newPassword: password });
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="password">New password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9" placeholder="At least 8 characters" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirm new password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input id="confirmPassword" type="password" required autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="pl-9" placeholder="Repeat your new password" />
                  </div>
                </div>

                {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

                <Button type="submit" disabled={resetMutation.isPending} className="w-full bg-blue-600 hover:bg-blue-700">
                  {resetMutation.isPending ? "Saving…" : "Save new password"}
                </Button>
              </form>
            )}

            <p className="text-sm text-center text-slate-500">
              <Link href="/login" className="font-semibold text-blue-600 hover:underline">Back to sign in</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
