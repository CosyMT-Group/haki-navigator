/**
 * AppLayout — Single Persistent Application Shell
 *
 * All authenticated and public application routes render within this shell.
 * It owns: header, primary navigation, Browse control, search entry point,
 * emergency control, account control, mobile navigation, and footer.
 *
 * Navigation source of truth: NAV_CONFIG below.
 * Browse menu is database-backed via taxonomy.list tRPC procedure.
 */
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Compass,
  AlertTriangle,
  Menu,
  User,
  Home,
  Briefcase,
  Users,
  LogOut,
  ChevronRight,
  ChevronDown,
  X,
  Search,
  Mic,
  MapPin,
  ShieldCheck,
  Phone,
  Shield,
  Heart,
  Scale,
  Flame,
  MessageSquare
} from "lucide-react";
import { cn } from "@/lib/utils";
import TaxonomyNav from "@/components/TaxonomyNav";
import NavigationUtilityBar from "@/components/NavigationUtilityBar";
import { useVoiceNavigation } from "@/hooks/useVoiceNavigation";
import { hasVoiceNavigationFallback } from "@shared/voiceNavigation";
import EmergencyModal from "./EmergencyModal";
import DesktopWorkspaceDock from "@/components/DesktopWorkspaceDock";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Bell, Store } from "lucide-react";
import { AccountIdentityMenu } from "@/components/AccountIdentityMenu";

// ─── Navigation Configuration ─────────────────────────────────────────────────
// Real feedback, live: this used to be an 11-item ad-hoc list that matched
// neither of the two OTHER already-curated "main 6" sets already living in
// this codebase (`strictHeaderNavLinks` below, and SixPillars.tsx on Home)
// -- three different navigation taxonomies for the same site. Trimmed to
// mirror those same six real pillars (Emergency/Life Services/
// Organizations/Opportunities/Participation/Notices) + Knowledge, so there
// is one consistent "main nav" shape across the whole app, not three.
// Dropped, each with a real remaining access point, not just deleted:
// Navigate (the hero search on Home + the "Life Services" pillar already
// cover this), Polls (lives inside Public Participation/cipe itself),
// Common Situations (redundant with the hero search), My Journeys and
// Household (personal/account-scoped, moved to AccountIdentityMenu
// alongside Personal profile and Settings -- the same category of item,
// not top-level discovery nav).
export const NAV_CONFIG = [
  { href: "/", label: "Home", icon: Home, mobilePriority: 1, matchExact: true },
  { href: "/emergency", label: "Emergency", icon: AlertTriangle, mobilePriority: 2 },
  { href: "/browse", label: "Life Services", icon: Compass, mobilePriority: 3 },
  { href: "/cipe", label: "Public Participation", icon: Users, mobilePriority: 4 },
  { href: "/notices", label: "Notices", icon: Bell, mobilePriority: 5 },
  { href: "/directory", label: "Organizations", icon: Store, mobilePriority: 6 },
  { href: "/opportunities", label: "Opportunities", icon: Briefcase, mobilePriority: 7 },
  { href: "/knowledge", label: "Knowledge", icon: MapPin, mobilePriority: 8 },
] as const;

export const MOBILE_BOTTOM_NAV_HREFS = ["/", "/navigate", "/cipe", "/polls"] as const;

const MOBILE_BOTTOM_NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/navigate", label: "Navigate", icon: Compass },
  { href: "/cipe", label: "Participation", icon: Users },
  { href: "/polls", label: "Polls", icon: Users },
] as const;

export const EXPLORE_HAKI_QUICK_LINKS: Record<string, Array<{ href: string; label: string; description: string }>> = {
  "/": [
    { href: "/navigate", label: "Start a journey", description: "Describe a situation in plain language" },
    { href: "/notices", label: "Latest notices", description: "See verified public updates" },
  ],
  "/navigate": [
    // Fixed: this used to point at /navigate?domain=government, a query
    // param Navigate.tsx (a pure chat interface) never actually read --
    // "Government services" silently always meant "the same open-ended
    // chat, with no memory of which domain you came from." Now routes to
    // the real Government Services hub (ministries/agencies -> their real
    // services -> full A-Z journey), with chat available from there as a
    // support layer, not the destination.
    { href: "/government-services", label: "Government services", description: "Browse real ministries, agencies, and their services" },
    { href: "/navigate?domain=legal", label: "Legal guidance", description: "Find verified legal next steps" },
  ],
  "/directory": [
    { href: "/directory/explore", label: "Explore organisations", description: "Browse the complete organisation directory" },
    { href: "/directory/search", label: "Search organisations", description: "Filter providers and institutions" },
    { href: "/institutions", label: "Institutions", description: "Organizations that self-report service delivery metrics" },
  ],
  "/cipe": [
    { href: "/cipe?type=consultation", label: "Consultations", description: "Share input on current consultations" },
    { href: "/cipe?tab=petitions", label: "Petitions", description: "Sign or start a citizen petition" },
  ],
  "/my-journeys": [
    { href: "/workspace", label: "My workspace", description: "Return to your personal starting point" },
    { href: "/saved", label: "Saved searches", description: "Review saved resources and searches" },
  ],
  "/knowledge": [
    { href: "/knowledge?type=workflow", label: "Processes", description: "Browse verified workflows" },
    { href: "/knowledge?type=knowledge_article", label: "Articles", description: "Read trusted guidance articles" },
  ],
  "/knowledge/organisations": [
    { href: "/directory", label: "Business directory", description: "Find verified providers and institutions" },
    { href: "/directory/explore", label: "Organisation explorer", description: "Browse by ecosystem and category" },
  ],
  "/notices": [
    { href: "/news", label: "Notice inbox", description: "Read public notices and updates" },
    { href: "/news?category=gazette", label: "Gazette notices", description: "Filter for Gazette updates" },
  ],
  "/intents": [
    { href: "/ask-haki", label: "Ask HAKI", description: "Get guided help for a situation" },
    { href: "/navigate", label: "Start navigation", description: "Turn guidance into next steps" },
  ],
  "/opportunities": [
    { href: "/opportunities?type=grant", label: "Grants", description: "Find current funding opportunities" },
    { href: "/opportunities?type=training", label: "Training", description: "Explore learning opportunities" },
  ],
  "/household": [
    { href: "/household", label: "Household profile", description: "Manage household information" },
    { href: "/workspace", label: "Personal workspace", description: "Return to your account hub" },
  ],
};

