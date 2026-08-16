import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Users, ArrowRight, Clock, ChevronRight, Vote, CheckCircle2, List, BarChart3, ClipboardList, MessageCircle, Gavel, BookOpen } from "lucide-react";
import { Badge } from "./ui/badge";
import { CivicCategoryRibbon } from "./CivicCategoryRibbon";

export function HomeCipePanel() {
  const [, navigate] = useLocation();
  const [activeCategory, setActiveCategory] = useState("all");
  const { data: consultations, isLoading: consultationsLoading } = trpc.cipe.listConsultations.useQuery({});
  const { data: polls, isLoading: pollsLoading } = trpc.polls.listPolls.useQuery({});
  const isLoading = consultationsLoading || pollsLoading;

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-emerald-500/20 bg-card p-4 space-y-3 animate-pulse h-full" aria-label="Loading public participation">
        <div className="h-6 w-40 bg-muted rounded" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted/60 rounded-xl" />)}
        </div>
      </div>
    );
  }

  const classifyConsultation = (consultation: any) => {
    const text = `${consultation.category || ""} ${consultation.title || ""}`.toLowerCase();
    if (text.includes("survey")) return "surveys";
    if (text.includes("hearing") || text.includes("memorandum")) return "hearings";
    if (text.includes("petition")) return "petitions";
    if (text.includes("research") || text.includes("study")) return "research";
    return "consultations";
  };

  const getParticipationStatus = (item: any) => {
    const now = Date.now();
    const start = item.collectionWindowStart || item.startDate;
    const end = item.collectionWindowEnd || item.closingDate;
    if (start && new Date(start).getTime() > now) return "upcoming";
    if (["closed", "inactive", "archived", "complete", "completed"].includes(String(item.status || "").toLowerCase())) return "inactive";
    if (end && new Date(end).getTime() < now) return "inactive";
    return "active";
  };

  const participationItems = [
    ...(consultations || []).map((item: any) => ({
      ...item,
      ribbonCategory: classifyConsultation(item),
      href: `/cipe/${item.slug}`,
      issuer: item.verifiedIssuerName || "Verified Issuing Authority",
      endDate: item.collectionWindowEnd,
      itemType: "consultation",
    })),
    ...(polls || []).map((item: any) => ({
      ...item,
      ribbonCategory: "polls",
      href: `/polls/${item.slug}`,
      issuer: item.organization?.name || "Verified Poll Issuer",
      endDate: item.closingDate,
      itemType: "poll",
    })),
  ];

  const categoryItems = [
    { id: "all", label: "All", count: participationItems.length, icon: List },
    { id: "polls", label: "Polls", count: participationItems.filter((item) => item.ribbonCategory === "polls").length, icon: BarChart3 },
    { id: "surveys", label: "Surveys", count: participationItems.filter((item) => item.ribbonCategory === "surveys").length, icon: ClipboardList },
    { id: "consultations", label: "Consultations", count: participationItems.filter((item) => item.ribbonCategory === "consultations").length, icon: MessageCircle },
    { id: "hearings", label: "Hearings", count: participationItems.filter((item) => item.ribbonCategory === "hearings").length, icon: Gavel },
    { id: "petitions", label: "Petitions", count: participationItems.filter((item) => item.ribbonCategory === "petitions").length, icon: ClipboardList },
    { id: "research", label: "Research", count: participationItems.filter((item) => item.ribbonCategory === "research").length, icon: BookOpen },
  ];

  const filteredItems = participationItems
    .filter((item) => activeCategory === "all" || item.ribbonCategory === activeCategory)
    .slice(0, 3);
  const totalCount = participationItems.length;

  return (
    <div className="space-y-2.5 flex flex-col h-full" aria-labelledby="home-participation-heading">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Users className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="home-participation-heading" className="font-display font-black text-xs sm:text-sm uppercase tracking-wider text-foreground truncate">
              PUBLIC PARTICIPATION
            </h2>
            <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 truncate">
              Constitution Arts. 10, 118 & 196 Public Participation Engine
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Badge className="bg-red-600 text-white font-black text-xs h-6 min-w-[24px] px-1.5 rounded-full flex items-center justify-center shadow-xs whitespace-nowrap">
            {totalCount}
          </Badge>
          <Link href="/cipe" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 flex items-center gap-0.5 whitespace-nowrap">
            <span>Explore All</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/20 p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between flex-1">
        <div>
          <CivicCategoryRibbon items={categoryItems} activeId={activeCategory} onSelect={setActiveCategory} tone="emerald" />
          <div className="divide-y divide-emerald-500/10 mt-2">
          {filteredItems.length === 0 ? (
            <div className="p-5 text-center text-xs text-muted-foreground">No items in this category.</div>
          ) : filteredItems.map((item: any) => {
            const itemStatus = getParticipationStatus(item);
            const inactive = itemStatus === "inactive";
            return (
              <button
                key={`${item.itemType}-${item.id}`}
                onClick={() => navigate(item.href)}
                className="w-full text-left py-3 px-1.5 flex items-center justify-between gap-3 group hover:bg-emerald-500/10 dark:hover:bg-emerald-900/30 rounded-xl transition-all"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className={`h-2 w-2 rounded-full mt-1.5 shrink-0 shadow-xs ${inactive ? "bg-slate-400" : itemStatus === "upcoming" ? "bg-amber-500" : "bg-emerald-500"}`} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className={`text-xs font-bold line-clamp-1 leading-snug ${inactive ? "text-muted-foreground" : "text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300"}`}>
                        {item.title}
                      </p>
                      {inactive && <Badge variant="outline" className="text-[9px] font-bold border-slate-300 text-slate-500 shrink-0">Inactive</Badge>}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                      <span className="font-medium text-emerald-800 dark:text-emerald-300 truncate">{item.issuer}</span>
                      <span>·</span>
                      <span className="flex items-center gap-0.5 shrink-0">
                        <Clock className="w-3 h-3 text-emerald-600" />
                        {itemStatus === "upcoming" ? "Opens" : itemStatus === "inactive" ? "Closed" : "Closes"} {item.endDate ? new Date(item.endDate).toLocaleDateString("en-GB", { month: "short", day: "numeric" }) : "date pending"}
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

      <div className="pt-2.5 mt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs">
          <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            {totalCount > 0 ? "Open public consultations" : "Participation archive"}
          </span>
          <Link href="/polls" className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1">
            <Vote className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Intelligent Polls</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
