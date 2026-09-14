import { useState, useMemo, useEffect } from "react";
import AIDraftModal from "@/components/AIDraftModal";
import { useLocation, Link } from "wouter";
import { keepPreviousData } from "@tanstack/react-query";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  ShieldCheck, AlertTriangle, AlertCircle, Clock, CheckCircle2,
  Search, Filter, RefreshCw, ChevronUp, ChevronDown, ChevronsUpDown,
  FileText, Building2, Calendar, MessageSquare, Users, BookOpen,
  TrendingDown, ArrowLeft, Eye, CheckCheck, X, Loader2, Flag,
  BarChart3, Layers, ClipboardList, Sparkles,
  Activity, Scale, Settings2, Rocket, Bell, Landmark, Briefcase, Vote, Accessibility, LineChart, Megaphone, CalendarClock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { ProvenanceChip } from "@/components/ProvenanceChip";

// ─── Types ────────────────────────────────────────────────────────────────────
type StalenessLabel = "fresh" | "aging" | "stale" | "critical";

const STALENESS_CONFIG: Record<StalenessLabel, {
  label: string;
  color: string;
  bg: string;
  border: string;
  icon: React.ReactNode;
  description: string;
}> = {
  fresh: {
    label: "Fresh",
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    description: "Verified within 90 days",
  },
  aging: {
    label: "Aging",
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    icon: <Clock className="h-3.5 w-3.5" />,
    description: "90–180 days since verification",
  },
  stale: {
    label: "Stale",
    color: "text-orange-700",
    bg: "bg-orange-50",
    border: "border-orange-200",
    icon: <AlertTriangle className="h-3.5 w-3.5" />,
    description: "180–365 days since verification",
  },
  critical: {
    label: "Critical",
    color: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200",
    icon: <AlertCircle className="h-3.5 w-3.5" />,
    description: "Over 365 days — must re-verify",
  },
};

