import React, { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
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

export default function Opportunities() {
  const [, navigate] = useLocation();
  const [typeFilter, setTypeFilter] = useState<OpportunityType | "all">("all");
  const [countyFilter, setCountyFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const opportunitiesQuery = trpc.opportunity.list.useQuery({
    type: typeFilter === "all" ? undefined : typeFilter,
    limit: 50,
  });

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
    <AppLayout>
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
              onChange={(e) => setCountyFilter(e.target.value)}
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
                onClick={() => setTypeFilter(f.value as any)}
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
        ) : items.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            <div className="flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <Gift className="h-7 w-7 text-muted-foreground" />
              </div>
            </div>
            <p className="font-semibold text-foreground">No opportunities found</p>
            <p className="text-sm text-muted-foreground">
              {search ? "Try a different search term." : "Check back soon — we're adding new opportunities regularly."}
            </p>
          </div>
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
    </AppLayout>
  );
}
