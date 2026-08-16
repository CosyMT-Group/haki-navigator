/**
 * TaxonomyNav.tsx
 * Data-driven hierarchical navigation drawer.
 * All categories, icons, and colours come from the taxonomy_categories DB table.
 * No hardcoded domain arrays — adding a new category requires only a DB row.
 *
 * Features:
 *  - Multi-level expandable accordion sections
 *  - Fast search within the menu
 *  - Pinned categories (per user)
 *  - Recently accessed categories (per user)
 *  - Smooth expand/collapse with mobile-first touch targets
 *  - Categories ordered by sortOrder, not alphabetically
 */
import { useState, useMemo, useCallback, useEffect, ReactNode } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import {
  Search,
  ChevronRight,
  Pin,
  PinOff,
  Clock,
  Star,
  X,
  Compass,
  // Lucide dynamic icons — we map string names to components
  IdCard,
  Scale,
  Heart,
  Siren,
  Briefcase,
  Banknote,
  GraduationCap,
  HardHat,
  Home,
  Car,
  Sprout,
  Users,
  Gift,
  MapPin,
  Building2,
  BookOpen,
  RefreshCw,
  Book,
  Baby,
  FileText,
  HeartHandshake,
  FileX,
  ShieldCheck,
  Globe,
  FileCheck,
  CheckSquare,
  AlertTriangle,
  Gavel,
  Coins,
  ShoppingBag,
  Map,
  ShieldAlert,
  Flag,
  Hospital,
  Truck,
  ClipboardCheck,
  Brain,
  Accessibility,
  Syringe,
  Droplets,
  Pill,
  Flame,
  Waves,
  Skull,
  Wrench,
  AlertOctagon,
  Phone,
  HeartPulse,
  Landmark,
  User,
  Receipt,
  Award,
  Package,
  ShoppingCart,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Hash,
  Percent,
  Wallet,
  School,
  BadgeCheck,
  TrendingUp,
  FileSignature,
  AlertCircle,
  Plane,
  Stamp,
  Leaf,
  Beef,
  Fish,
  Trees,
  Cloud,
  Church,
  Trophy,
  Star as StarIcon,
  ListChecks,
  HelpCircle,
  MessageCircle,
  Zap,
  Bus,
  UserCheck,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buildBrowseHierarchy, type BrowseCategory } from "@shared/browseHierarchy";

// ─── Icon registry ────────────────────────────────────────────────────────
// Maps the string icon names stored in the DB to Lucide components.
// To add a new icon: import it above and add the mapping here.
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  "id-card": IdCard,
  "scale": Scale,
  "heart": Heart,
  "siren": Siren,
  "briefcase": Briefcase,
  "banknote": Banknote,
  "graduation-cap": GraduationCap,
  "hard-hat": HardHat,
  "home": Home,
  "car": Car,
  "sprout": Sprout,
  "users": Users,
  "gift": Gift,
  "map-pin": MapPin,
  "building-2": Building2,
  "book-open": BookOpen,
  "compass": Compass,
  "refresh-cw": RefreshCw,
  "book": Book,
  "baby": Baby,
  "file-text": FileText,
  "heart-handshake": HeartHandshake,
  "file-x": FileX,
  "shield-check": ShieldCheck,
  "globe": Globe,
  "file-check": FileCheck,
  "check-square": CheckSquare,
  "alert-triangle": AlertTriangle,
  "gavel": Gavel,
  "coins": Coins,
  "shopping-bag": ShoppingBag,
  "map": Map,
  "shield-alert": ShieldAlert,
  "flag": Flag,
  "hospital": Hospital,
  "truck": Truck,
  "clipboard-check": ClipboardCheck,
  "brain": Brain,
  "accessibility": Accessibility,
  "syringe": Syringe,
  "droplets": Droplets,
  "pill": Pill,
  "flame": Flame,
  "waves": Waves,
  "skull": Skull,
  "wrench": Wrench,
  "alert-octagon": AlertOctagon,
  "phone": Phone,
  "heart-pulse": HeartPulse,
  "landmark": Landmark,
  "user": User,
  "receipt": Receipt,
  "award": Award,
  "package": Package,
  "shopping-cart": ShoppingCart,
  "lightbulb": Lightbulb,
  "check-circle-2": CheckCircle2,
  "x-circle": XCircle,
  "hash": Hash,
  "percent": Percent,
  "wallet": Wallet,
  "school": School,
  "badge-check": BadgeCheck,
  "trending-up": TrendingUp,
  "file-signature": FileSignature,
  "alert-circle": AlertCircle,
  "plane": Plane,
  "stamp": Stamp,
  "leaf": Leaf,
  "beef": Beef,
  "fish": Fish,
  "trees": Trees,
  "cloud": Cloud,
  "church": Church,
  "trophy": Trophy,
  "star": StarIcon,
  "list-checks": ListChecks,
  "help-circle": HelpCircle,
  "message-circle": MessageCircle,
  "zap": Zap,
  "bus": Bus,
  "user-check": UserCheck,
  "shield": Shield,
  "search": Search,
  "building": Building2,
  "car-crash": Car,
  "user-search": User,
  "hand-coins": Coins,
  "handcuffs": ShieldAlert,
  "arrow-up-circle": ChevronRight,
};

