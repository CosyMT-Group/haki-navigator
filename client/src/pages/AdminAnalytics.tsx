import React, { useState } from "react";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart3,
  TrendingUp,
  Search,
  Activity,
  FileText,
  Zap,
  Users,
  CheckCircle2,
  Clock,
  RefreshCw,
  Download,
  AlertTriangle,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { OrganizationAnalyticsDashboard } from "@/components/OrganizationAnalyticsDashboard";

// A load failure previously fell through to each stat's `?? "0"` fallback --
// a genuinely quiet platform and a broken analytics query looked identical.
// Renders a real "--" instead of a fabricated zero when a query errors.
function AnalyticsLoadError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 py-10 text-center px-4">
      <AlertTriangle className="w-5 h-5 text-destructive" />
      <div>
        <p className="text-sm font-medium text-foreground">Couldn't load {label} right now.</p>
        <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's no activity.</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
        <RefreshCw className="w-3.5 h-3.5" />
        Try again
      </Button>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="p-5 flex items-center gap-4">
        <div className={cn("w-11 h-11 rounded-2xl flex items-center justify-center shrink-0", color)}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-2xl font-black text-foreground leading-none">{value}</p>
          <p className="text-xs font-semibold text-muted-foreground mt-0.5 uppercase tracking-wide">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Simple bar chart (CSS-only, no external chart library) ──────────────────
