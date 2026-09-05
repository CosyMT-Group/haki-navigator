/**
 * Organization Intelligence Center (OIC) — shared shell.
 *
 * Command-center shell per the OIC master directive: minimal identity
 * anchor ("[Org] | OIC"), the 7 intelligence areas as icon-only navigation
 * with tooltips, and a compact time + user control on the right -- not a
 * repeated organization name/logo on every screen, not separate permanent
 * buttons cluttering the header.
 *
 * Each of the 7 areas is its own routed page (client/src/pages/oic/*Page.tsx),
 * not a tab -- every screen has a real URL
 * (/business/intelligence/<screen>?org=<slug>) that can be linked,
 * bookmarked, and reloaded directly. This file holds everything genuinely
 * shared across all 7: authorization (businesses.getMyOicAuthorization,
 * re-derived server-side from ctx.user.id on every load, never trusted
 * from the client), the organization-branded theme, and navigation.
 *
 * Theme: light, organization-specific -- every color comes from the real
 * business_profiles.primaryColor/secondaryColor/accentColor columns via
 * resolveOicTheme, not a fixed palette. Two different organizations render
 * two genuinely different Intelligence Centers.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Lock,
  Loader2,
  LayoutDashboard,
  TrendingUp,
  Activity,
  Globe2,
  ShieldAlert,
  Compass,
  Telescope,
  Search,
  FlaskConical,
  ChevronDown,
  User,
  Shield,
  Bell,
  Settings,
  HelpCircle,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveOicTheme, oicThemeStyle, type OicTheme } from "./oicTheme";
import { useToast } from "@/hooks/use-toast";

// The seven Organization Intelligence Center sections, aligned to the
// product/UX reference mock's naming and scope. "Customers & Journeys" is
// deliberately not a standalone section here -- its real journey-outcome
// telemetry (ops_citizen_experiences) is preserved as a sub-capability of
// Market & Customer Intelligence (Section 2), not a competing top-level
// module. "Decisions & Memory" is folded into Decision & Future Intelligence
// (Section 6), matching the mock's single "Decision & Future Intelligence"
// panel (Decisions Waiting / Recommended Actions / Recent Decisions &
// Outcomes all live together there).
export type OicScreen =
  | "executive-command-center"
  | "market-customer-intelligence"
  | "operations-service-intelligence"
  | "growth-competition-opportunity"
  | "risk-trust-organizational-health"
  | "decision-future-intelligence"
  | "intelligence-explorer";

export const OIC_SCREENS: Array<{ id: OicScreen; label: string; icon: React.ElementType; description: string }> = [
  { id: "executive-command-center", label: "Executive Command Center", icon: LayoutDashboard, description: "What's happening, what changed, what needs attention" },
  { id: "market-customer-intelligence", label: "Market & Customer Intelligence", icon: TrendingUp, description: "Demand, and how people move from discovery to outcome" },
  { id: "operations-service-intelligence", label: "Operations & Service Intelligence", icon: Activity, description: "How well the organization is serving demand" },
  { id: "growth-competition-opportunity", label: "Growth, Competition & Opportunity", icon: Globe2, description: "The organization's position in its sector" },
  { id: "risk-trust-organizational-health", label: "Risk, Trust & Organizational Health", icon: ShieldAlert, description: "Trust standing, risk signals, and compliance posture" },
  { id: "decision-future-intelligence", label: "Decision & Future Intelligence", icon: Compass, description: "Observed evidence, derived insight, recommended actions, and the decision journal" },
  { id: "intelligence-explorer", label: "Intelligence Explorer", icon: Telescope, description: "Drill into any real metric HAKI has recorded for this organization" },
];

type OicContextValue = {
  organizationId: number;
  organizationSlug: string;
  organizationName: string;
  viewMode: "owner" | "member" | "admin-dev-access";
  theme: OicTheme;
};

const OicContext = createContext<OicContextValue | null>(null);

export function useOic(): OicContextValue {
  const ctx = useContext(OicContext);
  if (!ctx) throw new Error("useOic() called outside an OicShell");
  return ctx;
}

function AdminOrganizationPicker() {
  const [, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const results = trpc.businesses.searchBusinesses.useQuery(
    { query: query.trim() || undefined, limit: 8 },
    { enabled: query.trim().length >= 2 }
  );

  return (
    <Card className="max-w-lg rounded-2xl border-border bg-card shadow-xl">
      <CardContent className="p-8 space-y-5">
        {/* Fixed blue, not a token: distinguishes "admin investigating" from
            the amber gating badges below (sign-in/restricted) -- a small,
            deliberate two-tone status system, not off-brand drift. */}
        <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <FlaskConical className="w-8 h-8" />
        </div>
        <div className="space-y-2 text-center">
          <Badge className="bg-blue-50 text-blue-700 border border-blue-200">Admin investigation</Badge>
          <h1 className="text-xl font-black text-foreground">Open an organization's Intelligence Center</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Search the real directory. Access still requires either real membership/ownership or development access to be explicitly enabled server-side — this does not grant access by itself.
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search organizations (e.g. KCB)"
            className="pl-9"
          />
        </div>
        {query.trim().length >= 2 && (
          <div className="space-y-1 max-h-72 overflow-y-auto">
            {results.isLoading && <p className="text-xs text-muted-foreground px-1">Searching…</p>}
            {!results.isLoading && (results.data?.length ?? 0) === 0 && (
              <p className="text-xs text-muted-foreground px-1">No organizations match "{query}".</p>
            )}
            {results.data?.map((org: any) => (
              <button
                key={org.id}
                onClick={() => navigate(`/business/intelligence/executive-command-center?org=${encodeURIComponent(org.slug)}`)}
                className="w-full text-left rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors flex items-center justify-between gap-2"
              >
                <span className="truncate font-semibold">{org.name}</span>
                <span className="text-[10px] text-muted-foreground shrink-0">{org.category}</span>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function OicSkeleton() {
  return (

      <div className="min-h-screen bg-muted flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>

  );
}

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="hidden sm:inline text-xs font-bold tabular-nums text-muted-foreground">
      {now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

export function OicShell({ activeScreen, children }: { activeScreen: OicScreen; children: ReactNode }) {
  const { isAuthenticated, loading: authLoading, user, logout } = useAuth();
  const [, navigate] = useLocation();
  const search = useSearch();
  const orgSlug = useMemo(() => new URLSearchParams(search).get("org")?.trim() || undefined, [search]);
  const isAdmin = user?.role === "admin";

  const authQuery = trpc.businesses.getMyOicAuthorization.useQuery(
    orgSlug ? { organizationSlug: orgSlug } : undefined,
    { enabled: isAuthenticated }
  );

  // Every hook this component calls must run on every render, in the same
  // order, regardless of which branch below eventually returns -- so this
  // (and any other hook a later branch needs) lives here, before the first
  // conditional `return`, not after it. It used to sit after the auth/
  // subscription-gate early returns: the very first render (while
  // authQuery.isLoading) returned before reaching it, then the next render
  // (once authQuery resolved) reached it and called one more hook than the
  // previous render did -- React's "Rendered more hooks than during the
  // previous render" crash, on every real Organization Intelligence Center
  // visit. `enabled` (not a conditional hook call) is the correct way to
  // skip the query before authQuery.data exists.
  const needsSubscriptionCheck = authQuery.data ? authQuery.data.viewMode !== "admin-dev-access" : false;
  const { data: subscriptionData, isLoading: subscriptionLoading } = trpc.businesses.getMySubscription.useQuery(undefined, {
    enabled: isAuthenticated && !!authQuery.data?.authorized && needsSubscriptionCheck,
  });

  if (authLoading || (isAuthenticated && authQuery.isLoading)) {
    return <OicSkeleton />;
  }

  if (!isAuthenticated) {
    return (

        <div className="min-h-screen bg-muted flex items-center justify-center px-6">
          <Card className="max-w-md rounded-2xl border-border bg-card shadow-xl">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-muted text-muted-foreground flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <Badge className="bg-amber-50 text-amber-700 border border-amber-200">Sign-in required</Badge>
                <h1 className="text-xl font-black text-foreground">Organization Intelligence Center</h1>
                <p className="text-xs text-muted-foreground leading-relaxed">Sign in with the account that manages your organization to continue.</p>
              </div>
              <Link href={`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`}>
                <Button className="w-full">
                  Sign in
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

    );
  }

  if (authQuery.isError || !authQuery.data?.authorized) {
    if (isAdmin && !orgSlug) {
      return (

          <div className="min-h-screen bg-muted flex items-center justify-center px-6">
            <AdminOrganizationPicker />
          </div>

      );
    }

    return (

        <div className="min-h-screen bg-muted flex items-center justify-center px-6">
          <Card className="max-w-md rounded-2xl border-border bg-card shadow-xl">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-muted text-muted-foreground flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <Badge className="bg-amber-50 text-amber-700 border border-amber-200">Restricted</Badge>
                <h1 className="text-xl font-black text-foreground">Organization Intelligence Center</h1>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isAdmin && orgSlug
                    ? `Not authorized for "${orgSlug}". This requires either a real organization membership/claim, or admin development access (ORGANIZATION_ANALYTICS_DEV_ACCESS) to be explicitly enabled on the server — it is not enabled here.`
                    : "This environment is only available to a verified owner of a claimed organization. You haven't claimed an organization on HAKI yet."}
                </p>
              </div>
              <Link href={isAdmin ? "/business/intelligence/executive-command-center" : "/directory"}>
                <Button variant="outline" className="w-full">
                  {isAdmin ? "Back to organization search" : "Browse the directory to claim your organization"}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

    );
  }

  const { organizationId, organizationName, organizationSlug, viewMode, primaryColor, secondaryColor, accentColor } = authQuery.data;
  const theme = resolveOicTheme({ primaryColor, secondaryColor, accentColor });

  // Real subscription gate: admin-dev-access bypasses it entirely (an
  // explicit, disclosed investigation path, same as the authorization
  // check above already treats it) -- everyone else needs a real,
  // currently-active trial or paid entitlement (businesses.getMySubscription
  // already re-derives "active" against the real expiresAt date, never
  // trusting a stale stored status). The query itself is declared above,
  // before the early returns -- see the comment there.
  const hasEntitlement = !needsSubscriptionCheck || !!subscriptionData?.activeEntitlement;

  const navTo = (screen: OicScreen) => {
    const qs = orgSlug ? `?org=${encodeURIComponent(orgSlug)}` : "";
    navigate(`/business/intelligence/${screen}${qs}`);
  };

  const orgInitials = organizationName.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  return (

      <div className="min-h-screen bg-muted text-foreground" style={oicThemeStyle(theme)}>
        {/* Command bar — identity anchor, 7-icon navigation, time + user. No
            repeated organization name/logo below this bar, no permanent
            per-icon text labels, no separate notification/settings buttons. */}
        <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
          <div className="max-w-[1600px] mx-auto px-3 sm:px-6 h-14 flex items-center gap-2 sm:gap-6">
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span
                className="flex h-6 w-6 items-center justify-center rounded text-[10px] font-black shrink-0"
                style={{ backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" }}
              >
                {orgInitials || "?"}
              </span>
              <span className="text-sm font-black text-foreground truncate max-w-[80px] sm:max-w-[140px]">{organizationName}</span>
              <span className="hidden sm:inline text-muted-foreground font-medium">|</span>
              <span className="hidden sm:inline text-sm font-bold text-muted-foreground">OIC</span>
              {viewMode === "admin-dev-access" && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <FlaskConical className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Admin dev access — not the real owner</TooltipContent>
                </Tooltip>
              )}
            </div>

            {/* overflow-x-auto makes this internally scrollable rather than
                clipped when the 7 icons don't all fit -- but on a narrow
                phone the identity/user groups above and below (both
                shrink-0) can still squeeze it down to only 2-3 visible
                icons at once. Smaller buttons/gap on mobile keep more of
                the real navigation visible before a scroll is needed. */}
            <nav aria-label="Organization Intelligence Center navigation" className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto min-w-0">
              {OIC_SCREENS.map((screen) => {
                const Icon = screen.icon;
                const isActive = activeScreen === screen.id;
                return (
                  <Tooltip key={screen.id}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => navTo(screen.id)}
                        aria-label={screen.label}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                          !isActive && "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                        style={isActive ? { backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" } : undefined}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">{screen.label}</TooltipContent>
                  </Tooltip>
                );
              })}
            </nav>

            <div className="ml-auto flex items-center gap-1.5 sm:gap-3 shrink-0">
              <LiveClock />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="h-auto items-center gap-1 rounded-full pl-1 pr-2 py-1 hover:bg-muted"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-foreground text-[10px] font-black text-background">
                      {(user?.name || "U").slice(0, 1).toUpperCase()}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">{user?.name || "Account"}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link href="/profile"><User className="mr-2 h-4 w-4" />Profile</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/business/dashboard"><Shield className="mr-2 h-4 w-4" />Organization workspace ({viewMode})</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/notices"><Bell className="mr-2 h-4 w-4" />Notifications</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/settings"><Settings className="mr-2 h-4 w-4" />Settings</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/support"><HelpCircle className="mr-2 h-4 w-4" />Help</Link></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main className="max-w-[1600px] mx-auto px-6 py-8 space-y-4">
          {needsSubscriptionCheck && subscriptionLoading ? (
            <OicSkeleton />
          ) : !hasEntitlement ? (
            <SubscriptionGate subscriptionData={subscriptionData} />
          ) : (
            <OicContext.Provider value={{ organizationId, organizationSlug, organizationName, viewMode, theme }}>
              {children}
            </OicContext.Provider>
          )}
        </main>
      </div>

  );
}

// Real subscription gate -- shown instead of analytics content when the
// organization has no currently-active trial or paid entitlement. Every
// figure here (trial availability, plan prices, request state) is real:
// the trial button is disabled once businesses.getMySubscription shows a
// trial row already exists (one per organization, enforced by a real DB
// index), and "Subscribe" records a real pending_payment row rather than
// faking a successful charge -- there is no payment gateway integrated in
// this codebase yet, which is disclosed here rather than hidden.
function SubscriptionGate({ subscriptionData }: { subscriptionData: any }) {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const hasUsedTrial = !!subscriptionData?.subscriptions?.some((s: any) => s.plan === "trial");
  const pendingPlan = subscriptionData?.subscriptions?.find((s: any) => s.status === "pending_payment");
  const expiredEntitlement = subscriptionData?.subscriptions?.find((s: any) =>
    s.status === "active" && s.expiresAt && new Date(s.expiresAt) <= new Date()
  );

  const startTrialMutation = trpc.businesses.startFreeTrial.useMutation({
    onSuccess: () => {
      toast({ title: "Free trial started", description: "You now have 30 days of full analytics access." });
      utils.businesses.getMySubscription.invalidate();
    },
    onError: (err) => toast({ title: "Could not start trial", description: err.message, variant: "destructive" }),
  });
  const requestMutation = trpc.businesses.requestPaidSubscription.useMutation({
    onSuccess: () => {
      toast({ title: "Subscription request recorded", description: "The HAKI team will confirm payment and activate your plan." });
      utils.businesses.getMySubscription.invalidate();
    },
    onError: (err) => toast({ title: "Could not submit request", description: err.message, variant: "destructive" }),
  });

  return (
    <div className="max-w-2xl mx-auto py-12 space-y-8 text-center">
      <div className="space-y-2">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
          <Lock className="w-6 h-6 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-black text-foreground">
          {expiredEntitlement ? "Your access has expired" : hasUsedTrial ? "Subscribe to continue" : "Start your free trial"}
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          {hasUsedTrial
            ? "Your organization's free trial has ended. Choose a plan below to keep full access to the Organization Intelligence Center."
            : "Experience the full Organization Intelligence Center -- demand, customer journeys, service performance, market position and forecasts -- free for 30 days, no payment required."}
        </p>
      </div>

      {pendingPlan ? (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-800 font-semibold">
          Your request for the {pendingPlan.plan === "annual" ? "1 Year" : "1 Month"} plan (KSh {Number(pendingPlan.amountKsh).toLocaleString()}) is recorded and awaiting payment confirmation from the HAKI team.
        </div>
      ) : !hasUsedTrial ? (
        <Button
          size="lg"
          className="h-12 px-8 font-black uppercase tracking-wider"
          disabled={startTrialMutation.isPending}
          onClick={() => startTrialMutation.mutate()}
        >
          {startTrialMutation.isPending ? "Starting…" : "Start free 1-month trial"}
        </Button>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="border-border rounded-2xl p-6 space-y-3 text-left">
            <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">1 Month</span>
            <div className="text-2xl font-black text-foreground">KSh 5,000</div>
            <Button
              className="w-full font-bold"
              variant="outline"
              disabled={requestMutation.isPending}
              onClick={() => requestMutation.mutate({ plan: "monthly" })}
            >
              Subscribe
            </Button>
          </Card>
          <Card className="border-primary/30 bg-primary/5 rounded-2xl p-6 space-y-3 text-left">
            <span className="text-xs font-black uppercase tracking-wider text-primary">1 Year</span>
            <div className="text-2xl font-black text-foreground">KSh 50,000</div>
            <Button
              className="w-full font-bold"
              disabled={requestMutation.isPending}
              onClick={() => requestMutation.mutate({ plan: "annual" })}
            >
              Subscribe
            </Button>
          </Card>
        </div>
      )}

      <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
        Subscription requests are confirmed manually by the HAKI team once payment is received -- online payment isn't wired up yet.
      </p>
    </div>
  );
}
