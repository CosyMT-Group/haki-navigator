import React from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck, ArrowLeft } from "lucide-react";

/**
 * Client-side gate for admin-only pages. Not the security boundary itself
 * (every write/read this wraps must already be behind `adminProcedure`
 * server-side) -- this exists so a non-admin visiting an admin URL sees an
 * honest "Admin Access Required" screen instead of a page that silently
 * renders broken/empty from denied queries.
 */
export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-4">
        <ShieldCheck className="h-12 w-12 text-muted-foreground" />
        <h1 className="font-display text-2xl font-semibold">Admin Access Required</h1>
        <p className="text-muted-foreground max-w-sm">
          This page is restricted to administrators. Please sign in with an admin account.
        </p>
        <Button onClick={() => navigate("/")} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Haki Navigator
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
