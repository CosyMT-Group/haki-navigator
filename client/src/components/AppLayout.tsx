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
import { useState, useRef, useEffect } from "react";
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
  Grid3X3,
  MapPin,
  ShieldCheck,
  Phone,
  Shield,
  Heart,
  Scale,
  Flame,
} from "lucide-react";
import { cn } from "@/lib/utils";
import EmergencyModal from "./EmergencyModal";

// ─── Navigation Configuration (single source of truth) ───────────────────────
export const NAV_CONFIG = [
  { href: "/", label: "Home", icon: Home, mobilePriority: 1, matchExact: true, showInHeader: false },
  { href: "/navigate", label: "Navigate", icon: Compass, mobilePriority: 1, showInHeader: true },
  { href: "/my-journeys", label: "My Journeys", icon: BookOpen, mobilePriority: 2, showInHeader: true },
  { href: "/knowledge", label: "Knowledge", icon: MapPin, mobilePriority: 3, showInHeader: true },
  { href: "/opportunities", label: "Opportunities", icon: Briefcase, mobilePriority: 4, showInHeader: true },
  { href: "/household", label: "Household", icon: Users, mobilePriority: 5, showInHeader: false },
] as const;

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

// ─── Browse Menu (database-backed) ───────────────────────────────────────────
interface BrowseMenuProps {
  onClose?: () => void;
  isMobile?: boolean;
}

