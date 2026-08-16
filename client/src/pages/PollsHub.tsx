import React, { useMemo, useState } from "react";
import AppLayout from "@/components/AppLayout";
import IntelligentPollExperience from "@/components/IntelligentPollExperience";
import { trpc } from "@/lib/trpc";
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
  const [briefingPollId, setBriefingPollId] = useState<string>("");
  const [generatedBriefing, setGeneratedBriefing] = useState<string | null>(null);

  // Fetch polls
  const { data: polls, isLoading } = trpc.polls.listPolls.useQuery({
    category: selectedCategory,
    jurisdiction: selectedJurisdiction,
    search: searchQuery
  });
  const categoryOptions = useMemo<string[]>(() => Array.from(new Set<string>((polls ?? []).map((poll: any) => poll.category).filter((value: unknown): value is string => typeof value === "string" && value.length > 0))).sort(), [polls]);
  const jurisdictionOptions = useMemo<string[]>(() => Array.from(new Set<string>((polls ?? []).map((poll: any) => poll.jurisdiction).filter((value: unknown): value is string => typeof value === "string" && value.length > 0))).sort(), [polls]);
  const totalParticipants = useMemo(() => (polls ?? []).reduce((total: number, poll: any) => total + Number(poll.totalResponses || 0), 0), [polls]);
  const averageCompletionSeconds = useMemo(() => {
    const active = polls ?? [];
    return active.length ? Math.round(active.reduce((total: number, poll: any) => total + Number(poll.estimatedTimeSeconds || 0), 0) / active.length) : null;
  }, [polls]);
  const verifiedIssuerCount = useMemo(() => (polls ?? []).filter((poll: any) => poll.organization?.verified).length, [polls]);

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
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Header Banner */}
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950 px-3.5 py-1 text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-widest border border-blue-200/60 dark:border-blue-800">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            Civic Intelligence Engine
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-3xl md:text-4xl font-black tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-3">
                <Vote className="w-8 h-8 text-blue-600" />
                Intelligent Poll Experience
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-base max-w-3xl leading-relaxed">
                Review civic-poll records currently published from the canonical database, including the issuer and supplied background information.
              </p>
              {polls?.some((poll) => poll.isDemo) && (
                <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                  Demonstration catalog — illustrative polls are not official surveys, mandates, or measured public-opinion results.
                </div>
              )}
            </div>
            {polls && polls[0] && (
              <Button
                onClick={() => setActivePollSlug(polls[0].slug)}
                className="gap-2 font-bold uppercase tracking-wider text-xs h-11 px-6 shadow-sm bg-blue-600 hover:bg-blue-700"
              >
                <Vote className="w-4 h-4" />
                Take spotlight poll{polls[0].estimatedTimeSeconds ? ` (~${polls[0].estimatedTimeSeconds}s)` : ""}
              </Button>
            )}
          </div>
        </header>

        {/* Top Impact Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase block">Average completion</span>
                <span className="text-lg font-black text-slate-900 dark:text-slate-100">{averageCompletionSeconds === null ? "Unavailable" : `${averageCompletionSeconds}s`}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase block">Total Participants</span>
                <span className="text-lg font-black text-slate-900 dark:text-slate-100">{totalParticipants.toLocaleString()}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-600 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase block">Verified issuers</span>
                <span className="text-lg font-black text-slate-900 dark:text-slate-100">{verifiedIssuerCount}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase block">Published polls</span>
                <span className="text-lg font-black text-slate-900 dark:text-slate-100">{polls?.length ?? 0}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Modal / Active Poll View when selected */}
        {activePollSlug && (
          <div className="p-6 rounded-3xl bg-slate-900/5 dark:bg-slate-800/40 border-2 border-blue-500/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Vote className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-black uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Active Intelligent Poll Session
                </h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActivePollSlug(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-900"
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
          <TabsList className="bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl gap-1">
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
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search polls by title, ministry, or topic..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-11 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                />
              </div>
              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-11 px-3 text-xs font-bold rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  <option value="all">All Categories</option>
                  {categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>

                <select
                  value={selectedJurisdiction}
                  onChange={(e) => setSelectedJurisdiction(e.target.value)}
                  className="h-11 px-3 text-xs font-bold rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  <option value="all">All Jurisdictions</option>
                  {jurisdictionOptions.map((jurisdiction) => <option key={jurisdiction} value={jurisdiction}>{jurisdiction}</option>)}
                </select>
              </div>
            </div>

            {/* Polls List Grid */}
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-44 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl"></div>
                ))}
              </div>
            ) : !polls || polls.length === 0 ? (
              <Card className="border-dashed border-2 py-12 text-center">
                <CardContent className="space-y-3">
                  <Vote className="w-12 h-12 text-slate-300 mx-auto" />
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No matching Intelligent Polls found</h3>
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {polls.map((p) => (
                  <Card key={p.id} className="border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                    <CardHeader className="space-y-3 pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold text-[11px]">
                          {p.category}
                        </Badge>
                        <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-500" />
                          ~{p.estimatedTimeSeconds}s completion
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-lg font-black text-slate-900 dark:text-slate-100 leading-snug">
                          {p.title}
                        </h3>
                        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-blue-600" />
                          {p.organization.name}
                        </p>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {p.whyItMatters}
                      </p>
                    </CardHeader>

                    <CardContent className="space-y-3 pt-0">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-blue-600" />
                          {p.totalResponses.toLocaleString()} responses
                        </span>
                        <span>
                          Type: <strong className="text-slate-700 dark:text-slate-300 capitalize">{p.pollType.replace("_", " ")}</strong>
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
            <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-blue-600" />
                  <CardTitle className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100">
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
                    className="h-11 px-3 text-xs font-bold rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex-1"
                  >
                    <option value="" disabled>Select a published poll</option>
                    {polls?.map(p => (
                      <option key={p.id} value={p.id}>{p.title} ({p.organization.name})</option>
                    ))}
                  </select>

                  <Button
                    disabled={briefingMutation.isPending || !briefingPollId}
                    onClick={() => briefingPollId && briefingMutation.mutate({ pollId: briefingPollId })}
                    className="gap-2 font-bold uppercase text-xs h-11 px-6 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  >
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>{briefingMutation.isPending ? "Synthesizing..." : "Generate AI Briefing"}</span>
                  </Button>
                </div>

                {generatedBriefing && (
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
    </AppLayout>
  );
}
