/**
 * Organization Intelligence Center (OIC) — Phase 2 shell.
 *
 * This is the dedicated, private environment for authorized organization
 * users, distinct from both the public BusinessProfile.tsx (who is this
 * organization, how can people interact with it) and the Organization
 * Workspace at /business/dashboard (day-to-day management: respond to
 * feedback, view inquiries). OIC answers: what is happening around this
 * organization, what does it know, what evidence supports it, what
 * opportunities/risks exist.
 *
 * Per the OIC directive: this phase establishes the shell only — real
 * intelligence data reconnection (Services & Operations first, per the
 * audit's findings on ops.ts's already-generic entity layer) is a
 * separate, subsequent phase. Every screen below is an honest,
 * non-fabricated empty state, not placeholder charts or numbers — per
 * the "no fake completeness" rule, a sophisticated empty state is
 * correct here, not a simulated one.
 *
 * Authorization is server-side only (businesses.getMyOicAuthorization,
 * re-derives ownership from ctx.user.id — never trusts a client-supplied
 * organization ID), reusing the exact same pattern already proven by
 * getMyBusinessDashboard/respondToFeedback.
 */
import { useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ServicesOperationsPanel } from "@/components/oic/ServicesOperationsPanel";
import {
  Lock,
  Loader2,
  ArrowLeft,
  LayoutDashboard,
  Users,
  Activity,
  TrendingUp,
  ShieldCheck,
  Compass,
  Network,
  ShieldAlert,
  Search,
  FlaskConical,
} from "lucide-react";
import { cn } from "@/lib/utils";

type OicScreen = "executive" | "market-people" | "services-operations" | "growth-competitive" | "trust-risk" | "decisions-future" | "explorer";

const OIC_SCREENS: Array<{ id: OicScreen; label: string; icon: React.ElementType; description: string }> = [
  { id: "executive", label: "Executive Intelligence", icon: LayoutDashboard, description: "The organization's immediate operating picture" },
  { id: "services-operations", label: "Services & Operations", icon: Activity, description: "What the organization delivers and how well it operates" },
  { id: "trust-risk", label: "Trust, Risk & Health", icon: ShieldCheck, description: "Verification, evidence, and organizational health" },
  { id: "market-people", label: "Market & People", icon: Users, description: "Demand, discovery, and audience intelligence" },
  { id: "growth-competitive", label: "Growth & Competitive", icon: TrendingUp, description: "Opportunities and the surrounding environment" },
  { id: "decisions-future", label: "Decisions & Future", icon: Compass, description: "Evidence-backed options for human decisions" },
  { id: "explorer", label: "Intelligence Explorer", icon: Network, description: "Deep, connected investigation" },
];

// Honest, non-fabricated per-screen empty states. No numbers, no charts,
// no simulated data — each explains what real HAKI capability it will
// eventually connect to, per the OIC integration plan.
const SCREEN_READINESS: Record<OicScreen, { status: "reconnect-planned" | "needs-new-capture"; note: string }> = {
  executive: { status: "reconnect-planned", note: "Will assemble real signals from Services & Operations and Trust once those are reconnected. No composite score will be shown unless its methodology, weighting, freshness, and confidence can be explicitly disclosed." },
  "services-operations": { status: "reconnect-planned", note: "Reconnected in OIC Phase 3 — see the live panel above." },
  "trust-risk": { status: "reconnect-planned", note: "HAKI's trust/evidence infrastructure exists and is real, but is currently wired only to government/regulatory organizations. Extending it to this organization type is a planned, not-yet-built step." },
  "market-people": { status: "needs-new-capture", note: "HAKI does not currently capture organization-level search, discovery, or intent-resolution signals anywhere on the platform. This is a genuine platform gap, not something specific to this organization — real announcement-engagement data (where it exists) will be shown here honestly labeled once reconnected." },
  "growth-competitive": { status: "reconnect-planned", note: "Real directory-composition data exists (which organizations share this category and county) and will be connected here, clearly labeled as Observed — not competitor performance, which HAKI does not have." },
  "decisions-future": { status: "reconnect-planned", note: "Decision support depends on the intelligence above existing first. No forecasts or recommendations will be shown until there is real evidence to base them on." },
  explorer: { status: "reconnect-planned", note: "A real relationship-graph table exists in HAKI's governance system, but is currently reachable only through an unsafe, admin-only path. This screen is intentionally blocked until that is resolved through separately-approved security work — not bypassed." },
};