function SimpleBarChart({ data, labelKey, valueKey }: {
  data: Array<Record<string, string | number>>;
  labelKey: string;
  valueKey: string;
}) {
  if (!data.length) return <p className="text-sm text-muted-foreground py-6 text-center">No data available.</p>;
  const max = Math.max(...data.map(d => Number(d[valueKey])), 1);
  return (
    <div className="space-y-2">
      {data.map((row, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground w-36 truncate shrink-0">{String(row[labelKey])}</span>
          <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${(Number(row[valueKey]) / max) * 100}%` }}
            />
          </div>
          <span className="text-xs font-bold text-foreground w-8 text-right shrink-0">{row[valueKey]}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Engagement timeline (sparkline-style) ────────────────────────────────────
function TimelineChart({ data }: { data: Array<{ day: string; count: number }> }) {
  if (!data.length) return <p className="text-sm text-muted-foreground py-6 text-center">No data available.</p>;
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="space-y-1">
      <div className="flex items-end gap-0.5 h-32">
        {data.map((d, i) => (
          <div
            key={i}
            className="flex-1 bg-primary/80 rounded-t hover:bg-primary transition-colors cursor-default"
            style={{ height: `${(d.count / max) * 100}%`, minHeight: "2px" }}
            title={`${d.day}: ${d.count} events`}
          />
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>{data[0]?.day}</span>
        <span>{data[data.length - 1]?.day}</span>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminAnalytics() {
  const [activeTab, setActiveTab] = useState("overview");
  const [isGenerating, setIsGenerating] = useState(false);

  const dashboardQuery = trpc.analytics.adminGetDashboard.useQuery(undefined, {
    staleTime: 60 * 1000,
  });
  const funnelQuery = trpc.analytics.adminGetJourneyFunnel.useQuery(undefined, {
    enabled: activeTab === "funnel",
    staleTime: 60 * 1000,
  });
  const searchTrendsQuery = trpc.analytics.adminGetSearchTrends.useQuery(undefined, {
    enabled: activeTab === "search",
    staleTime: 60 * 1000,
  });
  const timelineQuery = trpc.analytics.adminGetEngagementTimeline.useQuery(undefined, {
    enabled: activeTab === "timeline",
    staleTime: 60 * 1000,
  });
  const snapshotsQuery = trpc.analytics.adminListSnapshots.useQuery(undefined, {
    enabled: activeTab === "snapshots",
    staleTime: 30 * 1000,
  });

  const generateSnapshotMutation = trpc.analytics.adminGenerateSnapshot.useMutation({
    onSuccess: () => {
      snapshotsQuery.refetch();
      setIsGenerating(false);
    },
    onError: (err) => {
      setIsGenerating(false);
      toast.error(`Could not generate snapshot: ${err.message}`);
    },
  });

  const dashboard = dashboardQuery.data;
  const funnel = funnelQuery.data ?? [];
  const searchTrends = searchTrendsQuery.data ?? [];
  const timeline = timelineQuery.data ?? [];
  const snapshots = snapshotsQuery.data ?? [];

  const handleGenerateSnapshot = () => {
    setIsGenerating(true);
    generateSnapshotMutation.mutate({ reportType: "weekly_summary" });
  };

  // ── Journey state labels ───────────────────────────────────────────────────
  const stateLabels: Record<string, string> = {
    S1_SITUATION_RECEIVED: "Situation Received",
    S2_JOURNEY_PRESENTED: "Journey Presented",
    S2A_DISAMBIGUATION: "Disambiguation",
    S3_JOURNEY_STARTED: "Journey Started",
    S3A_BLOCKED: "Blocked",
    S4_JOURNEY_PAUSED: "Paused",
    S5_JOURNEY_COMPLETE: "Completed",
  };

  return (
      <div className="container py-8 max-w-5xl">
        <ContextualBackButton fallbackHref="/admin" />

        {/* Header */}
        <div className="flex items-center justify-between mb-6 mt-4">
          <div>
            <h1 className="text-2xl font-black text-foreground tracking-tight">Analytics & Reporting</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Platform-wide usage intelligence and reporting</p>
          </div>
          <Badge variant="outline" className="text-xs font-semibold uppercase tracking-wide">
            Admin Only
          </Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6 flex-wrap h-auto gap-1">
            <TabsTrigger value="overview" className="gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" /> Overview
            </TabsTrigger>
            <TabsTrigger value="funnel" className="gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> Journey Funnel
            </TabsTrigger>
            <TabsTrigger value="search" className="gap-1.5">
              <Search className="w-3.5 h-3.5" /> Search Trends
            </TabsTrigger>
            <TabsTrigger value="timeline" className="gap-1.5">
              <Activity className="w-3.5 h-3.5" /> Engagement
            </TabsTrigger>
            <TabsTrigger value="organizations" className="gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" /> Organizations
            </TabsTrigger>
            <TabsTrigger value="snapshots" className="gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Snapshots
            </TabsTrigger>
          </TabsList>

          {/* ── Overview ── */}
          <TabsContent value="overview">
            {dashboardQuery.isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-24 rounded-2xl skeleton" />
                ))}
              </div>
            ) : dashboardQuery.isError ? (
              <AnalyticsLoadError label="the dashboard overview" onRetry={() => dashboardQuery.refetch()} />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <StatCard
                  label="Total Events"
                  value={dashboard?.totalEvents.toLocaleString() ?? "0"}
                  icon={Zap}
                  color="bg-primary/10 text-primary"
                />
                <StatCard
                  label="Journeys Started"
                  value={dashboard?.journeysStarted.toLocaleString() ?? "0"}
                  icon={TrendingUp}
                  color="bg-blue-50 text-blue-600"
                />
                <StatCard
                  label="Journeys Completed"
                  value={dashboard?.journeysCompleted.toLocaleString() ?? "0"}
                  icon={CheckCircle2}
                  color="bg-green-50 text-green-600"
                />
                <StatCard
                  label="Total Searches"
                  value={dashboard?.totalSearches.toLocaleString() ?? "0"}
                  icon={Search}
                  color="bg-amber-50 text-amber-600"
                />
                <StatCard
                  label="Resources Viewed"
                  value={dashboard?.resourcesViewed.toLocaleString() ?? "0"}
                  icon={FileText}
                  color="bg-violet-50 text-violet-600"
                />
                <StatCard
                  label="Reports Filed (24h)"
                  value={dashboard?.reportsFiledToday.toLocaleString() ?? "0"}
                  icon={Users}
                  color="bg-rose-50 text-rose-600"
                />
              </div>
            )}

            {/* Completion rate */}
            {dashboard && dashboard.journeysStarted > 0 && (
              <Card className="mt-6">
                <CardContent className="p-5">
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-2">
                    Journey Completion Rate
                  </p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full transition-all"
                        style={{
                          width: `${Math.min(
                            (dashboard.journeysCompleted / dashboard.journeysStarted) * 100,
                            100
                          ).toFixed(1)}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-black text-foreground w-16 text-right">
                      {((dashboard.journeysCompleted / dashboard.journeysStarted) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {dashboard.journeysCompleted.toLocaleString()} completed of {dashboard.journeysStarted.toLocaleString()} started
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ── Journey Funnel ── */}
          <TabsContent value="funnel">
            <Card>
              <CardHeader className="pb-2">
                <h2 className="text-sm font-black uppercase tracking-wide text-foreground">Journey State Distribution</h2>
                <p className="text-xs text-muted-foreground">All active journeys grouped by current state</p>
              </CardHeader>
              <CardContent className="pt-2">
                {funnelQuery.isLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-7 rounded skeleton" />)}
                  </div>
                ) : funnelQuery.isError ? (
                  <AnalyticsLoadError label="the journey funnel" onRetry={() => funnelQuery.refetch()} />
                ) : (
                  <SimpleBarChart
                    data={funnel.map(r => ({
                      state: stateLabels[r.state] ?? r.state,
                      count: r.count,
                    }))}
                    labelKey="state"
                    valueKey="count"
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Search Trends ── */}
          <TabsContent value="search">
            <Card>
              <CardHeader className="pb-2">
                <h2 className="text-sm font-black uppercase tracking-wide text-foreground">Top Search Terms (Last 30 Days)</h2>
                <p className="text-xs text-muted-foreground">Most frequent search queries from users</p>
              </CardHeader>
              <CardContent className="pt-2">
                {searchTrendsQuery.isLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-7 rounded skeleton" />)}
                  </div>
                ) : searchTrendsQuery.isError ? (
                  <AnalyticsLoadError label="search trends" onRetry={() => searchTrendsQuery.refetch()} />
                ) : searchTrends.length === 0 ? (
                  <div className="py-10 text-center">
                    <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No search events tracked yet.</p>
                    <p className="text-xs text-muted-foreground mt-1">Search events are recorded when users submit queries.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {searchTrends.map((row, i) => (
                      <div key={i} className="flex items-center gap-3 py-1.5 border-b border-border/40 last:border-0">
                        <span className="text-xs font-bold text-muted-foreground w-5 shrink-0">#{i + 1}</span>
                        <span className="flex-1 text-sm text-foreground truncate">{row.query}</span>
                        <Badge variant="secondary" className="text-xs font-bold shrink-0">{row.count}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Engagement Timeline ── */}
          <TabsContent value="timeline">
            <Card>
              <CardHeader className="pb-2">
                <h2 className="text-sm font-black uppercase tracking-wide text-foreground">Daily Events (Last 30 Days)</h2>
                <p className="text-xs text-muted-foreground">Total platform events per day</p>
              </CardHeader>
              <CardContent className="pt-4">
                {timelineQuery.isLoading ? (
                  <div className="h-32 rounded skeleton" />
                ) : timelineQuery.isError ? (
                  <AnalyticsLoadError label="the engagement timeline" onRetry={() => timelineQuery.refetch()} />
                ) : timeline.length === 0 ? (
                  <div className="py-10 text-center">
                    <Activity className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No engagement events tracked yet.</p>
                  </div>
                ) : (
                  <>
                    <TimelineChart data={timeline} />
                    <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                      <div>
                        <p className="text-lg font-black text-foreground">
                          {Math.max(...timeline.map(d => d.count))}
                        </p>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Peak Day</p>
                      </div>
                      <div>
                        <p className="text-lg font-black text-foreground">
                          {Math.round(timeline.reduce((s, d) => s + d.count, 0) / timeline.length)}
                        </p>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Daily Avg</p>
                      </div>
                      <div>
                        <p className="text-lg font-black text-foreground">
                          {timeline.reduce((s, d) => s + d.count, 0).toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">30-Day Total</p>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="organizations">
            <div className="space-y-2">
              <h2 className="text-sm font-black uppercase tracking-wide text-foreground">Organization Announcement Engagement</h2>
              <p className="text-xs text-muted-foreground">Durable announcement event records across all organizations. Open a Business Directory profile to review one organization’s scoped analytics.</p>
              <OrganizationAnalyticsDashboard />
            </div>
          </TabsContent>

          {/* ── Snapshots ── */}
          <TabsContent value="snapshots">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wide text-foreground">Report Snapshots</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Generated weekly summary reports</p>
              </div>
              <Button
                size="sm"
                onClick={handleGenerateSnapshot}
                disabled={isGenerating || generateSnapshotMutation.isPending}
                className="gap-1.5"
              >
                {isGenerating ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Zap className="w-3.5 h-3.5" />
                )}
                Generate Weekly Snapshot
              </Button>
            </div>

            {snapshotsQuery.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 rounded-2xl skeleton" />)}
              </div>
            ) : snapshotsQuery.isError ? (
              <AnalyticsLoadError label="report snapshots" onRetry={() => snapshotsQuery.refetch()} />
            ) : snapshots.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-semibold text-foreground">No snapshots yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Click "Generate Weekly Snapshot" to create the first report.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {snapshots.map((snap) => {
                  const snapData = snap.data as any;
                  return (
                    <Card key={snap.id} className="hover:border-primary/30 transition-colors">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className="text-[10px] uppercase font-bold">
                                {snap.reportType.replace(/_/g, " ")}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {snap.periodStart} → {snap.periodEnd}
                              </span>
                            </div>
                            {snapData?.summary && (
                              <div className="flex flex-wrap gap-3 mt-2">
                                <span className="text-xs text-muted-foreground">
                                  <span className="font-bold text-foreground">{snapData.summary.totalEvents ?? 0}</span> events
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  <span className="font-bold text-foreground">{snapData.summary.journeysStarted ?? 0}</span> journeys started
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  <span className="font-bold text-foreground">{snapData.summary.journeysCompleted ?? 0}</span> completed
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
                              <Clock className="w-3 h-3" />
                              {format(new Date(snap.generatedAt), "MMM d, yyyy HH:mm")}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
  );
}
