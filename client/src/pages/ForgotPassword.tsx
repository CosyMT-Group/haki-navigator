import { useState } from "react";
import { Link } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Mail, FlaskConical, CheckCircle2 } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const requestMutation = trpc.auth.requestPasswordReset.useMutation({
    onError: (err) => setError(err.message),
  });

  return (
    <AppLayout hideHeader>
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <Card className="w-full max-w-md rounded-2xl border-slate-200 shadow-xl">
          <CardContent className="p-8 space-y-6">
            <div className="space-y-1">
              <h1 className="text-2xl font-black text-slate-900">Reset your password</h1>
              <p className="text-sm text-slate-500">Enter the email on your account and we'll send you a reset link.</p>
            </div>

            {requestMutation.isSuccess ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-emerald-800">If an account exists for that email, a reset link has been sent.</p>
                </div>
                {requestMutation.data.devResetLink && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2">
                    <Badge className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold gap-1"><FlaskConical className="h-3 w-3" />Development mode</Badge>
                    <p className="text-xs text-amber-800">{requestMutation.data.devNote}</p>
                    <Link href={requestMutation.data.devResetLink} className="block text-sm font-bold text-blue-700 hover:underline break-all">
                      {requestMutation.data.devResetLink}
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setError(null);
                  requestMutation.mutate({ email });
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
                {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
                <Button type="submit" disabled={requestMutation.isPending} className="w-full bg-blue-600 hover:bg-blue-700">
                  {requestMutation.isPending ? "Sending…" : "Send reset link"}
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