function BrowseMenu({ onClose, isMobile = false }: BrowseMenuProps) {
  const [, navigate] = useLocation();
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  const { data: allCategories = [], isLoading } = trpc.taxonomy.list.useQuery({
    jurisdiction: "KE",
    includeChildren: true,
  });

  const topLevel = allCategories.filter((c: any) => !c.parentSlug);
  const getChildren = (slug: string) => allCategories.filter((c: any) => c.parentSlug === slug);

  const handleCategoryClick = (slug: string) => {
    if (getChildren(slug).length > 0) {
      setExpandedSlug(expandedSlug === slug ? null : slug);
    } else {
      navigate(`/knowledge?category=${slug}`);
      onClose?.();
    }
  };

  const handleSubcategoryClick = (slug: string) => {
    navigate(`/knowledge?category=${slug}`);
    onClose?.();
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="flex flex-col">
        <div className="px-4 py-2 border-b">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Browse Categories</p>
        </div>
        <div className="p-3 space-y-0.5">
          <button
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/10 transition-colors flex items-center gap-2 min-h-[44px]"
            onClick={() => { navigate("/knowledge"); onClose?.(); }}
          >
            <Grid3X3 className="h-4 w-4 flex-shrink-0" />
            View all categories
          </button>
          {topLevel.map((cat: any) => {
            const children = getChildren(cat.slug);
            const isExpanded = expandedSlug === cat.slug;
            return (
              <div key={cat.slug}>
                <button
                  className={cn(
                    "w-full text-left px-3 py-3 rounded-lg text-sm font-medium transition-colors flex items-center justify-between gap-2 min-h-[44px]",
                    isExpanded ? "bg-primary/10 text-primary" : "hover:bg-muted text-foreground"
                  )}
                  onClick={() => handleCategoryClick(cat.slug)}
                  aria-expanded={children.length > 0 ? isExpanded : undefined}
                >
                  <span className="truncate">{cat.label}</span>
                  {children.length > 0 && (
                    <ChevronDown className={cn("h-4 w-4 flex-shrink-0 transition-transform", isExpanded && "rotate-180")} />
                  )}
                </button>
                {isExpanded && children.length > 0 && (
                  <div className="ml-4 mt-1 space-y-0.5 border-l-2 border-primary/20 pl-3">
                    {children.map((sub: any) => (
                      <button
                        key={sub.slug}
                        className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors min-h-[44px] flex items-center"
                        onClick={() => handleSubcategoryClick(sub.slug)}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Desktop popover
  return (
    <div className="w-[520px] max-h-[480px] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h3 className="text-sm font-semibold">Browse Categories</h3>
        <button className="text-xs text-primary hover:underline" onClick={() => { navigate("/knowledge"); onClose?.(); }}>
          View all →
        </button>
      </div>
      <div className="flex flex-1 overflow-hidden">
        <div className="w-48 border-r overflow-y-auto py-2">
          {topLevel.map((cat: any) => (
            <button
              key={cat.slug}
              className={cn(
                "w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center justify-between gap-2",
                expandedSlug === cat.slug ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-foreground"
              )}
              onMouseEnter={() => setExpandedSlug(cat.slug)}
              onClick={() => handleCategoryClick(cat.slug)}
              aria-expanded={expandedSlug === cat.slug}
            >
              <span className="truncate">{cat.label}</span>
              {getChildren(cat.slug).length > 0 && <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto py-2 px-2">
          {expandedSlug ? (
            <>
              <p className="px-2 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                {topLevel.find((c: any) => c.slug === expandedSlug)?.label}
              </p>
              {getChildren(expandedSlug).length > 0 ? (
                getChildren(expandedSlug).map((sub: any) => (
                  <button
                    key={sub.slug}
                    className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-muted transition-colors"
                    onClick={() => handleSubcategoryClick(sub.slug)}
                  >
                    <span className="font-medium text-foreground">{sub.label}</span>
                    {sub.description && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{sub.description}</p>
                    )}
                  </button>
                ))
              ) : (
                <button
                  className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-muted transition-colors"
                  onClick={() => handleCategoryClick(expandedSlug)}
                >
                  <span className="font-medium text-foreground">
                    {topLevel.find((c: any) => c.slug === expandedSlug)?.label}
                  </span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
              Hover a category to see subcategories
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Global Search Trigger ────────────────────────────────────────────────────
function GlobalSearchTrigger() {
  const [, navigate] = useLocation();
  return (
    <button
      className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/60 bg-muted/50 hover:bg-muted text-sm text-muted-foreground transition-colors w-36 lg:w-52 flex-shrink-0"
      onClick={() => navigate("/search")}
      aria-label="Open search"
    >
      <Search className="h-3.5 w-3.5 flex-shrink-0" />
      <span className="truncate hidden sm:inline">Search anything…</span>
    </button>
  );
}

// ─── Main AppLayout ───────────────────────────────────────────────────────────
interface AppLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export default function AppLayout({ children, className }: AppLayoutProps) {
  const [location] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const browseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!browseOpen) return;
    const handler = (e: MouseEvent) => {
      if (browseRef.current && !browseRef.current.contains(e.target as Node)) setBrowseOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [browseOpen]);

  useEffect(() => {
    if (!browseOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setBrowseOpen(false); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [browseOpen]);

  const initials = user?.name
    ? user.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2)
    : "HN";

  const isActive = (href: string, matchExact = false) => {
    if (matchExact) return location === href;
    return location === href || (href !== "/" && location.startsWith(href));
  };

  const headerNavLinks = NAV_CONFIG.filter((n) => n.showInHeader);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Skip to content (accessibility) ── */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-lg focus:text-sm focus:font-medium focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* ── Header ── */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/95 backdrop-blur-sm">
        <div className="container flex h-14 items-center gap-2 sm:gap-3">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0 mr-1">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Compass className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold text-sm hidden sm:inline font-display">Haki Navigator</span>
          </Link>

          {/* Browse — desktop popover */}
          <div className="relative hidden md:block" ref={browseRef}>
            <Button
              variant="ghost"
              size="sm"
              className={cn("gap-1.5 text-sm font-medium", browseOpen && "bg-muted")}
              onClick={() => setBrowseOpen((v) => !v)}
              aria-expanded={browseOpen}
              aria-haspopup="true"
              aria-label="Browse categories"
            >
              <Menu className="h-4 w-4" />
              <span>Browse</span>
            </Button>
            {browseOpen && (
              <div className="absolute top-full left-0 mt-1 z-50 rounded-xl border border-border bg-background shadow-lg overflow-hidden">
                <BrowseMenu onClose={() => setBrowseOpen(false)} />
              </div>
            )}
          </div>

          {/* Primary nav — desktop */}
          <nav className="hidden md:flex items-center gap-0.5 flex-1 min-w-0" aria-label="Primary navigation">
            {headerNavLinks.map(({ href, label }) => (
              <Link key={href} href={href}>
                <span className={cn(
                  "px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
                  isActive(href) ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}>
                  {label}
                </span>
              </Link>
            ))}
          </nav>

          <div className="flex-1 md:hidden" />

          {/* Global Search */}
          <GlobalSearchTrigger />

          {/* Emergency button — desktop header */}
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1.5 hidden sm:flex flex-shrink-0"
            onClick={() => setEmergencyOpen(true)}
            aria-label="Emergency contacts"
          >
            <AlertTriangle className="h-4 w-4" />
            <span className="hidden lg:inline text-xs font-semibold">Emergency</span>
          </Button>

          {/* Account */}
          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" aria-label="Account menu">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="text-xs bg-primary text-primary-foreground">{initials}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-medium truncate">{user?.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profile"><User className="h-4 w-4 mr-2" />Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/household"><Users className="h-4 w-4 mr-2" />Household</Link>
                </DropdownMenuItem>
                {(user as any)?.role === "admin" && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/admin"><ShieldCheck className="h-4 w-4 mr-2" />Admin</Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => logout()}>
                  <LogOut className="h-4 w-4 mr-2" />Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              size="sm"
              className="bg-primary text-primary-foreground hover:bg-primary/90 flex-shrink-0"
              onClick={() => (window.location.href = getLoginUrl())}
            >
              Sign in<ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          )}

          {/* Mobile hamburger */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden h-8 w-8 flex-shrink-0"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="h-4 w-4" />
          </Button>
        </div>
      </header>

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
              {NAV_CONFIG.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors min-h-[44px]",
                      isActive(href) ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                    )}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    {label}
                  </div>
                </Link>
              ))}
            </nav>

            <div className="border-t mx-3 my-1" />

            {/* Browse categories */}
            <BrowseMenu onClose={() => setMobileMenuOpen(false)} isMobile />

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
      <main id="main-content" className={cn("flex-1 pb-16 md:pb-0", className)}>
        {children}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-border/60 bg-muted/30 py-8 mt-auto hidden md:block">
        <div className="container">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Compass className="h-3.5 w-3.5" />
              </div>
              <div>
                <p className="text-sm font-semibold font-display">Haki Navigator</p>
                <p className="text-xs text-muted-foreground">Kenya's life-navigation platform</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <Link href="/navigate" className="hover:text-foreground transition-colors">Navigate</Link>
              <Link href="/opportunities" className="hover:text-foreground transition-colors">Opportunities</Link>
              <Link href="/my-journeys" className="hover:text-foreground transition-colors">My Journeys</Link>
              <Link href="/knowledge" className="hover:text-foreground transition-colors">Knowledge</Link>
              <span
                className="text-destructive font-medium cursor-pointer hover:text-destructive/80 transition-colors"
                onClick={() => setEmergencyOpen(true)}
              >
                Emergency: 999 / 112
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Guidance is informational only. Always verify with official sources.</p>
          </div>
        </div>
      </footer>

      {/* ── Persistent Mobile Bottom Nav ── */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-sm border-t border-border/60"
        aria-label="Mobile bottom navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {[
            { href: "/", label: "Home", icon: Home },
            { href: "/navigate", label: "Navigate", icon: Compass },
            { href: "/my-journeys", label: "Journeys", icon: BookOpen },
            { href: "/opportunities", label: "Grants", icon: Briefcase },
          ].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}>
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

      {/* ── Emergency Modal (global) ── */}
      <EmergencyModal open={emergencyOpen} onClose={() => setEmergencyOpen(false)} />
    </div>
  );
}
