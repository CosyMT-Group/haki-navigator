import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { NoticeCard } from "@/components/NoticeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bell, Search, Filter, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const categories = [
  { value: "all", label: "All" },
  { value: "levy", label: "Levy" },
  { value: "regulation", label: "Regulation" },
  { value: "gazette", label: "Gazette" },
  { value: "tender", label: "Tender" },
  { value: "policy", label: "Policy" },
  { value: "county", label: "County" },
];

export default function NoticeInbox() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sourceId, setSourceId] = useState<string>("all");
  const [page, setPage] = useState(1);

  const { data: sources } = trpc.notices.getSourceList.useQuery();
  const { data: unreadCount } = trpc.notices.getUnreadCount.useQuery(undefined, { retry: false });
  const { data, isLoading } = trpc.notices.listNotices.useQuery({
    search: search || undefined,
    category: category === "all" ? undefined : category,
    sourceId: sourceId === "all" ? undefined : parseInt(sourceId),
    page,
    limit: 20
  });

  const utils = trpc.useContext();
  const toggleSave = trpc.notices.toggleSave.useMutation({
    onSuccess: () => utils.notices.listNotices.invalidate()
  });

  const markAllRead = trpc.notices.markAllRead.useMutation({
    onSuccess: () => {
      utils.notices.listNotices.invalidate();
      utils.notices.getUnreadCount.invalidate();
      utils.notices.getHomeNotices.invalidate();
    }
  });

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Sticky Top Bar */}
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 py-2 border-b flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bell className="w-6 h-6 text-slate-700" />
              {unreadCount !== undefined && unreadCount > 0 && (
                <Badge variant="destructive" className="absolute -top-2 -right-2 h-5 min-w-[20px] px-1 flex items-center justify-center text-[10px] rounded-full border-2 border-background">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Badge>
              )}
            </div>
            <h1 className="text-xl font-black tracking-tight uppercase">Notice Inbox</h1>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-xs gap-1.5 h-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            disabled={markAllRead.isPending || !unreadCount || unreadCount === 0}
            onClick={() => markAllRead.mutate()}
          >
            <CheckCircle2 className="w-4 h-4" />
            {markAllRead.isPending ? "Processing..." : "Mark all read"}
          </Button>
        </div>

        {/* Search & Filters */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Search notices by title or keyword..." 
              className="pl-10 h-11 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 overflow-x-auto pb-1 no-scrollbar">
              <Tabs value={category} onValueChange={setCategory} className="w-auto">
                <TabsList className="h-9 bg-slate-100 p-1">
                  {categories.map(cat => (
                    <TabsTrigger 
                      key={cat.value} 
                      value={cat.value}
                      className="text-[10px] uppercase font-bold px-3 py-1 data-[state=active]:bg-white data-[state=active]:shadow-sm"
                    >
                      {cat.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
            
            <Select value={sourceId} onValueChange={setSourceId}>
              <SelectTrigger className="w-full sm:w-[180px] h-9 text-xs">
                <Filter className="w-3.5 h-3.5 mr-2" />
                <SelectValue placeholder="Institution" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Institutions</SelectItem>
                {sources?.map(source => (
                  <SelectItem key={source.id} value={source.id.toString()}>
                    {source.shortName || source.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Notice List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-xl"></div>
            ))}
          </div>
        ) : !data?.items || data.items.length === 0 ? (
          <div className="py-20 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Bell className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-700">No notices found</h3>
            <p className="text-sm text-slate-500">Try adjusting your filters or search query</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.items.map(notice => (
              <NoticeCard 
                key={notice.id} 
                notice={notice as any} 
                onToggleSave={(id) => toggleSave.mutate({ noticeId: id })}
              />
            ))}
            
            {/* Simple Pagination */}
            {data.total > 20 && (
              <div className="flex justify-center gap-2 pt-6">
                <Button 
                  variant="outline" 
                  size="sm" 
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  Previous
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  disabled={page * 20 >= data.total}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
