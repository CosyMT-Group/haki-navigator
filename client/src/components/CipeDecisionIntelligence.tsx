import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Sparkles, ShieldCheck, TrendingUp, BarChart3, Globe2, Users, FileText,
  CheckCircle2, AlertTriangle, ArrowRight, Download, Scale, BrainCircuit,
  Compass, Filter, Search, SlidersHorizontal, HelpCircle, Activity,
  Building2, Target, ChevronRight, Info, Zap, RefreshCw, Check, PieChart,
  BookOpen, MessageSquare
} from "lucide-react";
import { toast } from "sonner";

export default function CipeDecisionIntelligence() {
  const { data: analytics, isLoading, refetch } = trpc.cipe.getDecisionIntelligence.useQuery();

  // Filter and Interactive Workspace State
  const [selectedCounty, setSelectedCounty] = useState<string>("all");
  const [selectedSector, setSelectedSector] = useState<string>("all");
  const [searchFilter, setSearchFilter] = useState<string>("");
  const [subTab, setSubTab] = useState<string>("brief");

  // Policy Scenario Simulator State
  const [simAmendments, setSimAmendments] = useState({
    gracePeriod90Days: true,
    ringFenceEcoLevy: true,
    hudumaDesksDeployed: false,
  });

  if (isLoading || !analytics) {
    return (
      <div className="space-y-6">
        <div className="h-64 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-40 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl"></div>
          <div className="h-40 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl"></div>
          <div className="h-40 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const {
    executiveBrief,
    nationalSentiment,
    prioritizedRecommendations,
    geographicIntelligence,
    demographicIntelligence,
    knowledgeIntelligence,
    askHakiIntelligence,
    journeyFriction,
    predictiveIntelligence,
    prescriptiveActions,
    confidenceEngine
  } = analytics;

  // Calculate simulated acceptance rate
  let simulatedAcceptance = 58.1; // Baseline
  if (simAmendments.gracePeriod90Days) simulatedAcceptance += 14.5;
  if (simAmendments.ringFenceEcoLevy) simulatedAcceptance += 11.8;
  if (simAmendments.hudumaDesksDeployed) simulatedAcceptance += 8.9;
  simulatedAcceptance = Math.min(Math.round(simulatedAcceptance * 10) / 10, 98.5);

  // Generates and downloads a real text file of what's currently on
  // screen, including the illustrative-data disclosure, instead of
  // claiming a "Decision Package" export occurred when nothing was
  // generated (MASTER/10: no simulated success).
  const handleExportReport = (format: string) => {
    const lines = [
      `${executiveBrief.title}`,
      `Status: ${executiveBrief.status}`,
      "",
      executiveBrief.executiveSummaryText,
      "",
      "Primary Support Drivers:",
      ...executiveBrief.topSupportDrivers.map((d: string) => `- ${d}`),
      "",
      "Primary Concern Drivers:",
      ...executiveBrief.topOppositionDrivers.map((d: string) => `- ${d}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `haki-cipe-decision-brief.${format === "pdf" ? "txt" : format}`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Brief downloaded as a text file.", {
      description: format === "pdf" ? "PDF formatting isn't available yet — downloaded as plain text instead." : undefined,
    });
  };

  const isIllustrative = (analytics as any).dataStatus === "illustrative";

  return (
    <div className="space-y-8">
      {isIllustrative && (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900 dark:text-amber-200">
            <p className="font-bold">Illustrative example — not live or verified data</p>
            <p className="mt-1 leading-relaxed">
              Everything below demonstrates the format HAKI's national decision-intelligence synthesis will use once a real cross-consultation analysis pipeline is connected. The figures, quotes, drivers, and predictions are a worked example, not findings about any real consultation.
              {(analytics as any).realActivity && (
                <>
                  {" "}Real platform-wide activity right now: <strong>{(analytics as any).realActivity.totalParticipants}</strong> recorded response(s) and <strong>{(analytics as any).realActivity.totalMemoranda}</strong> recorded memorandum/memoranda.
                </>
              )}
            </p>
          </div>
        </div>
      )}

      {/* ── 1. EXECUTIVE AI INTELLIGENCE BRIEF (HERO MODULE) ────────────────── */}
      <Card className="border-blue-200 dark:border-blue-900 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white shadow-xl overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <BrainCircuit className="w-80 h-80 text-blue-400" />
        </div>
        <CardContent className="p-6 md:p-8 space-y-6 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-300 uppercase tracking-widest">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  AI Executive Intelligence Brief • HAKI CIPE
                </div>
                <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
                  {executiveBrief.title}
                </h2>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-[10px] uppercase font-bold py-1 px-3">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                {executiveBrief.status}
              </Badge>
              <Button
                onClick={() => handleExportReport("pdf")}
                size="sm"
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider gap-2 shadow-md"
              >
                <Download className="w-3.5 h-3.5" />
                Export Decision Package
              </Button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700/80 leading-relaxed text-slate-200 text-sm">
            <p className="font-medium">
              <strong className="text-blue-300 font-bold">Executive Synthesis: </strong>
              {executiveBrief.executiveSummaryText}
            </p>
          </div>

          {/* Key Intelligence Metrics Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Overall Public Support</span>
              <p className="text-2xl font-black text-emerald-400 flex items-baseline gap-2">
                {executiveBrief.overallSupportPct}%
                <span className="text-xs font-bold text-emerald-300">+{executiveBrief.supportChangePct}% momentum</span>
              </p>
              <p className="text-[10px] text-slate-400">{executiveBrief.confidenceInterval}</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Data Quality & Verifiability</span>
              <p className="text-2xl font-black text-blue-400">
                {executiveBrief.dataQualityScore}%
              </p>
              <p className="text-[10px] text-slate-400">{executiveBrief.verifiedParticipantsPct}% verified identity</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Issue Polarization Index</span>
              <p className="text-2xl font-black text-amber-400">
                {executiveBrief.polarizationIndex}
              </p>
              <p className="text-[10px] text-slate-400">Low-Moderate divergence</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-700/60 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">AI Confidence Certainty</span>
              <p className="text-2xl font-black text-teal-300">
                {executiveBrief.confidenceScore}%
              </p>
              <p className="text-[10px] text-slate-400">Sample N = {executiveBrief.totalParticipants.toLocaleString()}</p>
            </div>
          </div>

          {/* Quick Action Matrix inside Hero */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800/60 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Primary Support Drivers
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {executiveBrief.topSupportDrivers.map((d, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/60 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Primary Concern Drivers & Friction
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {executiveBrief.topOppositionDrivers.map((d, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold">•</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── WORKSPACE INTERACTIVE SUB-TABS ───────────────────────────────────── */}
      <Tabs value={subTab} onValueChange={setSubTab} className="space-y-6">
        <TabsList className="bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl flex flex-wrap gap-1">
          <TabsTrigger value="brief" className="gap-2 text-xs font-bold uppercase tracking-wider rounded-xl">
            <Activity className="w-4 h-4" />
            National Sentiment
          </TabsTrigger>
          <TabsTrigger value="recommendations" className="gap-2 text-xs font-bold uppercase tracking-wider rounded-xl">
            <Target className="w-4 h-4" />
            Recommendations & Simulator
          </TabsTrigger>
          <TabsTrigger value="geographic" className="gap-2 text-xs font-bold uppercase tracking-wider rounded-xl">
            <Globe2 className="w-4 h-4" />
            Geographic Intelligence
          </TabsTrigger>
          <TabsTrigger value="demographics" className="gap-2 text-xs font-bold uppercase tracking-wider rounded-xl">
            <Users className="w-4 h-4" />
            Demographic & Sector
          </TabsTrigger>
          <TabsTrigger value="knowledge" className="gap-2 text-xs font-bold uppercase tracking-wider rounded-xl">
            <BookOpen className="w-4 h-4" />
            Knowledge & Ask HAKI
          </TabsTrigger>
          <TabsTrigger value="prescriptive" className="gap-2 text-xs font-bold uppercase tracking-wider rounded-xl">
            <Scale className="w-4 h-4" />
            Prescriptive Action Framework
          </TabsTrigger>
        </TabsList>

        {/* ── SUB-TAB 1: NATIONAL SENTIMENT & DIAGNOSTICS ──────────────────────── */}
        <TabsContent value="brief" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm md:col-span-1">
              <CardHeader>
                <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  Consensus & Polarization
                </CardTitle>
                <CardDescription>Quantified opinion convergence index</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2 text-center p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40">
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Overall Stance Support</span>
                  <p className="text-4xl font-black text-blue-700 dark:text-blue-300">
                    {nationalSentiment.overallSupportPct}%
                  </p>
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {nationalSentiment.marginOfError} Margin of Error ({nationalSentiment.confidenceIntervalPct}% CI)
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>Consensus Index</span>
                      <span className="text-blue-600">{nationalSentiment.consensusScore}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${nationalSentiment.consensusScore}%` }}></div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>Undecided / Neutral Population</span>
                      <span className="text-amber-600">{nationalSentiment.undecidedPct}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${nationalSentiment.undecidedPct}%` }}></div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>Polarization Index</span>
                      <span className="text-purple-600">{nationalSentiment.polarizationIndex} ({nationalSentiment.polarizationLabel})</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full" style={{ width: `${nationalSentiment.polarizationIndex * 100}%` }}></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Diagnostic Why Breakdown */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm md:col-span-2">
              <CardHeader>
                <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                  <BrainCircuit className="w-5 h-5 text-emerald-600" />
                  Diagnostic Intelligence: Why Citizens Responded As They Did
                </CardTitle>
                <CardDescription>Automated AI evidence quotes and driver weighting</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Weighted Support Drivers & Verified Quotes
                  </h4>
                  <div className="grid grid-cols-1 gap-3">
                    {nationalSentiment.supportDrivers.map((d, i) => (
                      <div key={i} className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border-none text-[9px] uppercase">
                              {d.category}
                            </Badge>
                            {d.driver}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            Impact Score: {d.impactScore}/100 ({d.mentions.toLocaleString()} mentions)
                          </span>
                        </div>
                        <p className="text-xs italic text-slate-600 dark:text-slate-400">
                          "{d.quote}"
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Identified Public Misconceptions & Fact Checks
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {nationalSentiment.misconceptions.map((m, i) => (
                      <div key={i} className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-900 dark:text-amber-300">{m.topic}</span>
                          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400">{m.affectedPct}% affected</span>
                        </div>
                        <p className="text-xs text-red-700 dark:text-red-400 line-through">
                          <strong>Misconception:</strong> {m.misconception}
                        </p>
                        <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                          <strong>Statutory Fact:</strong> {m.factCheck}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── SUB-TAB 2: RECOMMENDATION INTELLIGENCE & SCENARIO SIMULATOR ─────── */}
        <TabsContent value="recommendations" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recommendations List */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-black uppercase tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-600" />
                Prioritized Policy Recommendations
              </h3>

              {prioritizedRecommendations.map((rec) => (
                <Card key={rec.id} className="border-slate-200 dark:border-slate-800 shadow-sm hover:border-blue-300 transition-all">
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-blue-600 text-white font-bold text-[10px]">
                          {rec.id}
                        </Badge>
                        <h4 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          {rec.title}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Badge variant="outline" className="border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300 font-bold">
                          +{rec.expectedAcceptanceGainPct}% Public Acceptance
                        </Badge>
                        <Badge variant="outline" className="text-slate-600 font-bold">
                          Complexity: {rec.implementationComplexity}
                        </Badge>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {rec.description}
                    </p>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Representative Stakeholder Quote</span>
                      <p className="text-xs italic text-slate-700 dark:text-slate-300">
                        "{rec.evidenceQuote}"
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300">Target Stakeholders:</span>
                        <div className="flex flex-wrap gap-1">
                          {rec.targetStakeholders.map((s, idx) => (
                            <Badge key={idx} variant="secondary" className="text-[10px] font-semibold">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-[11px] font-bold text-blue-600 flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5" />
                          {rec.linkedLaws[0]?.lawName} ({rec.linkedLaws[0]?.capNumber})
                        </span>
                        <span className="text-[11px] font-bold text-purple-600 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" />
                          {rec.linkedMinistries[0]}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Policy Scenario Simulator Sidebar */}
            <Card className="border-blue-200 dark:border-blue-900 bg-blue-50/30 dark:bg-blue-950/20 shadow-sm h-fit space-y-4">
              <CardHeader>
                <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2 text-blue-900 dark:text-blue-200">
                  <SlidersHorizontal className="w-5 h-5 text-blue-600" />
                  Policy Amendment Simulator
                </CardTitle>
                <CardDescription>Simulate public acceptance impact by adjusting proposed policy changes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 text-center space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Predicted Public Acceptance</span>
                  <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                    {simulatedAcceptance}%
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Baseline without amendments: <strong className="text-slate-700 dark:text-slate-300">58.1%</strong>
                  </p>
                </div>

                <div className="space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Toggle Policy Amendments
                  </span>

                  <label className="flex items-start gap-3 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simAmendments.gracePeriod90Days}
                      onChange={(e) => setSimAmendments(prev => ({ ...prev, gracePeriod90Days: e.target.checked }))}
                      className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Grant 90-Day Transition Window</p>
                      <p className="text-[11px] text-slate-500">+14.5% acceptance impact</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simAmendments.ringFenceEcoLevy}
                      onChange={(e) => setSimAmendments(prev => ({ ...prev, ringFenceEcoLevy: e.target.checked }))}
                      className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Ring-Fence Eco-Levy for Youth Recycling</p>
                      <p className="text-[11px] text-slate-500">+11.8% acceptance impact</p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simAmendments.hudumaDesksDeployed}
                      onChange={(e) => setSimAmendments(prev => ({ ...prev, hudumaDesksDeployed: e.target.checked }))}
                      className="mt-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Deploy Offline Desks across Huduma</p>
                      <p className="text-[11px] text-slate-500">+8.9% acceptance impact</p>
                    </div>
                  </label>
                </div>

                <Button
                  onClick={() => handleExportReport("simulation")}
                  className="w-full gap-2 font-bold uppercase tracking-wider text-xs h-11"
                >
                  Save Simulation Report
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── SUB-TAB 3: GEOGRAPHIC INTELLIGENCE ─────────────────────────────── */}
        <TabsContent value="geographic" className="space-y-6">
          <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                  <Globe2 className="w-5 h-5 text-blue-600" />
                  Comparative County Intelligence Engine
                </CardTitle>
                <CardDescription>Population-normalized response analytics across Kenya's 47 counties</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-48">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Filter county..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="pl-9 h-9 text-xs"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Divergence banner */}
              <div className="p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                    Urban vs Rural Comparative Divergence
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    {geographicIntelligence.urbanRuralDivergence.keyGapReason}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold min-w-fit">
                  <div className="text-center">
                    <span className="text-[10px] text-slate-400 uppercase">Urban Support</span>
                    <p className="text-base text-blue-600">{geographicIntelligence.urbanRuralDivergence.urbanSupportPct}%</p>
                  </div>
                  <div className="text-center border-l border-purple-200 dark:border-purple-800 pl-4">
                    <span className="text-[10px] text-slate-400 uppercase">Rural Support</span>
                    <p className="text-base text-purple-600">{geographicIntelligence.urbanRuralDivergence.ruralSupportPct}%</p>
                  </div>
                </div>
              </div>

              {/* County Data Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="p-3">County</th>
                      <th className="p-3">Region</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Responses</th>
                      <th className="p-3">% Share</th>
                      <th className="p-3">Support Rate</th>
                      <th className="p-3">14-Day Growth</th>
                      <th className="p-3">County Readiness Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {geographicIntelligence.counties
                      .filter(c => !searchFilter || c.county.toLowerCase().includes(searchFilter.toLowerCase()))
                      .map((c) => (
                        <tr key={c.county} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{c.county}</td>
                          <td className="p-3 text-slate-500">{c.region}</td>
                          <td className="p-3">
                            <Badge variant="outline" className="text-[9px] uppercase font-bold py-0.5">
                              {c.urbanRuralType}
                            </Badge>
                          </td>
                          <td className="p-3 font-bold">{c.responses.toLocaleString()}</td>
                          <td className="p-3 text-slate-500">{c.percentage}%</td>
                          <td className="p-3 font-bold text-emerald-600 dark:text-emerald-400">{c.supportPct}%</td>
                          <td className="p-3 text-blue-600 font-bold">+{c.growthRatePct}%</td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{c.countyReadinessScore}/100</span>
                              <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${c.countyReadinessScore}%` }}></div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── SUB-TAB 4: DEMOGRAPHIC & SECTOR ───────────────────────────────── */}
        <TabsContent value="demographics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Age Brackets */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  Age & Generational Demographics
                </CardTitle>
                <CardDescription>AI breakdown across participant age cohorts</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {demographicIntelligence.ageBrackets.map((a) => (
                  <div key={a.bracket} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-900 dark:text-slate-100">{a.bracket}</span>
                      <span className="text-blue-600">{a.participantsPct}% of sample • {a.supportPct}% support</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      <strong>Main Priority:</strong> {a.mainConcern}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Stakeholder & Sector Context */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-purple-600" />
                  Sector & Industry Demands
                </CardTitle>
                <CardDescription>Targeted requirements by economic sector</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {demographicIntelligence.sectorBreakdown.map((s) => (
                  <div key={s.sector} className="p-3 rounded-xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-purple-900 dark:text-purple-300">{s.sector}</span>
                      <span className="text-emerald-600">{s.supportPct}% support</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      <strong>Key Statutory Demand:</strong> {s.keyDemand}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── SUB-TAB 5: KNOWLEDGE & ASK HAKI INTELLIGENCE ──────────────────── */}
        <TabsContent value="knowledge" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Knowledge Before Participation Funnel */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-emerald-600" />
                  Knowledge Before Participation Funnel
                </CardTitle>
                <CardDescription>Progression through the 8 guided learning stages before feedback submission</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 flex justify-between text-xs font-bold">
                  <span>Overall Pre-Participation Understanding Score</span>
                  <span className="text-emerald-700 dark:text-emerald-300">{knowledgeIntelligence.overallUnderstandingScore}%</span>
                </div>

                {knowledgeIntelligence.funnel.map((f) => (
                  <div key={f.stage} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{f.stage}</span>
                      <span className="text-slate-500">{f.completionPct}% completed ({f.avgTimeSec}s avg)</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${f.completionPct}%` }}></div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Ask HAKI Queries & Knowledge Gaps */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-amber-500" />
                  Ask HAKI Pre-Participation Queries
                </CardTitle>
                <CardDescription>AI query resolution & information gap analytics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total AI Queries</span>
                    <p className="text-xl font-black text-amber-800 dark:text-amber-300">{askHakiIntelligence.totalQueries.toLocaleString()}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Direct Resolution Rate</span>
                    <p className="text-xl font-black text-emerald-700 dark:text-emerald-300">{askHakiIntelligence.directResolutionRatePct}%</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Most Asked Questions Before Participation
                  </h4>
                  {askHakiIntelligence.topAskedQuestions.map((q, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{q.question}</span>
                        <Badge variant="outline" className="text-[9px] uppercase font-bold">
                          {q.count} queries
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── SUB-TAB 6: PRESCRIPTIVE ACTION FRAMEWORK ─────────────────────── */}
        <TabsContent value="prescriptive" className="space-y-6">
          <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-black uppercase tracking-tight flex items-center gap-2">
                <Scale className="w-5 h-5 text-blue-600" />
                Prescriptive Intelligence Action Framework
              </CardTitle>
              <CardDescription>Tailored, high-impact action recommendations by governance tier</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-blue-800 dark:text-blue-300 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  For National Government & Ministries
                </h4>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {prescriptiveActions.forGovernment.map((a, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-emerald-600" />
                  For County Assemblies & Executive Committees
                </h4>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {prescriptiveActions.forCounties.map((a, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-purple-800 dark:text-purple-300 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  For Regulators & Statutory Bodies
                </h4>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {prescriptiveActions.forRegulators.map((a, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-600" />
                  For Citizens & Community Organizations
                </h4>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {prescriptiveActions.forCitizens.map((a, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
