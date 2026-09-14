import React, { useState } from "react";
import IntelligentPollExperience from "@/components/IntelligentPollExperience";
import { trpc } from "@/lib/trpc";
import { useRealtimeFeed } from "@/hooks/useRealtimeFeed";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Vote, ShieldCheck, Clock, Users, Sparkles, CheckCircle2,
  ArrowRight, BookOpen, Scale, Search, BarChart3, Filter,
  Building2, ChevronRight, Layers, FileText, RefreshCw, MapPin
} from "lucide-react";
import { toast } from "sonner";

export default function PollsHub() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedJurisdiction, setSelectedJurisdiction] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("active_polls");

  // Currently selected poll for taking in modal/drawer
  const [activePollSlug, setActivePollSlug] = useState<string | null>(null);

  // AI Briefing state
  const [briefingPollId, setBriefingPollId] = useState<string>("poll-001");
  const [generatedBriefing, setGeneratedBriefing] = useState<string | null>(null);

  // Fetch polls
  const { data: polls, isLoading } = trpc.polls.listPolls.useQuery({
    category: selectedCategory,
    jurisdiction: selectedJurisdiction,
    search: searchQuery
  });
  const { data: hubStats } = trpc.polls.getHubStats.useQuery();

  // A newly submitted response should be reflected without a manual refresh.
  const utils = trpc.useContext();
  useRealtimeFeed(["polls"], () => {
    utils.polls.listPolls.invalidate();
    utils.polls.getHubStats.invalidate();
  });

  // Briefing mutation
  const briefingMutation = trpc.polls.generateDecisionBriefing.useMutation({
    onSuccess: (res: any) => {
      setGeneratedBriefing(typeof res?.briefing === "string" ? res.briefing : JSON.stringify(res?.briefing || ""));
      toast.success("Executive Civic Briefing generated!");
    },
    onError: (err) => {
      toast.error("Failed to generate briefing: " + err.message);
    }
  });

  return (

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Header Banner */}
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950 px-3.5 py-1 text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-widest border border-blue-200/60 dark:border-blue-800">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            Civic Intelligence Engine
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
                <Vote className="w-6 h-6 text-blue-600" />
                Intelligent Poll Experience
              </h1>
              <p className="text-muted-foreground text-base max-w-3xl leading-relaxed">
                Informed public opinion in under 30 seconds. Receive verified background information before taking a stance on critical legislative and policy issues.
              </p>
            </div>
            {polls && polls[0] && (
              <Button
                onClick={() => setActivePollSlug(polls[0].slug)}
                className="gap-2 font-bold uppercase tracking-wider text-xs h-11 px-6 shadow-sm bg-blue-600 hover:bg-blue-700"
              >
                <Vote className="w-4 h-4" />
                Take Spotlight Poll (~20s)
              </Button>
            )}
          </div>
        </header>

        {/* Consolidated stat bar (same pattern as Home/BusinessDirectory/
            CipeHub this session) replacing 4 separate dashboard-tile cards.
            All four numbers are real, computed from real (isDemo=false)
            civic_polls rows via polls.getHubStats -- deliberately excluding
            demo/preview content so a number presented as live can never be
            inflated by it (see that procedure's own comment).

            Root-cause fix: this bar's "Verified Live Polls" used to be
            labeled just "Active Polls" and showed hubStats.activeCount
            (0, since every current civic_polls row is isDemo=true and this
            stat correctly excludes them) directly above the "Active
            Intelligent Polls (8)" tab label below, which counts from
            listPolls -- a separate query that does NOT exclude demo rows,
            since demo content is still real, clickable, take-a-poll content
            for a pre-launch demo. Both numbers were individually correct;
            showing "0" and "8" for what read as the same concept is what
            broke. Relabeled to make the two scopes explicit instead of
            silently disagreeing. */}
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 divide-x divide-border">
            <div className="flex items-center gap-2.5 pl-0">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <div>
                <span className="block text-base font-black text-foreground">
                  {hubStats?.avgEstimatedSeconds != null ? `~${hubStats.avgEstimatedSeconds}s` : "—"}
                </span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Est. time to vote</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 pl-4">
              <Users className="w-4 h-4 text-emerald-600 shrink-0" />
              <div>
                <span className="block text-base font-black text-foreground">
                  {hubStats ? (hubStats.totalParticipants > 0 ? hubStats.totalParticipants.toLocaleString() : "0") : "—"}
                </span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Verified participants</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 pl-4">
              <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0" />
              <div>
                <span className="block text-base font-black text-foreground">
                  {hubStats?.verifiedIssuerPct != null ? `${hubStats.verifiedIssuerPct}%` : "—"}
                </span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Official issuers</span>
              </div>
            </div>
            <div className="flex items-center gap-2.5 pl-4">
              <Vote className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <span className="block text-base font-black text-foreground">
                  {hubStats ? hubStats.activeCount : "—"}
                </span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Verified live polls</span>
              </div>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-3 pt-3 border-t border-border">
            These figures count verified, non-preview activity only. The list below also includes preview/demo polls you can still take -- that's why its own count may be higher.
          </p>
        </div>

        {/* Modal / Active Poll View when selected */}
        {activePollSlug && (
          <div className="p-6 rounded-3xl bg-muted border-2 border-blue-500/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Vote className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-black uppercase tracking-wider text-foreground">
                  Active Intelligent Poll Session
                </h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActivePollSlug(null)}
                className="text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                Close Poll Session ✕
              </Button>
            </div>

            <IntelligentPollExperience
              pollSlug={activePollSlug}
              onCompleted={() => {
                // Keep open or let user explore results
              }}
            />
          </div>
        )}

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted p-1 rounded-2xl gap-1">
            <TabsTrigger value="active_polls" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl">
              <Vote className="w-4 h-4" />
              Active Intelligent Polls ({polls?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="decision_intelligence" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl">
              <BarChart3 className="w-4 h-4" />
              Civic Intelligence Briefings
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: ACTIVE POLLS */}
          <TabsContent value="active_polls" className="space-y-6">
            {/* Search & Filters */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-muted p-4 rounded-2xl border border-border">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search polls by title, ministry, or topic..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-11 bg-card border-border"
                />
              </div>
              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-11 px-3 text-xs font-bold rounded-xl bg-card border border-border text-foreground"
                >
                  <option value="all">All Categories</option>
                  <option value="Finance & Taxation">Finance & Taxation</option>
                  <option value="Urban Planning & Transport">Urban Planning & Transport</option>
                  <option value="Data Privacy & Tech">Data Privacy & Tech</option>
                  <option value="Healthcare Policy">Healthcare Policy</option>
                </select>

                <select
                  value={selectedJurisdiction}
                  onChange={(e) => setSelectedJurisdiction(e.target.value)}
                  className="h-11 px-3 text-xs font-bold rounded-xl bg-card border border-border text-foreground"
                >
                  <option value="all">All Jurisdictions</option>
                  <option value="national">National Government</option>
                  <option value="county">County Government</option>
                </select>
              </div>
            </div>

            {/* Polls List Grid */}
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-44 bg-muted animate-pulse rounded-2xl"></div>
                ))}
              </div>
            ) : !polls || polls.length === 0 ? (
              <Card className="border-dashed border-2 py-12 text-center">
                <CardContent className="space-y-3">
                  <Vote className="w-12 h-12 text-muted-foreground mx-auto" />
                  <h3 className="text-base font-bold text-foreground">No matching Intelligent Polls found</h3>
                  <Button
                    variant="outline"
                    onClick={() => { setSelectedCategory("all"); setSelectedJurisdiction("all"); setSearchQuery(""); }}
                    className="text-xs font-bold uppercase tracking-wider"
                  >
                    Reset Filters
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {polls.map((p) => (
                  <Card key={p.id} className="border-border shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <CardHeader className="space-y-3 pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold text-[11px]">
                          {p.category}
                        </Badge>
                        <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          ~{p.estimatedTimeSeconds}s completion
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-lg font-black text-foreground leading-snug">
                          {p.title}
                        </h3>
                        <p className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-blue-600" />
                          {p.organization.name}
                        </p>
                      </div>

                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {p.whyItMatters}
                      </p>
                    </CardHeader>

                    <CardContent className="space-y-3 pt-0">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-blue-600" />
                          {p.totalResponses.toLocaleString()} responses
                        </span>
                        <span>
                          Type: <strong className="text-foreground capitalize">{p.pollType.replace("_", " ")}</strong>
                        </span>
                      </div>
                    </CardContent>

                    <div className="p-4 pt-0">
                      <Button
                        onClick={() => {
                          setActivePollSlug(p.slug);
                          window.scrollTo({ top: 300, behavior: "smooth" });
                        }}
                        className="w-full gap-2 font-bold uppercase tracking-wider text-xs h-10 bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Vote className="w-4 h-4" />
                        <span>Take Intelligent Poll (~{p.estimatedTimeSeconds}s)</span>
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* TAB 2: CIVIC DECISION INTELLIGENCE BRIEFINGS */}
          <TabsContent value="decision_intelligence" className="space-y-6">
            <Card className="border-border shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                  <CardTitle className="text-lg font-black tracking-tight text-foreground">
                    AI Decision-Maker Executive Briefings
                  </CardTitle>
                </div>
                <CardDescription className="text-xs">
                  Generate instant AI synthesis of public sentiment, key drivers, and policy recommendations for decision-makers.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 items-center">
                  <select
                    value={briefingPollId}
                    onChange={(e) => setBriefingPollId(e.target.value)}
                    className="h-11 px-3 text-xs font-bold rounded-xl bg-card border border-border text-foreground flex-1"
                  >
                    {polls?.map(p => (
                      <option key={p.id} value={p.id}>{p.title} ({p.organization.name})</option>
                    ))}
                  </select>

                  <Button
                    disabled={briefingMutation.isPending}
                    onClick={() => briefingMutation.mutate({ pollId: briefingPollId })}
                    className="gap-2 font-bold uppercase text-xs h-11 px-6 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>{briefingMutation.isPending ? "Synthesizing..." : "Generate AI Briefing"}</span>
                  </Button>
                </div>

                {generatedBriefing && (
                  // Fixed dark "terminal" readout for AI-generated output,
                  // intentionally not theme-adaptive (same pattern as
                  // CipeConsultationDetail's hero card)
                  <div className="p-5 rounded-2xl bg-slate-900 text-slate-100 space-y-3 font-sans text-xs leading-relaxed">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-bold uppercase tracking-wider text-blue-400">
                        Executive Civic Intelligence Briefing
                      </span>
                      <span className="text-[10px] text-slate-400">Live AI Synthesis</span>
                    </div>
                    <p className="whitespace-pre-line text-slate-200">{generatedBriefing}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

  );
}
