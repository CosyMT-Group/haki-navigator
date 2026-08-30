/**
 * AdminOps — Operational Intelligence Dashboard
 * Phase 23: Haki Navigator
 *
 * 9-tab admin interface covering all 10 stages of the Operational Intelligence Framework.
 * DESIGN PRINCIPLE: Operational intelligence is always separate from official knowledge.
 */

import { useState } from "react";
import { trpc } from "../lib/trpc";
import { CKMBreadcrumb } from "../components/CKMBreadcrumb";
import {
  Activity, AlertTriangle, BarChart2, Brain, CheckCircle,
  Clock, Eye, Flag, MessageSquare, Shield, Signal, Star,
  TrendingUp, Users, Zap, RefreshCw, Filter,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { cn } from "../lib/utils";
import { useToast } from "../hooks/use-toast";

const TABS = [
  { id: "overview",     label: "Overview",      icon: Activity },
  { id: "signals",      label: "Signals",        icon: Signal },
  { id: "status",       label: "Status",         icon: Zap },
  { id: "experiences",  label: "Experiences",    icon: MessageSquare },
  { id: "performance",  label: "Performance",    icon: TrendingUp },
  { id: "changes",      label: "Changes",        icon: Flag },
  { id: "quality",      label: "Quality",        icon: Star },
  { id: "analytics",    label: "Analytics",      icon: BarChart2 },
  { id: "ai",           label: "AI Learning",    icon: Brain },
];

function StatCard({ label, value, icon: Icon, color = "gray", sub }: {
  label: string; value: string | number; icon: any; color?: string; sub?: string;
}) {
  const colors: Record<string, string> = {
    green:  "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-900/50",
    red:    "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900/50",
    amber:  "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/50",
    blue:   "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/50",
    purple: "bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-900/50",
    gray:   "bg-muted text-muted-foreground border-border",
  };
  return (
    <div className={cn("rounded-xl border p-4", colors[color] ?? colors.gray)}>
      <div className="flex items-center gap-2 mb-1">
        <Icon className="w-4 h-4" />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <div className="text-2xl font-bold">{value}</div>
      {sub && <div className="text-xs opacity-70 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function AdminOps() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("overview");
  const [signalFilter, setSignalFilter] = useState("pending");
  const [changeFilter, setChangeFilter] = useState("pending_review");

  const { data: dashboard, isLoading, isError, refetch } = trpc.ops.getDashboardStats.useQuery(
    { jurisdictionCode: "KE" },
    { staleTime: 60 * 1000 }
  );

  const { data: signals, isLoading: signalsLoading, isError: signalsError, refetch: refetchSignals } = trpc.ops.listSignals.useQuery(
    { reviewStatus: signalFilter, jurisdictionCode: "KE", limit: 20 },
    { staleTime: 60 * 1000, placeholderData: (prev) => prev }
  );

  // ops_change_intelligence has no reviewStatus column in production (see
  // MASTER/10 ops/pcp reconciliation) — the changeFilter buttons below were
  // never able to filter against real data and are now a known, reported
  // limitation rather than a query that would error. The list itself is real
  // (jurisdiction-wide, unfiltered).
  const { data: changes, isLoading: changesLoading, isError: changesError, refetch: refetchChanges } = trpc.ops.listChangeIntelligence.useQuery(
    { jurisdictionCode: "KE", limit: 20 },
    { staleTime: 60 * 1000 }
  );

  const { data: aiPerf } = trpc.ops.getAIModelPerformance.useQuery(
    { jurisdictionCode: "KE", limit: 20 },
    { staleTime: 5 * 60 * 1000 }
  );

  const reviewSignal = trpc.ops.reviewSignal.useMutation({
    onSuccess: () => { refetchSignals(); toast({ title: "Signal reviewed" }); },
    onError: (err) => toast({ title: "Failed to review signal", description: err.message, variant: "destructive" }),
  });

  const statusDist = (dashboard?.statusDistribution as any[]) ?? [];
  const expStats   = dashboard?.experienceStats as any;
  const sigStats   = (dashboard?.signalStats as any[]) ?? [];
  const changeFlags = (dashboard?.changeFlags as any[]) ?? [];
  const aiEvents   = (dashboard?.aiLearningEvents as any[]) ?? [];

  const totalSignals      = sigStats.reduce((a: number, r: any) => a + Number(r.count), 0);
  const pendingSignals    = sigStats.filter((r: any) => r.reviewStatus === "pending").reduce((a: number, r: any) => a + Number(r.count), 0);
  const criticalSignals   = sigStats.filter((r: any) => r.severity === "critical" || r.severity === "emergency").reduce((a: number, r: any) => a + Number(r.count), 0);
  const pendingChanges    = changeFlags.reduce((a: number, r: any) => a + Number(r.count), 0);
  const totalAIEvents     = aiEvents.reduce((a: number, r: any) => a + Number(r.count), 0);
  const openEntities      = statusDist.filter((r: any) => r.operationalStatus === "open").reduce((a: number, r: any) => a + Number(r.count), 0);
  const closedEntities    = statusDist.filter((r: any) => r.operationalStatus !== "open").reduce((a: number, r: any) => a + Number(r.count), 0);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <CKMBreadcrumb
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Operational Intelligence" },
          ]}
        />

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Activity className="w-6 h-6 text-amber-500" />
              Operational Intelligence
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Real-world observations — separate from and never modifying official knowledge
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-card border border-border rounded-lg px-3 py-2">
              <Shield className="w-3.5 h-3.5 text-blue-500" />
              Knowledge integrity preserved
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Refresh
            </Button>
          </div>
        </div>

        {isError && (
          <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-3 flex items-center justify-between gap-3">
            <span className="text-sm text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
              Couldn't load dashboard stats — this is a connection problem, not zero activity.
            </span>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5 shrink-0">
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </Button>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap gap-1 h-auto bg-card border border-border p-1 rounded-xl">
            {TABS.map(tab => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg data-[state=active]:bg-foreground data-[state=active]:text-background"
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
                {tab.id === "signals" && pendingSignals > 0 && (
                  <span className="ml-1 bg-red-500 text-white text-[10px] rounded-full px-1.5 py-0.5 leading-none">
                    {pendingSignals}
                  </span>
                )}
                {tab.id === "changes" && pendingChanges > 0 && (
                  <span className="ml-1 bg-amber-500 text-white text-[10px] rounded-full px-1.5 py-0.5 leading-none">
                    {pendingChanges}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ── Overview ── */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Open Entities"    value={openEntities}    icon={CheckCircle} color="green" />
              <StatCard label="Disrupted"        value={closedEntities}  icon={AlertTriangle} color="amber" />
              <StatCard label="Pending Signals"  value={pendingSignals}  icon={Signal} color={pendingSignals > 0 ? "red" : "gray"} />
              <StatCard label="Change Flags"     value={pendingChanges}  icon={Flag} color={pendingChanges > 0 ? "amber" : "gray"} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Total Experiences" value={expStats?.totalExperiences ?? 0} icon={Users} color="blue" />
              <StatCard label="Avg Satisfaction"  value={expStats?.overallSatisfaction ? Number(expStats.overallSatisfaction).toFixed(1) + "/5" : "—"} icon={Star} color="purple" />
              <StatCard label="Concern Reports"   value={expStats?.alerts ?? 0} icon={AlertTriangle} color={expStats?.alerts > 0 ? "red" : "gray"} />
              <StatCard label="AI Learning Events" value={totalAIEvents} icon={Brain} color="blue" />
            </div>

            {/* Status distribution */}
            {statusDist.length > 0 && (
              <div className="bg-card rounded-xl border border-border p-4">
                <div className="text-sm font-semibold text-foreground mb-3">Entity Status Distribution</div>
                <div className="space-y-2">
                  {statusDist.map((row: any) => (
                    <div key={row.operationalStatus} className="flex items-center gap-3">
                      <div className="w-28 text-xs text-muted-foreground capitalize">
                        {row.operationalStatus.replace(/_/g, " ")}
                      </div>
                      <div className="flex-1 bg-muted rounded-full h-2">
                        <div
                          className={cn(
                            "h-2 rounded-full",
                            row.operationalStatus === "open" ? "bg-green-500" :
                            row.operationalStatus === "closed" ? "bg-red-400" :
                            row.operationalStatus === "busy" ? "bg-amber-400" : "bg-muted-foreground"
                          )}
                          style={{ width: `${Math.min(100, (Number(row.count) / Math.max(...statusDist.map((r: any) => Number(r.count)))) * 100)}%` }}
                        />
                      </div>
                      <div className="w-8 text-xs text-right text-muted-foreground">{row.count}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Separation guarantee */}
            <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-xl p-4 flex items-start gap-3">
              <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div>
                <div className="text-sm font-semibold text-blue-800 dark:text-blue-200">Architectural Separation Guarantee</div>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                  All data in this dashboard is operational intelligence — real-world observations from citizens,
                  partners, and systems. This layer is permanently separate from the official CKM knowledge base.
                  Signals and experiences never automatically modify verified facts. Every change detected here
                  creates a governance review task that must be approved by a human editor before any official
                  knowledge is updated.
                </p>
              </div>
            </div>
          </TabsContent>

          {/* ── Signals ── */}
          <TabsContent value="signals" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-foreground">Signal Queue</div>
              <div className="flex gap-2">
                {["pending","under_review","accepted","rejected"].map(s => (
                  <Button
                    key={s}
                    variant={signalFilter === s ? "default" : "outline"}
                    size="sm"
                    className="text-xs capitalize"
                    onClick={() => setSignalFilter(s)}
                  >
                    {s.replace("_", " ")}
                  </Button>
                ))}
              </div>
            </div>
            {signalsError ? (
              <div className="text-center py-12 space-y-2">
                <AlertTriangle className="w-6 h-6 text-destructive mx-auto" />
                <p className="text-sm text-foreground">Couldn't load this queue — connection problem, not an empty queue.</p>
                <Button variant="outline" size="sm" onClick={() => refetchSignals()} className="gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </Button>
              </div>
            ) : !signalsLoading && (signals as any[])?.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">No signals in this queue</div>
            ) : null}
            <div className="space-y-2">
              {(signals as any[])?.map((sig: any) => (
                <div key={sig.id} className={cn(
                  "bg-card rounded-xl border p-4 space-y-2",
                  sig.severity === "emergency" ? "border-red-300 dark:border-red-800" :
                  sig.severity === "critical"  ? "border-orange-300 dark:border-orange-800" :
                  sig.severity === "warning"   ? "border-amber-200 dark:border-amber-800" : "border-border"
                )}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className={cn(
                        "text-xs",
                        sig.severity === "emergency" ? "border-red-400 text-red-700 dark:text-red-300" :
                        sig.severity === "critical"  ? "border-orange-400 text-orange-700 dark:text-orange-300" :
                        sig.severity === "warning"   ? "border-amber-400 text-amber-700 dark:text-amber-300" :
                                                       "border-border text-muted-foreground"
                      )}>
                        {sig.severity}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{sig.signalSource?.replace(/_/g, " ")}</span>
                      <span className="text-xs text-muted-foreground">{sig.signalCategory}</span>
                    </div>
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                      {new Date(sig.observedAt).toLocaleDateString()}
                    </span>
                  </div>
                  {sig.signalTitle && (
                    <div className="text-sm font-medium text-foreground">{sig.signalTitle}</div>
                  )}
                  {sig.signalBody && (
                    <div className="text-xs text-muted-foreground">{sig.signalBody}</div>
                  )}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Confidence: {sig.confidenceScore}%</span>
                    {sig.reviewStatus === "pending" && (
                      <div className="flex gap-2 ml-auto">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-6 px-2 text-green-700 dark:text-green-300 border-green-300 dark:border-green-800"
                          onClick={() => reviewSignal.mutate({ signalId: sig.id, reviewStatus: "accepted" })}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-6 px-2 text-red-700 dark:text-red-300 border-red-300 dark:border-red-800"
                          onClick={() => reviewSignal.mutate({ signalId: sig.id, reviewStatus: "rejected" })}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* ── Status ── */}
          <TabsContent value="status" className="space-y-4 mt-4">
            <div className="bg-card rounded-xl border border-border p-4">
              <div className="text-sm font-semibold text-foreground mb-3">
                Monitored Entity Status Distribution
              </div>
              {statusDist.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No operational status records yet. Status is populated when citizens or systems
                  report real-world conditions via the signal engine.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {statusDist.map((row: any) => (
                    <div key={row.operationalStatus} className="bg-muted rounded-lg p-3 text-center">
                      <div className="text-2xl font-bold text-foreground">{row.count}</div>
                      <div className="text-xs text-muted-foreground capitalize mt-1">
                        {row.operationalStatus.replace(/_/g, " ")}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* ── Experiences ── */}
          <TabsContent value="experiences" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Total Reports"    value={expStats?.totalExperiences ?? 0} icon={MessageSquare} color="blue" />
              <StatCard label="Completions"      value={expStats?.completions ?? 0}      icon={CheckCircle} color="green" />
              <StatCard label="Concern Flags"    value={expStats?.alerts ?? 0}           icon={AlertTriangle} color={expStats?.alerts > 0 ? "red" : "gray"} />
              <StatCard label="Avg Satisfaction" value={expStats?.overallSatisfaction ? Number(expStats.overallSatisfaction).toFixed(1) + "/5" : "—"} icon={Star} color="purple" />
            </div>
            <div className="bg-card rounded-xl border border-border p-4">
              <div className="text-sm font-semibold text-foreground mb-2">Privacy Architecture</div>
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  All experiences are stored with anonymised session hashes only
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  No user IDs, names, or personally identifiable information are stored
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  Feedback text is moderated before any use and never attributed to individuals
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  Broker pressure and unofficial payment flags are aggregated statistically — no staff are publicly accused
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  Statistical reliability thresholds prevent publication of low-sample insights
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ── Performance ── */}
          <TabsContent value="performance" className="space-y-4 mt-4">
            <div className="bg-card rounded-xl border border-border p-4">
              <div className="text-sm font-semibold text-foreground mb-2">Service Performance Engine</div>
              <p className="text-xs text-muted-foreground">
                Performance records are written by the system as journeys complete.
                Each record captures official vs actual timelines, completion rates,
                effort scores, and comparative analytics across counties and organisations.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-muted-foreground">
                <div className="bg-muted rounded-lg p-3">
                  <div className="font-medium mb-1">Comparative Dimensions</div>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Organisation vs organisation</li>
                    <li>• County vs county</li>
                    <li>• Country vs country</li>
                    <li>• Department vs department</li>
                    <li>• Individual office vs office</li>
                  </ul>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <div className="font-medium mb-1">Metrics Tracked</div>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Official vs actual timeline</li>
                    <li>• Completion & failure rates</li>
                    <li>• Citizen effort score</li>
                    <li>• Average office visits</li>
                    <li>• Operational stability</li>
                  </ul>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ── Changes ── */}
          <TabsContent value="changes" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-foreground">Change Intelligence Queue</div>
              <div className="flex gap-2">
                {["pending_review","under_review","approved","dismissed"].map(s => (
                  <Button
                    key={s}
                    variant={changeFilter === s ? "default" : "outline"}
                    size="sm"
                    className="text-xs capitalize"
                    onClick={() => setChangeFilter(s)}
                  >
                    {s.replace(/_/g, " ")}
                  </Button>
                ))}
              </div>
            </div>
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-200">
              <Shield className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              <span>
                Every change detected here creates a governance review task.
                Knowledge Governance remains the approval authority.
                No change is ever automatically published to citizens.
              </span>
            </div>
            {changesError ? (
              <div className="text-center py-12 space-y-2">
                <AlertTriangle className="w-6 h-6 text-destructive mx-auto" />
                <p className="text-sm text-foreground">Couldn't load this queue — connection problem, not an empty queue.</p>
                <Button variant="outline" size="sm" onClick={() => refetchChanges()} className="gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </Button>
              </div>
            ) : !changesLoading && (changes as any[])?.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">No change flags in this queue</div>
            ) : null}
            <div className="space-y-2">
              {(changes as any[])?.map((ch: any) => (
                <div key={ch.id} className={cn(
                  "bg-card rounded-xl border p-4",
                  ch.severity === "critical" ? "border-red-300 dark:border-red-800" :
                  ch.severity === "warning"  ? "border-amber-200 dark:border-amber-800" : "border-border"
                )}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs capitalize">
                        {ch.changeType?.replace(/_/g, " ")}
                      </Badge>
                      <Badge variant="outline" className={cn(
                        "text-xs",
                        ch.severity === "critical" ? "border-red-400 text-red-700 dark:text-red-300" :
                        ch.severity === "warning"  ? "border-amber-400 text-amber-700 dark:text-amber-300" :
                                                     "border-border text-muted-foreground"
                      )}>
                        {ch.severity}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(ch.detectedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-foreground mt-2">{ch.description}</p>
                  <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                    <span>Confidence: {ch.confidenceScore}%</span>
                    <span>·</span>
                    <span>{ch.entityType?.replace(/_/g, " ")} #{ch.entityId}</span>
                    {ch.governanceTaskId && (
                      <>
                        <span>·</span>
                        <span className="text-blue-600 dark:text-blue-400">Governance task #{ch.governanceTaskId} created</span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* ── Quality ── */}
          <TabsContent value="quality" className="space-y-4 mt-4">
            <div className="bg-card rounded-xl border border-border p-4">
              <div className="text-sm font-semibold text-foreground mb-3">10-Dimension Quality Framework</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  "Information Quality", "Operational Quality", "Service Quality",
                  "Experience Quality", "Infrastructure Quality", "Accessibility Quality",
                  "Timeliness", "Consistency", "Availability", "Responsiveness",
                ].map(dim => (
                  <div key={dim} className="bg-muted rounded-lg p-2 text-center">
                    <div className="text-xs text-muted-foreground">{dim}</div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                Quality scores are computed from signals, experiences, and performance data.
                Entities with confidence &lt; 40% or sample size &lt; 10 are automatically flagged
                as requiring additional evidence before any score is published.
              </p>
            </div>
          </TabsContent>

          {/* ── Analytics ── */}
          <TabsContent value="analytics" className="space-y-4 mt-4">
            <div className="bg-card rounded-xl border border-border p-4">
              <div className="text-sm font-semibold text-foreground mb-3">Analytics Platform</div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-muted rounded-lg p-3">
                  <div className="font-medium mb-2">Audience Types</div>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• Citizens — personalised guidance</li>
                    <li>• Government — service improvement</li>
                    <li>• Organisations — benchmarking</li>
                    <li>• Researchers — anonymised datasets</li>
                    <li>• Policy makers — systemic insights</li>
                    <li>• Public — open transparency</li>
                  </ul>
                </div>
                <div className="bg-muted rounded-lg p-3">
                  <div className="font-medium mb-2">Dashboard Types</div>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>• County comparisons</li>
                    <li>• Organisation rankings</li>
                    <li>• Workflow completion trends</li>
                    <li>• Emergency response trends</li>
                    <li>• Operational bottlenecks</li>
                    <li>• Capacity utilisation</li>
                  </ul>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <Shield className="w-3.5 h-3.5" />
                Snapshots are only published when confidence ≥ 60% and sample size ≥ 50.
                No personally identifiable information is ever included.
              </div>
            </div>
          </TabsContent>

          {/* ── AI Learning ── */}
          <TabsContent value="ai" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Learning Events" value={totalAIEvents} icon={Brain} color="purple" />
              <StatCard label="Learning Types"  value={new Set(aiEvents.map((r: any) => r.learningType)).size} icon={TrendingUp} color="blue" />
            </div>
            <div className="bg-card rounded-xl border border-border p-4">
              <div className="text-sm font-semibold text-foreground mb-3">AI Learning Architecture</div>
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  AI learns from operational behaviour only — never from official knowledge
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  AI never modifies verified CKM facts
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  All learning events are anonymised (session hash, not user ID)
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  Model performance is tracked per learning type and jurisdiction
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                  Every AI recommendation includes reason, confidence, and supporting evidence
                </div>
              </div>
              <div className="mt-4">
                <div className="text-xs font-medium text-foreground mb-2">Learning Types</div>
                <div className="flex flex-wrap gap-2">
                  {[
                    "recommendation_feedback", "workflow_sequencing", "emergency_routing",
                    "search_ranking", "office_recommendation", "service_discovery",
                    "citizen_guidance", "query_pattern", "outcome_pattern",
                  ].map(type => (
                    <Badge key={type} variant="outline" className="text-xs capitalize">
                      {type.replace(/_/g, " ")}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            {(aiPerf as any[])?.length > 0 && (
              <div className="bg-card rounded-xl border border-border p-4">
                <div className="text-sm font-semibold text-foreground mb-3">Model Performance History</div>
                <div className="space-y-2">
                  {(aiPerf as any[]).map((row: any) => (
                    <div key={row.id} className="flex items-center justify-between text-xs py-2 border-b border-border last:border-0">
                      <div>
                        <span className="font-medium">{row.modelName}</span>
                        <span className="text-muted-foreground ml-2">v{row.modelVersion}</span>
                        <span className="text-muted-foreground ml-2 capitalize">{row.learningType?.replace(/_/g, " ")}</span>
                      </div>
                      <div className="flex gap-3 text-muted-foreground">
                        {row.f1Score && <span>F1: {Number(row.f1Score).toFixed(3)}</span>}
                        {row.accuracyScore && <span>Acc: {(Number(row.accuracyScore) * 100).toFixed(1)}%</span>}
                        <span className="text-muted-foreground">{row.evaluationDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