// ─── Kenya Emergency Contacts (canonical list) ────────────────────────────────
export const KENYA_EMERGENCY_CONTACTS = [
  {
    name: "Police Emergency",
    number: "999",
    dialNumber: "999",
    description: "National Police Service — any emergency",
    icon: Shield,
    color: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800",
    priority: 1,
  },
  {
    name: "General Emergency",
    number: "112",
    dialNumber: "112",
    description: "Universal emergency number — all networks",
    icon: AlertTriangle,
    color: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800",
    priority: 2,
  },
  {
    name: "Ambulance / Kenya Red Cross",
    number: "1199",
    dialNumber: "1199",
    description: "Kenya Red Cross emergency medical & ambulance services",
    icon: Heart,
    color: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800",
    priority: 3,
  },
  {
    name: "Child Helpline",
    number: "116",
    dialNumber: "116",
    description: "Childline Kenya — child abuse & protection (free, 24/7)",
    icon: Shield,
    color: "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950 dark:text-pink-300 dark:border-pink-800",
    priority: 4,
  },
  {
    name: "Gender Violence Hotline",
    number: "1195",
    dialNumber: "1195",
    description: "Domestic violence & gender-based violence support (24/7, free)",
    icon: Users,
    color: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800",
    priority: 5,
  },
  {
    name: "Legal Aid Hotline",
    number: "0800 720 434",
    dialNumber: "0800720434",
    description: "National Legal Aid Service — free legal advice",
    icon: Scale,
    color: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800",
    priority: 6,
  },
  {
    name: "Mental Health Crisis",
    number: "0800 723 253",
    dialNumber: "0800723253",
    description: "Befrienders Kenya — suicide prevention & mental health crisis (free)",
    icon: Heart,
    color: "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800",
    priority: 7,
  },
  {
    name: "Fire Brigade",
    number: "020 222 2181",
    dialNumber: "0202222181",
    description: "Nairobi City County Fire Department",
    icon: Flame,
    color: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800",
    priority: 8,
  },
  {
    name: "National Disaster Centre",
    number: "0800 723 225",
    dialNumber: "0800723225",
    description: "National Disaster Operations Centre — floods, landslides, mass emergencies",
    icon: AlertTriangle,
    color: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800",
    priority: 9,
  },
  {
    name: "DCI — Criminal Investigations",
    number: "0800 722 203",
    dialNumber: "0800722203",
    description: "Directorate of Criminal Investigations — serious crimes (free)",
    icon: Shield,
    color: "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700",
    priority: 10,
  },
] as const;

