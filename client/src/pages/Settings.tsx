import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import { ArrowRight, FlaskConical, KeyRound, Loader2, Settings as SettingsIcon, ShieldCheck, Sparkles, User } from "lucide-react";

// A raw fetch/network failure surfaces as something like "Failed to fetch"
// -- not a real problem with the request itself, so it shouldn't read like
// one. Same helper ForgotPassword.tsx already uses for the same mutation.
function friendlyAuthError(message: string): string {
  return /network|failed to fetch|fetch failed|timeout/i.test(message)
    ? "Connection problem — check your internet and try again."
    : message;
}

export default function Settings() {
  const { user, isAuthenticated, loading } = useAuth();
  const { accessibilitySettings } = useUserPlatform();
  const [resetLink, setResetLink] = useState<string | null>(null);

  // Reuses the exact real token-based flow ForgotPassword.tsx/ResetPassword.tsx
  // already use -- there is no separate "change password while signed in"
  // procedure anywhere in this codebase, and inventing one (re-verify current
  // password, issue a session-scoped change) would duplicate real security
  // logic this app already has for exactly this purpose. The difference here
  // is only UX: the email is already known (the signed-in account's own),
  // so there's nothing to type.
  const requestResetMutation = trpc.auth.requestPasswordReset.useMutation({
    onSuccess: (result) => {
      if (result.devResetLink) {
        setResetLink(result.devResetLink);
      } else {
        toast.success("If an account exists for that email, a reset link has been sent.");
      }
    },
    onError: (err) => toast.error(friendlyAuthError(err.message)),
  });

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "HN";

  if (loading) {
    return (
      <div className="container py-12 max-w-xl mx-auto space-y-4">
        <div className="h-24 rounded-2xl skeleton" />
        <div className="h-40 rounded-2xl skeleton" />
        <div className="h-40 rounded-2xl skeleton" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container py-20 max-w-md mx-auto text-center space-y-4">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/8">
            <SettingsIcon className="h-8 w-8 text-primary" />
          </div>
        </div>
        <h1 className="font-display text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground">Sign in to manage your account settings.</p>
        <Button
          className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => (window.location.href = getLoginUrl("/settings"))}
        >
          Sign in
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  const accessibilitySummary = [
    accessibilitySettings.highContrast && "High contrast",
    accessibilitySettings.reducedMotion && "Reduced motion",
    accessibilitySettings.largeText && "Large text",
    accessibilitySettings.screenReaderOptimized && "Screen-reader optimized",
    accessibilitySettings.fontScale !== "normal" && `Font: ${accessibilitySettings.fontScale}`,
  ].filter(Boolean) as string[];

  return (
    <div className="container py-8 max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Your account, security, and accessibility preferences.</p>
      </div>

      <Card>
        <CardContent className="p-6 flex items-center gap-4">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-foreground truncate">{user?.name}</p>
            <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
          </div>
          <Link href="/profile">
            <Button variant="outline" size="sm" className="gap-1.5 shrink-0">
              <User className="h-3.5 w-3.5" />
              Edit profile
            </Button>
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <KeyRound className="h-4 w-4 text-primary" />
            Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Change your password by email — the same real, single-use token link HAKI's own sign-in page uses, sent to your account email ({user?.email}).
          </p>
          {resetLink ? (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5">
                <FlaskConical className="h-3.5 w-3.5 text-primary shrink-0" />
                <Badge variant="outline" className="text-[10px] uppercase text-primary border-primary/30">Development mode</Badge>
              </div>
              <p className="text-xs text-muted-foreground">No email provider is configured yet, so this link is shown directly instead of emailed. In production, this would be sent to your inbox.</p>
              <Link href={resetLink} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                Open your password reset link <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <Button
              variant="outline"
              className="gap-2"
              disabled={requestResetMutation.isPending || !user?.email}
              onClick={() => user?.email && requestResetMutation.mutate({ email: user.email })}
            >
              {requestResetMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              Send password reset link
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Accessibility
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {accessibilitySummary.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {accessibilitySummary.map((label) => (
                <Badge key={label} variant="outline" className="text-xs">{label}</Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No accessibility adjustments are currently on — defaults apply.</p>
          )}
          <Link href="/accessibility">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Manage accessibility settings
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