// ─── Colour token → Tailwind classes ──────────────────────────────────────────
// Maps the colorToken stored in the DB to Tailwind utility classes.
// To add a new colour: add the mapping here — no code changes elsewhere.
const COLOR_MAP: Record<string, { bg: string; text: string; border: string; hover: string }> = {
  blue:    { bg: "bg-blue-50",    text: "text-blue-700",    border: "border-blue-200",    hover: "hover:bg-blue-100" },
  purple:  { bg: "bg-purple-50",  text: "text-purple-700",  border: "border-purple-200",  hover: "hover:bg-purple-100" },
  rose:    { bg: "bg-rose-50",    text: "text-rose-700",    border: "border-rose-200",    hover: "hover:bg-rose-100" },
  red:     { bg: "bg-red-50",     text: "text-red-700",     border: "border-red-200",     hover: "hover:bg-red-100" },
  indigo:  { bg: "bg-indigo-50",  text: "text-indigo-700",  border: "border-indigo-200",  hover: "hover:bg-indigo-100" },
  emerald: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", hover: "hover:bg-emerald-100" },
  amber:   { bg: "bg-amber-50",   text: "text-amber-700",   border: "border-amber-200",   hover: "hover:bg-amber-100" },
  teal:    { bg: "bg-teal-50",    text: "text-teal-700",    border: "border-teal-200",    hover: "hover:bg-teal-100" },
  orange:  { bg: "bg-orange-50",  text: "text-orange-700",  border: "border-orange-200",  hover: "hover:bg-orange-100" },
  cyan:    { bg: "bg-cyan-50",    text: "text-cyan-700",    border: "border-cyan-200",    hover: "hover:bg-cyan-100" },
  green:   { bg: "bg-green-50",   text: "text-green-700",   border: "border-green-200",   hover: "hover:bg-green-100" },
  pink:    { bg: "bg-pink-50",    text: "text-pink-700",    border: "border-pink-200",    hover: "hover:bg-pink-100" },
  violet:  { bg: "bg-violet-50",  text: "text-violet-700",  border: "border-violet-200",  hover: "hover:bg-violet-100" },
  sky:     { bg: "bg-sky-50",     text: "text-sky-700",     border: "border-sky-200",     hover: "hover:bg-sky-100" },
  lime:    { bg: "bg-lime-50",    text: "text-lime-700",    border: "border-lime-200",    hover: "hover:bg-lime-100" },
  slate:   { bg: "bg-slate-50",   text: "text-slate-700",   border: "border-slate-200",   hover: "hover:bg-slate-100" },
};

function getColor(token: string) {
  return COLOR_MAP[token] ?? COLOR_MAP["blue"];
}

function getIcon(name: string): React.ComponentType<{ className?: string }> {
  return ICON_MAP[name] ?? Compass;
}

// ─── Types ────────────────────────────────────────────────────────
type Category = BrowseCategory;

interface TaxonomyNavProps {
  onClose?: () => void;
  variant?: "full" | "inline";
}

