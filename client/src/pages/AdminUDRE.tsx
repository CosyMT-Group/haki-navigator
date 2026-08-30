/**
 * AdminUDRE — Universal Decision & Rules Engine Administration Dashboard
 * Stage 10: No developer should modify rules in application code.
 * All rule creation, editing, testing, and simulation happens here.
 */
import React, { useState } from "react";
import { trpc } from "../lib/trpc";
import {
  GitBranch, Play, Plus, Settings, BarChart3, AlertTriangle,
  CheckCircle, Clock, Loader2, ChevronRight, Search, Filter,
  Zap, Shield, BookOpen, RefreshCw, Eye, TestTube, Copy
} from "lucide-react";
import { DecisionExplainer } from "../components/DecisionExplainer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { UDREExecutionContext } from "../../../shared/udre";

type Tab = "overview" | "decisions" | "rules" | "simulator" | "conflicts" | "history" | "emergency" | "inputs" | "journeys";

const CATEGORY_COLORS: Record<string, string> = {
  eligibility:    "bg-green-100 text-green-700",
  routing:        "bg-blue-100 text-blue-700",
  document:       "bg-purple-100 text-purple-700",
  fee:            "bg-yellow-100 text-yellow-700",
  timeline:       "bg-orange-100 text-orange-700",
  emergency:      "bg-red-100 text-red-700",
  notification:   "bg-cyan-100 text-cyan-700",
  recommendation: "bg-indigo-100 text-indigo-700",
  journey:        "bg-teal-100 text-teal-700",
  escalation:     "bg-rose-100 text-rose-700",
};

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab() {
  const { data: stats, isLoading, isError, refetch } = trpc.udre.getDashboardStats.useQuery({ jurisdictionCode: "KE" });

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  if (isError || !stats) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-6 text-center space-y-3">
        <AlertTriangle className="w-6 h-6 text-destructive mx-auto" />
        <p className="text-sm text-foreground">Couldn't load engine stats — this is a connection problem, not zero activity.</p>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </Button>
      </div>
    );
  }

  const kpis = [
    { label: "Total Decisions", value: stats.totalDecisions, icon: <GitBranch className="w-5 h-5 text-blue-500" />, color: "blue" },
    { label: "Active Decisions", value: stats.activeDecisions, icon: <CheckCircle className="w-5 h-5 text-green-500" />, color: "green" },
    { label: "Total Rules", value: stats.totalRules, icon: <Zap className="w-5 h-5 text-purple-500" />, color: "purple" },
    { label: "Total Executions", value: stats.totalExecutions, icon: <BarChart3 className="w-5 h-5 text-orange-500" />, color: "orange" },
    { label: "Executions (24h)", value: stats.recentExecutions, icon: <Clock className="w-5 h-5 text-cyan-500" />, color: "cyan" },
    { label: "Open Conflicts", value: stats.openConflicts, icon: <AlertTriangle className="w-5 h-5 text-red-500" />, color: "red" },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {kpis.map((kpi, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-3 mb-2">
              {kpi.icon}
              <span className="text-sm text-muted-foreground">{kpi.label}</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{kpi.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* Avg Confidence */}
      {stats.avgConfidenceLast7Days && (
        <div className="rounded-xl border border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-950/30 p-4 flex items-center gap-3">
          <Shield className="w-5 h-5 text-green-500" />
          <div>
            <p className="text-sm font-medium text-green-900 dark:text-green-100">Average Confidence Score (Last 7 Days)</p>
            <p className="text-2xl font-bold text-green-700 dark:text-green-300">{stats.avgConfidenceLast7Days}%</p>
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      {stats.categoryBreakdown.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">Decisions by Category</h3>
          <div className="space-y-2">
            {stats.categoryBreakdown.map((cat: any, i: number) => (
              <div key={i} className="flex items-center gap-3">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[cat.category] ?? "bg-muted text-muted-foreground"}`}>
                  {cat.category}
                </span>
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{ width: `${Math.min(100, (cat.count / stats.totalDecisions) * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground w-6 text-right">{cat.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Architecture Guarantee */}
      <div className="rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50 dark:bg-blue-950/30 p-4">
        <div className="flex items-start gap-3">
          <BookOpen className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">Architecture Guarantee</p>
            <p className="text-xs text-blue-700 dark:text-blue-300 mt-1 leading-relaxed">
              Zero business logic is hardcoded in application code. Every decision originates from a reusable, declarative, versioned rule stored in this database.
              <strong> Rules determine outcomes. AI explains them.</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Decisions Tab ─────────────────────────────────────────────────────────────
function DecisionsTab() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [selectedDecision, setSelectedDecision] = useState<any>(null);

  const { data: decisions, isLoading, isError, refetch } = trpc.udre.listDecisions.useQuery({
    jurisdictionCode: "KE",
    status: "active",
    limit: 100,
  });

  const { data: decisionDetail } = trpc.udre.getDecision.useQuery(
    { slug: selectedDecision?.slug },
    { enabled: !!selectedDecision?.slug }
  );

  const filtered = (decisions ?? []).filter((d: any) => {
    const matchSearch = !search || d.name.toLowerCase().includes(search.toLowerCase()) || d.slug.includes(search.toLowerCase());
    const matchCat = !category || d.category === category;
    return matchSearch && matchCat;
  });

  const categories = [...new Set((decisions ?? []).map((d: any) => d.category))];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Decision List */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search decisions…"
              className="w-full pl-9 pr-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="border border-border rounded-lg px-3 py-2 text-sm focus:outline-none"
          >
            <option value="">All categories</option>
            {categories.map(c => <option key={String(c)} value={String(c)}>{String(c)}</option>)}
          </select>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
        ) : isError ? (
          <div className="text-center py-8 space-y-2">
            <AlertTriangle className="w-5 h-5 text-destructive mx-auto" />
            <p className="text-sm text-foreground">Couldn't load decisions — connection problem, not zero decisions.</p>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" /> Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">No decisions found. Create one to get started.</div>
        ) : (
          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {filtered.map((d: any) => (
              <button
                key={d.id}
                onClick={() => setSelectedDecision(d)}
                className={`w-full text-left rounded-lg border p-3 transition-all hover:shadow-sm ${
                  selectedDecision?.slug === d.slug ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted/40"
                }`}
              >
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{d.name}</p>
                    <p className="text-xs text-muted-foreground font-mono truncate">{d.slug}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${CATEGORY_COLORS[d.category] ?? "bg-muted text-muted-foreground"}`}>
                    {d.category}
                  </span>
                </div>
                {d.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{d.description}</p>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Decision Detail */}
      <div>
        {!selectedDecision ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            <GitBranch className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">Select a decision to view its rules</p>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-4 space-y-4">
            <div>
              <h3 className="font-semibold text-foreground">{selectedDecision.name}</h3>
              <p className="text-xs font-mono text-muted-foreground">{selectedDecision.slug}</p>
              {selectedDecision.description && (
                <p className="text-sm text-muted-foreground mt-1">{selectedDecision.description}</p>
              )}
              <div className="flex gap-2 mt-2 flex-wrap">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[selectedDecision.category] ?? "bg-muted text-muted-foreground"}`}>
                  {selectedDecision.category}
                </span>
                <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                  Priority {selectedDecision.priority}
                </span>
                <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                  v{selectedDecision.version}
                </span>
              </div>
            </div>

            {/* Rules */}
            {decisionDetail?.rules && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  Rules ({decisionDetail.rules.length})
                </p>
                {decisionDetail.rules.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No rules yet. Add rules to activate this decision.</p>
                ) : (
                  <div className="space-y-2">
                    {decisionDetail.rules.map((rule: any) => (
                      <div key={rule.id} className="rounded-lg border border-border p-3">
                        <div className="flex items-center gap-2">
                          <Zap className="w-4 h-4 text-primary" />
                          <span className="text-sm font-medium text-foreground">{rule.name}</span>
                          <span className="text-xs text-muted-foreground ml-auto">P{rule.priority}</span>
                        </div>
                        {rule.explanation && (
                          <p className="text-xs text-muted-foreground mt-1">{rule.explanation}</p>
                        )}
                        <p className="text-xs font-mono text-muted-foreground/70 mt-1">{rule.slug}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Simulator Tab ─────────────────────────────────────────────────────────────
function SimulatorTab() {
  const [decisionSlug, setDecisionSlug] = useState("");
  const [age, setAge] = useState("");
  const [county, setCounty] = useState("Nairobi");
  const [language, setLanguage] = useState("en");
  const [disability, setDisability] = useState(false);
  const [documents, setDocuments] = useState("");
  const [result, setResult] = useState<any>(null);

  const { data: decisions } = trpc.udre.listDecisions.useQuery({ jurisdictionCode: "KE", status: "active", limit: 200 });
  const executeMutation = trpc.udre.execute.useMutation({
    onError: (err) => toast.error(err.message || "Simulation failed — check the scenario inputs and try again."),
  });

  async function handleSimulate() {
    if (!decisionSlug) return;
    const context: UDREExecutionContext = {
      citizenProfile: {
        age: age ? Number(age) : undefined,
        county,
        language,
        disability,
        documents: documents ? documents.split(",").map(d => d.trim()) : [],
        personaType: "citizen",
      },
      location: { county },
      deviceContext: { networkType: "online", language },
    };
    try {
      const r = await executeMutation.mutateAsync({ decisionSlug, context, jurisdictionCode: "KE" });
      setResult(r);
    } catch {
      // onError above already surfaced the toast; nothing further to do here.
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Input Panel */}
      <div className="space-y-4">
        <h3 className="font-semibold text-foreground flex items-center gap-2">
          <TestTube className="w-5 h-5 text-primary" />
          Citizen Scenario Simulator
        </h3>
        <p className="text-sm text-muted-foreground">
          Simulate any citizen scenario to see exactly which rules match, what actions are triggered, and how the decision is explained.
        </p>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Decision to Test *</label>
            <select
              value={decisionSlug}
              onChange={e => setDecisionSlug(e.target.value)}
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Select a decision…</option>
              {(decisions ?? []).map((d: any) => (
                <option key={d.slug} value={d.slug}>{d.name} ({d.category})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Citizen Age</label>
              <Input
                type="number"
                value={age}
                onChange={e => setAge(e.target.value)}
                placeholder="e.g. 28"
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">County</label>
              <input
                value={county}
                onChange={e => setCounty(e.target.value)}
                placeholder="e.g. Nairobi"
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Language</label>
              <select
                value={language}
                onChange={e => setLanguage(e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none"
              >
                <option value="en">English</option>
                <option value="sw">Kiswahili</option>
                <option value="fr">French</option>
                <option value="so">Somali</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={disability}
                  onChange={e => setDisability(e.target.checked)}
                  className="rounded"
                />
                Has disability
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Documents (comma-separated slugs)</label>
            <input
              value={documents}
              onChange={e => setDocuments(e.target.value)}
              placeholder="e.g. national-id, birth-certificate"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none"
            />
          </div>

          <button
            onClick={handleSimulate}
            disabled={!decisionSlug || executeMutation.isPending}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {executeMutation.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Evaluating…</>
            ) : (
              <><Play className="w-4 h-4" /> Run Simulation</>
            )}
          </button>
        </div>
      </div>

      {/* Result Panel */}
      <div>
        {!result ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground h-full flex flex-col items-center justify-center">
            <Play className="w-8 h-8 mb-2 opacity-40" />
            <p className="text-sm">Run a simulation to see the decision output and explanation</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Output Summary */}
            <div className="rounded-xl border border-border bg-card p-4">
              <h4 className="text-sm font-semibold text-foreground mb-2">Output Summary</h4>
              <div className="space-y-1">
                {Object.entries(result.outputSummary).map(([k, v]) => (
                  <div key={k} className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground capitalize">{k.replace(/_/g, " ")}:</span>
                    <span className="font-medium text-foreground">{String(v)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                {result.executionTimeMs}ms · {result.rulesEvaluated.length} rules evaluated
              </div>
            </div>

            {/* Explainability */}
            <DecisionExplainer output={result} language={language as "en" | "sw"} />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Conflicts Tab ─────────────────────────────────────────────────────────────
function ConflictsTab() {
  const { data: decisions } = trpc.udre.listDecisions.useQuery({ jurisdictionCode: "KE", status: "active", limit: 200 });
  const [selectedSlug, setSelectedSlug] = useState("");
  const { data: conflicts, isLoading } = trpc.udre.detectConflicts.useQuery(
    { decisionSlug: selectedSlug },
    { enabled: !!selectedSlug }
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <select
          value={selectedSlug}
          onChange={e => setSelectedSlug(e.target.value)}
          className="border border-border rounded-lg px-3 py-2 text-sm focus:outline-none flex-1 max-w-sm"
        >
          <option value="">Select a decision to check…</option>
          {(decisions ?? []).map((d: any) => (
            <option key={d.slug} value={d.slug}>{d.name}</option>
          ))}
        </select>
      </div>

      {isLoading && <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>}

      {conflicts && conflicts.length === 0 && selectedSlug && (
        <div className="rounded-xl border border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-950/30 p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <p className="text-sm text-green-800 dark:text-green-200">No open conflicts detected for this decision.</p>
        </div>
      )}

      {conflicts && conflicts.length > 0 && (
        <div className="space-y-3">
          {conflicts.map((c: any) => (
            <div key={c.id} className={`rounded-lg border p-4 ${c.severity === "critical" ? "border-red-300 bg-red-50" : c.severity === "warning" ? "border-yellow-300 bg-yellow-50" : "border-border bg-card"}`}>
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className={`w-4 h-4 ${c.severity === "critical" ? "text-red-500" : "text-yellow-500"}`} />
                <span className="text-sm font-semibold">{c.conflictType.replace(/_/g, " ")}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ml-auto ${c.severity === "critical" ? "bg-red-100 text-red-700" : "bg-yellow-100 text-yellow-700"}`}>
                  {c.severity}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">{c.description}</p>
              <div className="flex gap-2 mt-2 text-xs text-muted-foreground">
                <span className="font-mono">{c.ruleSlugA}</span>
                <span>↔</span>
                <span className="font-mono">{c.ruleSlugB}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {!selectedSlug && (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">Select a decision to run conflict detection</p>
        </div>
      )}
    </div>
  );
}

// ── Execution History Tab ─────────────────────────────────────────────────────
function HistoryTab() {
  const { data: history, isLoading, isError, refetch } = trpc.udre.getExecutionHistory.useQuery({ limit: 30 });

  return (
    <div className="space-y-3">
      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : isError ? (
        <div className="text-center py-8 space-y-2">
          <AlertTriangle className="w-5 h-5 text-destructive mx-auto" />
          <p className="text-sm text-foreground">Couldn't load execution history — connection problem, not zero executions.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </Button>
        </div>
      ) : !history || history.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">No executions recorded yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wide">
                <th className="text-left py-2 pr-4">Decision</th>
                <th className="text-left py-2 pr-4">Confidence</th>
                <th className="text-left py-2 pr-4">Time (ms)</th>
                <th className="text-left py-2 pr-4">Cache</th>
                <th className="text-left py-2 pr-4">Offline</th>
                <th className="text-left py-2">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {history.map((h: any) => (
                <tr key={h.id} className="hover:bg-muted/50">
                  <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">{h.decisionSlug}</td>
                  <td className="py-2 pr-4">
                    <span className={`text-xs font-medium ${h.confidenceScore >= 80 ? "text-green-600" : h.confidenceScore >= 60 ? "text-yellow-600" : "text-red-600"}`}>
                      {h.confidenceScore}%
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-muted-foreground">{h.executionTimeMs}ms</td>
                  <td className="py-2 pr-4">{h.fromCache ? <CheckCircle className="w-4 h-4 text-green-400" /> : <span className="text-muted-foreground/50">—</span>}</td>
                  <td className="py-2 pr-4">{h.offlineExecution ? <CheckCircle className="w-4 h-4 text-orange-400" /> : <span className="text-muted-foreground/50">—</span>}</td>
                  <td className="py-2 text-muted-foreground text-xs">{new Date(h.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Emergency Rules Tab ───────────────────────────────────────────────────────
function EmergencyTab() {
  const { data: rules, isLoading, isError, refetch } = trpc.udre.listEmergencyRules.useQuery({ jurisdictionCode: "KE" });

  return (
    <div className="space-y-3">
      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
      ) : isError ? (
        <div className="text-center py-8 space-y-2">
          <AlertTriangle className="w-5 h-5 text-destructive mx-auto" />
          <p className="text-sm text-foreground">Couldn't load emergency rules — connection problem, not zero rules configured.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </Button>
        </div>
      ) : !rules || rules.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">No emergency rules configured. Run the seed script to populate.</div>
      ) : (
        rules.map((r: any) => (
          <div key={r.id} className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-bold text-red-800 dark:text-red-200 uppercase">{r.emergencyType.replace(/_/g, " ")}</span>
              <span className="text-xs bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300 px-2 py-0.5 rounded-full ml-auto">Priority {r.priority}</span>
              {r.offlineAvailable && <span className="text-xs bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-300 px-2 py-0.5 rounded-full">Offline</span>}
            </div>
            <div className="text-xs text-red-700 dark:text-red-300 space-y-1">
              <p><strong>Contacts:</strong> {r.primaryContacts?.length ?? 0} configured</p>
              <p><strong>Immediate actions:</strong> {r.immediateActions?.length ?? 0} steps</p>
              {r.recoveryWorkflowSlug && <p><strong>Recovery workflow:</strong> {r.recoveryWorkflowSlug}</p>}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AdminUDRE() {
  const [tab, setTab] = useState<Tab>("overview");

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "overview",   label: "Overview",   icon: <BarChart3 className="w-4 h-4" /> },
    { id: "decisions",  label: "Decisions",  icon: <GitBranch className="w-4 h-4" /> },
    { id: "simulator",  label: "Simulator",  icon: <TestTube className="w-4 h-4" /> },
    { id: "conflicts",  label: "Conflicts",  icon: <AlertTriangle className="w-4 h-4" /> },
    { id: "history",    label: "History",    icon: <Clock className="w-4 h-4" /> },
    { id: "emergency",  label: "Emergency",  icon: <Shield className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Zap className="w-6 h-6 text-primary" />
            Decision & Rules Engine
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Universal Decision & Rules Engine — all business logic lives here, not in code.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 px-3 py-1.5 rounded-full font-medium">
            Zero hardcoded logic
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === t.id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {tab === "overview"  && <OverviewTab />}
        {tab === "decisions" && <DecisionsTab />}
        {tab === "simulator" && <SimulatorTab />}
        {tab === "conflicts" && <ConflictsTab />}
        {tab === "history"   && <HistoryTab />}
        {tab === "emergency" && <EmergencyTab />}
      </div>
    </div>
  );
}
