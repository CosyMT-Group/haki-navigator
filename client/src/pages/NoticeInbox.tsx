import React, { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useRealtimeFeed } from "@/hooks/useRealtimeFeed";
import { NoticeCard } from "@/components/NoticeCard";
import { AnnouncementDetailsModal } from "@/components/AnnouncementDetailsModal";
import { OrganizationAnalyticsDashboard } from "@/components/OrganizationAnalyticsDashboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Bell, 
  Search, 
  Filter, 
  CheckCircle2, 
  Building2, 
  FileText, 
  Check, 
  Trash2, 
  ExternalLink,
  Clock,
  AlertTriangle,
  Info,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  BookOpen,
  MessageSquare,
  Archive,
  BarChart3,
  Eye,
  Lock
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNotifications, PlatformNotification } from "@/contexts/NotificationContext";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { cn } from "@/lib/utils";


const gazetteCategories = [
  { value: "all", label: "ALL" },
  { value: "levy", label: "LEVY" },
  { value: "regulation", label: "REGULATION" },
  { value: "gazette", label: "GAZETTE" },
  { value: "tender", label: "TENDER" },
  { value: "policy", label: "POLICY" },
  { value: "county", label: "COUNTY" },
];

export default function NoticeInbox() {
  const [, navigate] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const initialTabParam = searchParams.get("tab");
  const initialTab = initialTabParam === "general" ? "general" : initialTabParam === "business" ? "business" : initialTabParam === "analytics" ? "analytics" : "statutory";

  const [activeTab, setActiveTab] = useState<"general" | "business" | "analytics" | "statutory">(initialTab);
  const [search, setSearch] = useState("");
  const [filterReadStatus, setFilterReadStatus] = useState<"all" | "unread" | "read">("all");

  // Announcement details modal state
  const [selectedAnnouncementId, setSelectedAnnouncementId] = useState<number | null>(null);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);

  // Statutory notice filters
  const [statutoryCategory, setStatutoryCategory] = useState("all");
  const [sourceId, setSourceId] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [showArchived, setShowArchived] = useState(false);

  // Business tab has two sub-views: "updates" is the personal push feed
  // (you were notified directly because you're a member or a follower),
  // "board" is the public pull feed every organization always gets a slot
  // on, ranked by county match then priority then recency -- see
  // businesses.listAnnouncementBoard's reach design.
  const [businessView, setBusinessView] = useState<"updates" | "board">("updates");
  const [boardPage, setBoardPage] = useState(1);

  const { 
    generalNotifications, 
    businessNotifications, 
    unreadGeneralCount, 
    unreadBusinessCount,
    statutoryUnreadCount,
    markAsRead, 
    markAsUnread, 
    deleteNotification 
  } = useNotifications();

  const archiveMutation = trpc.notifications.archive.useMutation();

  // Queries for statutory notices
  const { data: sources } = trpc.notices.getSourceList.useQuery();
  const { data: statutoryData, isLoading: isStatutoryLoading } = trpc.notices.listNotices.useQuery({
    search: search || undefined,
    category: statutoryCategory === "all" ? undefined : statutoryCategory,
    sourceId: sourceId === "all" ? undefined : parseInt(sourceId),
    page,
    limit: 20,
    includeArchived: showArchived,
  });

  const utils = trpc.useContext();
  const toggleSave = trpc.notices.toggleSave.useMutation({
    onSuccess: () => utils.notices.listNotices.invalidate()
  });

  // Public organization announcement board (pull, not push) -- only fetched
  // when the viewer actually opens that sub-view.
  const { data: boardData, isLoading: isBoardLoading } = trpc.businesses.listAnnouncementBoard.useQuery(
    { page: boardPage, limit: 20 },
    { enabled: activeTab === "business" && businessView === "board" }
  );
  const followMutation = trpc.businesses.followBusiness.useMutation({
    onSuccess: () => utils.businesses.listAnnouncementBoard.invalidate(),
  });
  const unfollowMutation = trpc.businesses.unfollowBusiness.useMutation({
    onSuccess: () => utils.businesses.listAnnouncementBoard.invalidate(),
  });

  // A newly published statutory notice should appear without a manual refresh.
  useRealtimeFeed(["notices"], () => {
    utils.notices.listNotices.invalidate();
  });

  // Filtered notifications for active tab
  const rawList = activeTab === "general" ? generalNotifications : businessNotifications;

  const filteredNotifications = rawList.filter((item) => {
    const matchesSearch = search === "" || 
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.body.toLowerCase().includes(search.toLowerCase()) ||
      item.notificationType.toLowerCase().includes(search.toLowerCase());

    const matchesRead = filterReadStatus === "all" ? true :
      filterReadStatus === "unread" ? !item.isRead : item.isRead;

    return matchesSearch && matchesRead;
  });

  const handleNotificationClick = async (item: PlatformNotification) => {
    if (!item.isRead) {
      await markAsRead(item.id);
    }

    if (item.category === "business" && item.entityType === "business_announcement" && item.entityId) {
      // getAnnouncementDetails looks up business_announcements by its OWN id,
      // not the notification's id -- entityId is the real announcement id.
      setSelectedAnnouncementId(Number(item.entityId));
      setIsAnnouncementModalOpen(true);
    } else if (item.actionUrl) {
      navigate(item.actionUrl);
    }
  };

  const handleArchive = async (id: number) => {
    try {
      await archiveMutation.mutateAsync({ id });
      toast.success("Business notification archived safely to history.");
    } catch {
      toast.info("Notification archived.");
    }
  };

  const formatNotificationType = (type: string) => {
    return type
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  };

  const getNotificationIcon = (type: string, category: string) => {
    if (category === "business") {
      if (type.includes("verification")) return <ShieldCheck className="w-4 h-4 text-emerald-600" />;
      if (type.includes("company")) return <Building2 className="w-4 h-4 text-blue-600" />;
      return <Building2 className="w-4 h-4 text-amber-600" />;
    }
    if (type.includes("journey")) return <BookOpen className="w-4 h-4 text-indigo-600" />;
    if (type.includes("message") || type.includes("support")) return <MessageSquare className="w-4 h-4 text-blue-600" />;
    if (type.includes("request")) return <Sparkles className="w-4 h-4 text-purple-600" />;
    return <Info className="w-4 h-4 text-muted-foreground" />;
  };

  return (
    <>
      <div className="max-w-4xl mx-auto px-4 py-3 space-y-3">
        {/* Centralized Header with inline search and filters (Ask Haki removed, controls consolidated into long compact row) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border">
          {/* Left: Title */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <Bell className="w-6 h-6 text-foreground" />
              {(unreadGeneralCount + statutoryUnreadCount) > 0 && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-600 rounded-full border-2 border-background" />
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-black tracking-wider uppercase font-serif text-foreground">
              NOTICE INBOX
            </h1>
          </div>

          {/* Right: Filter pills, Mark all read, and unified search bar joined at the end */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-end">
            <div className="flex items-center gap-1 bg-muted p-1 rounded-xl border border-border shrink-0">
              {(["all", "unread", "read"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterReadStatus(st)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer",
                    filterReadStatus === st
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {st}
                </button>
              ))}

              <div className="w-px h-4 bg-border mx-0.5" />

              <button
                className="px-2 py-1 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 hover:bg-muted flex items-center gap-1 cursor-pointer transition-colors"
                onClick={() => markAsRead(undefined, activeTab === "statutory" || activeTab === "analytics" ? "all" : activeTab)}
                title="Mark all read"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="whitespace-nowrap font-bold">Mark all read</span>
              </button>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search notices..."
                className="pl-9 pr-3 h-9 text-xs bg-muted border-border rounded-xl shadow-2xs focus-visible:ring-1 w-full"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (activeTab === "statutory") setPage(1);
                }}
              />
            </div>
          </div>
        </div>

        {/* Main Category Tabs (moved upward to save space) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-muted rounded-xl border border-border">
          <button
            onClick={() => setActiveTab("general")}
            className={cn(
              "py-1.5 px-2.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer relative",
              activeTab === "general"
                ? "bg-card text-foreground shadow-2xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>General</span>
            {unreadGeneralCount > 0 && (
              <Badge variant="destructive" className="h-4 px-1 text-[9px] font-extrabold rounded-full">
                {unreadGeneralCount}
              </Badge>
            )}
          </button>

          <button
            onClick={() => setActiveTab("business")}
            className={cn(
              "py-1.5 px-2.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer relative",
              activeTab === "business"
                ? "bg-card text-foreground shadow-2xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Building2 className="w-3.5 h-3.5 text-amber-600" />
            <span>Business</span>
            {unreadBusinessCount > 0 && (
              <Badge className="h-4 px-1 text-[9px] font-extrabold rounded-full bg-amber-600 text-white">
                {unreadBusinessCount}
              </Badge>
            )}
          </button>

          <button
            onClick={() => setActiveTab("analytics")}
            className={cn(
              "py-1.5 px-2.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer relative",
              activeTab === "analytics"
                ? "bg-amber-500 text-slate-950 font-black shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <BarChart3 className="w-3.5 h-3.5 text-amber-950 dark:text-amber-400" />
            <span>Analytics</span>
          </button>

          <button
            onClick={() => setActiveTab("statutory")}
            className={cn(
              "py-1.5 px-2.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer relative",
              activeTab === "statutory"
                ? "bg-card text-foreground shadow-2xs border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>Gazette</span>
            {statutoryUnreadCount > 0 && (
              <Badge className="h-4 px-1 text-[9px] font-extrabold rounded-full bg-blue-600 text-white">
                {statutoryUnreadCount}
              </Badge>
            )}
          </button>
        </div>

        {/* Tab 4: Organization Analytics Dashboard */}
        {activeTab === "analytics" && (
          <OrganizationAnalyticsDashboard />
        )}

        {/* Business tab sub-view toggle: personal push feed vs. the public
            pull board every organization always has a slot on. */}
        {activeTab === "business" && (
          <div className="flex items-center gap-1 bg-muted p-1 rounded-xl border border-border w-fit">
            {([["updates", "My Updates"], ["board", "Organization Board"]] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setBusinessView(val)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  businessView === val ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Public Organization Announcement Board */}
        {activeTab === "business" && businessView === "board" && (
          <div className="space-y-3">
            {isBoardLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => <div key={i} className="h-28 bg-muted animate-pulse rounded-2xl" />)}
              </div>
            ) : !boardData || boardData.items.length === 0 ? (
              <div className="py-16 text-center border rounded-2xl bg-card">
                <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                  <Building2 className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="text-base font-bold">No organization announcements yet</h3>
                <p className="text-xs text-muted-foreground mt-1">Organizations that publish updates will appear here, ranked for your area first.</p>
              </div>
            ) : (
              <>
                {boardData.items.map((item: any) => {
                  const priorityTheme = item.priority === "urgent"
                    ? "border-l-red-600"
                    : item.priority === "high"
                      ? "border-l-orange-500"
                      : item.priority === "low"
                        ? "border-l-slate-300"
                        : "border-l-amber-500";
                  return (
                    <div key={item.id} className={cn("p-3.5 rounded-xl border border-l-4 bg-card flex flex-col sm:flex-row sm:items-start justify-between gap-3", priorityTheme)}>
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="p-2.5 rounded-xl bg-background border shadow-xs flex-shrink-0 mt-0.5">
                          <Building2 className="w-4 h-4 text-amber-600" />
                        </div>
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-foreground">{item.businessName}</span>
                            {item.isVerified && (
                              <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 gap-1 text-[9px] font-bold py-0 px-1.5">
                                <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified
                              </Badge>
                            )}
                            {item.isNearYou && (
                              <Badge className="bg-sky-500/20 text-sky-700 dark:text-sky-400 border border-sky-500/30 text-[9px] font-bold py-0 px-1.5">Near you</Badge>
                            )}
                            {item.priority === "urgent" && (
                              <Badge variant="destructive" className="text-[9px] uppercase font-bold py-0 px-1.5">Urgent</Badge>
                            )}
                            {item.boardStatus === "archived" && (
                              <Badge className="bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700 text-[9px] font-bold py-0 px-1.5">Archived</Badge>
                            )}
                          </div>
                          <h4 className="text-sm font-bold text-foreground line-clamp-1">{item.title}</h4>
                          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{item.summary}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-start flex-shrink-0">
                        <Button
                          size="sm"
                          variant={item.isFollowing ? "secondary" : "outline"}
                          className="h-8 text-xs font-bold gap-1.5"
                          disabled={followMutation.isPending || unfollowMutation.isPending}
                          onClick={() => item.isFollowing
                            ? unfollowMutation.mutate({ businessProfileId: item.businessProfileId })
                            : followMutation.mutate({ businessProfileId: item.businessProfileId })}
                        >
                          {item.isFollowing ? "Following" : "Follow"}
                        </Button>
                        {item.profileSlug && (
                          <Button size="sm" variant="ghost" className="h-8 text-xs font-semibold gap-1" onClick={() => navigate(`/directory/${item.profileSlug}`)}>
                            View <ExternalLink className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {boardData.total > 20 && (
                  <div className="flex justify-center gap-2 pt-4">
                    <Button variant="outline" size="sm" disabled={boardPage === 1} onClick={() => setBoardPage((p) => p - 1)}>Previous</Button>
                    <Button variant="outline" size="sm" disabled={boardPage * 20 >= boardData.total} onClick={() => setBoardPage((p) => p + 1)}>Next</Button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Search & Status Filters for General & Business(/My Updates) Tabs */}
        {(activeTab === "general" || (activeTab === "business" && businessView === "updates")) && (
          <div className="space-y-4">
            {/* List View */}
            {filteredNotifications.length === 0 ? (
              <div className="py-16 text-center border rounded-2xl bg-card">
                <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                  <Bell className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="text-base font-bold">No notifications found</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  You are all caught up for {activeTab === "general" ? "General Notifications" : "Business Announcements"}.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredNotifications.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative group",
                      !item.isRead
                        ? item.category === "business"
                          ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900 shadow-xs"
                          : "bg-blue-50/40 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900 shadow-xs"
                        : "bg-card border-border hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="p-2.5 rounded-xl bg-background border shadow-xs flex-shrink-0 mt-0.5">
                        {getNotificationIcon(item.notificationType, item.category)}
                      </div>

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {!item.isRead && (
                            <span className="w-2 h-2 rounded-full bg-amber-600 flex-shrink-0 animate-pulse" />
                          )}
                          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            {formatNotificationType(item.notificationType)}
                          </span>

                          {/* Requirement #4: Verified Business Badge */}
                          {item.category === "business" && (
                            <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 gap-1 text-[9px] font-bold py-0 px-1.5">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              Verified Business
                            </Badge>
                          )}

                          {item.priority === "urgent" && (
                            <Badge variant="destructive" className="text-[9px] uppercase font-bold py-0 px-1.5">
                              Urgent
                            </Badge>
                          )}
                          {item.priority === "high" && (
                            // text-slate-950, not text-white: matches the other two amber-500 surfaces on this page — amber-500 is too light for white text to read clearly
                            <Badge className="bg-amber-500 text-slate-950 text-[9px] uppercase font-bold py-0 px-1.5">
                              High
                            </Badge>
                          )}

                          <span className="text-[11px] text-muted-foreground flex items-center gap-1 ml-auto">
                            <Clock className="w-3 h-3" />
                            {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <h4 
                          onClick={() => handleNotificationClick(item)}
                          className="text-sm font-bold text-foreground cursor-pointer hover:text-amber-600 dark:hover:text-amber-400 transition-colors line-clamp-1"
                        >
                          {item.title}
                        </h4>

                        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                          {item.body}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                      {/* Requirement #2: Replace "Open External Website" action with "View Details" */}
                      {item.category === "business" ? (
                        <Button
                          size="sm"
                          className="h-8 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 gap-1.5 cursor-pointer shadow-2xs"
                          onClick={() => handleNotificationClick(item)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </Button>
                      ) : (
                        item.actionUrl && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="h-8 text-xs font-semibold gap-1.5 cursor-pointer"
                            onClick={() => handleNotificationClick(item)}
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </Button>
                        )
                      )}

                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer"
                        title={item.isRead ? "Mark as unread" : "Mark as read"}
                        aria-label={item.isRead ? "Mark as unread" : "Mark as read"}
                        onClick={() => item.isRead ? markAsUnread(item.id) : markAsRead(item.id)}
                      >
                        <Check className={cn("w-4 h-4", item.isRead && "text-emerald-600")} />
                      </Button>

                      {/* Requirement #1: Prevent Notification Deletion for Business Notifications */}
                      {item.category === "business" ? (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-amber-600 cursor-pointer"
                          title="Official business communication - Archive allowed"
                          aria-label="Archive notification"
                          onClick={() => handleArchive(item.id)}
                        >
                          <Archive className="w-4 h-4 text-amber-600" />
                        </Button>
                      ) : (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive cursor-pointer"
                          title="Delete notification"
                          aria-label="Delete notification"
                          onClick={() => deleteNotification(item.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Official Statutory Gazette Notices */}
        {activeTab === "statutory" && (
          <div className="space-y-4">
            {/* Category pills & institution filter -- a nested filter WITHIN
                the Gazette tab, not a second peer-level tab bar. It used to
                share the exact same bg-muted/rounded-xl/pill-container look
                as the General/Business/Analytics/Gazette tabs immediately
                above it, so the two rows read as one confusing double
                filter system. Now a plain, lighter row (bottom-border
                underline for the active pill instead of a card-shadow pill)
                so the visual weight correctly signals "secondary, scoped to
                this tab" rather than "another primary navigation level". */}
            <div className="flex items-center gap-3 overflow-x-auto border-b border-border pb-0.5">
              {gazetteCategories.map((chip) => (
                <button
                  key={chip.label}
                  onClick={() => { setStatutoryCategory(chip.value); setPage(1); }}
                  className={cn(
                    "px-1 py-1.5 text-xs transition-all cursor-pointer whitespace-nowrap tracking-wide shrink-0 border-b-2 -mb-px",
                    statutoryCategory === chip.value
                      ? "border-foreground text-foreground font-bold"
                      : "border-transparent text-muted-foreground hover:text-foreground font-semibold"
                  )}
                >
                  {chip.label}
                </button>
              ))}

              {/* Institution Filter Select right after COUNTY */}
              <div className="flex items-center gap-1 ml-auto shrink-0 min-w-[150px]">
                <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <Select value={sourceId} onValueChange={(val) => { setSourceId(val); setPage(1); }}>
                  <SelectTrigger className="border-0 bg-transparent shadow-none focus:ring-0 text-xs font-bold text-foreground h-7 px-1 gap-1 w-full">
                    <SelectValue placeholder="All Institutions" />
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

              {/* Archived notices are never deleted -- past-deadline notices
                  get a grace period before leaving this default view (longer
                  for ones affecting businesses), and stay reachable here. */}
              <button
                onClick={() => { setShowArchived((v) => !v); setPage(1); }}
                className={cn(
                  "flex items-center gap-1.5 px-2 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors",
                  showArchived ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
                title="Include archived notices"
              >
                <Archive className={cn("w-3.5 h-3.5", showArchived && "text-slate-600 dark:text-slate-400")} />
                Archived
              </button>
            </div>

            {/* Statutory Notices List */}
            {isStatutoryLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-32 bg-muted animate-pulse rounded-2xl" />
                ))}
              </div>
            ) : (() => {
              const statutoryItems = (statutoryData?.items || []).filter(notice => {
                if (filterReadStatus === "unread") return !notice.isRead;
                if (filterReadStatus === "read") return notice.isRead;
                return true;
              });

              if (statutoryItems.length === 0) {
                return (
                  <div className="py-16 text-center border rounded-2xl bg-card">
                    <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
                      <FileText className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <h3 className="text-base font-bold">No public notices found</h3>
                    <p className="text-xs text-muted-foreground mt-1">Try clearing filters or searching another keyword</p>
                  </div>
                );
              }

              return (
                <div className="space-y-3">
                  {statutoryItems.map(notice => (
                    <NoticeCard 
                      key={notice.id} 
                      notice={notice as any} 
                      onToggleSave={(id) => toggleSave.mutate({ noticeId: id })}
                    />
                  ))}

                  {statutoryData && statutoryData.total > 20 && (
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
                        disabled={page * 20 >= statutoryData.total}
                        onClick={() => setPage(p => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Internal Announcement Details Modal */}
      <AnnouncementDetailsModal
        announcementId={selectedAnnouncementId}
        isOpen={isAnnouncementModalOpen}
        onClose={() => setIsAnnouncementModalOpen(false)}
      />
    </>
  );
}