// ─── Mobile Emergency Section (inline in 3-bar menu) ─────────────────────────
function MobileEmergencySection({ onCallMade }: { onCallMade?: () => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-t border-destructive/20 bg-destructive/3">
      {/* Section header — always visible, tap to expand */}
      <button
        className="w-full flex items-center justify-between px-4 py-3 text-left"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-controls="mobile-emergency-contacts"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="h-4 w-4 text-destructive animate-pulse" />
          </div>
          <div className="text-left">
            <p className="text-sm font-bold text-destructive leading-tight">Emergency Contacts</p>
            <p className="text-xs text-muted-foreground leading-tight">999 · 112 · 1199 · 1195 · 116</p>
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-destructive transition-transform duration-200 flex-shrink-0",
            expanded && "rotate-180"
          )}
        />
      </button>

      {/* Expanded contact list */}
      {expanded && (
        <div id="mobile-emergency-contacts" className="px-3 pb-3 space-y-1.5">
          <p className="px-1 pb-1 text-xs text-muted-foreground">
            Tap a number to call immediately. All free unless noted.
          </p>
          {KENYA_EMERGENCY_CONTACTS.map((contact) => {
            const { icon: Icon } = contact;
            return (
              <a
                key={contact.dialNumber}
                href={`tel:${contact.dialNumber}`}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border p-3 transition-all active:scale-[0.98] min-h-[52px]",
                  contact.color
                )}
                onClick={onCallMade}
                aria-label={`Call ${contact.name} on ${contact.number}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="shrink-0 flex h-8 w-8 items-center justify-center rounded-lg bg-white/60 dark:bg-black/20">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight truncate">{contact.name}</p>
                    <p className="text-[11px] opacity-70 leading-tight mt-0.5 line-clamp-1">{contact.description}</p>
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1 bg-white/70 dark:bg-black/20 rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold">
                  <Phone className="h-3 w-3" />
                  {contact.number}
                </div>
              </a>
            );
          })}
          <p className="px-1 pt-1 text-[11px] text-muted-foreground">
            Haki Navigator is not an emergency service. Always call 999 or 112 first in life-threatening situations.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Global Search Trigger ────────────────────────────────────────────────────
// Exported so organization-page headers (BusinessProfile.tsx) can reuse the
// exact same search entry point -- real backend, real ⌘K shortcut, real
// voice nav -- rather than building a second search implementation.
export function GlobalSearchTrigger({ iconOnly = false, className }: { iconOnly?: boolean; className?: string } = {}) {
  const [, navigate] = useLocation();
  const voiceNavigation = useVoiceNavigation(navigate);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedQuery = query.trim();
    navigate(normalizedQuery ? `/search?q=${encodeURIComponent(normalizedQuery)}` : "/search");
  };

  useEffect(() => {
    const openSearch = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditing = target?.matches("input, textarea, select, [contenteditable='true']");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !isEditing) {
        event.preventDefault();
        if (window.matchMedia("(min-width: 640px)").matches) {
          inputRef.current?.focus();
        } else {
          navigate("/search");
        }
      }
    };
    window.addEventListener("keydown", openSearch);
    return () => window.removeEventListener("keydown", openSearch);
  }, [navigate]);

  // iconOnly: the same real search entry point (navigates to /search, same
  // route the expanding form below submits to), just never occupying
  // permanent header width -- used where a header needs a compact icon
  // rather than a persistent input field.
  if (iconOnly) {
    return (
      <button
        className={cn("flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-muted/50 hover:bg-muted text-muted-foreground transition-colors shrink-0", className)}
        onClick={() => navigate("/search")}
        aria-label="Open search"
      >
        <Search className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="relative flex items-center gap-1">
      {/* Mobile Icon-only Search Trigger */}
      <button
        className="flex sm:hidden h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-muted/50 hover:bg-muted text-muted-foreground transition-colors shrink-0"
        onClick={() => navigate("/search")}
        aria-label="Open search"
      >
        <Search className="h-4 w-4" />
      </button>

      {/* Tablet & Desktop Direct Search -- real feedback, live: kept small
          and single-word ("Search", not "Search HAKI…") with the mic moved
          INSIDE the pill on the right instead of as its own separate
          button beside it, so search-by-typing and search-by-voice read as
          one combined control, not two adjacent ones. That combo also
          frees real width back to the nav pills next to it (see the nav's
          own comment on its width budget). */}
      <form
        className="hidden sm:flex items-center gap-1 rounded-full border border-border/60 bg-muted/50 pl-2.5 pr-1 py-1 text-xs text-muted-foreground transition-colors focus-within:border-primary/40 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary/10 w-28 md:w-32 lg:w-36 shrink-0"
        onSubmit={submitSearch}
        aria-label="Search HAKI destinations"
      >
        <Search className="h-3 w-3 shrink-0" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
          placeholder="Search"
          aria-label="Search across HAKI destinations"
        />
        <button
          type="button"
          onClick={voiceNavigation.start}
          className="shrink-0 flex h-6 w-6 items-center justify-center rounded-full hover:bg-muted"
          aria-label="Use voice navigation"
          aria-describedby="voice-navigation-status"
        >
          <Mic className={cn("h-3 w-3", voiceNavigation.status === "listening" && "text-primary animate-pulse")} />
        </button>
      </form>
      <span id="voice-navigation-status" className="sr-only" aria-live="polite">{voiceNavigation.message}</span>
      {hasVoiceNavigationFallback(voiceNavigation.status) && (
        <p role="status" className="absolute right-0 top-10 z-50 w-72 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950 shadow-md">
          {voiceNavigation.message}
        </p>
      )}
    </div>
  );
}

// ─── Main AppLayout ───────────────────────────────────────────────────────────
// AppLayout is a single persistent instance mounted once around the whole
// route tree (see App.tsx) -- it does NOT remount on navigation, so header
// state (search text, open menus, scroll position within the nav band) now
// survives across route changes instead of resetting on every click. Admin
// routes (/admin/*) opt out entirely at the App.tsx level (their own chrome);
// every other route renders through here. Header visibility used to be a
// per-page `hideHeader` prop; now that no page instantiates AppLayout itself,
// it's derived from the route below, matching each page's previous choice
// exactly (auth pages, the single-organization profile page, and the OIC
// business-intelligence workspace all keep the rest of the shell -- footer,
// bottom nav, emergency modal -- just without the top header band).
interface AppLayoutProps {
  children: React.ReactNode;
  className?: string;
}

function isHideHeaderRoute(location: string): boolean {
  if (["/login", "/register", "/forgot-password", "/reset-password"].includes(location)) return true;
  if (location.startsWith("/business/intelligence")) return true;
  // /directory/:slug (a single organization's profile) hides the header, but
  // the directory *tools* -- /directory/explore, /directory/search and
  // /directory/analytics -- are different routes (Focus Mode's compact
  // header, or the analytics dashboard's own header) and /directory itself
  // is the list page (full standard header). Real bug found and fixed: this
  // regex's exclusion list previously omitted "analytics", so navigating to
  // /directory/analytics was silently treated as if "analytics" were an
  // organization profile slug -- suppressing the header incorrectly.
  if (/^\/directory\/(?!explore$|search$|analytics$)[^/?]+/.test(location)) return true;
  return false;
}

// Real bug found live: the OIC business-intelligence workspace (OicShell)
// builds its own internal fixed-viewport sidebar (h-screen + overflow-hidden
// + position:fixed, with a detailed rationale comment in OicShell.tsx about
// why it has to own the full viewport height) -- but this shell's own footer
// was still being rendered as a normal DOM sibling right after it, per the
// general "hideHeader routes keep the footer" rule above. Once the page grew
// past one viewport, the footer scrolled up underneath the OIC's *fixed*
// sidebar instead of appearing cleanly below it, overlapping the sidebar's
// own bottom account chip. Every other hideHeader route (auth pages, a
// single org's profile) uses normal document flow, so they were never
// affected -- this is specific to OIC's fixed-sidebar architecture, so the
// footer suppression is scoped to OIC only, not folded into hideHeader.
function isHideFooterRoute(location: string): boolean {
  return location.startsWith("/business/intelligence");
}

export default function AppLayout({ children, className }: AppLayoutProps) {
  const [location, navigate] = useLocation();
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const { setAiDockOpen } = useUserPlatform();
  const { unreadGeneralCount, unreadBusinessCount, statutoryUnreadCount } = useNotifications();
  const hideHeader = isHideHeaderRoute(location);
  const hideFooter = isHideFooterRoute(location);
  const { data: databaseRuntime } = trpc.runtime.databaseStatus.useQuery(undefined, {
    staleTime: 60_000,
    retry: 1,
  });
  const { data: participationCounts } = trpc.cipe.getCategoryCounts.useQuery(undefined, {
    staleTime: 60_000,
  });
  const utils = trpc.useUtils();
  // Prefetch-on-intent: warms the react-query cache for a nav destination's
  // primary above-the-fold query the moment the user shows intent to go
  // there (hover/focus on desktop, touchstart on mobile -- fires well before
  // the click completes), so the destination page's first render is
  // frequently a cache hit instead of a fresh network round trip. Only
  // wired for destinations with a real, parameter-free (or default-filtered)
  // "first load" query -- matches the exact query key each page's own
  // useQuery call uses on a fresh visit, so this is a genuine cache warm,
  // not a guess.
  const prefetchNavDestination = (href: string) => {
    switch (href) {
      case "/directory":
        utils.businesses.getEcosystemAnalytics.prefetch();
        utils.businesses.getDirectoryLiveStats.prefetch();
        break;
      case "/notices":
        utils.notices.listNotices.prefetch({ page: 1, limit: 20 });
        break;
      case "/opportunities":
        utils.opportunity.list.prefetch({ limit: 50 });
        break;
      case "/cipe":
        utils.cipe.listConsultations.prefetch({ category: "all", jurisdiction: "all", search: "" });
        break;
      case "/polls":
        utils.polls.listPolls.prefetch({ category: "all", jurisdiction: "all", search: "" });
        break;
    }
  };
  // Community Pulse is a real sibling of CIPE's official consultations --
  // same `consultations` table, mode="community_pulse" instead of
  // "official_consultation" -- but /pulse previously had zero navigation
  // entry point anywhere in the app (not even the mobile drawer), only
  // reachable by typing the URL directly. The nav *link* below fixes that.
  // A live count badge is deliberately NOT fetched here:
  // participation.listOpenPulses currently throws in production (real,
  // pre-existing schema drift -- drizzle/schema.ts declares
  // consultations.isDemo, but that column does not exist in the live
  // database; unrelated to this phase's frontend work and out of scope to
  // fix here, since it needs a migration). Running that query from this
  // global shell would turn a page-scoped failure into one firing on every
  // single page load. Flagged for the backend/migration owner instead.
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { language, setLanguage } = useLanguage();
  const edgeSwipeStart = useRef<{ x: number; y: number } | null>(null);

  // Focus Mode auto-detection for Phase 2 & Phase 3
  const isFocusMode = location.startsWith("/directory/explore") || location.startsWith("/directory/search");

  // Global hotkeys (Rule 4 & Rule 10: Native Interaction & Accessibility)
  useEffect(() => {
    const handleGlobalHotkeys = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing = target?.matches("input, textarea, select, [contenteditable='true']");
      if (isEditing) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        navigate("/my-journeys");
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "e") {
        e.preventDefault();
        setEmergencyOpen(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault();
        setAiDockOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "h") {
        e.preventDefault();
        navigate("/");
      }
    };
    window.addEventListener("keydown", handleGlobalHotkeys);
    return () => window.removeEventListener("keydown", handleGlobalHotkeys);
  }, [navigate, setAiDockOpen]);

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "HN";

  const isActive = (href: string, matchExact = false) => {
    if (matchExact) return location === href;
    return location === href || (href !== "/" && location.startsWith(href));
  };

  const { t } = useLanguage();
  const strictHeaderNavLinks = [
    { href: "/emergency", label: t("nav.emergency") },
    { href: "/browse", label: t("nav.lifeServices") },
    { href: "/cipe", label: t("nav.participation"), hasParticipationDropdown: true },
    { href: "/notices", label: t("nav.notices") },
    { href: "/directory", label: t("nav.directory") },
    { href: "/opportunities", label: t("nav.opportunities"), hasDropdown: true },
  ];
  const isHomeRoute = location === "/";
  const visibleHeaderNavLinks = strictHeaderNavLinks;
  const databaseStatusMessage = databaseRuntime?.mode === "embedded"
    ? databaseRuntime.reason === "incompatible_url"
      ? "Haki Navigator is using a limited local data mode because its configured database connection is incompatible. Live updates may be unavailable."
      : "Haki Navigator is temporarily using limited local data while the managed database is unavailable. Live updates may be unavailable."
    : databaseRuntime?.mode === "unavailable"
      ? "Haki Navigator cannot reach its data service right now. Please try again shortly; emergency information remains available."
      : null;

  return (
    <div
      className="min-h-screen bg-background flex flex-col"
      onPointerDown={event => {
        if (event.pointerType === "touch" && event.clientX <= 28) edgeSwipeStart.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={event => {
        const start = edgeSwipeStart.current;
        edgeSwipeStart.current = null;
        if (!start || event.pointerType !== "touch") return;
        const horizontalDistance = event.clientX - start.x;
        const verticalDistance = Math.abs(event.clientY - start.y);
        if (horizontalDistance >= 72 && verticalDistance <= 56) setMobileMenuOpen(true);
      }}
      onPointerCancel={() => { edgeSwipeStart.current = null; }}
      >
      {/* ── Skip to content (accessibility) ── */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-lg focus:text-sm"
      >
        Skip to main content
      </a>

      {databaseStatusMessage && (
        <div className="border-b border-amber-200 bg-amber-50" role="status" aria-live="polite">
          <div className="container flex items-start gap-2 px-4 py-2.5 text-sm text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{databaseStatusMessage}</p>
          </div>
        </div>
      )}

      {/* ── Standard Platform or Focus Mode Header ── */}
      {!hideHeader && (
        <header className="sticky top-0 z-40 border-b border-primary/10 bg-background/95 shadow-[0_1px_0_rgba(16,70,54,0.05)] backdrop-blur-md">
          {isFocusMode ? (
            /* ── FOCUS MODE COMPACT EXPLORATION HEADER ── */
            <div className="container max-w-7xl mx-auto flex h-14 items-center justify-between gap-2 px-3 sm:px-6">
              {/* Left Group: Menu, Home, Logo */}
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                {/* ☰ Application Menu button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-xl hover:bg-muted text-foreground cursor-pointer"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open Application Menu"
                  title="Application Navigation Menu"
                >
                  <Menu className="h-4 w-4" />
                </Button>

                {/* 🏠 Home (Return to Gateway Phase 1) */}
                <Link href="/directory">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-xl hover:bg-muted text-foreground cursor-pointer"
                    aria-label="Gateway Home"
                    title="Home — Organization Intelligence Gateway"
                  >
                    <Home className="h-4 w-4" />
                  </Button>
                </Link>

                <div className="h-5 w-[1px] bg-border hidden sm:block" />

                {/* HAKI Logo */}
                <Link href="/directory" className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/5 border border-primary/15 p-1 shadow-2xs">
                    <img src="/haki_logo-Zerobg.png" alt="Haki Logo" className="h-full w-full object-contain" />
                  </div>
                  <div className="hidden sm:block">
                    <span className="font-extrabold text-xs text-foreground block leading-tight">HAKI</span>
                    <span className="text-[10px] text-muted-foreground font-semibold block leading-tight">Organizations</span>
                  </div>
                </Link>
              </div>

              {/* Center: Search Bar Trigger */}
              <div className="flex-1 max-w-md mx-2 hidden md:block">
                <GlobalSearchTrigger />
              </div>

              {/* Right Group: Emergency, Heart/Bookmark, Bell Notification, Account Profile */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <Button
                  onClick={() => navigate("/emergency")}
                  size="icon"
                  className="bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-2xs h-8 w-8 flex-shrink-0 border border-red-500"
                  aria-label="Access Emergency Services"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-white animate-pulse" />
                </Button>

                <Link href="/saved">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-xl text-muted-foreground hover:bg-muted hidden sm:inline-flex cursor-pointer"
                    aria-label="Saved Searches"
                  >
                    <Heart className="h-4 w-4" />
                  </Button>
                </Link>

                {/* Notifications Bell with Badge */}
                <Link href="/notices">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-xl text-muted-foreground hover:bg-muted relative cursor-pointer"
                    aria-label="Notifications"
                  >
                    <Bell className="h-4 w-4" />
                    {(unreadGeneralCount + unreadBusinessCount) > 0 && (
                      <span className="absolute top-1 right-1 flex h-2 w-2 rounded-full bg-red-600 ring-2 ring-white" />
                    )}
                  </Button>
                </Link>

                <AccountIdentityMenu user={user} isAuthenticated={isAuthenticated} onLogout={logout} loading={authLoading} compact />
              </div>
            </div>
          ) : (
            <div className="w-full border-b border-border/60 bg-background/95 backdrop-blur-md sticky top-0 z-50">
              {/* Real feedback, live: this used to be two stacked rows -- a
                  logo/Browse/Emergency-icon/search/language/account utility
                  row, then a SEPARATE full-width band below it (its own
                  border-t) carrying Emergency/Life Services/Organizations/
                  Opportunities/Participation/Notices. Explicitly asked to
                  become one consolidated row -- "handles everything." The
                  nav band's own per-item rendering (dropdowns, live counts,
                  Emergency's red pill) is unchanged, just relocated inline
                  here instead of in a second row. The standalone red
                  Emergency icon button that lived in the old right utility
                  group is gone entirely -- "Emergency" already renders its
                  own red pill with the same AlertTriangle icon below (see
                  isEmergency), so there's exactly one Emergency entry point
                  in this header now, not two. Logo grown h-8->h-11 (real
                  feedback: "bigger"); subtitle "Verified next steps" ->
                  "Human Navigator" (the real distinction this app actually
                  carries -- a person-oriented guide, not an automated
                  verification service). Language toggle collapsed from two
                  always-visible buttons to one compact dropdown to save the
                  row the space the relocated nav links now need. */}
              {/* Real bug found live: this row shared the page body's
                  `.container` class, whose max-width is hard-capped at
                  1200px (index.css) -- fine for article-width page
                  content, but this row packs a logo, six nav pills, search,
                  language and account into that same budget. The result
                  was a cascade of width fights (nav pills clipping, then a
                  search box so squeezed its own "Search" placeholder
                  rendered as "Searc"): each fix bought space by shaving
                  the next element, never addressing that the cap itself
                  was the problem. This row gets its own wider max-width
                  instead -- same padding scale as `.container` for visual
                  consistency, just not bound to body-copy width. Doesn't
                  affect alignment with anything below; the header has
                  never needed to line up pixel-for-pixel with page
                  content (Focus Mode's own header already uses a
                  different width, max-w-7xl, for the same reason). */}
              <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
                {/* Logo & Browse */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  {/* Real feedback, live: the logo used to sit inside a
                      small pale-tinted, bordered square -- that box muted
                      it rather than let it read as the brand mark. Logo
                      now renders directly (no box, no padding), bigger
                      (h-11 -> h-14) and with its own drop-shadow for more
                      visual weight ("bolder"); the name next to it grows
                      to match (text-sm -> text-lg, bold); a vertical
                      divider after this whole group gives the lockup a
                      clear boundary of its own instead of blending
                      straight into Browse/the nav that follows. */}
                  <Link href="/" className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <img
                      src="/haki_logo-Zerobg.png"
                      alt="Haki Navigator Logo"
                      className="h-14 w-14 shrink-0 object-contain"
                      style={{ filter: "drop-shadow(0 1px 2px rgba(0,43,73,0.35))" }}
                    />
                    <div className="hidden sm:block leading-tight">
                      <span className="block font-bold text-lg font-display text-foreground">Haki Navigator</span>
                      <span className="block text-[11px] font-medium text-muted-foreground">Human Navigator</span>
                    </div>
                  </Link>
                  <div className="h-9 w-px bg-border" aria-hidden="true" />

                  {/* Real feedback, live: this used to open its own
                      separate Sheet containing ONLY TaxonomyNav -- a strict
                      subset of what the "mobile" hamburger Sheet below
                      already showed (nav links + TaxonomyNav + Emergency +
                      account footer, all in one). Two differently-scoped
                      drawers behind two different triggers read as
                      "duplicated" -- now this is the single trigger for
                      that one combined Sheet (mobileMenuOpen). Label hidden
                      at xl+: that's exactly when the inline nav row also
                      appears, and the row's own width budget is tight
                      enough (see the nav's own comment) that "Browse" as a
                      standing text label wasn't worth the ~45px once the
                      icon alone still opens the same categories drawer. */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn("gap-1.5 rounded-xl px-2 sm:px-2.5 text-xs sm:text-sm font-medium shrink-0", mobileMenuOpen && "bg-muted")}
                    onClick={() => setMobileMenuOpen(true)}
                    aria-expanded={mobileMenuOpen}
                    aria-haspopup="dialog"
                    aria-label="Browse menu"
                  >
                    <Menu className="h-4 w-4" />
                    <span className="hidden sm:inline xl:hidden">Browse</span>
                  </Button>
                </div>

                {/* Primary nav -- moved up from the old separate band below
                    the main row. Real bug found live: at `lg` (1024px) this
                    row has to fit the logo block + all 6 pills + search/
                    language/account in `.container`'s hard `max-width:
                    1200px` (index.css) -- the pills alone needed ~750px
                    against a shared budget of ~1136px even at the
                    container's own cap. Every `lg`-and-up width clipped
                    mid-pill with no scroll affordance (a sliver of the next
                    pill jammed against the search box, reading as
                    "overlapping"). Fixed two ways, not one: raised the
                    breakpoint to `xl` (Browse's drawer is the real nav
                    surface below that) and shrunk the pills (lighter flat
                    style, no border/shadow per item) to close almost all of
                    the gap -- but badge counts are real, live numbers
                    (unreadGeneralCount, participationCounts.polls) that can
                    render wider on any given load, so a pixel-exact fit is
                    never guaranteed long-term. The `overflow-x-auto` is
                    real horizontal scroll, not a bug, but it needs a
                    visible affordance -- the fade mask below -- so a
                    half-cut trailing pill reads as "more here, scroll" and
                    not "broken," on the rare width where it still happens
                    to not quite fit. */}
                <div className="hidden xl:block relative flex-1 min-w-0">
                  <nav aria-label="Primary navigation" className="flex items-center gap-1 overflow-x-auto no-scrollbar pr-2">
                    {strictHeaderNavLinks.map(({ href, label, hasDropdown, hasParticipationDropdown }) => {
                    const count = href === "/notices" ? (unreadGeneralCount + statutoryUnreadCount) : href === "/directory" ? unreadBusinessCount : 0;
                    const shortLabel = label === "Public Participation" ? "Participation" : label;
                    // Real feedback, live: flattened to near-zero-gap plain
                    // text last pass to close a width-overflow bug, but
                    // that read as "a sentence," not six distinct nav
                    // items. An always-on (not just hover) chip background
                    // per item is the fix -- each is its own visibly
                    // bounded unit without paying icon-width back into the
                    // same overflow budget that caused the last bug.
                    // Explicit follow-up: "make all the navigation items
                    // of equal size" -- each item's content was previously
                    // sized to its own label length ("Notices" narrower
                    // than "Organizations"), which still read as uneven
                    // next to each other even with matching chip styling.
                    // Every item (including the two with a trailing
                    // dropdown chevron) now gets the same fixed w-[112px]
                    // with centered content, a real uniform segmented-
                    // control look rather than width-by-content.

                    if (hasParticipationDropdown) {
                      // The six CIPE domains, in the exact same order/wording
                      // as HomeCipePanel.tsx's own category ribbon -- this
                      // dropdown used to list an unrelated ad-hoc taxonomy
                      // (Written Memoranda & Bills / County Budget & CIDP /
                      // Environmental & NEMA / Regulatory & Tariff / Civic
                      // Polls & Surveys / Community Pulse) that didn't match
                      // the homepage panel or the real backend domain model
                      // at all. Both surfaces now read the same thing.
                      const domainItems: Array<{ tab: string; label: string; description: string; hoverClass: string; badgeClass: string; count?: number }> = [
                        { tab: "consultations", label: "Consultations", description: "Government-mandated public participation on bills, budgets, and regulatory reviews", hoverClass: "hover:bg-blue-50 dark:hover:bg-blue-950/40 group-hover:text-blue-600", badgeClass: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
                        { tab: "polls", label: "Polls", description: "Quick, informed public opinion in under 30 seconds", hoverClass: "hover:bg-purple-50 dark:hover:bg-purple-950/40 group-hover:text-purple-600", badgeClass: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300", count: participationCounts?.polls },
                        { tab: "surveys", label: "Surveys", description: "Multi-question instruments -- one submission covers every question", hoverClass: "hover:bg-fuchsia-50 dark:hover:bg-fuchsia-950/40 group-hover:text-fuchsia-600", badgeClass: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300" },
                        { tab: "petitions", label: "Petitions", description: "Citizen-started, not organization-created -- signatures toward a public threshold", hoverClass: "hover:bg-rose-50 dark:hover:bg-rose-950/40 group-hover:text-rose-600", badgeClass: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300" },
                      ];
                      const participationCount = participationCounts?.polls;
                      return (
                        <div key={href} className={cn(
                          "w-[112px] justify-center rounded-lg text-sm font-medium transition-colors whitespace-nowrap inline-flex items-center shrink-0",
                          isActive(href) || location.startsWith("/cipe") || location.startsWith("/polls") ? "bg-primary/10 text-primary" : "bg-muted/60 text-foreground hover:bg-muted"
                        )}>
                          <Link href={href} onMouseEnter={() => prefetchNavDestination(href)} onFocus={() => prefetchNavDestination(href)} onTouchStart={() => prefetchNavDestination(href)} className="pl-2 pr-0.5 py-1.5 inline-flex items-center justify-center gap-1 cursor-pointer" title={label}>
                            <span>{shortLabel}</span>
                            {!!participationCount && (
                              <span className="inline-flex items-center justify-center h-3.5 min-w-[14px] px-0.5 text-[9px] font-bold rounded-full bg-blue-600 text-white">
                                {participationCount}
                              </span>
                            )}
                          </Link>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="pl-0.5 pr-2 py-1.5 hover:text-primary text-foreground/60 cursor-pointer inline-flex items-center justify-center" aria-label="Open Public Participation categories">
                                <ChevronDown className="w-3 h-3" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="center" collisionPadding={12} className="w-[calc(100vw-1.5rem)] max-w-80 sm:w-96 sm:max-w-96 bg-background border border-border shadow-xl rounded-2xl p-2 z-50 space-y-1">
                              {domainItems.map((item) => (
                                <DropdownMenuItem key={item.tab} asChild>
                                  <Link href={`/cipe?tab=${item.tab}`} className={cn("w-full px-3 py-2.5 rounded-xl cursor-pointer flex items-center justify-between group", item.hoverClass)}>
                                    <div className="flex flex-col items-start gap-0.5">
                                      <span className="text-xs sm:text-sm font-bold text-foreground">{item.label}</span>
                                      <span className="text-[11px] text-muted-foreground leading-normal">{item.description}</span>
                                    </div>
                                    {!!item.count && (
                                      <span className={cn("px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0", item.badgeClass)}>{item.count}</span>
                                    )}
                                  </Link>
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      );
                    }

                    if (hasDropdown) {
                      return (
                        <DropdownMenu key={href}>
                          <DropdownMenuTrigger asChild>
                            <button onMouseEnter={() => prefetchNavDestination(href)} onFocus={() => prefetchNavDestination(href)} className={cn(
                              "w-[112px] justify-center pl-2 pr-1 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1 cursor-pointer shrink-0",
                              isActive(href) ? "bg-primary/10 text-primary" : "bg-muted/60 text-foreground hover:bg-muted"
                            )} title={label}>
                                <span>{shortLabel}</span>
                              <ChevronDown className="w-3 h-3 opacity-70" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="center" className="w-52 bg-background border border-border shadow-lg rounded-xl p-1 z-50">
                            <DropdownMenuItem asChild>
                              <Link href="/opportunities" className="w-full px-3 py-2 text-xs sm:text-sm font-medium rounded-lg hover:bg-muted cursor-pointer flex items-center justify-between">
                                <span>All Opportunities</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href="/opportunities?category=grants" className="w-full px-3 py-2 text-xs sm:text-sm font-medium rounded-lg hover:bg-muted cursor-pointer flex items-center justify-between">
                                <span>Grants & Funding</span>
                                <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">Grant</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href="/opportunities?category=jobs" className="w-full px-3 py-2 text-xs sm:text-sm font-medium rounded-lg hover:bg-muted cursor-pointer flex items-center justify-between">
                                <span>Jobs & Careers</span>
                                <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">Job</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href="/opportunities?category=tender" className="w-full px-3 py-2 text-xs sm:text-sm font-medium rounded-lg hover:bg-muted cursor-pointer flex items-center justify-between">
                                <span>Tenders & Procurement</span>
                                <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">Tender</span>
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link href="/opportunities?category=training" className="w-full px-3 py-2 text-xs sm:text-sm font-medium rounded-lg hover:bg-muted cursor-pointer flex items-center justify-between">
                                <span>Training & Capacity</span>
                                <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">Learn</span>
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      );
                    }

                    const isEmergency = href === "/emergency";
                    return (
                      <Link key={href} href={href} onMouseEnter={() => prefetchNavDestination(href)} onFocus={() => prefetchNavDestination(href)} onTouchStart={() => prefetchNavDestination(href)}>
                        <span className={cn(
                          "w-[112px] justify-center px-2 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1 shrink-0",
                          isEmergency
                            ? "bg-red-600 text-white hover:bg-red-700"
                            : (isActive(href) ? "bg-primary/10 text-primary" : "bg-muted/60 text-foreground hover:bg-muted")
                        )} title={label}>
                          <span>{shortLabel}</span>
                          {count > 0 && (
                            <span className={cn(
                              "inline-flex items-center justify-center h-3.5 min-w-[14px] px-0.5 text-[9px] font-bold rounded-full text-white",
                              href === "/directory" ? "bg-amber-600" : "bg-red-600"
                            )}>
                              {count > 99 ? "99+" : count}
                            </span>
                          )}
                        </span>
                      </Link>
                    );
                  })}
                  </nav>
                  {/* Fade mask, not a decoration -- the real signal that
                      there's more nav to scroll to when the row doesn't
                      fully fit (see the nav's own comment above). Width
                      matches the nav's own pr-4 so it sits flush over the
                      reserved edge, not the live content. pointer-events
                      none so it never blocks clicking a pill underneath. */}
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent" aria-hidden="true" />
                </div>

                {/* Search, language, account. Search shrunk to a small
                    persistent pill (mic still visible) rather than the
                    icon-only collapse used elsewhere -- real feedback was
                    explicit "retain small search... with mic on." Language
                    collapsed from two always-visible buttons into one
                    compact dropdown to free up room for the nav links this
                    row now also carries. */}
                <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto xl:ml-0">
                  <GlobalSearchTrigger />

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 gap-1 rounded-lg border-border/60 bg-muted/50 px-2 text-xs font-semibold text-foreground">
                        {language === "en" ? "EN" : "SW"}
                        <ChevronDown className="h-3 w-3 opacity-70" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-36">
                      <DropdownMenuItem onClick={() => setLanguage("en")} className={cn(language === "en" && "font-semibold text-primary")}>
                        English
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setLanguage("sw")} className={cn(language === "sw" && "font-semibold text-primary")}>
                        Swahili
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <AccountIdentityMenu user={user} isAuthenticated={isAuthenticated} onLogout={logout} loading={authLoading} />
                </div>
              </div>
            </div>
          )}
        </header>
      )}

      {/* ── Mobile Navigation Sheet (3-bar menu) ── */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-[85vw] max-w-sm p-0 flex flex-col">
          <SheetHeader className="px-4 pt-4 pb-3 border-b flex-row items-center justify-between space-y-0">
            <SheetTitle className="flex items-center gap-2 text-base">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Compass className="h-3 w-3" />
              </div>
              Haki Navigator
            </SheetTitle>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
              <X className="h-4 w-4" />
            </Button>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto">
            {/* Primary navigation links */}
            <nav className="p-3 space-y-0.5" aria-label="Mobile navigation">
              {NAV_CONFIG.map(({ href, label, icon: Icon }) => {
                const count = href === "/notices" ? (unreadGeneralCount + statutoryUnreadCount) : href === "/directory" ? unreadBusinessCount : 0;
                return (
                  <Link key={href} href={href}>
                    <div
                      className={cn(
                        "flex items-center justify-between px-3 py-3 rounded-lg text-sm font-medium transition-colors min-h-[44px]",
                        isActive(href) ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                      )}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-5 w-5 flex-shrink-0" />
                        <span>{label}</span>
                      </div>
                      {count > 0 && (
                        <span className={cn(
                          "flex items-center justify-center h-5 min-w-[20px] px-1.5 text-xs font-bold rounded-full text-white",
                          href === "/directory" ? "bg-amber-600" : "bg-red-600"
                        )}>
                          {count > 99 ? "99+" : count}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </nav>

            <div className="border-t mx-3 my-1" />

            {/* Browse categories -- "inline" variant (already built for
                exactly this, just never wired in): no duplicate "Haki
                Navigator" header/close button of its own, since the
                combined Sheet's own SheetHeader above already carries
                both. */}
            <TaxonomyNav variant="inline" onClose={() => setMobileMenuOpen(false)} />

            <div className="border-t mx-3 my-1" />

            {/* ── Emergency Section — full contact list, tap to call ── */}
            <MobileEmergencySection onCallMade={() => setMobileMenuOpen(false)} />
          </div>

          {/* Account footer */}
          {isAuthenticated && (
            <div className="border-t p-3">
              <div className="flex items-center gap-3 px-3 py-2">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-xs bg-primary text-primary-foreground">{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{user?.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => logout()} aria-label="Sign out">
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ── Main Content ── */}
      <NavigationUtilityBar />
      {/* min-w-0 overrides the flex-item default of min-width:auto -- without
          it, any descendant content that refuses to shrink (a wide row of
          shrink-0 badges, an unbreakable string, etc.) can quietly stretch
          this flex-column child wider than the viewport. Nothing scrolls to
          reveal it (body has overflow-x:hidden as a backstop), so the
          symptom instead is edge-to-edge elements like TopStrip getting
          their right portion silently clipped off-screen instead of filling
          the real viewport width. */}
      <main id="main-content" className={cn("flex-1 min-w-0 pb-16 md:pb-0", className)}>
        {children}
      </main>

      {/* ── Footer ── */}
      {/* lg:pb-28 (vs. the pt-8 pb-6 baseline) reserves room below the
          Emergency link for DesktopWorkspaceDock's floating "Ask Haki Guide"
          launcher, which is fixed at right-4 bottom-20 on lg+ screens --
          without it, any page whose content ends near the viewport's bottom
          edge lets that launcher sit directly on top of the Emergency: 999 /
          112 text, hiding the numbers behind the button. */}
      {!hideFooter && (
      <footer className="border-t border-border/60 bg-muted/30 pt-8 pb-6 lg:pb-28 mt-auto hidden md:block">
        <div className="container space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-2xs">
                <Compass className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold font-display">Haki Navigator</p>
                <p className="text-xs text-muted-foreground">Kenya's life-navigation platform</p>
              </div>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <Link href="/navigate" className="hover:text-foreground transition-colors">Navigate</Link>
              <Link href="/opportunities" className="hover:text-foreground transition-colors">Opportunities</Link>
              <Link href="/my-journeys" className="hover:text-foreground transition-colors">My Journeys</Link>
              <Link href="/knowledge" className="hover:text-foreground transition-colors">Knowledge</Link>
              <Link href="/pricing" className="hover:text-foreground transition-colors">Organization Pricing</Link>
            </nav>

            {/* Emergency kept visually distinct from ordinary footer nav links
                — a small divider and destructive-token color, not just
                another item in the same list, since it's a different kind
                of action than "browse a page". */}
            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              className="flex items-center gap-2 pl-4 md:border-l md:border-border text-xs font-semibold text-destructive hover:text-destructive/80 transition-colors"
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Emergency: 999 / 112
            </button>
          </div>

          {/* The "Platform architecture" links that used to live here (User
              Archetypes, Interaction Model, Journey Architecture, Navigation
              Engine, Search Experience, Personal Workspace, Guidance Model)
              are internal architecture-specification pages -- literally
              "Volume I" chapters of the engineering constitution -- not
              citizen-facing features. They were being linked from every
              page's public footer. Removed per the frontend blueprint's P0
              finding; the routes themselves are untouched (still directly
              reachable), only the blanket public-nav exposure is gone. */}

          <p className="text-[11px] text-muted-foreground border-t border-border/60 pt-4">
            Guidance is informational only. Always verify with official sources.
          </p>
        </div>
      </footer>
      )}

      {/* ── Persistent Mobile Bottom Nav ── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-sm border-t border-border/60"
        aria-label="Mobile bottom navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_BOTTOM_NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onTouchStart={() => prefetchNavDestination(href)}>
              <div className={cn(
                "flex flex-col items-center justify-center h-full gap-1 text-[10px] font-medium transition-colors",
                isActive(href) ? "text-primary" : "text-muted-foreground"
              )}>
                <Icon className="h-5 w-5" />
                {label}
              </div>
            </Link>
          ))}
          {/* Emergency tab — opens modal, not a page navigation */}
          <button
            className={cn(
              "flex flex-col items-center justify-center h-full gap-1 text-[10px] font-bold transition-colors text-destructive/80 hover:text-destructive active:scale-95"
            )}
            onClick={() => setEmergencyOpen(true)}
            aria-label="Open emergency contacts"
          >
            <div className="relative">
              <AlertTriangle className="h-5 w-5" />
              <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-destructive animate-pulse" />
            </div>
            Emergency
          </button>
        </div>
      </nav>

      {/* ── Desktop Workspace Dock & AI Guidance ── */}
      <DesktopWorkspaceDock />

      {/* ── Emergency Modal (global) ── */}
      <EmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
}
