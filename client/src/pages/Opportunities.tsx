import React, { useState, useMemo } from "react";
import { useLocation, useSearch } from "wouter";
import { keepPreviousData } from "@tanstack/react-query";
import { trpc } from "@/lib/trpc";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import {
  Gift,
  GraduationCap,
  Briefcase,
  Banknote,
  Award,
  Search,
  Clock,
  ExternalLink,
  ArrowRight,
  Filter,
  Share2,
  Bookmark,
  BookmarkCheck,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";

type OpportunityType = "grant" | "scholarship" | "tender" | "loan" | "fellowship" | "award";

const TYPE_CONFIG: Record<OpportunityType, { label: string; icon: React.ComponentType<{ className?: string }>; className: string }> = {
  grant: { label: "Grant", icon: Gift, className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  scholarship: { label: "Scholarship", icon: GraduationCap, className: "bg-blue-50 text-blue-700 border-blue-200" },
  tender: { label: "Tender", icon: Briefcase, className: "bg-purple-50 text-purple-700 border-purple-200" },
  loan: { label: "Loan", icon: Banknote, className: "bg-amber-50 text-amber-700 border-amber-200" },
  fellowship: { label: "Fellowship", icon: Award, className: "bg-pink-50 text-pink-700 border-pink-200" },
  award: { label: "Award", icon: Award, className: "bg-orange-50 text-orange-700 border-orange-200" },
};

const FILTER_TYPES: Array<{ value: OpportunityType | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "grant", label: "Grants" },
  { value: "scholarship", label: "Scholarships" },
  { value: "tender", label: "Tenders" },
  { value: "loan", label: "Loans" },
  { value: "fellowship", label: "Fellowships" },
];

function readParam(qs: string, key: string): string {
  return new URLSearchParams(qs).get(key) ?? "";
}

export default function Opportunities() {
  const [, navigate] = useLocation();
  const initialSearch = useSearch();
  const { toggleSaveItem, isItemSaved } = useUserPlatform();
  const [typeFilter, setTypeFilter] = useState<OpportunityType | "all">(
    () => (readParam(initialSearch, "type") as OpportunityType) || "all"
  );
  const [countyFilter, setCountyFilter] = useState<string>(() => readParam(initialSearch, "county") || "all");
  const [search, setSearch] = useState("");

  // Type/county were previously in-memory only -- refreshing, sharing a
  // link, or using back/forward always reset to "All". These two now
  // round-trip through the URL (replace, not push -- refinements of one
  // view, not separate pages to step back through). The free-text search
  // deliberately stays URL-free: it updates on every keystroke, and syncing
  // that to the URL would trigger a full route-content re-render (and its
  // fade transition) on every character typed.
  function syncFiltersToUrl(next: { type?: OpportunityType | "all"; county?: string }) {
    const params = new URLSearchParams();
    const type = next.type ?? typeFilter;
    const county = next.county ?? countyFilter;
    if (type !== "all") params.set("type", type);
    if (county !== "all") params.set("county", county);
    const qs = params.toString();
    navigate(`/opportunities${qs ? `?${qs}` : ""}`, { replace: true });
  }

  const opportunitiesQuery = trpc.opportunity.list.useQuery({
    type: typeFilter === "all" ? undefined : typeFilter,
    limit: 50,
  }, { placeholderData: keepPreviousData });

  const rawItems = opportunitiesQuery.data?.items ?? [];
  const dynamicCounties = useMemo(() => {
    const set = new Set<string>();
    rawItems.forEach((item: any) => {
      const c = item.county ?? item.location;
      if (c && typeof c === "string") set.add(c.trim());
    });
    return Array.from(set).sort();
  }, [rawItems]);

  const items = rawItems.filter((item: any) => {
    if (countyFilter !== "all") {
      const itemCounty = (item.county ?? item.location ?? "").toLowerCase();
      if (!itemCounty.includes(countyFilter.toLowerCase())) return false;
    }
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      item.title?.toLowerCase().includes(q) ||
      item.description?.toLowerCase().includes(q) ||
      item.provider?.toLowerCase().includes(q)
    );
  });

  return (
      <div className="container py-8 max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-2xl font-semibold text-foreground">Opportunities</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Grants, scholarships, tenders, loans, and fellowships available in Kenya.
          </p>
        </div>

        {/* Search + filter */}
        <div className="flex flex-col gap-3 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search opportunities…"
                className="pl-9"
              />
            </div>
            <select
              value={countyFilter}
              onChange={(e) => {
                setCountyFilter(e.target.value);
                syncFiltersToUrl({ county: e.target.value });
              }}
              className="h-10 px-3 rounded-md border border-input bg-background text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="Filter by county"
            >
              <option value="all">All Counties</option>
              {dynamicCounties.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {FILTER_TYPES.map((f) => (
              <button
                key={f.value}
                onClick={() => {
                  setTypeFilter(f.value as OpportunityType | "all");
                  syncFiltersToUrl({ type: f.value as OpportunityType | "all" });
                }}
                aria-pressed={typeFilter === f.value}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-smooth border",
                  typeFilter === f.value
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-primary/30"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        {opportunitiesQuery.isLoading ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 rounded-2xl skeleton" />
            ))}
          </div>
        ) : opportunitiesQuery.isError ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
            <AlertTriangle className="w-6 h-6 text-destructive" />
            <div>
              <p className="text-sm font-medium text-foreground">Couldn't load opportunities right now.</p>
              <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's nothing here.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => opportunitiesQuery.refetch()} className="gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyStateCard
            icon={Gift}
            title="No opportunities found"
            description={search ? "Try a different search term." : "Check back soon — we're adding new opportunities regularly."}
          />
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {items.map((item: any) => {
              const typeConfig = TYPE_CONFIG[item.type as OpportunityType];
              const { icon: Icon } = typeConfig ?? { icon: Gift, className: "" };
              return (
                <Card
                  key={item.id}
                  className="border-border hover:border-primary/30 hover:shadow-md transition-smooth"
                >
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", typeConfig?.className)}>
                          <Icon className="h-3 w-3" />
                          {typeConfig?.label ?? item.type}
                        </span>
                        {item.isOpenNow && (
                          <Badge variant="outline" className="text-xs text-emerald-700 border-emerald-200 bg-emerald-50">
                            Open
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-foreground text-sm leading-tight">{item.title}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.provider}</p>
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                      {item.description}
                    </p>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                      {item.deadline && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Deadline: {item.deadline}
                        </span>
                      )}
                      {item.amount && (
                        <span className="font-semibold text-foreground">
                          KES {Number(item.amount).toLocaleString()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {item.verificationStatus === "verified" || item.sourceName ? (
                        <ProvenanceChip
                          tier="verified"
                          sourceName={item.sourceName ?? "Official Gazette / Public Portal"}
                          compact
                        />
                      ) : (
                        <span className="text-[10px] text-muted-foreground font-medium">Standard Public Record</span>
                      )}
                      <div className="flex items-center gap-2">
                        {(() => {
                          const saveId = `opportunity-${item.id}`;
                          const saved = isItemSaved(saveId);
                          return (
                            <button
                              onClick={() => {
                                // No standalone opportunity detail route exists yet,
                                // so a saved entry returns to the list rather than a
                                // dead/fabricated link.
                                toggleSaveItem({ id: saveId, title: item.title, url: "/opportunities", type: "opportunity" });
                                toast.success(saved ? "Removed from saved searches." : "Saved — find it anytime in Saved Searches.");
                              }}
                              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-smooth"
                              title={saved ? "Remove from saved" : "Save this opportunity"}
                              aria-pressed={saved}
                            >
                              {saved ? <BookmarkCheck className="h-3 w-3 text-primary" /> : <Bookmark className="h-3 w-3" />}
                              {saved ? "Saved" : "Save"}
                            </button>
                          );
                        })()}
                        <button
                          onClick={() => {
                            const text = `${item.title} — ${item.provider ?? ""}${item.deadline ? ` (Deadline: ${item.deadline})` : ""}${item.applicationUrl ? `\nApply: ${item.applicationUrl}` : ""}\nvia Haki Navigator`;
                            navigator.clipboard.writeText(text);
                            toast.success("Opportunity details copied to clipboard!");
                          }}
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-smooth"
                          title="Copy to share"
                        >
                          <Share2 className="h-3 w-3" />
                          Share
                        </button>
                        {item.applicationUrl && (
                          <a
                            href={item.applicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium transition-smooth"
                          >
                            Apply
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
  );
}
