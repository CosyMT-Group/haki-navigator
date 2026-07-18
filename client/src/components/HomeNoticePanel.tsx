import React from "react";
import { trpc } from "@/lib/trpc";
import { NoticeCard } from "./NoticeCard";
import { Button } from "./ui/button";
import { Link } from "wouter";
import { Bell, ArrowRight } from "lucide-react";
import { Badge } from "./ui/badge";

export function HomeNoticePanel() {
  const { data: notices, isLoading } = trpc.notices.getHomeNotices.useQuery();
  const { data: unreadCount } = trpc.notices.getUnreadCount.useQuery(undefined, {
    retry: false,
  });
  const utils = trpc.useContext();

  const toggleSave = trpc.notices.toggleSave.useMutation({
    onSuccess: () => {
      utils.notices.getHomeNotices.invalidate();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 rounded"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-slate-100 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex justify-between items-end">
        <div>
          <span className="text-[10px] font-bold text-blue-600 tracking-[0.2em] uppercase">
            Curated & Source-Linked
          </span>
          <h2 className="text-xl font-black tracking-tight flex items-center gap-2">
            TRUSTED NOTICE BOARD
            {unreadCount !== undefined && unreadCount > 0 && (
              <Badge variant="destructive" className="h-5 min-w-[20px] px-1 flex items-center justify-center text-[10px] rounded-full">
                {unreadCount > 99 ? "99+" : unreadCount}
              </Badge>
            )}
          </h2>
        </div>
        <Link href="/notices">
          <Button variant="ghost" size="sm" className="text-xs gap-1.5 h-8">
            View all notices
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>

      {!notices || notices.length === 0 ? (
        <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center">
          <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-500 font-medium">No notices published yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {notices.map((notice) => (
            <NoticeCard 
              key={notice.id} 
              notice={notice as any} 
              onToggleSave={(id) => toggleSave.mutate({ noticeId: id })}
            />
          ))}
        </div>
      )}
    </section>
  );
}