/**
 * Admin-only investigation picker. Shown when an admin has no organization
 * of their own to view and hasn't specified one via ?org=<slug> -- lets them
 * search the real directory (businesses.searchBusinesses, already public)
 * and jump straight into that organization's Intelligence Center. Whether
 * the resulting view actually loads still depends entirely on
 * resolveOicViewTarget server-side (real membership/claim, or
 * ORGANIZATION_ANALYTICS_DEV_ACCESS) -- this UI never grants access itself.
 */
function AdminOrganizationPicker() {
  const [, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const results = trpc.businesses.searchBusinesses.useQuery(
    { query: query.trim() || undefined, limit: 8 },
    { enabled: query.trim().length >= 2 }
  );

  return (
    <Card className="max-w-lg rounded-2xl border-slate-800 bg-[#0f1a2e] shadow-xl">
      <CardContent className="p-8 space-y-5">
        <div className="w-16 h-16 rounded-full bg-blue-500/10 text-blue-300 flex items-center justify-center mx-auto">
          <FlaskConical className="w-8 h-8" />
        </div>
        <div className="space-y-2 text-center">
          <Badge className="bg-blue-500/10 text-blue-300 border border-blue-500/30">Admin investigation</Badge>
          <h1 className="text-xl font-black text-white">Open an organization's Intelligence Center</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Search the real directory. Access still requires either real membership/ownership or development access to be explicitly enabled server-side — this does not grant access by itself.
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search organizations (e.g. KCB)"
            className="pl-9 bg-slate-900 border-slate-700 text-slate-100"
          />
        </div>
        {query.trim().length >= 2 && (
          <div className="space-y-1 max-h-72 overflow-y-auto">
            {results.isLoading && <p className="text-xs text-slate-500 px-1">Searching…</p>}
            {!results.isLoading && (results.data?.length ?? 0) === 0 && (
              <p className="text-xs text-slate-500 px-1">No organizations match "{query}".</p>
            )}
            {results.data?.map((org: any) => (
              <button
                key={org.id}
                onClick={() => navigate(`/business/intelligence?org=${encodeURIComponent(org.slug)}`)}
                className="w-full text-left rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-slate-800/60 transition-colors flex items-center justify-between gap-2"
              >
                <span className="truncate font-semibold">{org.name}</span>
                <span className="text-[10px] text-slate-500 shrink-0">{org.category}</span>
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
    <AppLayout hideHeader>
      <div className="min-h-screen bg-[#0b1220] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    </AppLayout>
  );
}

export default function OrganizationIntelligenceCenter() {
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const [activeScreen, setActiveScreen] = useState<OicScreen>("executive");
  const search = useSearch();
  const orgSlug = useMemo(() => new URLSearchParams(search).get("org")?.trim() || undefined, [search]);
  const isAdmin = user?.role === "admin";

  const authQuery = trpc.businesses.getMyOicAuthorization.useQuery(
    orgSlug ? { organizationSlug: orgSlug } : undefined,
    { enabled: isAuthenticated }
  );

  if (authLoading || (isAuthenticated && authQuery.isLoading)) {
    return <OicSkeleton />;
  }

  if (!isAuthenticated) {
    return (
      <AppLayout hideHeader>
        <div className="min-h-screen bg-[#0b1220] flex items-center justify-center px-6">
          <Card className="max-w-md rounded-2xl border-slate-800 bg-[#0f1a2e] shadow-xl">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <Badge className="bg-amber-500/10 text-amber-300 border border-amber-500/30">Sign-in required</Badge>
                <h1 className="text-xl font-black text-white">Organization Intelligence Center</h1>
                <p className="text-xs text-slate-400 leading-relaxed">Sign in with the account that manages your organization to continue.</p>
              </div>
              <Button onClick={() => (window.location.href = getLoginUrl())} className="w-full bg-blue-600 hover:bg-blue-700">
                Sign in
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  if (authQuery.isError || !authQuery.data?.authorized) {
    // An admin who hasn't picked a specific organization yet gets the
    // investigation picker instead of the generic "you haven't claimed
    // one" message, which would be confusing/wrong for that case. An admin
    // who DID specify ?org=<slug> and still isn't authorized (dev access
    // off, or no real membership) gets an honest, admin-specific reason
    // rather than the misleading claim-status message either.
    if (isAdmin && !orgSlug) {
      return (
        <AppLayout hideHeader>
          <div className="min-h-screen bg-[#0b1220] flex items-center justify-center px-6">
            <AdminOrganizationPicker />
          </div>
        </AppLayout>
      );
    }

    return (
      <AppLayout hideHeader>
        <div className="min-h-screen bg-[#0b1220] flex items-center justify-center px-6">
          <Card className="max-w-md rounded-2xl border-slate-800 bg-[#0f1a2e] shadow-xl">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <Badge className="bg-amber-500/10 text-amber-300 border border-amber-500/30">Restricted</Badge>
                <h1 className="text-xl font-black text-white">Organization Intelligence Center</h1>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {isAdmin && orgSlug
                    ? `Not authorized for "${orgSlug}". This requires either a real organization membership/claim, or admin development access (ORGANIZATION_ANALYTICS_DEV_ACCESS) to be explicitly enabled on the server — it is not enabled here.`
                    : "This environment is only available to a verified owner of a claimed organization. You haven't claimed an organization on HAKI yet."}
                </p>
              </div>
              <Link href={isAdmin ? "/business/intelligence" : "/directory"}>
                <Button variant="outline" className="w-full border-slate-700 text-slate-200 hover:bg-slate-800">
                  {isAdmin ? "Back to organization search" : "Browse the directory to claim your organization"}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const { organizationName, viewMode } = authQuery.data;
  const activeScreenDef = OIC_SCREENS.find((s) => s.id === activeScreen)!;
  const readiness = SCREEN_READINESS[activeScreen];

  return (
    <AppLayout hideHeader>
      <div className="min-h-screen bg-[#0b1220] text-slate-100">
        {/* OIC header — deliberately distinct from both the public profile
            and the workspace, per the directive's hard visual boundary. */}
        <header className="sticky top-0 z-40 border-b border-slate-800 bg-[#0b1220]/95 backdrop-blur-sm">
          <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center gap-4">
            <Link href="/business/dashboard" className="flex items-center gap-2 text-slate-400 hover:text-slate-200 transition-colors shrink-0">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Workspace</span>
            </Link>
            <span className="text-slate-700">/</span>
            <div className="flex items-center gap-2 min-w-0">
              <ShieldAlert className="h-4 w-4 text-blue-400 shrink-0" />
              <span className="text-sm font-black text-white truncate">{organizationName}</span>
              <Badge className="bg-blue-500/10 text-blue-300 border border-blue-500/30 text-[10px] font-bold shrink-0">
                Intelligence Center
              </Badge>
              {viewMode === "admin-dev-access" && (
                <Badge className="bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[10px] font-bold shrink-0 gap-1">
                  <FlaskConical className="h-3 w-3" />
                  Admin dev access — not the real owner
                </Badge>
              )}
              {viewMode === "member" && orgSlug && (
                <Badge className="bg-slate-700/50 text-slate-300 border border-slate-600 text-[10px] font-bold shrink-0">
                  Viewing via organization membership
                </Badge>
              )}
            </div>
          </div>
        </header>

        <div className="max-w-[1600px] mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-8">
          {/* Persistent navigation — the 7 OIC areas */}
          <nav aria-label="Organization Intelligence Center navigation" className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible lg:gap-1 pb-2 lg:pb-0">
              {OIC_SCREENS.map((screen) => {
                const Icon = screen.icon;
                const isActive = activeScreen === screen.id;
                return (
                  <button
                    key={screen.id}
                    onClick={() => setActiveScreen(screen.id)}
                    className={cn(
                      "shrink-0 lg:shrink flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition-colors whitespace-nowrap lg:whitespace-normal",
                      isActive ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{screen.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Active screen content */}
          <main className="min-w-0 space-y-4">
            <div>
              <h1 className="text-2xl font-black text-white">{activeScreenDef.label}</h1>
              <p className="text-sm text-slate-400 mt-1">{activeScreenDef.description}</p>
            </div>

            {activeScreen === "services-operations" ? (
              <ServicesOperationsPanel organizationSlug={orgSlug} />
            ) : (
              <Card className="rounded-2xl border-slate-800 bg-[#0f1a2e]">
                <CardContent className="p-8 space-y-4">
                  <Badge className={cn(
                    "text-[10px] font-bold uppercase tracking-wider",
                    readiness.status === "needs-new-capture" ? "bg-amber-500/10 text-amber-300 border border-amber-500/30" : "bg-slate-700/50 text-slate-300 border border-slate-600"
                  )}>
                    {readiness.status === "needs-new-capture" ? "Awaiting platform capability" : "Not yet connected"}
                  </Badge>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">{readiness.note}</p>
                  <p className="text-xs text-slate-500">
                    No simulated data is shown here. This screen will display real intelligence only once the capability above is genuinely connected.
                  </p>
                </CardContent>
              </Card>
            )}
          </main>
        </div>
      </div>
    </AppLayout>
  );
}
