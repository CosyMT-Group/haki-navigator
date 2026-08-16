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
import React, { useEffect, useMemo, useRef, useState } from "react";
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
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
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
  MessageSquare,
  Vote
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
import { useI18n } from "@/lib/i18n";
import { buildCivicSearchSuggestions, filterCivicSearchSuggestions, type CivicSearchSuggestion } from "@/lib/civicSearchSuggestions";
import { Bell, Sparkles, Building2, Layers, Store } from "lucide-react";

// ─── Navigation Configuration (single source of truth for all clients) ───────
export const NAV_CONFIG = [
  { href: "/", label: "Home", icon: Home, mobilePriority: 1, matchExact: true, showInHeader: true },
  { href: "/cipe", label: "Public Participation", icon: Users, mobilePriority: 2, showInHeader: true },
  { href: "/notices", label: "Notices", icon: Bell, mobilePriority: 3, showInHeader: true },
  { href: "/directory", label: "Business Directory", icon: Store, mobilePriority: 4, showInHeader: true },
  { href: "/opportunities", label: "Opportunities", icon: Briefcase, mobilePriority: 5, showInHeader: true },
  { href: "/navigate", label: "Services", icon: Compass, mobilePriority: 6, showInHeader: false },
  { href: "/polls", label: "Polls", icon: Users, mobilePriority: 7, showInHeader: false },
  { href: "/my-journeys", label: "My Journeys", icon: BookOpen, mobilePriority: 8, showInHeader: false },
  { href: "/knowledge", label: "Knowledge", icon: MapPin, mobilePriority: 9, showInHeader: false },
  { href: "/knowledge/organisations", label: "Organizations", icon: Building2, mobilePriority: 10, showInHeader: false },
  { href: "/intents", label: "AI Guidance", icon: Sparkles, mobilePriority: 11, showInHeader: false },
  { href: "/household", label: "Household", icon: Users, mobilePriority: 12, showInHeader: false },
] as const;

export const MOBILE_BOTTOM_NAV_HREFS = ["/", "/navigate", "/cipe", "/polls"] as const;

