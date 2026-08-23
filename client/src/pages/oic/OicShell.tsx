/**
 * Organization Intelligence Center (OIC) — shared shell.
 *
 * Each of the 7 OIC areas is its own routed page (client/src/pages/oic/*Page.tsx),
 * not a tab within one page — every screen has a real URL
 * (/business/intelligence/<screen>?org=<slug>) that can be linked, bookmarked,
 * and reloaded directly. This file holds everything that's genuinely shared
 * across all 7: authorization (businesses.getMyOicAuthorization, re-derived
 * server-side from ctx.user.id on every load, never trusted from the client),
 * the organization-branded theme, and the persistent navigation.
 *
 * Theme: light, not dark, and organization-specific -- every color comes
 * from the real business_profiles.primaryColor/secondaryColor/accentColor
 * columns via resolveOicTheme, not a fixed palette. Two different
 * organizations render two genuinely different Intelligence Centers.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  Search,
  FlaskConical,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveOicTheme, oicThemeStyle, type OicTheme } from "./oicTheme";

export type OicScreen = "executive" | "market-people" | "services-operations" | "growth-competitive" | "trust-risk" | "decisions-future" | "explorer";

export const OIC_SCREENS: Array<{ id: OicScreen; label: string; icon: React.ElementType; description: string }> = [
  { id: "executive", label: "Executive Intelligence", icon: LayoutDashboard, description: "The organization's immediate operating picture" },
  { id: "services-operations", label: "Services & Operations", icon: Activity, description: "What the organization delivers and how well it operates" },
  { id: "trust-risk", label: "Trust, Risk & Health", icon: ShieldCheck, description: "Verification, evidence, and organizational health" },
  { id: "market-people", label: "Market & People", icon: Users, description: "Demand, discovery, and audience intelligence" },
  { id: "growth-competitive", label: "Growth & Competitive", icon: TrendingUp, description: "Opportunities and the surrounding environment" },
  { id: "decisions-future", label: "Decisions & Future", icon: Compass, description: "Evidence-backed options for human decisions" },
  { id: "explorer", label: "Intelligence Explorer", icon: Network, description: "Deep, connected investigation" },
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
    <Card className="max-w-lg rounded-2xl border-slate-200 bg-white shadow-xl">
      <CardContent className="p-8 space-y-5">
        <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <FlaskConical className="w-8 h-8" />
        </div>
        <div className="space-y-2 text-center">
          <Badge className="bg-blue-50 text-blue-700 border border-blue-200">Admin investigation</Badge>
          <h1 className="text-xl font-black text-slate-900">Open an organization's Intelligence Center</h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Search the real directory. Access still requires either real membership/ownership or development access to be explicitly enabled server-side — this does not grant access by itself.
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search organizations (e.g. KCB)"
            className="pl-9 bg-white border-slate-300 text-slate-900"
          />
        </div>
        {query.trim().length >= 2 && (
          <div className="space-y-1 max-h-72 overflow-y-auto">
            {results.isLoading && <p className="text-xs text-slate-400 px-1">Searching…</p>}
            {!results.isLoading && (results.data?.length ?? 0) === 0 && (
              <p className="text-xs text-slate-400 px-1">No organizations match "{query}".</p>
            )}
            {results.data?.map((org: any) => (
              <button
                key={org.id}
                onClick={() => navigate(`/business/intelligence/executive?org=${encodeURIComponent(org.slug)}`)}
                className="w-full text-left rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-between gap-2"
              >
                <span className="truncate font-semibold">{org.name}</span>
                <span className="text-[10px] text-slate-400 shrink-0">{org.category}</span>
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    </AppLayout>
  );
}

export function OicShell({ activeScreen, children }: { activeScreen: OicScreen; children: ReactNode }) {
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const [, navigate] = useLocation();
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
        <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
          <Card className="max-w-md rounded-2xl border-slate-200 bg-white shadow-xl">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <Badge className="bg-amber-50 text-amber-700 border border-amber-200">Sign-in required</Badge>
                <h1 className="text-xl font-black text-slate-900">Organization Intelligence Center</h1>
                <p className="text-xs text-slate-500 leading-relaxed">Sign in with the account that manages your organization to continue.</p>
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
    if (isAdmin && !orgSlug) {
      return (
        <AppLayout hideHeader>
          <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
            <AdminOrganizationPicker />
          </div>
        </AppLayout>
      );
    }

    return (
      <AppLayout hideHeader>
        <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
          <Card className="max-w-md rounded-2xl border-slate-200 bg-white shadow-xl">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <Badge className="bg-amber-50 text-amber-700 border border-amber-200">Restricted</Badge>
                <h1 className="text-xl font-black text-slate-900">Organization Intelligence Center</h1>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {isAdmin && orgSlug
                    ? `Not authorized for "${orgSlug}". This requires either a real organization membership/claim, or admin development access (ORGANIZATION_ANALYTICS_DEV_ACCESS) to be explicitly enabled on the server — it is not enabled here.`
                    : "This environment is only available to a verified owner of a claimed organization. You haven't claimed an organization on HAKI yet."}
                </p>
              </div>
              <Link href={isAdmin ? "/business/intelligence/executive" : "/directory"}>
                <Button variant="outline" className="w-full border-slate-300 text-slate-700 hover:bg-slate-50">
                  {isAdmin ? "Back to organization search" : "Browse the directory to claim your organization"}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const { organizationId, organizationName, organizationSlug, viewMode, primaryColor, secondaryColor, accentColor } = authQuery.data;
  const theme = resolveOicTheme({ primaryColor, secondaryColor, accentColor });
  const activeScreenDef = OIC_SCREENS.find((s) => s.id === activeScreen)!;

  const navTo = (screen: OicScreen) => {
    const qs = orgSlug ? `?org=${encodeURIComponent(orgSlug)}` : "";
    navigate(`/business/intelligence/${screen}${qs}`);
  };

  return (
    <AppLayout hideHeader>
      <div className="min-h-screen bg-slate-50 text-slate-900" style={oicThemeStyle(theme)}>
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center gap-4">
            <Link href="/business/dashboard" className="flex items-center gap-2 text-slate-400 hover:text-slate-700 transition-colors shrink-0">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Workspace</span>
            </Link>
            <span className="text-slate-300">/</span>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg shrink-0"
                style={{ backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" }}
              >
                <Building2 className="h-3.5 w-3.5" />
              </span>
              <span className="text-sm font-black text-slate-900 truncate">{organizationName}</span>
              <Badge
                className="text-[10px] font-bold shrink-0 border-0"
                style={{ backgroundColor: "var(--oic-accent)", color: "var(--oic-on-accent)" }}
              >
                Intelligence Center
              </Badge>
              {viewMode === "admin-dev-access" && (
                <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold shrink-0 gap-1">
                  <FlaskConical className="h-3 w-3" />
                  Admin dev access — not the real owner
                </Badge>
              )}
              {viewMode === "member" && orgSlug && (
                <Badge className="bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold shrink-0">
                  Viewing via organization membership
                </Badge>
              )}
            </div>
          </div>
        </header>

        <div className="max-w-[1600px] mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-8">
          <nav aria-label="Organization Intelligence Center navigation" className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible lg:gap-1 pb-2 lg:pb-0">
              {OIC_SCREENS.map((screen) => {
                const Icon = screen.icon;
                const isActive = activeScreen === screen.id;
                return (
                  <button
                    key={screen.id}
                    onClick={() => navTo(screen.id)}
                    className={cn(
                      "shrink-0 lg:shrink flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition-colors whitespace-nowrap lg:whitespace-normal",
                      !isActive && "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    )}
                    style={isActive ? { backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" } : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{screen.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          <main className="min-w-0 space-y-4">
            <div>
              <h1 className="text-2xl font-black text-slate-900">{activeScreenDef.label}</h1>
              <p className="text-sm text-slate-500 mt-1">{activeScreenDef.description}</p>
            </div>
            <OicContext.Provider value={{ organizationId, organizationSlug, organizationName, viewMode, theme }}>
              {children}
            </OicContext.Provider>
          </main>
        </div>
      </div>
    </AppLayout>
  );
}