// ─── Category Item ────────────────────────────────────────────────────────
function CategoryItem({
  category,
  children,
  depth = 0,
  onSelect,
  onPin,
  onUnpin,
  isPinned,
  isAuthenticated,
}: {
  category: Category;
  children?: Category[];
  depth?: number;
  onSelect: (cat: Category) => void;
  onPin: (slug: string) => void;
  onUnpin: (slug: string) => void;
  isPinned: boolean;
  isAuthenticated: boolean;
}) {
  const [location] = useLocation();
  const [expanded, setExpanded] = useState(false);
  const hasChildren = children && children.length > 0;
  const colors = getColor(category.colorToken);
  const Icon = getIcon(category.icon);
  const categoryPath = `/browse/${encodeURIComponent(category.slug)}`;
  const isActive = location === categoryPath || location.startsWith(`${categoryPath}/`);
  const activateCategory = () => {
    if (hasChildren) {
      setExpanded((current) => !current);
    } else {
      onSelect(category);
    }
  };

  return (
    <div className={cn("w-full", depth > 0 && "pl-3 border-l border-border/40 ml-3")}>
      <div
        className={cn(
          "group flex items-center gap-2.5 w-full rounded-lg px-3 py-2.5 text-sm transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
          isActive
            ? "bg-primary/10 text-primary ring-1 ring-inset ring-primary/20"
            : "hover:bg-muted/70 hover:text-foreground hover:shadow-sm",
          depth === 0 ? "font-semibold" : "font-medium text-muted-foreground"
        )}
        role="button"
        tabIndex={0}
        aria-expanded={hasChildren ? expanded : undefined}
        aria-current={isActive ? "page" : undefined}
        aria-label={hasChildren ? `${expanded ? "Collapse" : "Expand"} ${category.label}` : `Open ${category.label}`}
        onClick={activateCategory}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            activateCategory();
          }
        }}
      >
        {/* Icon */}
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors duration-200",
            isActive ? "bg-primary text-primary-foreground" : depth === 0 ? `${colors.bg} ${colors.text}` : "bg-muted"
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>

        {/* Label */}
        <span className="flex-1 leading-tight">{category.label}</span>

        {/* Pin button (authenticated only) */}
        {isAuthenticated && (
          <button
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted"
            onClick={(e) => {
              e.stopPropagation();
              isPinned ? onUnpin(category.slug) : onPin(category.slug);
            }}
            title={isPinned ? "Unpin" : "Pin to top"}
          >
            {isPinned ? (
              <PinOff className="h-3 w-3 text-muted-foreground" />
            ) : (
              <Pin className="h-3 w-3 text-muted-foreground" />
            )}
          </button>
        )}

        {/* Expand chevron */}
        {hasChildren && (
          <ChevronRight
            className={cn(
              "h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 shrink-0",
              expanded && "rotate-90"
            )}
          />
        )}
      </div>

      {/* Children */}
      {hasChildren && (
        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
            expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
          )}
          aria-hidden={!expanded}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="mt-0.5 space-y-0.5">
              {children!.map((child) => (
            <CategoryItem
              key={child.slug}
              category={child}
              depth={depth + 1}
              onSelect={onSelect}
              onPin={onPin}
              onUnpin={onUnpin}
              isPinned={isPinned}
              isAuthenticated={isAuthenticated}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main TaxonomyNav ───────────────────────────────────────────────────────
export default function TaxonomyNav({ onClose, variant = "full" }: TaxonomyNavProps) {
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Debounce search with useEffect
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Simplified handler
  const handleSearchChange = useCallback((val: string) => {
    setSearchQuery(val);
  }, []);

  // ── Data fetching ────────────────────────────────────────────────────────
  const { data: hierarchyData, isLoading, isError: categoriesError } = trpc.taxonomy.hierarchy.useQuery(
    { jurisdiction: "KE" },
    { staleTime: 5 * 60 * 1000 }
  );
  const allCategories = hierarchyData?.categories ?? [];

  const { data: searchResults = [], isLoading: searchLoading } = trpc.taxonomy.search.useQuery(
    { query: debouncedQuery, jurisdiction: "KE" },
    { enabled: debouncedQuery.length >= 2, staleTime: 30_000 }
  );

  const { data: recents = [], isError: recentsError } = trpc.taxonomy.getRecents.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  const { data: userPins = [], isError: pinsError } = trpc.taxonomy.getPins.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 60_000,
  });

  // Log errors if any queries fail
  useEffect(() => {
    if (categoriesError) console.error("Failed to load categories");
    if (recentsError) console.error("Failed to load recents");
    if (pinsError) console.error("Failed to load pins");
  }, [categoriesError, recentsError, pinsError]);

  // ── Mutations ──────────────────────────────────────────────────────────
  const utils = trpc.useUtils();
  const recordAccess = trpc.taxonomy.recordAccess.useMutation();
  const pinMutation = trpc.taxonomy.pin.useMutation({
    onSuccess: () => utils.taxonomy.getPins.invalidate(),
    onError: () => toast.error("Failed to pin category"),
  });
  const unpinMutation = trpc.taxonomy.unpin.useMutation({
    onSuccess: () => utils.taxonomy.getPins.invalidate(),
    onError: () => toast.error("Failed to unpin category"),
  });

  // ── Build tree ──────────────────────────────────────────────────────────
  const { roots: topLevel, childrenByParent: childrenMap } = useMemo(
    () => buildBrowseHierarchy(allCategories as Category[]),
    [allCategories]
  );

  const pinnedSlugs = useMemo(
    () => new Set((userPins as Category[]).map((p) => p.slug)),
    [userPins]
  );

  // ── Handlers (memoized with stable dependencies) ───────────────────────────
  const handleSelect = useCallback(
    (cat: Category) => {
      if (isAuthenticated) {
        recordAccess.mutate({ categorySlug: cat.slug });
      }
      navigate(`/browse/${encodeURIComponent(cat.slug)}`);
      onClose?.();
    },
    [isAuthenticated, navigate, onClose, recordAccess]
  );

  const handlePin = useCallback(
    (slug: string) => {
      pinMutation.mutate({ categorySlug: slug });
      toast.success("Category pinned");
    },
    [pinMutation]
  );

  const handleUnpin = useCallback(
    (slug: string) => {
      unpinMutation.mutate({ categorySlug: slug });
      toast.success("Category unpinned");
    },
    [unpinMutation]
  );

  // ── Pinned categories from global isPinned flag (system defaults) ────────
  const systemPinned = useMemo(
    () => topLevel.filter((c) => c.isPinned),
    [topLevel]
  );

  const isSearching = debouncedQuery.length >= 2;

  // ── Render content (memoized to prevent unnecessary re-renders) ────────────
  const renderContent = useCallback((): ReactNode => (
    <div className="px-3 py-2 space-y-4">

      {/* ── Search Results ── */}
      {isSearching && (
        <section>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-1 mb-1.5">
            Search Results
          </p>
          {searchLoading && (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full rounded-lg" />
              ))}
            </div>
          )}
          {!searchLoading && searchResults.length === 0 ? (
            <p className="text-xs text-muted-foreground px-3 py-2">
              No results for "{debouncedQuery}"
            </p>
          ) : (
            !searchLoading && (
              <div className="space-y-0.5">
                {(searchResults as Category[]).map((cat) => {
                  const Icon = getIcon(cat.icon);
                  const colors = getColor(cat.colorToken);
                  return (
                    <button
                      key={cat.slug}
                      onClick={() => handleSelect(cat)}
                      className="flex items-center gap-2.5 w-full rounded-lg px-3 py-2 text-sm hover:bg-muted/60 transition-colors text-left"
                    >
                      <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md", colors.bg, colors.text)}>
                        <Icon className="h-3 w-3" />
                      </span>
                      <span className="flex-1 leading-tight font-medium">{cat.label}</span>
                      {cat.parentSlug && (
                        <Badge variant="outline" className="text-[9px] shrink-0">
                          {cat.parentSlug.replace(/-/g, " ")}
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            )
          )}
        </section>
      )}

      {!isSearching && (
        <>
          {hierarchyData?.source === "fallback" && (
            <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Browse is temporarily using limited built-in navigation data while the managed hierarchy is unavailable.
            </p>
          )}

          {/* ── User Pins ── */}
          {isAuthenticated && (userPins as Category[]).length > 0 && (
            <section>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-1 mb-1.5 flex items-center gap-1">
                <Pin className="h-2.5 w-2.5" /> Pinned
              </p>
              <div className="space-y-0.5">
                {(userPins as Category[]).map((cat) => {
                  const Icon = getIcon(cat.icon);
                  const colors = getColor(cat.colorToken);
                  return (
                    <button
                      key={cat.slug}
                      onClick={() => handleSelect(cat)}
                      className="flex items-center gap-2.5 w-full rounded-lg px-3 py-2 text-sm hover:bg-muted/60 transition-colors text-left"
                    >
                      <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md", colors.bg, colors.text)}>
                        <Icon className="h-3 w-3" />
                      </span>
                      <span className="flex-1 font-medium">{cat.label}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleUnpin(cat.slug); }}
                        className="p-1 rounded hover:bg-muted"
                      >
                        <PinOff className="h-3 w-3 text-muted-foreground" />
                      </button>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── Recently Accessed ── */}
          {isAuthenticated && (recents as Category[]).length > 0 && (
            <section>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-1 mb-1.5 flex items-center gap-1">
                <Clock className="h-2.5 w-2.5" /> Recently Used
              </p>
              <div className="flex flex-wrap gap-1.5 px-1">
                {(recents as Category[]).map((cat) => {
                  const colors = getColor(cat.colorToken);
                  return (
                    <button
                      key={cat.slug}
                      onClick={() => handleSelect(cat)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium border transition-colors",
                        colors.bg, colors.text, colors.border, colors.hover
                      )}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── System-Pinned (Frequently Used) ── */}
          {systemPinned.length > 0 && (
            <section>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-1 mb-1.5 flex items-center gap-1">
                <Star className="h-2.5 w-2.5" /> Frequently Used
              </p>
              <div className="space-y-0.5">
                {systemPinned.map((cat) => (
                  <CategoryItem
                    key={cat.slug}
                    category={cat as Category}
                    children={(childrenMap[cat.slug] ?? []) as Category[]}
                    onSelect={handleSelect}
                    onPin={handlePin}
                    onUnpin={handleUnpin}
                    isPinned={pinnedSlugs.has(cat.slug)}
                    isAuthenticated={isAuthenticated}
                  />
                ))}
              </div>
            </section>
          )}

          {/* ── All Categories ── */}
          <section>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-1 mb-1.5">
              All Categories
            </p>
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="space-y-0.5">
                {topLevel.map((cat) => (
                  <CategoryItem
                    key={cat.slug}
                    category={cat as Category}
                    children={(childrenMap[cat.slug] ?? []) as Category[]}
                    onSelect={handleSelect}
                    onPin={handlePin}
                    onUnpin={handleUnpin}
                    isPinned={pinnedSlugs.has(cat.slug)}
                    isAuthenticated={isAuthenticated}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  ), [isSearching, searchLoading, searchResults, debouncedQuery, handleSelect, isAuthenticated, userPins, handleUnpin, recents, systemPinned, childrenMap, handlePin, pinnedSlugs, topLevel, isLoading]);

  // ── Inline variant (for mobile menu) ────────────────────────────────────
  if (variant === "inline") {
    return (
      <div className="flex flex-col w-full">
        <div className="px-4 py-2 border-b">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Browse Categories</p>
        </div>
        <ScrollArea className="flex-1 w-full">
          {renderContent()}
        </ScrollArea>
      </div>
    );
  }

  // ── Full variant (for drawer) ──────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border/60">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Compass className="h-3.5 w-3.5" />
          </div>
          <div>
            <p className="text-sm font-semibold font-display">Haki Navigator</p>
            <p className="text-[10px] text-muted-foreground">What do you need help with today?</p>
          </div>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* ── Search ── */}
      <div className="sticky top-0 z-20 px-3 py-2.5 border-b border-border/40 bg-background/95 backdrop-blur-sm">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search services, rights, documents..."
            className="pl-8 h-8 text-sm bg-muted/40 border-0 focus-visible:ring-1"
          />
          {searchQuery && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2"
              onClick={() => { setSearchQuery(""); setDebouncedQuery(""); }}
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        {renderContent()}
      </ScrollArea>

      {/* ── Footer ── */}
      <div className="px-4 py-3 border-t border-border/40 bg-muted/20">
        <p className="text-[10px] text-muted-foreground text-center">
          Guidance is informational only. Always verify with official sources.
        </p>
      </div>
    </div>
  );
}