export const EXPLORE_HAKI_QUICK_LINKS: Record<string, Array<{ href: string; label: string; description: string }>> = {
  "/": [
    { href: "/navigate", label: "Start a journey", description: "Describe a situation in plain language" },
    { href: "/notices", label: "Latest notices", description: "See verified public updates" },
  ],
  "/navigate": [
    { href: "/navigate?domain=government", label: "Government services", description: "Access rights, documents, and services" },
    { href: "/navigate?domain=legal", label: "Legal guidance", description: "Find verified legal next steps" },
  ],
  "/directory": [
    { href: "/directory/explore", label: "Explore organisations", description: "Browse the complete organisation directory" },
    { href: "/directory/search", label: "Search organisations", description: "Filter providers and institutions" },
  ],
  "/cipe": [
    { href: "/cipe?type=consultation", label: "Consultations", description: "Share input on current consultations" },
    { href: "/cipe?type=hearing", label: "Public hearings", description: "Find upcoming hearings and participation routes" },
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
export function GlobalSearchTrigger() {
  const [, navigate] = useLocation();
  const voiceNavigation = useVoiceNavigation(navigate);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { data: consultations, isLoading: isLoadingConsultations, isError: hasConsultationError } = trpc.cipe.listConsultations.useQuery({});
  const { data: notices, isLoading: isLoadingNotices, isError: hasNoticeError } = trpc.notices.getHomeNotices.useQuery({ includeHistory: true });

  const suggestions = useMemo(() => buildCivicSearchSuggestions(consultations, notices), [consultations, notices]);

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingSuggestions = useMemo(() => filterCivicSearchSuggestions(suggestions, query), [query, suggestions]);
  const participationSuggestions = matchingSuggestions.filter((suggestion) => suggestion.group === "participation");
  const noticeSuggestions = matchingSuggestions.filter((suggestion) => suggestion.group === "notices");
  const isLoadingSuggestions = isLoadingConsultations || isLoadingNotices;
  const hasSuggestionSourceError = hasConsultationError || hasNoticeError;

  const openSearch = () => {
    setOpen(true);
  };

  const selectSuggestion = (suggestion: CivicSearchSuggestion) => {
    setOpen(false);
    setQuery("");
    navigate(suggestion.href);
  };

  const submitSearch = () => {
    const destination = normalizedQuery ? `/search?q=${encodeURIComponent(query.trim())}` : "/search";
    setOpen(false);
    setQuery("");
    navigate(destination);
  };

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditing = target?.matches("input, textarea, select, [contenteditable='true']");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !isEditing) {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  return (
    <div className="relative flex items-center gap-1">
      {/* Mobile Icon-only Search Trigger */}
      <button
        className="flex sm:hidden h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-muted/50 hover:bg-muted text-muted-foreground transition-colors shrink-0"
        onClick={openSearch}
        aria-label="Open search"
      >
        <Search className="h-4 w-4" />
      </button>

      {/* Tablet & Desktop Expanded Search Bar */}
      <button
        className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/60 bg-muted/50 hover:bg-muted text-xs lg:text-sm text-muted-foreground transition-colors w-32 md:w-40 lg:w-52 shrink-0"
        onClick={openSearch}
        aria-label="Open search"
      >
        <Search className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">Search anything…</span>
        <kbd className="hidden lg:inline rounded border border-border/70 bg-background/80 px-1 py-0.5 text-[10px] leading-none ml-auto" aria-label="Control or Command K">⌘K</kbd>
      </button>

      <Button type="button" variant="ghost" size="icon" className="hidden sm:inline-flex h-8 w-8 shrink-0" onClick={voiceNavigation.start} aria-label="Use voice navigation" aria-describedby="voice-navigation-status">
        <Mic className={cn("h-4 w-4", voiceNavigation.status === "listening" && "text-primary animate-pulse")} />
      </Button>
      <span id="voice-navigation-status" className="sr-only" aria-live="polite">{voiceNavigation.message}</span>
      {hasVoiceNavigationFallback(voiceNavigation.status) && (
        <p role="status" className="absolute right-0 top-10 z-50 w-72 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950 shadow-md">
          {voiceNavigation.message}
        </p>
      )}
      <CommandDialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) setQuery("");
        }}
        title="Search HAKI Navigator"
        description="Search source-verified public participation records and notices."
        className="sm:max-w-2xl"
      >
        <CommandInput
          autoFocus
          value={query}
          onValueChange={setQuery}
          onKeyDown={(event) => {
            if (event.key === "Enter" && matchingSuggestions.length === 0) submitSearch();
          }}
          placeholder="Search participation and notices…"
          aria-label="Search public participation and public notices"
        />
        <CommandList className="max-h-[min(55vh,420px)]">
          {isLoadingSuggestions ? (
            <div className="space-y-2 p-3" aria-label="Loading civic search suggestions">
              {[1, 2, 3].map((index) => <Skeleton key={index} className="h-11 w-full" />)}
            </div>
          ) : (
            <>
              {hasSuggestionSourceError && (
                <p role="status" aria-live="polite" className="mx-3 mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950">
                  Some live civic suggestions are temporarily unavailable. You can still search the full HAKI knowledge base.
                </p>
              )}
              {participationSuggestions.length > 0 && (
                <CommandGroup heading="Public Participation">
                  {participationSuggestions.map((suggestion) => (
                    <CommandItem key={suggestion.id} value={`${suggestion.title} ${suggestion.description}`} onSelect={() => selectSuggestion(suggestion)}>
                      <Users className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{suggestion.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{suggestion.description}</span>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {participationSuggestions.length > 0 && noticeSuggestions.length > 0 && <CommandSeparator />}
              {noticeSuggestions.length > 0 && (
                <CommandGroup heading="Notices">
                  {noticeSuggestions.map((suggestion) => (
                    <CommandItem key={suggestion.id} value={`${suggestion.title} ${suggestion.description}`} onSelect={() => selectSuggestion(suggestion)}>
                      <Bell className="h-4 w-4 text-blue-600" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{suggestion.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">{suggestion.description}</span>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {!isLoadingSuggestions && matchingSuggestions.length === 0 && (
                <div className="px-4 py-8 text-center">
                  <p className="text-sm font-medium">No matching civic records found.</p>
                  <button type="button" onClick={submitSearch} className="mt-2 text-sm font-semibold text-primary hover:underline">
                    Search the full HAKI knowledge base
                  </button>
                </div>
              )}
            </>
          )}
        </CommandList>
      </CommandDialog>
    </div>
  );
}

// ─── Main AppLayout ───────────────────────────────────────────────────────────
interface AppLayoutProps {
  children: React.ReactNode;
  className?: string;
  hideHeader?: boolean;
  focusMode?: boolean;
}

export default function AppLayout({ children, className, hideHeader, focusMode: explicitFocusMode }: AppLayoutProps) {
  const [location, navigate] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const { setAiDockOpen } = useUserPlatform();
  const { unreadGeneralCount, unreadBusinessCount, statutoryUnreadCount } = useNotifications();
  const { locale, setLocale, t } = useI18n();
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const edgeSwipeStart = useRef<{ x: number; y: number } | null>(null);

  // Focus Mode auto-detection for Phase 2 & Phase 3
  const isFocusMode = explicitFocusMode ?? (location.startsWith("/directory/explore") || location.startsWith("/directory/search"));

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

  // Handle edge swipe for mobile menu
  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      edgeSwipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!edgeSwipeStart.current) return;
      const deltaX = e.changedTouches[0].clientX - edgeSwipeStart.current.x;
      const deltaY = e.changedTouches[0].clientY - edgeSwipeStart.current.y;
      
      // If swipe is primarily horizontal and from left edge
      if (edgeSwipeStart.current.x < 30 && deltaX > 70 && Math.abs(deltaY) < 50) {
        setMobileMenuOpen(true);
      }
      edgeSwipeStart.current = null;
    };

    window.addEventListener("touchstart", handleTouchStart);
    window.addEventListener("touchend", handleTouchEnd);
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, []);

  const isActive = (href: string, exact = false) => {
    if (exact) return location === href;
    return location.startsWith(href);
  };

  const isHomeRoute = location === "/";
  const localizedNavLabel = (href: string, fallback: string) => {
    const translationKey: Record<string, string> = {
      "/": "nav.home",
      "/cipe": "nav.participation",
      "/notices": "nav.notices",
      "/directory": "nav.directory",
      "/opportunities": "nav.opportunities",
    };
    const key = translationKey[href];
    return key ? t(key) : fallback;
  };

  return (
    <div className={cn("min-h-screen bg-background flex flex-col font-sans antialiased", className)}>
      {/* ── Skip Link for Accessibility ── */}
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-[100] focus:bg-primary focus:text-primary-foreground focus:p-4">
        Skip to main content
      </a>

      {/* ── Header ── */}
      {!hideHeader && (
        <header
          className={cn(
            "sticky top-0 z-40 w-full border-b border-border/60 bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/88 transition-all",
            isFocusMode && "h-12 border-none shadow-none bg-background/50"
          )}
          role="banner"
        >
          <div className="container flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            {/* Logo & Branding */}
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-90 shrink-0">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                  <Compass className="h-5 w-5" />
                </div>
                <div className="hidden flex-col sm:flex">
                  <span className="text-sm font-black tracking-tight leading-none uppercase">HAKI NAVIGATOR</span>
                  <span className="text-[10px] font-bold text-muted-foreground leading-none mt-1">Digital Public Infrastructure</span>
                </div>
              </Link>

              {/* Browse Control (Rule 4: Native interaction) */}
              <div className="hidden lg:block ml-4">
                <TaxonomyNav onClose={() => setBrowseOpen(false)} />
              </div>
            </div>

            {/* Desktop Center Navigation */}
            <nav className="hidden 2xl:flex items-center gap-1 overflow-x-auto no-scrollbar py-1" aria-label="Primary navigation">
              {NAV_CONFIG.filter(item => item.showInHeader).map(({ href, label, icon: Icon }) => {
                const count = href === "/notices" ? (unreadGeneralCount + statutoryUnreadCount) : href === "/directory" ? unreadBusinessCount : 0;
                const active = isActive(href, (href as string) === "/");
                return (
                  <Link key={href} href={href}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(
                        "relative h-9 px-3 text-xs font-semibold rounded-xl gap-2 transition-colors after:absolute after:bottom-1 after:left-3 after:right-3 after:h-0.5 after:rounded-full after:bg-current after:transition-transform after:duration-200 after:ease-out",
                        active ? "bg-primary/10 text-primary after:scale-x-100" : "text-muted-foreground after:scale-x-0 hover:bg-muted hover:text-foreground hover:after:scale-x-50"
                      )}
                      aria-current={active ? "page" : undefined}
                    >
                      <Icon className="h-4 w-4" />
                      <span key={`${href}-${locale}`} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">
                        {localizedNavLabel(href, label)}
                      </span>
                      {count > 0 && (
                        <span className={cn(
                          "flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold",
                          active ? "bg-primary text-primary-foreground" : href === "/directory" ? "bg-amber-600 text-white" : "bg-red-600 text-white"
                        )}>
                          {count > 99 ? "99+" : count}
                        </span>
                      )}
                    </Button>
                  </Link>
                );
              })}
            </nav>

            <Link href="/saved">
              <span className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-primary/5 transition-colors">Saved</span>
            </Link>

            {/* Language Toggle (English / Swahili) */}
            <div className="relative hidden sm:flex items-center gap-1 rounded-xl border border-border/60 bg-muted/50 p-0.5 text-xs font-medium shrink-0" role="group" aria-label="Language preference">
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-lg bg-primary shadow-2xs motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out",
                  locale === "sw" && "translate-x-full"
                )}
              />
              <button
                type="button"
                onClick={() => setLocale("en")}
                className={cn(
                  "relative z-10 px-2.5 py-1 rounded-lg transition-colors cursor-pointer",
                  locale === "en" ? "text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                )}
                aria-label="Switch to English"
                aria-pressed={locale === "en"}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("sw")}
                className={cn(
                  "relative z-10 px-2.5 py-1 rounded-lg transition-colors cursor-pointer",
                  locale === "sw" ? "text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                )}
                aria-label="Badilisha kwenda Kiswahili"
              >
                SW
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "sw" : "en")}
              className="sm:hidden inline-flex h-8 items-center rounded-full border border-border/60 bg-muted/50 px-2 text-[10px] font-bold tracking-wide text-foreground transition-colors active:scale-[0.97]"
              aria-label={locale === "en" ? "Switch to Swahili" : "Switch to English"}
              aria-live="polite"
            >
              <span key={`mobile-locale-${locale}`} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">
                {locale === "en" ? "EN" : "SW"}
              </span>
            </button>

            {/* Right Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              <GlobalSearchTrigger />
              
              <div className="hidden sm:block h-6 w-px bg-border/60 mx-1" />

              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full ring-offset-background transition-all hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                      <Avatar className="h-8 w-8 border border-border/50">
                        <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">
                          {user?.name?.substring(0, 2).toUpperCase() || "HK"}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 rounded-xl p-1.5 shadow-lg">
                    <div className="px-2 py-2 text-xs font-bold text-muted-foreground uppercase tracking-wider">Account</div>
                    <DropdownMenuItem asChild className="rounded-lg">
                      <Link href="/workspace"><Home className="h-4 w-4 mr-2" />My Workspace</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="rounded-lg">
                      <Link href="/profile"><User className="h-4 w-4 mr-2" />Profile</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="rounded-lg">
                      <Link href="/household"><Users className="h-4 w-4 mr-2" />Household</Link>
                    </DropdownMenuItem>
                    {(user as any)?.role === "admin" && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild className="rounded-lg">
                          <Link href="/admin"><ShieldCheck className="h-4 w-4 mr-2" />Admin</Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive focus:text-destructive rounded-lg" onClick={() => logout()}>
                      <LogOut className="h-4 w-4 mr-2" />Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl flex-shrink-0 font-bold"
                  onClick={() => (window.location.href = getLoginUrl())}
                >
                  Sign in<ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              )}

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
          {isHomeRoute && (
            <nav className="hidden sticky top-16 z-30 border-t border-primary/10 bg-background/95 shadow-sm backdrop-blur-md lg:block" aria-label="Full home navigation">
              <div className="container flex h-11 items-center gap-0.5 overflow-x-auto no-scrollbar">
                <span className="mr-1 shrink-0 text-[10px] font-bold uppercase tracking-[0.12em] text-primary">Explore HAKI</span>
                {NAV_CONFIG.map(({ href, label, icon: Icon }) => {
                  const count = href === "/notices" ? (unreadGeneralCount + statutoryUnreadCount) : href === "/directory" ? unreadBusinessCount : 0;
                  const active = isActive(href, (href as string) === "/");
                  const quickLinks = EXPLORE_HAKI_QUICK_LINKS[href] ?? [];
                  return (
                    <div key={href} className="group/explore inline-flex items-center rounded-lg transition-transform duration-150 ease-out hover:-translate-y-px">
                      <Link href={href}>
                        <span
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "relative inline-flex items-center gap-1 whitespace-nowrap rounded-l-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors after:absolute after:bottom-1 after:left-2 after:right-2 after:h-px after:rounded-full after:bg-current after:transition-transform after:duration-200 after:ease-out",
                            active ? "bg-primary text-primary-foreground shadow-2xs after:scale-x-100" : "text-muted-foreground after:scale-x-0 group-hover/explore:bg-primary/10 group-hover/explore:text-foreground group-hover/explore:after:scale-x-50"
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span key={`${href}-${locale}`} className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">
                            {localizedNavLabel(href, label)}
                          </span>
                          {count > 0 && (
                            <span className={cn(
                              "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold",
                              active ? "bg-primary-foreground/20 text-primary-foreground" : href === "/directory" ? "bg-amber-600 text-white" : "bg-red-600 text-white"
                            )}>
                              {count > 99 ? "99+" : count}
                            </span>
                          )}
                        </span>
                      </Link>
                      {quickLinks.length > 0 && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Open ${label} quick links`}
                              className={cn(
                                "inline-flex items-center rounded-r-lg px-1 py-1.5 text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                active ? "bg-primary text-primary-foreground" : "group-hover/explore:bg-primary/10 group-hover/explore:text-foreground"
                              )}
                            >
                              <ChevronDown className="h-3 w-3" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" sideOffset={7} className="w-64 rounded-xl p-1.5 shadow-lg">
                            <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{label} quick links</div>
                            {quickLinks.map((quickLink) => (
                              <DropdownMenuItem key={quickLink.href} asChild className="rounded-lg px-2.5 py-2">
                                <Link href={quickLink.href}>
                                  <span className="flex flex-col gap-0.5">
                                    <span className="text-xs font-semibold text-foreground">{quickLink.label}</span>
                                    <span className="text-[11px] leading-snug text-muted-foreground">{quickLink.description}</span>
                                  </span>
                                </Link>
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  );
                })}
              </div>
            </nav>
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
              <span className="font-black tracking-tight uppercase text-sm">Haki Navigator</span>
            </SheetTitle>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setMobileMenuOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto py-2 px-3 space-y-4">
            {/* Main Nav Links */}
            <div className="grid grid-cols-1 gap-1">
              {NAV_CONFIG.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} onClick={() => setMobileMenuOpen(false)}>
                  <div className={cn(
                    "flex items-center gap-3 px-3 py-3 rounded-xl transition-colors",
                    isActive(href, href === "/") ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                  )}>
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="text-sm font-bold">{label}</span>
                    {isActive(href, href === "/") && <ChevronRight className="h-4 w-4 ml-auto" />}
                  </div>
                </Link>
              ))}
            </div>

            {/* Quick Links Grouped */}
            <div className="space-y-4 pt-2">
              <p className="px-3 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Quick Access</p>
              <div className="grid grid-cols-2 gap-2 px-1">
                <Link href="/navigate" onClick={() => setMobileMenuOpen(false)} className="flex flex-col gap-2 p-3 rounded-xl border border-border/60 bg-muted/30">
                  <Layers className="h-4 w-4 text-primary" />
                  <span className="text-[11px] font-bold leading-tight">Start Journey</span>
                </Link>
                <Link href="/notices" onClick={() => setMobileMenuOpen(false)} className="flex flex-col gap-2 p-3 rounded-xl border border-border/60 bg-muted/30">
                  <Bell className="h-4 w-4 text-blue-600" />
                  <span className="text-[11px] font-bold leading-tight">Notice Board</span>
                </Link>
                <Link href="/directory" onClick={() => setMobileMenuOpen(false)} className="flex flex-col gap-2 p-3 rounded-xl border border-border/60 bg-muted/30">
                  <Building2 className="h-4 w-4 text-amber-600" />
                  <span className="text-[11px] font-bold leading-tight">Directory</span>
                </Link>
                <Link href="/cipe" onClick={() => setMobileMenuOpen(false)} className="flex flex-col gap-2 p-3 rounded-xl border border-border/60 bg-muted/30">
                  <Users className="h-4 w-4 text-emerald-600" />
                  <span className="text-[11px] font-bold leading-tight">Participate</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="mt-auto p-4 border-t space-y-3">
            <MobileEmergencySection onCallMade={() => setMobileMenuOpen(false)} />
            
            {isAuthenticated ? (
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/50">
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8 border border-border/50">
                    <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                      {user?.name?.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-bold truncate max-w-[100px]">{user?.name}</span>
                </div>
                <Button variant="ghost" size="sm" className="h-8 text-[10px] font-bold text-destructive" onClick={() => { logout(); setMobileMenuOpen(false); }}>
                  Logout
                </Button>
              </div>
            ) : (
              <Button className="w-full rounded-xl font-bold" onClick={() => (window.location.href = getLoginUrl())}>
                Sign In
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* ── Main Content ── */}
      <main id="main-content" className={cn("flex-1 w-full max-w-screen-2xl mx-auto px-4 sm:px-6 py-6 md:py-8", isFocusMode && "p-0 max-w-none")}>
        {children}
      </main>

      {/* ── Footer ── */}
      {!hideHeader && !isFocusMode && (
        <footer className="border-t border-border/60 bg-muted/30 py-8 md:py-12 mt-auto" role="contentinfo">
          <div className="container px-4 sm:px-6">
            <div className="flex flex-col md:flex-row justify-between gap-8">
              <div className="space-y-4 max-w-xs">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/20 text-primary">
                    <Compass className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-black tracking-tight uppercase">HAKI NAVIGATOR</span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Empowering citizens with verified information and streamlined access to digital public infrastructure in Kenya.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-foreground">Platform</h4>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    <li><Link href="/navigate" className="hover:text-primary transition-colors">Services</Link></li>
                    <li><Link href="/directory" className="hover:text-primary transition-colors">Directory</Link></li>
                    <li><Link href="/notices" className="hover:text-primary transition-colors">Notices</Link></li>
                  </ul>
                </div>
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-foreground">Civic</h4>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    <li><Link href="/cipe" className="hover:text-primary transition-colors">Participation</Link></li>
                    <li><Link href="/polls" className="hover:text-primary transition-colors">Polls</Link></li>
                    <li><Link href="/knowledge" className="hover:text-primary transition-colors">Knowledge</Link></li>
                  </ul>
                </div>
                <div className="space-y-3">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-foreground">Support</h4>
                  <ul className="space-y-2 text-xs text-muted-foreground">
                    <li><Link href="/help" className="hover:text-primary transition-colors">Help Center</Link></li>
                    <li><button onClick={() => setEmergencyOpen(true)} className="hover:text-destructive transition-colors text-left">Emergency</button></li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="mt-8 pt-8 border-t border-border/40 flex flex-col sm:flex-row justify-between items-center gap-4">
              <p className="text-[10px] font-medium text-muted-foreground">
                © {new Date().getFullYear()} Haki Navigator DPI. Source-verified information.
              </p>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                  Verified Government Source Data
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Guidance is informational only. Always verify with official sources.</p>
          </div>
        </footer>
      )}

      {/* ── Persistent Mobile Bottom Nav ── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-sm border-t border-border/60"
        aria-label="Mobile bottom navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {MOBILE_BOTTOM_NAV_HREFS
            .map((href) => NAV_CONFIG.find((item) => item.href === href))
            .filter((item): item is typeof NAV_CONFIG[number] => Boolean(item))
            .map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href}>
                <div className={cn(
                  "flex flex-col items-center justify-center h-full gap-1 text-[10px] font-medium transition-colors",
                  isActive(href) ? "text-primary" : "text-muted-foreground"
                )}>
                  <Icon className="h-5 w-5" />
                  {label === "Polls" ? "Polls" : label === "Public Participation" ? "Participate" : label}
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
