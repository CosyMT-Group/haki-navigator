/**
 * Organization Intelligence Center (OIC) — shared shell.
 *
 * "The Dossier" redesign: a closed briefing-book rail, not a conventional
 * SaaS sidebar. The 7 intelligence layers render as quiet numbered marks
 * (01-07) on a slim, icon-only rail -- full labels surface on hover via
 * tooltip rather than sitting permanently on screen, so the chrome recedes
 * and the organization's own evidence is what's actually in front of a CEO.
 * A compact identity mark anchors the rail's top; account controls sit in
 * its footer -- nowhere else repeats the organization name or a logo.
 *
 * Each of the 7 layers is its own routed page (client/src/pages/oic/*Page.tsx),
 * not a tab -- every screen has a real URL
 * (/business/intelligence/<screen>?org=<slug>) that can be linked,
 * bookmarked, and reloaded directly. This file holds everything genuinely
 * shared across all 7: authorization (businesses.getMyOicAuthorization,
 * re-derived server-side from ctx.user.id on every load, never trusted
 * from the client), the organization-branded theme, and navigation.
 *
 * Theme: a light paper surface, organization-branded on accents only -- the
 * page/card surfaces (--oic-surface/--oic-card/--oic-border/--oic-text/
 * --oic-text-muted/--oic-hover, set in oicThemeStyle) are a fixed neutral
 * palette, so an organization's brand color (--oic-primary/secondary/accent,
 * still from business_profiles.primaryColor/secondaryColor/accentColor)
 * never has to double as the page background -- it only ever appears as a
 * deliberate, sparing accent (see oicTheme.ts's own header comment for why
 * paper-and-ink reads as the more considered choice here than another dark
 * dashboard). OIC renders in this palette unconditionally, independent of
 * the rest of the app's light/dark preference.
 */
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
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
  User,
  Shield,
  ShieldCheck,
  ChevronRight,
  Bell,
  Settings,
  HelpCircle,
  LogOut,
  ArrowLeft,
} from "lucide-react";
import { resolveOicTheme, oicThemeStyle, type OicTheme } from "./oicTheme";
import { useToast } from "@/hooks/use-toast";
import { useNotifications } from "@/contexts/NotificationContext";
import { cn } from "@/lib/utils";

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

// `label` + `question` are the master-task spec's own non-negotiable
// architecture (its §1/§17): full lens names, each paired with the one-line
// executive question it answers -- both drive the sidebar nav text AND the
// Command Center's "explore the full intelligence map" tile grid from this
// one source. This reverses an earlier round's "shorten to one word to save
// sidebar width" pass and the "Overview" rename -- the master-task spec is
// more recent and explicitly marks this list non-negotiable, so it wins;
// the route ids are untouched (URLs/bookmarks unaffected) either way. The
// longer `description` stays as the hover-tooltip copy.
export const OIC_SCREENS: Array<{ id: OicScreen; label: string; question: string; icon: React.ElementType; description: string }> = [
  { id: "executive-command-center", label: "Command Center", question: "What matters now?", icon: LayoutDashboard, description: "What's happening, what changed, what needs attention" },
  { id: "market-customer-intelligence", label: "Demand & People", question: "What are people looking for?", icon: TrendingUp, description: "Demand, and how people move from discovery to outcome" },
  { id: "operations-service-intelligence", label: "Operations", question: "How are we performing?", icon: Activity, description: "How well the organization is serving demand" },
  { id: "growth-competition-opportunity", label: "Growth", question: "Where are opportunities?", icon: Globe2, description: "The organization's position in its sector" },
  { id: "risk-trust-organizational-health", label: "Risk", question: "What could impact us?", icon: ShieldAlert, description: "Trust standing, risk signals, and compliance posture" },
  { id: "decision-future-intelligence", label: "Decisions", question: "What requires my action?", icon: Compass, description: "Observed evidence, derived insight, recommended actions, and the decision journal" },
  { id: "intelligence-explorer", label: "Intelligence Explorer", question: "Why is this happening?", icon: Telescope, description: "Drill into any real metric HAKI has recorded for this organization" },
];

type OicContextValue = {
  organizationId: number;
  organizationSlug: string;
  organizationName: string;
  viewMode: "owner" | "member" | "admin-dev-access";
  theme: OicTheme;
  logoUrl: string | null;
  industry: string | null;
  category: string | null;
  verificationStatus: string | null;
};

