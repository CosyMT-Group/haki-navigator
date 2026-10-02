import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { Users, ArrowRight, Clock, ChevronRight, Vote, CheckCircle2, List, BarChart3, ClipboardList, MessageCircle, type LucideIcon } from "lucide-react";
import { Badge } from "./ui/badge";
import { CivicCategoryRibbon } from "./CivicCategoryRibbon";

/**
 * Domain-type → display href routing.
 * Each CIPE domain has its own canonical page/route.
 */
function domainHref(domainType: string, slug: string): string {
  switch (domainType) {
    case "poll": return `/polls/${slug}`;
    case "consultation": return `/cipe/${slug}`;
    case "survey": return `/cipe/surveys/${slug}`;
    case "petition": return `/cipe/petitions/${slug}`;
    default: return `/cipe/${slug}`;
  }
}

/**
 * Map domainType string to a user-facing label for category ribbons.
 */
const DOMAIN_LABELS: Record<string, string> = {
  poll: "Polls",
  survey: "Surveys",
  consultation: "Consultations",
  petition: "Petitions",
};

/**
 * Map domain type to a ribbon icon.
 */
const DOMAIN_ICONS: Record<string, LucideIcon> = {
  poll: BarChart3,
  survey: ClipboardList,
  consultation: MessageCircle,
  petition: ClipboardList,
};

/**
 * Determine participation status from the index row status and closing date.
 * The engagement index status field carries the canonical lifecycle status
 * from each domain (active, open, collecting, scheduled, etc.).
 */
function getParticipationStatus(item: { status: string; participationClosesAt: string | Date | null }): "active" | "upcoming" | "inactive" {
  const closedStatuses = ["closed", "inactive", "archived", "complete", "completed", "held", "minutes_published", "responded"];
  if (closedStatuses.includes(item.status.toLowerCase())) return "inactive";
  if (item.status === "scheduled") return "upcoming";
  if (item.participationClosesAt && new Date(item.participationClosesAt).getTime() < Date.now()) return "inactive";
  return "active";
}

export function HomeCipePanel() {
  const [, navigate] = useLocation();
  const [activeCategory, setActiveCategory] = useState("all");

  // Single canonical query: civic_engagement_index via engagementIndex.discover.
  // This replaces the prior dual-query (cipe.listConsultations + polls.listPolls)
  // and eliminates the client-side classifyConsultation() keyword matcher.
  const domainFilter = activeCategory === "all" ? undefined : activeCategory;
  const { data, isLoading, isError } = trpc.engagementIndex.discover.useQuery({
    domainType: domainFilter as any,
    limit: 24,
    sort: "recently_opened",
  });

  // HAKI's Public Participation surface is scoped to Polls, Surveys,
  // Consultations and Petitions -- Hearings/Research stay real in the
  // backend (never deleted) but are not presented to citizens here.
  // Filtered client-side rather than server-side because
  // engagementIndex.discover only accepts a single domainType, and "all"
  // must mean "all four shown domains," not literally every stored domain.
  const SHOWN_DOMAINS = new Set(["poll", "survey", "consultation", "petition"]);
  const items = (data?.items ?? []).filter((item) => SHOWN_DOMAINS.has(item.domainType));

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-emerald-500/20 bg-card p-4 space-y-3 animate-pulse h-full">
        <div className="h-6 w-40 bg-muted rounded"></div>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-muted/60 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-red-500/20 bg-card p-4 space-y-2 h-full">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-red-500" />
          <span className="text-xs font-semibold text-red-600">Unable to load public participation items</span>
        </div>
        <p className="text-[10px] text-muted-foreground">Please try again later.</p>
      </div>
    );
  }

  // Build domain facet counts from the full (unfiltered) set for the ribbon.
  // When a category filter is active, only the filtered items are shown,
  // but we still display accurate "all" counts from whatever we have.
  const domainCounts: Record<string, number> = {};
  for (const item of items) {
    domainCounts[item.domainType] = (domainCounts[item.domainType] || 0) + 1;
  }

  const totalCount = items.length;

  // Build category ribbon items from the six canonical domains.
  const domainTypes = ["poll", "survey", "consultation", "petition"] as const;
  const categoryItems = [
    { id: "all", label: "All", count: totalCount, icon: List },
    ...domainTypes.map((dt) => ({
      id: dt,
      label: DOMAIN_LABELS[dt] || dt,
      count: domainCounts[dt] || 0,
      icon: DOMAIN_ICONS[dt] || List,
    })),
  ];

  const displayItems = items.slice(0, 3);

  return (
    <div className="space-y-2.5 flex flex-col h-full">
      {/* Outer Title Header above panel */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Users className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-black text-xs sm:text-sm uppercase tracking-wider text-foreground truncate">
              PUBLIC PARTICIPATION
            </h2>
            <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 truncate">
              Constitution Arts. 10, 118 &amp; 196 Public Participation Engine
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {totalCount > 0 && (
            <Badge className="bg-red-600 text-white font-black text-xs h-6 min-w-[24px] px-1.5 rounded-full flex items-center justify-center shadow-xs whitespace-nowrap">
              {totalCount}
            </Badge>
          )}
          <Link href="/cipe" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 flex items-center gap-0.5 whitespace-nowrap">
            <span>Explore All</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>

      {/* Main Card Box */}
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/20 p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between flex-1">
        <div>
          <CivicCategoryRibbon items={categoryItems} activeId={activeCategory} onSelect={setActiveCategory} tone="emerald" />
          <div className="divide-y divide-emerald-500/10 mt-2">
            {displayItems.length === 0 ? (
              <div className="p-5 text-center text-xs text-muted-foreground">No items in this category.</div>
            ) : displayItems.map((item) => {
              const itemStatus = getParticipationStatus(item);
              const inactive = itemStatus === "inactive";
              const href = domainHref(item.domainType, item.slug);
              const domainLabel = DOMAIN_LABELS[item.domainType] || item.domainType;
              return (
                <button
                  key={`${item.domainType}-${item.domainEntityId}`}
                  onClick={() => navigate(href)}
                  className="w-full text-left py-3 px-1.5 flex items-center justify-between gap-3 group hover:bg-emerald-500/10 dark:hover:bg-emerald-900/30 rounded-xl transition-all"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className={`h-2 w-2 rounded-full mt-1.5 shrink-0 shadow-xs ${inactive ? "bg-slate-400" : itemStatus === "upcoming" ? "bg-amber-500" : "bg-emerald-500"}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className={`text-xs font-bold line-clamp-1 leading-snug ${inactive ? "text-muted-foreground" : "text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300"}`}>{item.title}</p>
                        {inactive && <Badge variant="outline" className="text-[9px] font-bold border-slate-300 text-slate-500 shrink-0">Inactive</Badge>}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                        <span className="font-medium text-emerald-800 dark:text-emerald-300 truncate">{domainLabel}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5 shrink-0">
                          <Clock className="w-3 h-3 text-emerald-600" />
                          {itemStatus === "upcoming" ? "Opens" : itemStatus === "inactive" ? "Closed" : "Closes"} {item.participationClosesAt ? new Date(item.participationClosesAt).toLocaleDateString("en-GB", { month: "short", day: "numeric" }) : "date pending"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer link to Intelligent Polls */}
      <div className="pt-2.5 mt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs">
        <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Mandatory Public Hearings
        </span>
        <Link href="/polls" className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1">
          <Vote className="w-3.5 h-3.5" />
          <span>Intelligent Polls (~20s)</span>
        </Link>
      </div>
    </div>
  );
}
