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
  BookOpen,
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
import { Bell, Sparkles, Layers, Store } from "lucide-react";
import { AccountIdentityMenu } from "@/components/AccountIdentityMenu";

// ─── Navigation Configuration ─────────────────────────────────────────────────
// This is the exhaustive nav list, rendered in full in the mobile drawer
// (the 3-bar menu). The compact desktop header band shows a smaller, deliberately
// curated subset (see `strictHeaderNavLinks` below) rather than this whole list —
// the two are intentionally different views onto the same destinations, not
// duplicated sources of truth.
export const NAV_CONFIG = [
  { href: "/", label: "Home", icon: Home, mobilePriority: 1, matchExact: true },
  { href: "/navigate", label: "Navigate", icon: Compass, mobilePriority: 1 },
  { href: "/directory", label: "Organizations", icon: Store, mobilePriority: 2 },
  { href: "/cipe", label: "Public Participation", icon: Users, mobilePriority: 3 },
  { href: "/polls", label: "Polls", icon: Users, mobilePriority: 4 },
  { href: "/my-journeys", label: "My Journeys", icon: BookOpen, mobilePriority: 4 },
  { href: "/knowledge", label: "Knowledge", icon: MapPin, mobilePriority: 5 },
  { href: "/notices", label: "Notices", icon: Bell, mobilePriority: 7 },
  { href: "/intents", label: "Common Situations", icon: Sparkles, mobilePriority: 8 },
  { href: "/opportunities", label: "Opportunities", icon: Briefcase, mobilePriority: 9 },
  { href: "/household", label: "Household", icon: Users, mobilePriority: 10 },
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

      {/* Tablet & Desktop Direct Search */}
      <form
        className="hidden sm:flex items-center gap-2 rounded-full border border-border/60 bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground transition-colors focus-within:border-primary/40 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary/10 w-32 md:w-44 lg:w-60 shrink-0"
        onSubmit={submitSearch}
        aria-label="Search HAKI destinations"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
          placeholder="Search HAKI…"
          aria-label="Search across HAKI destinations"
        />
        <kbd className="hidden lg:inline rounded border border-border/70 bg-background/80 px-1 py-0.5 text-[10px] leading-none ml-auto" aria-label="Control or Command K">⌘K</kbd>
      </form>

      <Button type="button" variant="ghost" size="icon" className="hidden sm:inline-flex h-8 w-8 shrink-0" onClick={voiceNavigation.start} aria-label="Use voice navigation" aria-describedby="voice-navigation-status">
        <Mic className={cn("h-4 w-4", voiceNavigation.status === "listening" && "text-primary animate-pulse")} />
      </Button>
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
  const [browseOpen, setBrowseOpen] = useState(false);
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
                  onClick={() => setBrowseOpen(true)}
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
                    <img src="/haki-logo.svg" alt="Haki Logo" className="h-full w-full object-contain" />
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
            <div className="flex flex-col w-full border-b border-border/60 bg-background/95 backdrop-blur-md sticky top-0 z-50">
              {/* Top utility row: Logo, Browse, Search, Account */}
              <div className="container flex h-14 items-center justify-between gap-2 sm:gap-4">
                {/* Left: Logo & Browse */}
                <div className="flex items-center gap-3">
                  <Link href="/" className="flex items-center gap-2.5 flex-shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/5 overflow-hidden p-1.5 border border-primary/15 shadow-2xs">
                      <img src="/haki-logo.svg" alt="Haki Navigator Logo" className="h-full w-full object-contain" />
                    </div>
                    {/* Subtitle used to need xl: (1280px) on top of the
                        parent's own sm: (640px) gate -- title-with-no-
                        subtitle for the entire 640-1279px range (every
                        tablet and most laptops). It's one line of small
                        text, not something that needs its own breakpoint;
                        now it just inherits the parent's visibility. */}
                    <div className="hidden sm:block leading-tight">
                      <span className="block font-semibold text-sm font-display text-foreground">Haki Navigator</span>
                      <span className="block text-[10px] font-medium text-muted-foreground">Verified next steps</span>
                    </div>
                  </Link>

                  <div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn("gap-1.5 rounded-xl px-2 sm:px-2.5 text-xs sm:text-sm font-medium", browseOpen && "bg-muted")}
                      onClick={() => setBrowseOpen(true)}
                      aria-expanded={browseOpen}
                      aria-haspopup="dialog"
                      aria-label="Browse categories"
                    >
                      <Menu className="h-4 w-4" />
                      <span className="hidden sm:inline">Browse</span>
                    </Button>
                  </div>
                </div>

                {/* Browse drawer */}
                <Sheet open={browseOpen} onOpenChange={setBrowseOpen}>
                  <SheetContent side="left" className="w-80 p-0 flex flex-col">
                    <SheetTitle className="sr-only">Browse Categories</SheetTitle>
                    <TaxonomyNav onClose={() => setBrowseOpen(false)} />
                  </SheetContent>
                </Sheet>

                {/* Right utility group: Emergency, Search, Language Toggle, Account, Mobile menu toggle.
                    Emergency used to only be prominent on Home (a big red button in its own hero) --
                    every other page fell back to a small plain-text footer link, a real visibility
                    drop from what a first-time user's expectations are set to. This is the same
                    action, just compact enough to live in the persistent header everywhere. */}
                <div className="flex items-center gap-2 sm:gap-3">
                  <Button
                    onClick={() => navigate("/emergency")}
                    size="icon"
                    className="bg-red-600 hover:bg-red-700 text-white rounded-xl shadow-2xs h-9 w-9 flex-shrink-0 border border-red-500"
                    aria-label="Access Emergency Services"
                  >
                    <AlertTriangle className="h-4 w-4 text-white animate-pulse" />
                  </Button>

                  <GlobalSearchTrigger />

                  {/* Full-word Language Toggle (English default / Swahili) translating entire app */}
                  <div className="flex items-center rounded-lg border border-border/60 bg-muted/50 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setLanguage("en")}
                      className={cn(
                        "px-2 sm:px-2.5 py-1 rounded-md font-medium transition-colors",
                        language === "en" ? "bg-background text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground"
                      )}
                      aria-label="Switch to English translation"
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setLanguage("sw")}
                      className={cn(
                        "px-2 sm:px-2.5 py-1 rounded-md font-medium transition-colors",
                        language === "sw" ? "bg-background text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground"
                      )}
                      aria-label="Badilisha kwenda Swahili"
                    >
                      Swahili
                    </button>
                  </div>

                  <AccountIdentityMenu user={user} isAuthenticated={isAuthenticated} onLogout={logout} loading={authLoading} />

                  {/* Mobile hamburger */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="2xl:hidden h-9 w-9 rounded-xl flex-shrink-0"
                    onClick={() => setMobileMenuOpen(true)}
                    aria-label="Open navigation menu"
                    aria-expanded={mobileMenuOpen}
                  >
                    <Menu className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Dedicated full-width navigation band. hidden below md: this
                  row previously rendered at every width with no breakpoint
                  gate at all, including true mobile -- where the bottom tab
                  bar (also md:hidden, i.e. mobile-only) AND the hamburger
                  menu (2xl:hidden) were ALSO both visible at the same time,
                  three overlapping navigation surfaces on one phone screen.
                  This band's own non-wrapping/overflow-x-auto/no-scrollbar
                  styling is exactly "shrink the desktop row and hide the
                  scrollbar" rather than a real mobile pattern -- on a real
                  narrow screen it read as a squeezed, only-some-items-visible
                  row with no visual hint that the rest are reachable by
                  scrolling sideways. Below md, the bottom tab bar (4 core
                  destinations, always visible, never scrolls) and the
                  hamburger sheet (the complete nav, deliberately built for a
                  narrow screen) are the two real mobile-appropriate surfaces
                  this app already has; this band is genuinely redundant with
                  both of them below that breakpoint, not just visually busy.
                  No padding of its own -- .container below already carries
                  the page's standard responsive padding (px-4 sm:px-6 lg:px-8),
                  and that's what stacks up as you scroll (it's on the scrolled
                  child, not the scroll viewport), so this band's left/right
                  edges land exactly where every other section's content does,
                  at every breakpoint, instead of double-inset relative to it. */}
              <nav className="hidden md:block w-full border-t border-border/40 bg-muted/30 py-1.5 overflow-x-auto no-scrollbar" aria-label="Primary navigation band">
                <div className="container flex items-center justify-between sm:justify-center gap-1 sm:gap-3 flex-nowrap min-w-max sm:min-w-0">
                  {strictHeaderNavLinks.map(({ href, label, hasDropdown, hasParticipationDropdown }) => {
                    const count = href === "/notices" ? (unreadGeneralCount + statutoryUnreadCount) : href === "/directory" ? unreadBusinessCount : 0;
                    const shortLabel = label === "Business Directory" ? (language === "sw" ? "Saraka" : "Business Directory") : label === "Public Participation" ? (language === "sw" ? "Ushirikiano" : "Public Participation") : label;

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
                          "rounded-md sm:rounded-lg text-[11px] sm:text-sm font-medium transition-all duration-200 ease-out whitespace-nowrap inline-flex items-center bg-background border border-border/60 shadow-2xs shrink-0 overflow-hidden",
                          isActive(href) || location.startsWith("/cipe") || location.startsWith("/polls") ? "ring-1 ring-primary/30 bg-primary/10" : "hover:bg-muted"
                        )}>
                          <Link href={href} onMouseEnter={() => prefetchNavDestination(href)} onFocus={() => prefetchNavDestination(href)} onTouchStart={() => prefetchNavDestination(href)} className={cn(
                            "px-2 sm:px-2.5 py-1 inline-flex items-center gap-1.5 cursor-pointer",
                            isActive(href) ? "bg-primary text-primary-foreground font-semibold" : "text-foreground hover:text-primary"
                          )} title={label}>
                            <span className="truncate max-w-[100px] sm:max-w-none">{shortLabel}</span>
                            {!!participationCount && (
                              <span className="inline-flex items-center justify-center h-3.5 min-w-[14px] px-0.5 text-[9px] font-bold rounded-full bg-blue-600 text-white">
                                {participationCount}
                              </span>
                            )}
                          </Link>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button className="px-1.5 py-1 hover:bg-muted text-foreground/80 hover:text-foreground cursor-pointer border-l border-border/40 inline-flex items-center justify-center" aria-label="Open Public Participation categories">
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
                              "px-2 sm:px-2.5 py-1 rounded-md sm:rounded-lg text-[11px] sm:text-sm font-medium transition-all duration-200 ease-out whitespace-nowrap inline-flex items-center gap-1 hover:scale-[1.02] active:scale-[0.97] bg-background border border-border/60 shadow-2xs cursor-pointer shrink-0",
                              isActive(href) ? "bg-primary text-primary-foreground font-semibold ring-1 ring-primary/30" : "text-foreground hover:bg-muted"
                            )} title={label}>
                              <span className="truncate max-w-[90px] sm:max-w-none">{shortLabel}</span>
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
                          "px-2 sm:px-2.5 py-1 rounded-md sm:rounded-lg text-[11px] sm:text-sm font-medium transition-all duration-200 ease-out whitespace-nowrap inline-flex items-center gap-1 hover:scale-[1.02] active:scale-[0.97] shadow-2xs shrink-0",
                          isEmergency
                            ? "bg-red-600 text-white border border-red-500 hover:bg-red-700"
                            : cn("bg-background border border-border/60", isActive(href) ? "bg-primary text-primary-foreground font-semibold ring-1 ring-primary/30" : "text-foreground hover:bg-muted")
                        )} title={label}>
                          {isEmergency && <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />}
                          <span className="truncate max-w-[90px] sm:max-w-none">{shortLabel}</span>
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
                </div>
              </nav>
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

            {/* Browse categories */}
            <TaxonomyNav onClose={() => setMobileMenuOpen(false)} />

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