const OicContext = createContext<OicContextValue | null>(null);

export function useOic(): OicContextValue {
  const ctx = useContext(OicContext);
  if (!ctx) throw new Error("useOic() called outside an OicShell");
  return ctx;
}

// Pre-authorization screens (loading/sign-in/restricted/admin-picker) render
// before any organization -- and therefore any org-branded theme -- is
// resolved. They use fixed warm-stone classes directly rather than the
// --oic-* vars, which is correct here: there is no brand color to layer
// accents from yet, but the palette still needs to match the paper surface
// every authorized screen renders afterward, not flash a different theme.

function AdminOrganizationPicker() {
  const [, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const results = trpc.businesses.searchBusinesses.useQuery(
    { query: query.trim() || undefined, limit: 8 },
    { enabled: query.trim().length >= 2 }
  );

  return (
    <Card className="max-w-lg rounded-2xl border-stone-200 bg-white shadow-sm">
      <CardContent className="p-8 space-y-5">
        {/* Fixed blue, not a token: distinguishes "admin investigating" from
            the amber gating badges below (sign-in/restricted) -- a small,
            deliberate two-tone status system, not off-brand drift. */}
        <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
          <FlaskConical className="w-8 h-8" />
        </div>
        <div className="space-y-2 text-center">
          <Badge className="bg-blue-50 text-blue-700 border border-blue-200">Admin investigation</Badge>
          <h1 className="font-display text-xl font-bold text-stone-900">Open an organization's Intelligence Center</h1>
          <p className="text-xs text-stone-500 leading-relaxed">
            Search the real directory. Access still requires either real membership/ownership or development access to be explicitly enabled server-side — this does not grant access by itself.
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search organizations (e.g. KCB)"
            className="pl-9 bg-stone-50 border-stone-200 text-stone-900 placeholder:text-stone-400"
          />
        </div>
        {query.trim().length >= 2 && (
          <div className="space-y-1 max-h-72 overflow-y-auto">
            {results.isLoading && <p className="text-xs text-stone-500 px-1">Searching…</p>}
            {!results.isLoading && (results.data?.length ?? 0) === 0 && (
              <p className="text-xs text-stone-500 px-1">No organizations match "{query}".</p>
            )}
            {results.data?.map((org: any) => (
              <button
                key={org.id}
                onClick={() => navigate(`/business/intelligence/executive-command-center?org=${encodeURIComponent(org.slug)}`)}
                className="w-full text-left rounded-lg px-3 py-2 text-sm text-stone-800 hover:bg-stone-100 transition-colors flex items-start justify-between gap-2"
              >
                <span className="break-words font-semibold">{org.name}</span>
                <span className="text-[10px] text-stone-400 shrink-0 mt-0.5">{org.category}</span>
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
    <div className="min-h-screen bg-[oklch(0.975_0.006_85)] flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-stone-400" />
    </div>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="hidden sm:flex flex-col items-end leading-tight">
      <span className="text-xs font-bold tabular-nums text-[var(--oic-text)]">
        {now.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
      </span>
      <span className="text-[10px] tabular-nums text-[var(--oic-text-muted)]">
        {now.toLocaleDateString(undefined, { weekday: "short", day: "2-digit", month: "short" })}
      </span>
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

  // Computed here (not after the early returns below) for the same
  // hook-ordering reason as the query above -- the effect right after it
  // must run on every render regardless of which branch eventually returns.
  const theme = authQuery.data
    ? resolveOicTheme({ primaryColor: authQuery.data.primaryColor, secondaryColor: authQuery.data.secondaryColor, accentColor: authQuery.data.accentColor })
    : null;

  // Radix Dialog/Popover/Select portal their content straight onto
  // document.body, outside this component's own DOM subtree -- so the
  // --oic-* custom properties set via inline `style` on the wrapper below
  // never cascade to them (CSS custom properties inherit through the DOM
  // tree, not the React tree). Without this, `bg-[var(--oic-surface)]` etc.
  // inside any portaled dialog/popover resolves to nothing -- an
  // undefined var used as background-color computes to fully transparent,
  // which is exactly what made the "Log a decision" dialog unreadable
  // (page content visible straight through it). Mirroring the same
  // variables onto :root while this shell is mounted fixes every portaled
  // consumer at once, and is safe precisely because OIC always occupies
  // the full page -- there's nothing else on screen to leak dark colors
  // onto, and the previous values are restored on unmount.
  useLayoutEffect(() => {
    if (!theme) return;
    const root = document.documentElement;
    const vars = oicThemeStyle(theme) as Record<string, string>;
    const previous: Record<string, string> = {};
    for (const key of Object.keys(vars)) {
      previous[key] = root.style.getPropertyValue(key);
      root.style.setProperty(key, vars[key]);
    }
    return () => {
      for (const key of Object.keys(previous)) {
        if (previous[key]) root.style.setProperty(key, previous[key]);
        else root.style.removeProperty(key);
      }
    };
  }, [theme]);

  if (authLoading || (isAuthenticated && authQuery.isLoading)) {
    return <OicSkeleton />;
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[oklch(0.975_0.006_85)] flex items-center justify-center px-6">
        <Card className="max-w-md rounded-2xl border-stone-200 bg-white shadow-sm">
          <CardContent className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <Badge className="bg-amber-50 text-amber-800 border border-amber-200">Sign-in required</Badge>
              <h1 className="font-display text-xl font-bold text-stone-900">Organization Intelligence Center</h1>
              <p className="text-xs text-stone-500 leading-relaxed">Sign in with the account that manages your organization to continue.</p>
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
        <div className="min-h-screen bg-[oklch(0.975_0.006_85)] flex items-center justify-center px-6">
          <AdminOrganizationPicker />
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[oklch(0.975_0.006_85)] flex items-center justify-center px-6">
        <Card className="max-w-md rounded-2xl border-stone-200 bg-white shadow-sm">
          <CardContent className="p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <Badge className="bg-amber-50 text-amber-800 border border-amber-200">Restricted</Badge>
              <h1 className="font-display text-xl font-bold text-stone-900">Organization Intelligence Center</h1>
              <p className="text-xs text-stone-500 leading-relaxed">
                {isAdmin && orgSlug
                  ? `Not authorized for "${orgSlug}". This requires either a real organization membership/claim, or admin development access (ORGANIZATION_ANALYTICS_DEV_ACCESS) to be explicitly enabled on the server — it is not enabled here.`
                  : "This environment is only available to a verified owner of a claimed organization. You haven't claimed an organization on HAKI yet."}
              </p>
            </div>
            <Link href={isAdmin ? "/business/intelligence/executive-command-center" : "/directory"}>
              <Button variant="outline" className="w-full border-stone-200 text-stone-700 hover:bg-stone-50">
                {isAdmin ? "Back to organization search" : "Browse the directory to claim your organization"}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { organizationId, organizationName, organizationSlug, viewMode, logoUrl, industry, category, verificationStatus } = authQuery.data;
  // theme is already computed above (before the early returns) from this
  // same authQuery.data, so it's always non-null here in practice -- this
  // check only exists to narrow the type for TypeScript.
  if (!theme) return null;

  // Real subscription gate: admin-dev-access bypasses it entirely (an
  // explicit, disclosed investigation path, same as the authorization
  // check above already treats it) -- everyone else needs a real,
  // currently-active trial or paid entitlement (businesses.getMySubscription
  // already re-derives "active" against the real expiresAt date, never
  // trusting a stale stored status). The query itself is declared above,
  // before the early returns -- see the comment there.
  //
  // HAKI commercial packages Phase 2 (2026-10-02): organization_subscriptions
  // now also carries Professional-tier rows, and getMySubscription's
  // activeEntitlement resolves to the organization's HIGHEST-tier active
  // row across all plans (so a Professional+Organization-Intelligence
  // subscriber still correctly shows Organization Intelligence here) --
  // this gate must keep checking the specific planSlug, not just
  // truthiness, or an org with an active Professional subscription alone
  // would wrongly pass the OIC paywall.
  const hasEntitlement = !needsSubscriptionCheck || subscriptionData?.activeEntitlement?.planSlug === "organization_intelligence";

  const navTo = (screen: OicScreen) => {
    const qs = orgSlug ? `?org=${encodeURIComponent(orgSlug)}` : "";
    navigate(`/business/intelligence/${screen}${qs}`);
  };

  const { unreadBusinessCount } = useNotifications();

  return (
    <div style={oicThemeStyle(theme)}>
      {/* h-screen + overflow-hidden here (not min-h-screen) is load-bearing:
          this app's route-transition wrapper (client/src/App.tsx) sets a CSS
          transform on every routed page, which per spec creates a new
          containing block for any `position: fixed` descendant -- so the
          sidebar's `fixed inset-y-0` (components/ui/sidebar.tsx) resolves
          relative to that transformed ancestor, not the viewport, and
          visually scrolls away with the page instead of staying pinned.
          Capping this wrapper at exactly the viewport height and scrolling
          only SidebarInset below keeps the outer document (and therefore
          the route-transition ancestor) from ever growing past one
          viewport, so the sidebar has nothing to scroll away with. */}
      {/* Command Center redesign, round three: a CEO-grade intelligence
          product reads its own map on screen, not behind a hover tooltip --
          the seven layers now render expanded (icon + full label) from
          first paint. Still collapsible to the icon-only rail via the
          trigger for screens that want the space back. */}
      {/* Round six -- "SaaS top-notch" pass: real feedback, live, was that
          the sidebar and the content card met in one hard flush vertical
          line, and the masthead's bottom edge was a thick near-black bar.
          Both read as abrupt, not considered. Fixed by making both the
          navigation rail AND the content card genuinely floating,
          independently-rounded modules on a darker bezel backdrop (the
          wrapper below, #05070d -- one shade darker than the rail itself,
          #0b1220, so the rail visibly lifts off it) -- the small reveal
          gap between them, and each panel's own rounded corner, is what
          replaces the old hard seam with a soft one, the same "floating
          card dashboard" language Linear/Vercel-tier products use. */}
      <SidebarProvider
        defaultOpen={true}
        style={{ "--sidebar-width": "18rem" } as React.CSSProperties}
        className="h-screen overflow-hidden bg-[#05070d] text-[var(--oic-text)]"
      >
        {/* Dark nav rail, light content -- matching the two CEO-dashboard
            references' composition (a dark navy sidebar against a white
            page), not the "no dark aesthetic" instruction, which was about
            the CONTENT/dashboard panels, not the navigation chrome. Fixed
            slate/sky classes here, deliberately NOT the --oic-* tokens
            (those stay reserved for the light content area shared by all
            seven screens) -- a brand color can't be trusted to stay legible
            as nav chrome (an org's real primaryColor can itself be pale or
            bright), so the rail uses a fixed, always-legible dark palette
            with a fixed sky-blue accent; the organization's own brand still
            appears, just in the content area's hero cards and the circular
            initials badge below.
            variant="inset" is what gives the CONTENT card (SidebarInset
            below) its own floating margin/rounding/shadow -- the rail
            itself isn't auto-rounded by that variant (only "floating"
            does that, and that variant changes other sizing assumptions
            we don't want), so its own rounded-2xl/shadow is added by hand
            on the actual visible panel (the nested data-sidebar=sidebar
            div, reached the same way the background override already
            did) rather than on this wrapper, which the library instead
            uses for sizing/positioning only. */}
        <Sidebar
          variant="inset"
          collapsible="icon"
          className="[&_[data-sidebar=sidebar]]:bg-[#0b1220] [&_[data-sidebar=sidebar]]:rounded-2xl [&_[data-sidebar=sidebar]]:shadow-xl [&_[data-sidebar=sidebar]]:ring-1 [&_[data-sidebar=sidebar]]:ring-white/5"
        >
          {/* The organization's identity (logo/name/admin-dev-access flag)
              lives once, in the top bar (visible on every layer, not just
              when the sidebar happens to be expanded) -- this header stays
              generic chrome: the real "leave the Intelligence Center" control
              (previously a separate light breadcrumb strip floating above
              this whole shell, disconnected from the dark rail it sat on top
              of) and a short section title that orients a reader to what
              the seven items below actually are. */}
          <SidebarHeader className="border-b border-slate-800/60 px-2 py-3 space-y-2">
            {/* Collapsed-icon rail is a fixed 3rem (sidebar.tsx's
                SIDEBAR_WIDTH_ICON) -- minus this header's own px-2 padding,
                that's 32px of inner width, exactly one h-8 w-8 icon button
                and no room for two side by side. Real bug found live: at
                flex-row the back button and the collapse trigger overflowed
                that 32px and the trigger was clipped off entirely, with no
                visible way to re-expand. Stacking vertically only in the
                collapsed state keeps both reachable at every width. */}
            <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href={`/directory/${organizationSlug}`}
                    aria-label="Back to organization profile"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">Back to organization profile</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <SidebarTrigger className="shrink-0 rounded-lg text-slate-400 hover:text-white hover:bg-white/5" />
                </TooltipTrigger>
                <TooltipContent side="right">Collapse</TooltipContent>
              </Tooltip>
            </div>
            <p className="px-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 group-data-[collapsible=icon]:hidden">
              Intelligence Center
            </p>
          </SidebarHeader>

          <SidebarContent className="py-3">
            <SidebarMenu className="px-2 gap-0.5">
              {OIC_SCREENS.map((screen, i) => {
                const isActive = activeScreen === screen.id;
                const num = String(i + 1).padStart(2, "0");
                const ScreenIcon = screen.icon;
                return (
                  <SidebarMenuItem key={screen.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => navTo(screen.id)}
                      tooltip={{
                        children: (
                          <div className="max-w-[220px] py-0.5">
                            <div className="flex items-center gap-1.5 font-bold text-xs">
                              <ScreenIcon className="h-3 w-3 opacity-80" />
                              {screen.label}
                            </div>
                            <p className="text-[11px] opacity-75 mt-1 leading-snug">{screen.description}</p>
                          </div>
                        ),
                      }}
                      className="h-auto min-h-11 py-2 rounded-xl text-slate-400 hover:bg-white/5 hover:text-white data-[active=true]:bg-[#c6a15b]/10 data-[active=true]:text-white group-data-[collapsible=icon]:px-0! group-data-[collapsible=icon]:h-8! group-data-[collapsible=icon]:min-h-8!"
                    >
                      <span className="relative flex h-6 w-6 shrink-0 items-center justify-center self-start mt-px">
                        {isActive && (
                          <span
                            aria-hidden
                            className="absolute -left-2 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-[#c6a15b] group-data-[collapsible=icon]:hidden"
                          />
                        )}
                        <ScreenIcon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.25 : 1.75} style={{ color: isActive ? "#c6a15b" : undefined }} />
                      </span>
                      {/* A <div>, not a <span> -- the sidebar primitive's own
                          base styles force-truncate a button's LAST CHILD
                          <span> to a single line ([&>span:last-child]:truncate
                          in sidebar.tsx), which clipped these long, real
                          layer names ("Risk, Trust & Organizational Health")
                          mid-word. A <div> here sidesteps that span-specific
                          selector entirely, so the label can wrap to two
                          lines instead -- legible in full beats truncated.
                          The `question` line beneath each label is the
                          master-task spec's own requirement (§17): every
                          lens names the executive question it answers, not
                          just a noun. */}
                      <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                        <span className="min-w-0">
                          <span className="block whitespace-normal leading-[1.2] text-left" style={{ fontWeight: isActive ? 700 : 500 }}>{screen.label}</span>
                          <span className="block whitespace-normal text-left text-[10.5px] leading-snug opacity-60">{screen.question}</span>
                        </span>
                        <span className="shrink-0 font-display text-[10px] tabular-nums opacity-40 pt-0.5">{num}</span>
                      </div>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>

            {/* Trust Fabric -- visually set apart (no number mark, a
                separating rule, a distinct icon) because it is NOT an 8th
                lens: the master-task spec is explicit that trust is a
                cross-cutting foundation under all seven, not another
                routed destination competing with them (§11, §17). It
                links to the Risk & Trust layer -- the closest existing
                real trust/evidence destination -- rather than inventing a
                new route for a page that doesn't otherwise exist. */}
            <div className="mt-3 px-2 pt-3 border-t border-slate-800/60 group-data-[collapsible=icon]:px-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href={`/business/intelligence/risk-trust-organizational-health${orgSlug ? `?org=${encodeURIComponent(orgSlug)}` : ""}`}
                    className="group/trust flex items-center gap-2.5 rounded-xl px-2 py-2 text-[#c6a15b]/80 hover:bg-[#c6a15b]/5 hover:text-[#c6a15b] transition-colors group-data-[collapsible=icon]:justify-center"
                  >
                    <ShieldCheck className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                    <span className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                      <span className="block text-[13px] font-bold leading-tight">Trust Fabric</span>
                      <span className="block text-[10.5px] leading-snug opacity-70">Across all layers</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-0 group-hover/trust:opacity-70 transition-opacity group-data-[collapsible=icon]:hidden" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">Trust Fabric — the evidence foundation beneath every lens</TooltipContent>
              </Tooltip>
            </div>
          </SidebarContent>

          <SidebarFooter className="border-t border-slate-800/60 p-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-white/5 transition-colors w-full text-left group-data-[collapsible=icon]:justify-center">
                  <Avatar className="h-8 w-8 border border-slate-700 shrink-0">
                    <AvatarFallback className="text-xs font-medium bg-transparent text-white">
                      {(user?.name || "U").slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
                    <p className="text-xs font-bold text-white truncate leading-none">{user?.name || "Account"}</p>
                    <p className="text-[10px] text-slate-400 truncate mt-1 capitalize">{viewMode.replace("-", " ")}</p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{user?.name || "Account"}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link href="/profile"><User className="mr-2 h-4 w-4" />Profile</Link></DropdownMenuItem>
                {/* /business/dashboard always resolves to the signed-in
                    user's OWN organization -- real bug found live: under
                    admin-dev-access (investigating someone else's org),
                    this item silently sent the admin to their own business
                    instead of the one on screen. Only the real owner/member
                    has a workspace this link is actually correct for. */}
                {(viewMode === "owner" || viewMode === "member") && (
                  <DropdownMenuItem asChild><Link href="/business/dashboard"><Shield className="mr-2 h-4 w-4" />Organization workspace</Link></DropdownMenuItem>
                )}
                <DropdownMenuItem asChild><Link href="/notices"><Bell className="mr-2 h-4 w-4" />Notifications</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/settings"><Settings className="mr-2 h-4 w-4" />Settings</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/support"><HelpCircle className="mr-2 h-4 w-4" />Help</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        </Sidebar>

        {/* min-h-0 overrides the flex item default of min-height:auto --
            without it, this flex-col child refuses to shrink below its own
            content height, so overflow-y-auto never actually triggers here
            and the scroll bubbles up to the document instead (which is what
            re-breaks the "fixed" sidebar above -- see the comment on
            SidebarProvider).
            rounded-2xl overrides the library's own default rounded-xl so
            this card's radius matches the rail's rounded-2xl exactly --
            the whole point of a floating-panel pair is that their curves
            read as cut from the same template, not two different ones.
            overflow-y-auto also clips every child (including the sticky
            masthead div below) to this radius, so the masthead's own
            matching rounded-t-2xl (see its own comment) is what makes its
            top corners curve correctly rather than getting hard-clipped
            square against a round boundary. */}
        <SidebarInset className="bg-[var(--oic-surface)] overflow-y-auto overscroll-contain min-h-0 rounded-2xl shadow-xl">
          {/* The organization's own identity anchors this bar instead of a
              "N / 07 LAYER NAME" folio mark -- the sidebar's own active-
              state highlight already tells you which layer you're on, so
              repeating it here as text was pure redundancy. This is the
              one persistent place a CEO sees who they're looking at, their
              own notifications, and their own account, on every layer.
              Round eight -- real feedback, live, on round seven's flat bar:
              the reference (media/eic.png) is actually a THREE-ZONE row
              (greeting left / org identity center, under a small gold
              HAKI mark / date+account right), not a left-aligned flat
              strip -- the greeting was living in the Command Center's own
              page content instead of here, which is why the bar read as
              wrong against the reference. Moved it into this shared bar
              (shown only on the Command Center screen -- the other six
              layers have their own page-level title already) so the whole
              row now matches the reference's actual composition.
              Round nine: two real bugs, both from the same cause --
              `grid-cols-[1fr_auto_1fr]` made the right column match the
              LEFT column's width exactly, so on every screen where the
              right column's real content (clock/bell/account) is narrower
              than the left column's, that extra width just sat empty
              instead of going to the center -- which is exactly what was
              squeezing the org name into a truncated ellipsis while real
              space went unused beside it. `[auto_1fr_auto]` (both outer
              columns sized to their own real content, center gets
              everything left over) fixes both at once. Second: the mark
              above the org name is cropped directly out of the reference
              image itself (media/eic.png → client/public/oic-mark.png,
              same technique as the boardroom photo) -- confirmed with the
              user this is HAKI's own fixed product mark, the same image
              on every organization's page, not per-organization initials
              rendered in CSS as the first pass assumed. */}
          <div className="sticky top-0 z-30 grid grid-cols-[auto_1fr_auto] shrink-0 items-center gap-4 border-b border-[var(--oic-border)] bg-[var(--oic-surface)] px-4 sm:px-6 py-2.5">
            {/* LEFT -- greeting, Command Center only. */}
            <div className="min-w-0">
              {activeScreen === "executive-command-center" && (
                <>
                  <p className="font-display text-[15px] font-bold leading-tight text-[var(--oic-text)] whitespace-nowrap">{getGreeting()}, {user?.name || "there"}</p>
                  <p className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[var(--oic-text-muted)] whitespace-nowrap">
                    Executive Briefing · {new Date().toLocaleDateString(undefined, { day: "2-digit", month: "long", year: "numeric" })}
                  </p>
                </>
              )}
            </div>

            {/* CENTER -- round nine, corrected: this is the actual gold
                monogram graphic from the reference image (media/eic.png),
                cropped out to client/public/oic-mark.png the same way the
                boardroom photo was -- not CSS-rendered initials. It's a
                fixed HAKI product mark (the same image on every
                organization's page, confirmed by the user), standing on
                its own with real vertical room above the identity row
                below it -- mb-1.5 gives it that separation instead of
                sitting flush on top of the name, which read as cramped. */}
            <div className="flex min-w-0 flex-col items-center">
              <img src="/oic-mark.png" alt="HAKI" className="h-6 w-auto mb-1.5 opacity-90" />
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="font-display text-sm font-bold text-[var(--oic-text)] whitespace-nowrap">{organizationName}</span>
                {verificationStatus === "verified" && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Shield className="h-3.5 w-3.5 shrink-0 text-emerald-600 fill-emerald-100" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom">Verified organization</TooltipContent>
                  </Tooltip>
                )}
                {viewMode === "admin-dev-access" && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <FlaskConical className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom">Admin dev access — not the real owner</TooltipContent>
                  </Tooltip>
                )}
              </div>
              {(category || industry) && (
                <span className="hidden sm:block text-[10.5px] text-[var(--oic-text-muted)] text-center whitespace-nowrap">
                  {[category, industry].filter(Boolean).join(" · ")}
                </span>
              )}
            </div>

            {/* RIGHT -- date/time, notifications, account. */}
            <div className="flex items-center justify-end gap-1.5 shrink-0">
              <LiveClock />
              <span className="h-5 w-px bg-[var(--oic-border)] mx-1" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href="/notices"
                    aria-label="Notifications"
                    className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[var(--oic-text-muted)] hover:bg-[var(--oic-hover)] hover:text-[var(--oic-text)] transition-colors"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadBusinessCount > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 inline-flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-black text-white ring-2 ring-[var(--oic-surface)]">
                        {unreadBusinessCount}
                      </span>
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="bottom">Notifications</TooltipContent>
              </Tooltip>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-[var(--oic-hover)] transition-colors" aria-label="Account menu">
                    <Avatar className="h-7 w-7 border border-[var(--oic-border)] shrink-0">
                      <AvatarFallback className="text-[11px] font-medium bg-transparent text-[var(--oic-text)]">
                        {(user?.name || "U").slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden sm:block text-left leading-tight">
                      <p className="text-xs font-bold text-[var(--oic-text)] truncate max-w-[120px]">{user?.name || "Account"}</p>
                      <p className="text-[10px] text-[var(--oic-text-muted)] truncate capitalize">{viewMode.replace("-", " ")}</p>
                    </div>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">{user?.name || "Account"}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link href="/profile"><User className="mr-2 h-4 w-4" />Profile</Link></DropdownMenuItem>
                  {(viewMode === "owner" || viewMode === "member") && (
                    <DropdownMenuItem asChild><Link href="/business/dashboard"><Shield className="mr-2 h-4 w-4" />Organization workspace</Link></DropdownMenuItem>
                  )}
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

          {/* A <div>, not <main> -- SidebarInset above already renders a
              <main>, and nesting two <main> landmarks is invalid HTML.
              pb-32 on lg+ (vs. the pb-8 baseline) clears
              DesktopWorkspaceDock's floating "Ask Haki Guide" launcher
              (fixed right-4 bottom-20) -- real bug found live: without it,
              the last card on a page (most visibly Intelligence Explorer's
              "Data & Evidence" panel) sat flush with the viewport bottom
              and the launcher covered its Source/Privacy rows. Same
              reasoning AppLayout's own public footer already uses
              (lg:pb-28 there) for the same launcher. */}
          {/* All 7 layers now share the Command Center's full-width dense
              canvas (was Command-Center-only; the other six were stuck on a
              narrower document-width container, which was itself part of
              why they read as sparse next to Layer 1 -- see the OIC 7-layer
              redesign plan). */}
          {/* lg:pr-24 (a fix for the OLD layout's edge-to-edge Evidence
              Snapshot grid, whose last column sat under the floating "Ask
              Haki" launcher) is gone -- real bug found live, round nine:
              it was shrinking EVERY row's right edge, including ones
              nowhere near the launcher, to 96px short of the masthead's
              own right edge above it, which is exactly the "wasted space
              on the right, doesn't flush with the masthead" the content
              area no longer does. lg:pb-32 alone clears the launcher now
              (it's a corner button; generous bottom padding on the whole
              page keeps the last row's vertical position clear of it
              regardless of horizontal position). */}
          <div className="mx-auto w-full pt-8 pb-8 lg:pb-32 space-y-5 max-w-[1760px] px-4 sm:px-6">
            {needsSubscriptionCheck && subscriptionLoading ? (
              <OicSkeleton />
            ) : !hasEntitlement ? (
              <SubscriptionGate subscriptionData={subscriptionData} />
            ) : (
              <OicContext.Provider value={{ organizationId, organizationSlug, organizationName, viewMode, theme, logoUrl, industry, category, verificationStatus }}>
                {children}
              </OicContext.Provider>
            )}
          </div>
        </SidebarInset>
      </SidebarProvider>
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
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--oic-hover)] flex items-center justify-center">
          <Lock className="w-6 h-6 text-[var(--oic-text-muted)]" />
        </div>
        <h1 className="font-display text-xl font-bold text-[var(--oic-text)]">
          {expiredEntitlement ? "Your access has expired" : hasUsedTrial ? "Subscribe to continue" : "Start your free trial"}
        </h1>
        <p className="text-sm text-[var(--oic-text-muted)] max-w-md mx-auto">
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
          className="h-12 px-8 font-bold uppercase tracking-wider"
          disabled={startTrialMutation.isPending}
          onClick={() => startTrialMutation.mutate()}
        >
          {startTrialMutation.isPending ? "Starting…" : "Start free 1-month trial"}
        </Button>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="border-[var(--oic-border)] bg-[var(--oic-card)] rounded-2xl p-6 space-y-3 text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--oic-text-muted)]">1 Month</span>
            <div className="text-2xl font-black text-[var(--oic-text)]">KSh 14,999</div>
            <Button
              className="w-full font-bold border-[var(--oic-border)]"
              style={{ color: "var(--oic-text)" }}
              variant="outline"
              disabled={requestMutation.isPending}
              onClick={() => requestMutation.mutate({ plan: "monthly" })}
            >
              Subscribe
            </Button>
          </Card>
          <Card className="rounded-2xl p-6 space-y-3 text-left" style={{ borderColor: "var(--oic-primary-fg)", backgroundColor: "color-mix(in srgb, var(--oic-primary) 12%, var(--oic-card))" }}>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--oic-primary-fg)" }}>1 Year</span>
            <div className="text-2xl font-black text-[var(--oic-text)]">KSh 149,990</div>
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

      <p className="text-[11px] text-[var(--oic-text-muted)] max-w-sm mx-auto">
        Subscription requests are confirmed manually by the HAKI team once payment is received -- online payment isn't wired up yet.
      </p>
    </div>
  );
}