function StalenessBadge({ tier }: { tier: StalenessLabel }) {
  const cfg = STALENESS_CONFIG[tier];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border",
        cfg.color, cfg.bg, cfg.border
      )}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const cfg: Record<string, { color: string; bg: string; border: string }> = {
    low: { color: "text-muted-foreground", bg: "bg-muted", border: "border-border" },
    medium: { color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200" },
    high: { color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200" },
    critical: { color: "text-red-700", bg: "bg-red-50", border: "border-red-200" },
  };
  const c = cfg[priority] ?? cfg.medium;
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border capitalize", c.color, c.bg, c.border)}>
      {priority}
    </span>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  label, value, sub, icon, color = "text-foreground", urgent = false,
}: {
  label: string; value: number | string; sub?: string;
  icon: React.ReactNode; color?: string; urgent?: boolean;
}) {
  return (
    <div className={cn(
      "rounded-2xl border bg-card p-5 space-y-3 transition-smooth",
      urgent && "border-red-200 bg-red-50/30"
    )}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
        <span className={cn("opacity-70", color)}>{icon}</span>
      </div>
      <div>
        <p className={cn("text-3xl font-bold font-display", color)}>{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Sort icon helper ─────────────────────────────────────────────────────────
function SortIcon({ active, dir }: { active: boolean; dir: "asc" | "desc" }) {
  if (!active) return <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground/40" />;
  return dir === "asc"
    ? <ChevronUp className="h-3.5 w-3.5 text-primary" />
    : <ChevronDown className="h-3.5 w-3.5 text-primary" />;
}

// ─── Admin tool directory. /admin previously had no navigation to any of
// its sibling admin pages — an admin had to already know and type the
// exact URL for CKM, governance, UDRE, ops, etc. (MASTER/10 Track 6:
// navigation completion, same defect class as the public footer
// transparency-page links added earlier). ───────────────────────────────
const ADMIN_TOOLS: Array<{ href: string; label: string; description: string; icon: React.ReactNode }> = [
  { href: "/admin/ckm", label: "Knowledge Graph", description: "Manage CKM entities", icon: <BookOpen className="h-4 w-4" /> },
  { href: "/admin/governance", label: "Governance", description: "Editorial review workflow", icon: <CheckCheck className="h-4 w-4" /> },
  { href: "/admin/udre", label: "UDRE Rules", description: "Decision rules engine", icon: <Scale className="h-4 w-4" /> },
  { href: "/admin/ops", label: "Operational Intelligence", description: "Real-time civic signals", icon: <Activity className="h-4 w-4" /> },
  { href: "/admin/pcp", label: "Control Plane", description: "Feature flags & announcements", icon: <Settings2 className="h-4 w-4" /> },
  { href: "/admin/architecture-audit", label: "Architecture Audit", description: "System architecture review", icon: <ClipboardList className="h-4 w-4" /> },
  { href: "/admin/founder-roadmap", label: "Founder Roadmap", description: "Product roadmap tracking", icon: <Rocket className="h-4 w-4" /> },
  { href: "/admin/notices", label: "Notices", description: "Official notice board", icon: <Bell className="h-4 w-4" /> },
  { href: "/admin/emergency", label: "Emergency Oversight", description: "Incidents, escalations, alerts & missing-person matches", icon: <AlertTriangle className="h-4 w-4" /> },
  { href: "/admin/institutions", label: "Institutions", description: "Institution directory", icon: <Landmark className="h-4 w-4" /> },
  { href: "/admin/businesses", label: "Businesses", description: "Business directory", icon: <Briefcase className="h-4 w-4" /> },
  { href: "/admin/consultations", label: "Consultations", description: "Official public participation", icon: <Vote className="h-4 w-4" /> },
  { href: "/admin/feedback", label: "Feedback", description: "User feedback inbox", icon: <MessageSquare className="h-4 w-4" /> },
  { href: "/admin/accessibility", label: "Accessibility", description: "Accessibility reports", icon: <Accessibility className="h-4 w-4" /> },
  { href: "/admin/analytics", label: "Analytics", description: "Platform analytics", icon: <LineChart className="h-4 w-4" /> },
  { href: "/admin/advertisements/review", label: "Advertisement Review", description: "Set ad creatives & view payments", icon: <Megaphone className="h-4 w-4" /> },
  { href: "/admin/events", label: "Event Review", description: "Approve organization-submitted events", icon: <CalendarClock className="h-4 w-4" /> },
];

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [, navigate] = useLocation();
  const { user, loading: authLoading } = useAuth();

  // Filters & sort
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const [domainFilter, setDomainFilter] = useState("all");
  const [stalenessFilter, setStalenessFilter] = useState<"all" | StalenessLabel>("all");
  const [sortBy, setSortBy] = useState<"lastVerifiedAt" | "daysSince" | "domain" | "title" | "stepNumber">("lastVerifiedAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [selectedNodeIds, setSelectedNodeIds] = useState<Set<number>>(new Set());
  const [templateFilter, setTemplateFilter] = useState<number | undefined>(undefined);
  const [requestStatusFilter, setRequestStatusFilter] = useState<"open" | "in_review" | "resolved" | "dismissed" | "all">("open");

  // Modals
  const [aiDraftModal, setAiDraftModal] = useState<{
    nodeId: number;
    nodeTitle: string;
    templateTitle: string;
    staleness: string;
    daysSince: number;
  } | null>(null);
  const [requestModal, setRequestModal] = useState<{ nodeId: number; nodeTitle: string; templateId: number } | null>(null);
  const [resolveModal, setResolveModal] = useState<{ requestId: number; action: "resolved" | "dismissed" } | null>(null);
  const [requestNotes, setRequestNotes] = useState("");
  const [requestPriority, setRequestPriority] = useState<"low" | "medium" | "high" | "critical">("medium");
  const [resolveNotes, setResolveNotes] = useState("");

  // Queries
  const statsQuery = trpc.admin.getStats.useQuery(undefined, { refetchInterval: 30000 });
  const nodesQuery = trpc.admin.listNodes.useQuery({
      domain: domainFilter === "all" ? undefined : domainFilter,
      staleness: stalenessFilter,
      templateId: templateFilter,
      sortBy,
      sortDir,
      search: debouncedSearch.trim() || undefined,
    }, { placeholderData: keepPreviousData });
  const templatesQuery = trpc.admin.listTemplates.useQuery();
  const requestsQuery = trpc.admin.listRequests.useQuery({ status: requestStatusFilter }, { placeholderData: keepPreviousData });
  const feedbackQuery = trpc.admin.listFeedback.useQuery({ status: "open" });

  const utils = trpc.useUtils();

  // Mutations
  const createRequestMutation = trpc.admin.createRequest.useMutation({
    onSuccess: () => {
      toast.success("Verification request created.");
      utils.admin.listRequests.invalidate();
      utils.admin.listNodes.invalidate();
      setRequestModal(null);
      setRequestNotes("");
    },
    onError: () => toast.error("Failed to create request."),
  });

  const resolveRequestMutation = trpc.admin.resolveRequest.useMutation({
    onSuccess: () => {
      toast.success("Request updated.");
      utils.admin.listRequests.invalidate();
      setResolveModal(null);
      setResolveNotes("");
    },
    onError: () => toast.error("Failed to update request."),
  });

  const markVerifiedMutation = trpc.admin.markNodeVerified.useMutation({
    onSuccess: () => {
      toast.success("Node marked as verified.");
      utils.admin.listNodes.invalidate();
      utils.admin.getStats.invalidate();
      utils.admin.listRequests.invalidate();
    },
    onError: () => toast.error("Failed to mark as verified."),
  });

  const bulkVerifiedMutation = trpc.admin.bulkMarkVerified.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.count} nodes marked as verified.`);
      setSelectedNodeIds(new Set());
      utils.admin.listNodes.invalidate();
      utils.admin.getStats.invalidate();
    },
    onError: () => toast.error("Bulk action failed."),
  });

  const updateFeedbackMutation = trpc.admin.updateFeedbackStatus.useMutation({
    onSuccess: () => {
      toast.success("Feedback status updated.");
      utils.admin.listFeedback.invalidate();
      utils.admin.getStats.invalidate();
    },
  });

  // Sort toggle
  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortBy(col);
      setSortDir("desc");
    }
  };

  // Selection
  const nodes = nodesQuery.data ?? [];
  const allSelected = nodes.length > 0 && nodes.every(n => selectedNodeIds.has(n.id));
  const toggleAll = () => {
    if (allSelected) setSelectedNodeIds(new Set());
    else setSelectedNodeIds(new Set(nodes.map(n => n.id)));
  };
  const toggleNode = (id: number) => {
    setSelectedNodeIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const stats = statsQuery.data;

  // Auth guard
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-4">
        <ShieldCheck className="h-12 w-12 text-muted-foreground" />
        <h1 className="font-display text-2xl font-semibold">Admin Access Required</h1>
        <p className="text-muted-foreground max-w-sm">
          This dashboard is restricted to administrators. Please sign in with an admin account.
        </p>
        <Button onClick={() => navigate("/")} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Haki Navigator
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-screen-xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-smooth"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm">Haki Navigator</span>
            </button>
            <span className="text-muted-foreground/40">/</span>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span className="font-semibold text-sm">Knowledge Freshness</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => {
                utils.admin.getStats.invalidate();
                utils.admin.listNodes.invalidate();
                utils.admin.listRequests.invalidate();
                toast.success("Data refreshed.");
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Badge variant="outline" className="text-xs gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </Badge>
          </div>
        </div>
      </header>

      <main className="max-w-screen-xl mx-auto px-6 py-8 space-y-8">

        {/* ── Admin Tools Navigation ─────────────────────────────────────── */}
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Admin Tools</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {ADMIN_TOOLS.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="flex items-start gap-2.5 rounded-lg border border-border bg-card px-3 py-2.5 text-sm hover:border-primary/40 hover:bg-accent transition-smooth"
              >
                <span className="text-muted-foreground mt-0.5">{tool.icon}</span>
                <span className="min-w-0">
                  <span className="block font-medium text-foreground truncate">{tool.label}</span>
                  <span className="block text-xs text-muted-foreground truncate">{tool.description}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* ── Overview Stats ─────────────────────────────────────────────── */}
        <section className="space-y-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">Knowledge Freshness Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Monitor and maintain the accuracy of all journey guidance across Kenya's institutional domains.
            </p>
          </div>

          {statsQuery.isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
          ) : statsQuery.isError ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5 flex items-center justify-between gap-3">
              <p className="text-sm text-foreground">Couldn't load dashboard stats — this is a connection problem, not a sign of zero activity.</p>
              <Button variant="outline" size="sm" onClick={() => statsQuery.refetch()} className="gap-1.5 shrink-0">
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </Button>
            </div>
          ) : stats ? (
            <>
              {/* Freshness health bar */}
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Overall Freshness Score</p>
                    <p className="text-xs text-muted-foreground">Based on {stats.totalNodes} action steps across {stats.totalTemplates} journeys</p>
                  </div>
                  <div className="text-right">
                    <p className={cn(
                      "text-3xl font-bold font-display",
                      stats.stalenessScore >= 80 ? "text-emerald-600" :
                      stats.stalenessScore >= 60 ? "text-amber-600" :
                      stats.stalenessScore >= 40 ? "text-orange-600" : "text-red-600"
                    )}>
                      {stats.stalenessScore}%
                    </p>
                    <p className="text-xs text-muted-foreground">health score</p>
                  </div>
                </div>
                <div className="flex gap-1 h-3 rounded-full overflow-hidden">
                  {stats.freshnessCounts.fresh > 0 && (
                    <div
                      className="bg-emerald-400 transition-all"
                      style={{ width: `${(stats.freshnessCounts.fresh / stats.totalNodes) * 100}%` }}
                      title={`Fresh: ${stats.freshnessCounts.fresh}`}
                    />
                  )}
                  {stats.freshnessCounts.aging > 0 && (
                    <div
                      className="bg-amber-400 transition-all"
                      style={{ width: `${(stats.freshnessCounts.aging / stats.totalNodes) * 100}%` }}
                      title={`Aging: ${stats.freshnessCounts.aging}`}
                    />
                  )}
                  {stats.freshnessCounts.stale > 0 && (
                    <div
                      className="bg-orange-400 transition-all"
                      style={{ width: `${(stats.freshnessCounts.stale / stats.totalNodes) * 100}%` }}
                      title={`Stale: ${stats.freshnessCounts.stale}`}
                    />
                  )}
                  {stats.freshnessCounts.critical > 0 && (
                    <div
                      className="bg-red-400 transition-all"
                      style={{ width: `${(stats.freshnessCounts.critical / stats.totalNodes) * 100}%` }}
                      title={`Critical: ${stats.freshnessCounts.critical}`}
                    />
                  )}
                </div>
                <div className="flex gap-4 mt-2">
                  {(["fresh", "aging", "stale", "critical"] as StalenessLabel[]).map(tier => (
                    <button
                      key={tier}
                      onClick={() => setStalenessFilter(stalenessFilter === tier ? "all" : tier)}
                      className={cn(
                        "flex items-center gap-1.5 text-xs transition-smooth",
                        stalenessFilter === tier ? "opacity-100" : "opacity-60 hover:opacity-90"
                      )}
                    >
                      <span className={cn("h-2 w-2 rounded-full", {
                        "bg-emerald-400": tier === "fresh",
                        "bg-amber-400": tier === "aging",
                        "bg-orange-400": tier === "stale",
                        "bg-red-400": tier === "critical",
                      })} />
                      <span className="capitalize">{tier}</span>
                      <span className="font-semibold">{stats.freshnessCounts[tier]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Stat cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                <StatCard
                  label="Action Steps"
                  value={stats.totalNodes}
                  sub={`across ${stats.totalTemplates} journeys`}
                  icon={<Layers className="h-5 w-5" />}
                />
                <StatCard
                  label="Open Requests"
                  value={stats.openVerificationRequests}
                  sub="pending review"
                  icon={<ClipboardList className="h-5 w-5" />}
                  color={stats.openVerificationRequests > 0 ? "text-amber-600" : "text-emerald-600"}
                  urgent={stats.openVerificationRequests > 5}
                />
                <StatCard
                  label="Open Feedback"
                  value={stats.openFeedback}
                  sub="user corrections"
                  icon={<MessageSquare className="h-5 w-5" />}
                  color={stats.openFeedback > 0 ? "text-amber-600" : "text-emerald-600"}
                  urgent={stats.openFeedback > 10}
                />
                <StatCard
                  label="Active Journeys"
                  value={stats.activeJourneys}
                  sub="in progress"
                  icon={<BookOpen className="h-5 w-5" />}
                />
                <StatCard
                  label="Total Users"
                  value={stats.totalUsers}
                  sub="registered accounts"
                  icon={<Users className="h-5 w-5" />}
                />
              </div>
            </>
          ) : null}
        </section>

        {/* ── Tabs ───────────────────────────────────────────────────────── */}
        <Tabs defaultValue="nodes">
          <TabsList className="bg-muted/60 rounded-xl p-1">
            <TabsTrigger value="nodes" className="rounded-lg text-sm gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              Action Steps
              {stats && (stats.freshnessCounts.stale + stats.freshnessCounts.critical) > 0 && (
                <span className="ml-1 rounded-full bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 leading-none">
                  {stats.freshnessCounts.stale + stats.freshnessCounts.critical}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="templates" className="rounded-lg text-sm gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              Journeys
            </TabsTrigger>
            <TabsTrigger value="requests" className="rounded-lg text-sm gap-1.5">
              <ClipboardList className="h-3.5 w-3.5" />
              Requests
              {stats && stats.openVerificationRequests > 0 && (
                <span className="ml-1 rounded-full bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 leading-none">
                  {stats.openVerificationRequests}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="feedback" className="rounded-lg text-sm gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              Feedback
              {stats && stats.openFeedback > 0 && (
                <span className="ml-1 rounded-full bg-blue-500 text-white text-[10px] font-bold px-1.5 py-0.5 leading-none">
                  {stats.openFeedback}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ── Action Steps Tab ─────────────────────────────────────────── */}
          <TabsContent value="nodes" className="mt-6 space-y-4">
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search steps, institutions..."
                  className="pl-9 text-sm"
                />
              </div>
              <Select value={domainFilter} onValueChange={setDomainFilter}>
                <SelectTrigger className="w-40 text-sm">
                  <SelectValue placeholder="All domains" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All domains</SelectItem>
                  {["government", "legal", "healthcare", "education", "employment", "business", "finance", "housing", "immigration"].map(d => (
                    <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={stalenessFilter} onValueChange={(v) => setStalenessFilter(v as any)}>
                <SelectTrigger className="w-36 text-sm">
                  <SelectValue placeholder="All freshness" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All freshness</SelectItem>
                  <SelectItem value="fresh">Fresh only</SelectItem>
                  <SelectItem value="aging">Aging</SelectItem>
                  <SelectItem value="stale">Stale</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={templateFilter?.toString() ?? "all"}
                onValueChange={(v) => setTemplateFilter(v === "all" ? undefined : Number(v))}
              >
                <SelectTrigger className="w-44 text-sm">
                  <SelectValue placeholder="All journeys" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All journeys</SelectItem>
                  {(templatesQuery.data ?? []).map((t: any) => (
                    <SelectItem key={t.id} value={t.id.toString()}>{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Bulk actions */}
              {selectedNodeIds.size > 0 && (
                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-xs text-muted-foreground">{selectedNodeIds.size} selected</span>
                  <Button
                    size="sm"
                    className="gap-1.5 text-xs bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() => bulkVerifiedMutation.mutate({ nodeIds: Array.from(selectedNodeIds) })}
                    disabled={bulkVerifiedMutation.isPending}
                  >
                    {bulkVerifiedMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCheck className="h-3.5 w-3.5" />
                    )}
                    Mark verified
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs"
                    onClick={() => setSelectedNodeIds(new Set())}
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>

            {/* Table */}
            <div className="rounded-2xl border border-border overflow-hidden">
              {/* Table header */}
              <div className="bg-muted/40 border-b border-border px-4 py-3 grid grid-cols-[auto_1fr_auto_auto_auto_auto_auto] gap-3 items-center text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={toggleAll}
                  className="opacity-70"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto justify-start p-0 gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:bg-transparent hover:text-foreground"
                  onClick={() => handleSort("title")}
                >
                  Step
                  <SortIcon active={sortBy === "title"} dir={sortDir} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto justify-start p-0 gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:bg-transparent hover:text-foreground"
                  onClick={() => handleSort("domain")}
                >
                  Domain
                  <SortIcon active={sortBy === "domain"} dir={sortDir} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto justify-start p-0 gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:bg-transparent hover:text-foreground"
                  onClick={() => handleSort("lastVerifiedAt")}
                >
                  Last Verified
                  <SortIcon active={sortBy === "lastVerifiedAt"} dir={sortDir} />
                </Button>
                <span>Freshness</span>
                <span>Requests</span>
                <span>Actions</span>
              </div>

              {/* Rows */}
              {nodesQuery.isLoading ? (
                <div className="divide-y divide-border">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="px-4 py-3 grid grid-cols-[auto_1fr_auto_auto_auto_auto_auto] gap-3 items-center">
                      <Skeleton className="h-4 w-4 rounded" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3.5 w-48" />
                        <Skeleton className="h-3 w-32" />
                      </div>
                      <Skeleton className="h-5 w-20 rounded-full" />
                      <Skeleton className="h-3.5 w-16" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                      <Skeleton className="h-5 w-8 rounded-full" />
                      <Skeleton className="h-7 w-20 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : nodesQuery.isError ? (
                <div className="py-16 text-center">
                  <AlertTriangle className="h-10 w-10 text-destructive mx-auto mb-3" />
                  <p className="font-semibold text-foreground">Couldn't load action steps</p>
                  <p className="text-sm text-muted-foreground mt-1">This is a connection problem, not a sign there's nothing here.</p>
                  <Button variant="outline" size="sm" onClick={() => nodesQuery.refetch()} className="gap-1.5 mt-4">
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </Button>
                </div>
              ) : nodes.length === 0 ? (
                <div className="py-16 text-center">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                  <p className="font-semibold text-foreground">All steps are fresh</p>
                  <p className="text-sm text-muted-foreground mt-1">No steps match the current filters.</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {nodes.map((node: any) => {
                    const cfg = STALENESS_CONFIG[node.staleness as StalenessLabel];
                    const isSelected = selectedNodeIds.has(node.id);
                    return (
                      <div
                        key={node.id}
                        className={cn(
                          "px-4 py-3 grid grid-cols-[auto_1fr_auto_auto_auto_auto_auto] gap-3 items-center hover:bg-muted/30 transition-smooth",
                          isSelected && "bg-primary/5",
                          node.staleness === "critical" && "bg-red-50/30",
                        )}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleNode(node.id)}
                        />

                        {/* Step info */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground font-mono shrink-0">
                              #{node.stepNumber}
                            </span>
                            <p className="text-sm font-medium text-foreground truncate">{node.title}</p>
                            {node.hasOpenRequest && (
                              <span className="shrink-0 h-1.5 w-1.5 rounded-full bg-amber-500" title="Has open request" />
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate mt-0.5 flex items-center gap-1">
                            <Building2 className="h-3 w-3 shrink-0" />
                            {node.institution}
                            <span className="mx-1 text-border">·</span>
                            <span className="truncate">{node.templateTitle}</span>
                          </p>
                        </div>

                        {/* Domain */}
                        <DomainBadge domain={node.templateDomain as Domain} size="sm" />

                        {/* Last verified */}
                        <div className="text-right">
                          <p className="text-xs font-medium text-foreground">
                            {node.daysSince === 9999 ? "Never" : `${node.daysSince}d ago`}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {node.lastVerifiedAt
                              ? new Date(node.lastVerifiedAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })
                              : "—"}
                          </p>
                        </div>

                        {/* Freshness badge */}
                        <StalenessBadge tier={node.staleness as StalenessLabel} />

                        {/* Open requests count */}
                        <div className="text-center">
                          {node.openRequests.length > 0 ? (
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">
                              {node.openRequests.length}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/30 text-xs">—</span>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-xs gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                            onClick={() => markVerifiedMutation.mutate({ nodeId: node.id })}
                            disabled={markVerifiedMutation.isPending}
                            title="Mark as verified now"
                          >
                            {markVerifiedMutation.isPending ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            Verify
                          </Button>
                          {(node.staleness === "stale" || node.staleness === "critical") && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2.5 text-xs gap-1 text-primary border-primary/30 hover:bg-primary/5"
                              onClick={() => setAiDraftModal({
                                nodeId: node.id,
                                nodeTitle: node.title,
                                templateTitle: node.templateTitle,
                                staleness: node.staleness,
                                daysSince: node.daysSince,
                              })}
                              title="Generate AI draft for this step"
                            >
                              <Sparkles className="h-3 w-3" />
                              AI Draft
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-xs gap-1"
                            onClick={() => {
                              setRequestModal({ nodeId: node.id, nodeTitle: node.title, templateId: node.templateId });
                              setRequestPriority(
                                node.staleness === "critical" ? "critical" :
                                node.staleness === "stale" ? "high" : "medium"
                              );
                            }}
                            title="Flag for re-verification"
                          >
                            <Flag className="h-3 w-3" />
                            Flag
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Footer */}
              {nodes.length > 0 && (
                <div className="bg-muted/20 border-t border-border px-4 py-2 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Showing {nodes.length} step{nodes.length !== 1 ? "s" : ""}
                    {selectedNodeIds.size > 0 && ` · ${selectedNodeIds.size} selected`}
                  </p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {(["fresh", "aging", "stale", "critical"] as StalenessLabel[]).map(tier => {
                      const count = nodes.filter((n: any) => n.staleness === tier).length;
                      if (count === 0) return null;
                      return (
                        <span key={tier} className="flex items-center gap-1">
                          <span className={cn("h-2 w-2 rounded-full", {
                            "bg-emerald-400": tier === "fresh",
                            "bg-amber-400": tier === "aging",
                            "bg-orange-400": tier === "stale",
                            "bg-red-400": tier === "critical",
                          })} />
                          {count} {tier}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* ── Journeys Tab ─────────────────────────────────────────────── */}
          <TabsContent value="templates" className="mt-6">
            <div className="rounded-2xl border border-border overflow-hidden">
              <div className="bg-muted/40 border-b border-border px-4 py-3 grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                <span>Journey</span>
                <span>Domain</span>
                <span>Steps</span>
                <span>Worst Freshness</span>
                <span>Breakdown</span>
              </div>
              {templatesQuery.isLoading ? (
                <div className="divide-y divide-border">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="px-4 py-4 grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 items-center">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-5 w-20 rounded-full" />
                      <Skeleton className="h-4 w-8" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                      <Skeleton className="h-3 w-32 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {(templatesQuery.data ?? []).map((t: any) => (
                    <div key={t.id} className={cn(
                      "px-4 py-4 grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 items-center hover:bg-muted/20 transition-smooth",
                      t.worstStaleness === "critical" && "bg-red-50/20"
                    )}>
                      <div>
                        <p className="text-sm font-medium text-foreground">{t.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{t.description?.slice(0, 80)}…</p>
                      </div>
                      <DomainBadge domain={t.domain as Domain} size="sm" />
                      <span className="text-sm font-semibold text-foreground text-center">{t.nodeCount}</span>
                      <StalenessBadge tier={t.worstStaleness as StalenessLabel} />
                      {/* Mini bar */}
                      <div className="flex gap-0.5 h-2 w-32 rounded-full overflow-hidden">
                        {t.freshnessCounts.fresh > 0 && (
                          <div className="bg-emerald-400" style={{ width: `${(t.freshnessCounts.fresh / t.nodeCount) * 100}%` }} />
                        )}
                        {t.freshnessCounts.aging > 0 && (
                          <div className="bg-amber-400" style={{ width: `${(t.freshnessCounts.aging / t.nodeCount) * 100}%` }} />
                        )}
                        {t.freshnessCounts.stale > 0 && (
                          <div className="bg-orange-400" style={{ width: `${(t.freshnessCounts.stale / t.nodeCount) * 100}%` }} />
                        )}
                        {t.freshnessCounts.critical > 0 && (
                          <div className="bg-red-400" style={{ width: `${(t.freshnessCounts.critical / t.nodeCount) * 100}%` }} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* ── Verification Requests Tab ─────────────────────────────────── */}
          <TabsContent value="requests" className="mt-6 space-y-4">
            {/* Request status filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">Status:</span>
              {(["open", "in_review", "resolved", "dismissed", "all"] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setRequestStatusFilter(s)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium transition-smooth capitalize",
                    requestStatusFilter === s
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  )}
                >
                  {s.replace("_", " ")}
                </button>
              ))}
            </div>
            {requestsQuery.isLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
              </div>
            ) : requestsQuery.isError ? (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 py-16 text-center">
                <AlertTriangle className="h-10 w-10 text-destructive mx-auto mb-3" />
                <p className="font-semibold text-foreground">Couldn't load requests</p>
                <p className="text-sm text-muted-foreground mt-1">This is a connection problem, not a sign there's nothing to review.</p>
                <Button variant="outline" size="sm" onClick={() => requestsQuery.refetch()} className="gap-1.5 mt-4">
                  <RefreshCw className="h-3.5 w-3.5" /> Retry
                </Button>
              </div>
            ) : (requestsQuery.data ?? []).length === 0 ? (
              <div className="rounded-2xl border border-border py-16 text-center">
                <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                <p className="font-semibold text-foreground">No open verification requests</p>
                <p className="text-sm text-muted-foreground mt-1">All requests have been resolved.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(requestsQuery.data ?? []).map((req: any) => (
                  <div key={req.id} className="rounded-2xl border border-border bg-card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <PriorityBadge priority={req.priority} />
                          <span className="text-xs text-muted-foreground">
                            {new Date(req.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
                          </span>
                          {req.requester?.name && (
                            <span className="text-xs text-muted-foreground">by {req.requester.name}</span>
                          )}
                        </div>
                        {req.node && (
                          <p className="text-sm font-medium text-foreground">
                            Step #{req.node.stepNumber}: {req.node.title}
                          </p>
                        )}
                        {req.template && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <BookOpen className="h-3 w-3" />
                            {req.template.title}
                            <span className="mx-1">·</span>
                            <span className="capitalize">{req.template.domain}</span>
                          </p>
                        )}
                        {req.notes && (
                          <p className="text-sm text-foreground bg-muted/40 rounded-lg px-3 py-2 mt-2">
                            {req.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {req.node && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2.5 text-xs gap-1 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                            onClick={() => markVerifiedMutation.mutate({ nodeId: req.node.id })}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Mark verified
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-xs gap-1 text-muted-foreground"
                          onClick={() => setResolveModal({ requestId: req.id, action: "resolved" })}
                        >
                          <CheckCheck className="h-3 w-3" />
                          Resolve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-xs gap-1 text-muted-foreground"
                          onClick={() => resolveRequestMutation.mutate({ requestId: req.id, status: "dismissed" })}
                        >
                          <X className="h-3 w-3" />
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ── Feedback Tab ─────────────────────────────────────────────── */}
          <TabsContent value="feedback" className="mt-6 space-y-3">
            {feedbackQuery.isLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
              </div>
            ) : feedbackQuery.isError ? (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 py-16 text-center">
                <AlertTriangle className="h-10 w-10 text-destructive mx-auto mb-3" />
                <p className="font-semibold text-foreground">Couldn't load feedback</p>
                <p className="text-sm text-muted-foreground mt-1">This is a connection problem, not a sign there's nothing to review.</p>
                <Button variant="outline" size="sm" onClick={() => feedbackQuery.refetch()} className="gap-1.5 mt-4">
                  <RefreshCw className="h-3.5 w-3.5" /> Retry
                </Button>
              </div>
            ) : (feedbackQuery.data ?? []).length === 0 ? (
              <div className="rounded-2xl border border-border py-16 text-center">
                <MessageSquare className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="font-semibold text-foreground">No open feedback</p>
                <p className="text-sm text-muted-foreground mt-1">All user corrections have been reviewed.</p>
              </div>
            ) : (
              (feedbackQuery.data ?? []).map((fb: any) => (
                <div key={fb.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="text-xs capitalize">{fb.type}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {new Date(fb.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
                        </span>
                      </div>
                      {fb.node && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Layers className="h-3 w-3" />
                          Re: {fb.node.title}
                        </p>
                      )}
                      <p className="text-sm text-foreground">{fb.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => updateFeedbackMutation.mutate({ feedbackId: fb.id, status: "reviewed" })}
                      >
                        Reviewed
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                        onClick={() => updateFeedbackMutation.mutate({ feedbackId: fb.id, status: "resolved" })}
                      >
                        Resolve
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* ── Create Verification Request Modal ──────────────────────────── */}
      <Dialog open={!!requestModal} onOpenChange={(v) => !v && setRequestModal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5 text-amber-500" />
              Flag for Re-verification
            </DialogTitle>
          </DialogHeader>
          {requestModal && (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted/40 px-3 py-2.5 text-sm">
                <p className="font-medium text-foreground">{requestModal.nodeTitle}</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Priority</label>
                <Select value={requestPriority} onValueChange={(v) => setRequestPriority(v as any)}>
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low — schedule for next cycle</SelectItem>
                    <SelectItem value="medium">Medium — within 30 days</SelectItem>
                    <SelectItem value="high">High — within 7 days</SelectItem>
                    <SelectItem value="critical">Critical — immediate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Notes</label>
                <Textarea
                  value={requestNotes}
                  onChange={e => setRequestNotes(e.target.value)}
                  placeholder="What needs to be checked? e.g. Fee may have changed, office relocated, new regulation..."
                  rows={3}
                  className="text-sm"
                />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setRequestModal(null)}>
                  Cancel
                </Button>
                <Button
                  className="flex-1 gap-1.5 bg-amber-600 text-white hover:bg-amber-700"
                  onClick={() => createRequestMutation.mutate({
                    nodeId: requestModal.nodeId,
                    templateId: requestModal.templateId,
                    priority: requestPriority,
                    notes: requestNotes,
                  })}
                  disabled={!requestNotes.trim() || createRequestMutation.isPending}
                >
                  {createRequestMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Flag className="h-3.5 w-3.5" />
                  )}
                  Create request
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Resolve Request Modal ─────────────────────────────────────────── */}
      <Dialog open={!!resolveModal} onOpenChange={(v) => !v && setResolveModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Resolve Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              value={resolveNotes}
              onChange={e => setResolveNotes(e.target.value)}
              placeholder="Optional: describe what was verified or why this is being resolved..."
              rows={3}
              className="text-sm"
            />
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setResolveModal(null)}>
                Cancel
              </Button>
              <Button
                className="flex-1 gap-1.5"
                onClick={() => resolveModal && resolveRequestMutation.mutate({
                  requestId: resolveModal.requestId,
                  status: resolveModal.action,
                  resolvedNotes: resolveNotes || undefined,
                })}
                disabled={resolveRequestMutation.isPending}
              >
                {resolveRequestMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5" />
                )}
                Confirm resolve
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Draft Modal */}
      {aiDraftModal && (
        <AIDraftModal
          open={!!aiDraftModal}
          onClose={() => setAiDraftModal(null)}
          nodeId={aiDraftModal.nodeId}
          nodeTitle={aiDraftModal.nodeTitle}
          templateTitle={aiDraftModal.templateTitle}
          staleness={aiDraftModal.staleness}
          daysSince={aiDraftModal.daysSince}
          onAccepted={() => {
            utils.admin.listNodes.invalidate();
            utils.admin.getStats.invalidate();
            setAiDraftModal(null);
          }}
        />
      )}
    </div>
  );
}
