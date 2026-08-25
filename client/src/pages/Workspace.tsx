import React from "react";
import { Link } from "wouter";
import { ArrowRight, Bookmark, BriefcaseBusiness, Compass, Home, MapPinned, UserRound, UsersRound } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

const WORKSPACE_DESTINATIONS = [
  {
    title: "My Journeys",
    description: "Resume active journeys and track your next steps.",
    href: "/my-journeys",
    icon: MapPinned,
  },
  {
    title: "My Profile",
    description: "Manage your personal details and preferences.",
    href: "/profile",
    icon: UserRound,
  },
  {
    title: "My Household",
    description: "Coordinate journeys and support for your household.",
    href: "/household",
    icon: UsersRound,
  },
  {
    title: "Find Opportunities",
    description: "Explore verified grants, scholarships, and programmes.",
    href: "/opportunities",
    icon: Compass,
  },
  {
    title: "Saved Searches",
    description: "Return to recent queries and bookmarked HAKI resources on this device.",
    href: "/saved",
    icon: Bookmark,
  },
] as const;

export default function Workspace() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <AppLayout>
        <div className="container max-w-5xl py-10 space-y-5">
          <div className="h-10 w-56 rounded-xl skeleton" />
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2, 3, 4].map((item) => <div key={item} className="h-40 rounded-2xl skeleton" />)}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <AppLayout>
        <div className="container max-w-xl py-20 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <BriefcaseBusiness className="h-8 w-8 text-primary" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-foreground">Your workspace</h1>
            <p className="text-muted-foreground text-sm">Sign in to manage your journeys, household, profile, and opportunities in one place.</p>
          </div>
          <Button className="gap-2" onClick={() => { window.location.href = getLoginUrl(); }}>
            Sign in to continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <main className="container max-w-5xl py-10">
        <header className="mb-8 max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Haki Navigator</p>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-foreground">Your workspace</h1>
          <p className="text-muted-foreground text-sm">Continue the parts of Haki Navigator that matter to you today.</p>
        </header>

        <section aria-label="Workspace destinations" className="grid gap-4 sm:grid-cols-2">
          {WORKSPACE_DESTINATIONS.map(({ title, description, href, icon: Icon }) => (
            <Link key={href} href={href} className="group block focus:outline-none">
              <Card className="h-full border-border transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/35 group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-primary">
                <CardContent className="flex gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-semibold text-foreground">{title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </section>

        <div className="mt-8 rounded-2xl border border-border bg-muted/40 p-5 text-sm text-muted-foreground">
          Looking for general guidance? Start with <Link href="/navigate" className="font-medium text-primary underline-offset-4 hover:underline">Navigate</Link> or return to <Link href="/" className="font-medium text-primary underline-offset-4 hover:underline">Home</Link>.
        </div>
      </main>
    </AppLayout>
  );
}
