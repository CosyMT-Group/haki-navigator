import React from "react";
import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { Bell, ArrowRight, ChevronRight, Clock, MapPin } from "lucide-react";
import { Badge } from "./ui/badge";

export function HomeNoticePanel() {
  const [, navigate] = useLocation();
  const { data: notices, isLoading, isError } = trpc.notices.getHomeNotices.useQuery();
  const { data: unreadCount } = trpc.notices.getUnreadCount.useQuery(undefined, {
    refetchInterval: 8000,
  });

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

  const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
  const publishedNotices = notices || [];
  const recentNotices = publishedNotices.filter((notice) => {
    const pubDate = new Date(notice.publishedAt || notice.createdAt || (notice as any).publicationDate);
    return !Number.isNaN(pubDate.getTime()) && pubDate >= twelveHoursAgo;
  });
  // Prefer the freshness window, but keep the gateway useful when no notice was published today.
  const items = (recentNotices.length > 0 ? recentNotices : publishedNotices).slice(0, 3);
  const badgeCount = unreadCount ?? publishedNotices.length;
  const isShowingOlderItems = recentNotices.length === 0 && publishedNotices.length > 0;
  const noticePath = (notice: any) => notice.slug ? `/notices/${notice.slug}` : "/notices";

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
          <Badge aria-label={`${badgeCount} notices`} className="bg-red-600 text-white font-black text-xs h-6 min-w-[24px] px-1.5 rounded-full flex items-center justify-center shadow-xs whitespace-nowrap">
            {badgeCount}
          </Badge>
          <Link href="/notices" className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-0.5 whitespace-nowrap">
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>

      {/* Main Card Box */}
      <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 dark:bg-blue-950/20 p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between flex-1">
        <div>
          {/* List of active notices */}
          {isError ? (
            <div className="p-6 text-center space-y-1">
              <p className="text-xs font-semibold text-foreground">Notices are temporarily unavailable.</p>
              <p className="text-xs text-muted-foreground">Open the notice board to retry when you have a connection.</p>
            </div>
          ) : !items || items.length === 0 ? (
            <div className="p-6 text-center space-y-1">
              <p className="text-xs font-semibold text-foreground">No published notices to show.</p>
              <p className="text-xs text-muted-foreground">The board will update when an official notice is available.</p>
            </div>
          ) : (
            <div className="divide-y divide-blue-500/10">
              {items.map((notice) => (
                <button
                  key={notice.id}
                  onClick={() => navigate(noticePath(notice))}
                  className="w-full text-left py-3 px-1.5 flex items-center justify-between gap-3 group hover:bg-blue-500/10 dark:hover:bg-blue-900/30 rounded-xl transition-all cursor-pointer focus-visible:bg-blue-500/10"
                  aria-label={`Open notice: ${notice.title}`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="h-2 w-2 rounded-full bg-blue-600 mt-1.5 shrink-0 shadow-xs" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground group-hover:text-blue-600 dark:group-hover:text-blue-300 line-clamp-1 leading-snug">
                        {notice.title}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{notice.category}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 text-emerald-600" />
                          {(notice as any).county || (notice as any).locationName || "Nationwide"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer inside panel */}
        <div className="pt-2.5 mt-2 border-t border-blue-500/20 flex items-center justify-between text-xs">
          <span className="text-[11px] text-blue-800 dark:text-blue-300 font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-blue-600" />
            {isShowingOlderItems ? "Showing the latest published notices" : "Published from official sources"}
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


