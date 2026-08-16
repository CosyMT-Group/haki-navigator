import React from "react";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { Bell, ArrowRight, ChevronRight, Clock, MapPin, List, BookOpen, Landmark, ShieldCheck, Building2 } from "lucide-react";
import { Badge } from "./ui/badge";
import { CivicCategoryRibbon } from "./CivicCategoryRibbon";
import { useI18n } from "@/lib/i18n";

export function HomeNoticePanel() {
  const [, navigate] = useLocation();
  const { locale } = useI18n();
  const [activeCategory, setActiveCategory] = useState("all");
  const { data: notices, isLoading } = trpc.notices.getHomeNotices.useQuery({ includeHistory: true, locale });

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-blue-500/20 bg-card p-4 space-y-3 animate-pulse h-full">
        <div className="h-6 w-40 bg-muted rounded"></div>
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-muted/60 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  const allNotices = notices || [];
  const categoryItems = [
    { id: "all", label: "All", count: allNotices.length, icon: List },
    { id: "notices", label: "Notices", count: allNotices.filter((notice: any) => (notice.boardCategory || "notices") === "notices").length, icon: Bell },
    { id: "gazette", label: "Gazette", count: allNotices.filter((notice: any) => notice.boardCategory === "gazette").length, icon: BookOpen },
    { id: "ministries", label: "Ministries", count: allNotices.filter((notice: any) => notice.boardCategory === "ministries").length, icon: Landmark },
    { id: "counties", label: "Counties", count: allNotices.filter((notice: any) => notice.boardCategory === "counties").length, icon: MapPin },
    { id: "agencies", label: "Agencies", count: allNotices.filter((notice: any) => notice.boardCategory === "agencies").length, icon: ShieldCheck },
    { id: "state_corps", label: "State Corps", count: allNotices.filter((notice: any) => notice.boardCategory === "state_corps").length, icon: Building2 },
  ];
  const filteredNotices = allNotices.filter((notice: any) => activeCategory === "all" || (notice.boardCategory || "notices") === activeCategory);
  const items = filteredNotices.slice(0, 3);
  const badgeCount = allNotices.length;

  return (
    <div className="space-y-2.5 flex flex-col h-full" aria-labelledby="home-notices-heading">
      {/* Outer Title Header above panel */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 id="home-notices-heading" className="font-display font-black text-xs sm:text-sm uppercase tracking-wider text-foreground truncate">
              PUBLIC NOTICE BOARD
            </h2>
            <p className="text-[10px] font-semibold text-blue-700 dark:text-blue-400 truncate">
              Curated & Source-Verified Gazette Notices
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {badgeCount > 0 && (
            <Badge className="bg-red-600 text-white font-black text-xs h-6 min-w-[24px] px-1.5 rounded-full flex items-center justify-center shadow-xs whitespace-nowrap">
              {badgeCount}
            </Badge>
          )}
          <Link href="/notices" className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-0.5 whitespace-nowrap">
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>

      {/* Main Card Box */}
      <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 dark:bg-blue-950/20 p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between flex-1">
        <div>
          <CivicCategoryRibbon items={categoryItems} activeId={activeCategory} onSelect={setActiveCategory} tone="blue" />
          {!items || items.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              No notices in this category.
            </div>
          ) : (
            <div className="divide-y divide-blue-500/10 mt-2">
              {items.map((notice: any) => {
                const status = notice.boardStatus || "active";
                const inactive = status === "inactive";
                return (
                  <button
                    key={notice.id}
                    onClick={() => navigate(`/notices/${notice.slug}`)}
                    className="w-full text-left py-3 px-1.5 flex items-center justify-between gap-3 group hover:bg-blue-500/10 dark:hover:bg-blue-900/30 rounded-xl transition-all cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className={`h-2 w-2 rounded-full mt-1.5 shrink-0 shadow-xs ${inactive ? "bg-slate-400" : status === "upcoming" ? "bg-amber-500" : "bg-blue-600"}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <p className={`text-xs font-bold line-clamp-1 leading-snug ${inactive ? "text-muted-foreground" : "text-foreground group-hover:text-blue-600 dark:group-hover:text-blue-300"}`}>
                            {notice.title}
                          </p>
                          {inactive && <Badge variant="outline" className="text-[9px] font-bold border-slate-300 text-slate-500 shrink-0">Inactive</Badge>}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                          <span className="font-medium text-slate-700 dark:text-slate-300">{notice.sourceName || notice.category || "Official source"}</span>
                          <span>·</span>
                          <span className="flex items-center gap-0.5">
                            <MapPin className="w-3 h-3 text-emerald-600" />
                            {notice.county || notice.locationName || "Nationwide"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer inside panel */}
        <div className="pt-2.5 mt-2 border-t border-blue-500/20 flex items-center justify-between text-xs">
          <span className="text-[11px] text-blue-800 dark:text-blue-300 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            Published from official sources
          </span>
          <Link href="/notices" className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-0.5">
            <span>Search Notices</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
