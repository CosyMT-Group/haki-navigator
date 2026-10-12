import { useState, useEffect } from "react";
import CipeDecisionIntelligence from "@/components/CipeDecisionIntelligence";
import IntelligentPollExperience from "@/components/IntelligentPollExperience";
import SurveyEngine from "@/components/engagement/SurveyEngine";
import PetitionEngine from "@/components/engagement/PetitionEngine";
import { trpc } from "@/lib/trpc";
import { keepPreviousData } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Link } from "wouter";
import {
  Users, MessageSquare, ShieldCheck, ArrowRight, BarChart3, Clock, Search,
  BookOpen, Building2, FileText, CheckCircle2, AlertTriangle, Sparkles,
  HelpCircle, Filter, ChevronRight, Globe2, PlusCircle, Vote,
  RefreshCw, ClipboardCheck, Users2
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { cn } from "@/lib/utils";
import { useParticipationTracking } from "@/hooks/useParticipationTracking";

// Visual identity per segment, used by the panel grid below. Full literal
// class strings (never interpolated) so Tailwind's scanner can see them.
const SEGMENT_ACCENTS = {
  blue: {
    border: "border-blue-200 dark:border-blue-900",
    activeState: "data-[state=active]:border-blue-500 data-[state=active]:ring-2 data-[state=active]:ring-blue-500/20",
    iconBg: "bg-blue-100 dark:bg-blue-950",
    iconText: "text-blue-600",
    badgeBg: "bg-blue-600",
  },
  purple: {
    border: "border-purple-200 dark:border-purple-900",
    activeState: "data-[state=active]:border-purple-500 data-[state=active]:ring-2 data-[state=active]:ring-purple-500/20",
    iconBg: "bg-purple-100 dark:bg-purple-950",
    iconText: "text-purple-600",
    badgeBg: "bg-purple-600",
  },
  fuchsia: {
    border: "border-fuchsia-200 dark:border-fuchsia-900",
    activeState: "data-[state=active]:border-fuchsia-500 data-[state=active]:ring-2 data-[state=active]:ring-fuchsia-500/20",
    iconBg: "bg-fuchsia-100 dark:bg-fuchsia-950",
    iconText: "text-fuchsia-600",
    badgeBg: "bg-fuchsia-600",
  },
  rose: {
    border: "border-rose-200 dark:border-rose-900",
    activeState: "data-[state=active]:border-rose-500 data-[state=active]:ring-2 data-[state=active]:ring-rose-500/20",
    iconBg: "bg-rose-100 dark:bg-rose-950",
    iconText: "text-rose-600",
    badgeBg: "bg-rose-600",
  },
} as const;

export default function CipeHub() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const searchParams = new URLSearchParams(window.location.search);
  const catParam = searchParams.get("category");
  const tabParam = searchParams.get("tab");
  const initialTab = tabParam || (catParam === "polls" ? "polls" : "consultations");
  const initialCategory = catParam && catParam !== "polls" ? catParam : "all";

  const [activeTab, setActiveTab] = useState(initialTab);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedJurisdiction, setSelectedJurisdiction] = useState("all");
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "deadline");

  // Sync state changes to URL query parameters for reload persistence
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (activeTab && activeTab !== "consultations") {
      params.set("tab", activeTab);
    } else {
      params.delete("tab");
    }

    if (selectedCategory && selectedCategory !== "all") {
      params.set("category", selectedCategory);
    } else {
      params.delete("category");
    }

    if (searchQuery.trim()) {
      params.set("search", searchQuery.trim());
    } else {
      params.delete("search");
    }

    if (sortBy && sortBy !== "deadline") {
      params.set("sort", sortBy);
    } else {
      params.delete("sort");
    }

    const newQueryString = params.toString();
    const newUrl = window.location.pathname + (newQueryString ? `?${newQueryString}` : "");
    window.history.replaceState({}, "", newUrl);
  }, [activeTab, selectedCategory, searchQuery, sortBy]);

  const { data: consultations, isLoading, isError, refetch } = trpc.cipe.listConsultations.useQuery({
    category: selectedCategory,
    jurisdiction: selectedJurisdiction,
    search: searchQuery
  }, { placeholderData: keepPreviousData });

  useEffect(() => {
    if (consultations && consultations.length > 0 && selectedCategory !== "all") {
      toast.success(`Successfully loaded ${consultations.length} verified public records for ${selectedCategory}`);
    }
  }, [selectedCategory, consultations?.length]);

  const { data: analytics } = trpc.cipe.getCivicAnalytics.useQuery();

  // Real backend, real data -- Surveys and Petitions are real CIPE domains
  // with working tRPC APIs. Honest empty states where nothing's published
  // yet, never fabricated content. Hearings/Research remain real domains in
  // the backend (never deleted) but are intentionally not surfaced here --
  // HAKI's public participation surface is scoped to Polls, Surveys,
  // Consultations and Petitions.
  const { data: surveys } = trpc.surveys.listSurveys.useQuery();
  const { data: petitions } = trpc.petitions.listPetitions.useQuery();
  const { data: polls } = trpc.polls.listPolls.useQuery({});
  const [selectedSurveySlug, setSelectedSurveySlug] = useState<string | null>(null);
  const [selectedPetitionSlug, setSelectedPetitionSlug] = useState<string | null>(null);
  const [selectedPollSlug, setSelectedPollSlug] = useState<string | null>(null);

  // "New for you" badge counts -- real open-item totals minus what this
  // device has actually recorded participating in (useParticipationTracking),
  // never a fabricated figure. Recomputes live as items are submitted.
  const { countNew, markParticipated } = useParticipationTracking();
  const openConsultationSlugs = (consultations || [])
    .filter((c: any) => !c.collectionWindowEnd || new Date(c.collectionWindowEnd).getTime() > Date.now())
    .map((c: any) => c.slug);
  const openPollSlugs = (polls || [])
    .filter((p: any) => p.status !== "completed" && p.status !== "closed")
    .map((p: any) => p.slug);
  const openSurveySlugs = (surveys || []).filter((s: any) => s.status === "open").map((s: any) => s.slug);
  const openPetitionSlugs = (petitions || []).filter((p: any) => p.status === "collecting").map((p: any) => p.slug);

  const segments = [
    {
      value: "consultations", label: "Consultations", icon: BookOpen, accent: SEGMENT_ACCENTS.blue,
      description: "Bills, budgets & policy reviews open for comment",
      openCount: consultations?.length || 0,
      newCount: countNew("consultations", openConsultationSlugs),
    },
    {
      value: "polls", label: "Polls", icon: Vote, accent: SEGMENT_ACCENTS.purple,
      description: "Quick opinion polls, answered in under 30 seconds",
      openCount: polls?.length || 0,
      newCount: countNew("polls", openPollSlugs),
    },
    {
      value: "surveys", label: "Surveys", icon: ClipboardCheck, accent: SEGMENT_ACCENTS.fuchsia,
      description: "Multi-question instruments for deeper, structured input",
      openCount: surveys?.length || 0,
      newCount: countNew("surveys", openSurveySlugs),
    },
    {
      value: "petitions", label: "Petitions", icon: Users2, accent: SEGMENT_ACCENTS.rose,
      description: "Citizen-started causes gathering signatures",
      openCount: petitions?.length || 0,
      newCount: countNew("petitions", openPetitionSlugs),
    },
  ] as const;

  return (

      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Header Section */}
        <header className="space-y-4">
          {/* The old "Bills/Budget/Environment/Regulatory/Polls & Surveys"
              category-switcher bar that used to live here duplicated (and
              partly contradicted -- "Polls & Surveys" only ever opened
              Polls) the real domain-tab model below. Removed now that
              Consultations/Polls/Surveys/Hearings/Petitions are each a
              real, distinct tab -- that's the actual, non-decorative
              domain taxonomy now. */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-border/60 pt-1">
            <div className="space-y-1">
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-foreground font-serif uppercase">
                Public Participation Portal
              </h1>
              <p className="text-muted-foreground text-sm max-w-3xl leading-relaxed">
                Empowering Kenyan citizens to review Parliament and County bills, submit memoranda, and shape national policy with verified guidance.
              </p>
            </div>
            <Button
              onClick={() => setActiveTab("publish")}
              className="gap-2 font-bold uppercase tracking-wider text-xs h-9 shadow-xs cursor-pointer rounded-xl"
            >
              <PlusCircle className="w-4 h-4" />
              Publish Consultation
            </Button>
          </div>
        </header>

        {/* Impact stat bar -- Stage 3 civic-integrity fix already made these
            real (sourced from cipe.getCivicAnalytics, "Not yet tracked"
            where no counting infrastructure exists rather than a fabricated
            number). Consolidated from 5 separate dashboard-tile Cards (each
            with its own icon-in-a-box, its own border, its own shadow) into
            one bar with 5 inline groups -- the same stat-bar pattern
            BusinessDirectory.tsx and Home.tsx already established this
            session, rather than a sixth different "stats grid" style in
            this one app. Horizontally swipeable below sm, a real grid from
            sm up, matching that same established responsive behavior. */}
        <div className="no-scrollbar flex snap-x gap-5 overflow-x-auto p-4 sm:grid sm:grid-cols-5 sm:overflow-visible bg-card rounded-2xl border border-border shadow-sm">
          <StatGroup icon={<BookOpen className="w-5 h-5 text-blue-600" />} value={(analytics?.overallStats.activeConsultations ?? consultations?.length ?? 0).toString()} label="Active Consultations" />
          <StatGroup icon={<Users className="w-5 h-5 text-emerald-600" />} value={(analytics?.overallStats.totalParticipants ?? 0).toLocaleString()} label="Citizen Participants" />
          <StatGroup icon={<FileText className="w-5 h-5 text-purple-600" />} value={(analytics?.overallStats.totalMemoranda ?? 0).toLocaleString()} label="Formal Memoranda" />
          <StatGroup icon={<Sparkles className="w-5 h-5 text-amber-600" />} value="Not yet tracked" label="Ask HAKI Queries" small />
          <StatGroup icon={<ShieldCheck className="w-5 h-5 text-teal-600" />} value="Not yet tracked" label="Knowledge Completion" small />
        </div>

        {/* Segment Panels -- the 4 real participation domains
            (Consultations/Polls/Surveys/Petitions) each previously lived
            as an identical thin pill in one flat tab strip alongside
            Analytics and Institution, with nothing to tell a first-time
            visitor they're 4 distinct "places" rather than 6 equal-weight
            menu items. Each is now its own clearly-bordered, colour-coded
            card with a real open-item count and a "N new" badge (real
            open count minus what this device has actually participated
            in, via useParticipationTracking -- never fabricated) that
            shrinks as you participate. Analytics/Institution are support
            tools, not participation domains, so they stay as a small
            secondary row rather than competing for the same visual weight. */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="space-y-3">
            <TabsList className="h-auto w-full grid grid-cols-2 sm:grid-cols-4 gap-3 bg-transparent p-0">
              {segments.map((seg) => {
                const Icon = seg.icon;
                return (
                  <TabsTrigger
                    key={seg.value}
                    value={seg.value}
                    className={cn(
                      "h-auto flex-col items-start justify-start gap-0 rounded-2xl border-2 bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md data-[state=active]:shadow-md data-[state=active]:bg-card",
                      seg.accent.border,
                      seg.accent.activeState,
                    )}
                  >
                    <div className="flex w-full items-start justify-between">
                      <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl", seg.accent.iconBg)}>
                        <Icon className={cn("w-5 h-5", seg.accent.iconText)} />
                      </div>
                      {seg.newCount > 0 && (
                        <span className={cn("inline-flex items-center justify-center h-5 px-1.5 rounded-full text-[10px] font-black text-white shrink-0", seg.accent.badgeBg)}>
                          {seg.newCount} new
                        </span>
                      )}
                    </div>
                    <span className="mt-2.5 text-sm font-black uppercase tracking-wide text-foreground">{seg.label}</span>
                    <span className="text-[11px] text-muted-foreground leading-snug font-medium normal-case line-clamp-2">{seg.description}</span>
                    <span className="mt-2 text-[11px] font-bold text-muted-foreground">{seg.openCount} open now</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            <TabsList className="h-auto w-fit flex gap-2 bg-transparent p-0">
              <TabsTrigger value="analytics" className="h-8 gap-1.5 rounded-full border border-border bg-muted px-3 text-[11px] font-bold uppercase tracking-wide text-muted-foreground data-[state=active]:bg-foreground data-[state=active]:text-background">
                <BarChart3 className="w-3.5 h-3.5" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="publish" className="h-8 gap-1.5 rounded-full border border-border bg-muted px-3 text-[11px] font-bold uppercase tracking-wide text-muted-foreground data-[state=active]:bg-foreground data-[state=active]:text-background">
                <Building2 className="w-3.5 h-3.5" />
                Institution
              </TabsTrigger>
            </TabsList>
          </div>

          {/* TAB 1: CONSULTATIONS GRID */}
          <TabsContent value="consultations" className="space-y-6">
            {/* Search & Filters */}
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-muted p-4 rounded-2xl border border-border">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by title, issuing ministry, or keyword..."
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
                  <option value="Data Privacy & Technology Policy">Data Privacy & Tech</option>
                  <option value="Health Policy">Health Policy</option>
                </select>

                <select
                  value={selectedJurisdiction}
                  onChange={(e) => setSelectedJurisdiction(e.target.value)}
                  className="h-11 px-3 text-xs font-bold rounded-xl bg-card border border-border text-foreground"
                >
                  <option value="all">All Jurisdictions</option>
                  <option value="national">National Government</option>
                  <option value="county">County Government</option>
                  <option value="parliamentary">Parliamentary</option>
                  <option value="institutional">Institutional Body</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-11 px-3 text-xs font-bold rounded-xl bg-card border border-border text-foreground"
                >
                  <option value="deadline">Approaching Deadlines</option>
                  <option value="newest">Date Added (Newest)</option>
                  <option value="relevance">Relevance & Popularity</option>
                </select>
              </div>
            </div>

            {/* Consultations List */}
            {isLoading ? (
              <div className="space-y-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="p-6 rounded-2xl border border-border bg-card animate-pulse space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-5 bg-muted rounded-md"></div>
                      <div className="w-20 h-5 bg-muted rounded-md"></div>
                      <div className="w-32 h-4 bg-muted rounded-md ml-auto"></div>
                    </div>
                    <div className="space-y-2">
                      <div className="w-3/4 h-6 bg-muted rounded-md"></div>
                      <div className="w-1/2 h-4 bg-muted rounded-md"></div>
                      <div className="w-full h-12 bg-muted rounded-md"></div>
                    </div>
                    <div className="flex items-center gap-6 pt-2 border-t border-border">
                      <div className="w-24 h-4 bg-muted rounded-md"></div>
                      <div className="w-24 h-4 bg-muted rounded-md"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              // A query failure was previously indistinguishable from a
              // genuine zero-results state -- both fell through to the same
              // "no matching consultations" card, silently misreporting a
              // connection problem as "nothing here."
              <Card className="border-dashed border-2 border-destructive/30 bg-destructive/5 py-16 text-center">
                <CardContent className="space-y-3">
                  <AlertTriangle className="w-12 h-12 text-destructive mx-auto" />
                  <h3 className="text-lg font-bold text-foreground">Couldn't load consultations right now</h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    This is a connection problem, not a sign there's nothing open for participation.
                  </p>
                  <Button variant="outline" onClick={() => refetch()} className="mt-2 gap-1.5 text-xs font-bold uppercase tracking-wider">
                    <RefreshCw className="w-3.5 h-3.5" />
                    Try again
                  </Button>
                </CardContent>
              </Card>
            ) : !consultations || consultations.length === 0 ? (
              <Card className="border-dashed border-2 py-16 text-center">
                <CardContent className="space-y-3">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto" />
                  <h3 className="text-lg font-bold text-foreground">No matching consultations found</h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Try resetting your filters or search terms to explore available public participation windows.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => { setSelectedCategory("all"); setSelectedJurisdiction("all"); setSearchQuery(""); }}
                    className="mt-2 text-xs font-bold uppercase tracking-wider"
                  >
                    Clear Filters
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {[...(consultations || [])].sort((a, b) => {
                  if (sortBy === "deadline") {
                    const dateA = a.collectionWindowEnd ? new Date(a.collectionWindowEnd).getTime() : 0;
                    const dateB = b.collectionWindowEnd ? new Date(b.collectionWindowEnd).getTime() : 0;
                    return dateA - dateB;
                  }
                  if (sortBy === "newest") {
                    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                    return dateB - dateA;
                  }
                  if (sortBy === "relevance") {
                    const scoreA = (a.responseCount || 0) + (a.memorandaCount || 0) * 10;
                    const scoreB = (b.responseCount || 0) + (b.memorandaCount || 0) * 10;
                    return scoreB - scoreA;
                  }
                  return 0;
                }).map(c => (
                  <ConsultationCard key={c.id || c.slug} item={c} highlightQuery={searchQuery} />
                ))}
              </div>
            )}
          </TabsContent>

          {/* TAB: INTELLIGENT POLL EXPERIENCE -- real backend
              (server/routers/polls.ts civic_polls) via the same
              trpc.polls.listPolls query PollsHub.tsx uses. Previously this
              tab hardcoded pollSlug="finance-bill-2026-digital-tax", a slug
              that never existed in civic_polls, so getPollBySlug always
              threw NOT_FOUND here. Fixed to list the real active polls and
              let the citizen pick one, same select-then-take pattern as
              Surveys/Petitions below. */}
          <TabsContent value="polls" className="space-y-6">
            {selectedPollSlug ? (
              <div className="space-y-3">
                <Button variant="outline" size="sm" onClick={() => setSelectedPollSlug(null)} className="text-xs font-bold">← Back to Polls</Button>
                <IntelligentPollExperience pollSlug={selectedPollSlug} onCompleted={() => markParticipated("polls", selectedPollSlug)} />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900">
                  <div className="flex items-center gap-3">
                    <Vote className="w-6 h-6 text-blue-600" />
                    <div>
                      <h3 className="font-bold text-sm text-blue-950 dark:text-blue-100">Intelligent Poll Experience</h3>
                      <p className="text-xs text-blue-800 dark:text-blue-300">Fast, informed public opinion gathering. Essential verified background provided before voting.</p>
                    </div>
                  </div>
                  <Link href="/polls">
                    <Button size="sm" variant="outline" className="text-xs font-bold gap-1 bg-card">
                      <span>Explore All Polls Hub</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>

                {!polls || polls.length === 0 ? (
                  <Card className="border-dashed border-2 py-16 text-center">
                    <CardContent className="space-y-2">
                      <Vote className="w-12 h-12 text-muted-foreground mx-auto" />
                      <h3 className="text-lg font-bold text-foreground">No polls published yet</h3>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">Verified issuers can publish Intelligent Polls through their CIPE workspace. None have gone live yet.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {polls.map((p: any) => (
                      <Card key={p.id} onClick={() => setSelectedPollSlug(p.slug)} className="hover:border-blue-400 transition-colors cursor-pointer">
                        <CardContent className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-foreground truncate">{p.title}</h4>
                            <p className="text-xs text-muted-foreground">{p.totalResponses.toLocaleString()} response(s) &middot; {p.organization?.name}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>

          {/* TAB: SURVEYS -- real backend (server/routers/surveys.ts) with a
              real participate flow (SurveyEngine). Honest empty state when
              nothing is published, never fabricated content. */}
          <TabsContent value="surveys" className="space-y-4">
            {selectedSurveySlug ? (
              <div className="space-y-3">
                <Button variant="outline" size="sm" onClick={() => setSelectedSurveySlug(null)} className="text-xs font-bold">← Back to Surveys</Button>
                <SurveyEngine surveySlug={selectedSurveySlug} onSubmitted={() => markParticipated("surveys", selectedSurveySlug)} />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900">
                  <ClipboardCheck className="w-6 h-6 text-purple-600 shrink-0" />
                  <div>
                    <h3 className="font-bold text-sm text-purple-950 dark:text-purple-100">Surveys</h3>
                    <p className="text-xs text-purple-800 dark:text-purple-300">Multi-question instruments -- one submission covers every question, unlike a single-question poll.</p>
                  </div>
                </div>
                {!surveys || surveys.length === 0 ? (
                  <Card className="border-dashed border-2 py-16 text-center">
                    <CardContent className="space-y-2">
                      <ClipboardCheck className="w-12 h-12 text-muted-foreground mx-auto" />
                      <h3 className="text-lg font-bold text-foreground">No surveys published yet</h3>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">Organizations can build and publish multi-question surveys through their CIPE workspace. None have gone live yet.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {surveys.map((s: any) => (
                      <Card key={s.id} onClick={() => setSelectedSurveySlug(s.slug)} className="hover:border-purple-400 transition-colors cursor-pointer">
                        <CardContent className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-foreground truncate">{s.title}</h4>
                            <p className="text-xs text-muted-foreground">{s.totalResponses} response(s) &middot; {s.status}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>

          {/* TAB: PETITIONS -- real backend (server/routers/petitions.ts)
              with a real signature flow (PetitionEngine). Citizen-
              initiated, signature-vs-threshold, not org-created. */}
          <TabsContent value="petitions" className="space-y-4">
            {selectedPetitionSlug ? (
              <div className="space-y-3">
                <Button variant="outline" size="sm" onClick={() => setSelectedPetitionSlug(null)} className="text-xs font-bold">← Back to Petitions</Button>
                <PetitionEngine petitionSlug={selectedPetitionSlug} onSigned={() => markParticipated("petitions", selectedPetitionSlug)} />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900">
                  <Users2 className="w-6 h-6 text-rose-600 shrink-0" />
                  <div>
                    <h3 className="font-bold text-sm text-rose-950 dark:text-rose-100">Citizen Petitions</h3>
                    <p className="text-xs text-rose-800 dark:text-rose-300">Started by any citizen, not an organization -- signatures count toward a public threshold under Article 37.</p>
                  </div>
                </div>
                {!petitions || petitions.length === 0 ? (
                  <Card className="border-dashed border-2 py-16 text-center">
                    <CardContent className="space-y-2">
                      <Users2 className="w-12 h-12 text-muted-foreground mx-auto" />
                      <h3 className="text-lg font-bold text-foreground">No petitions open yet</h3>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">Any citizen can start a petition and gather signatures toward a public threshold. None have been started yet.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {petitions.map((p: any) => (
                      <Card key={p.id} onClick={() => setSelectedPetitionSlug(p.slug)} className="hover:border-rose-400 transition-colors cursor-pointer">
                        <CardContent className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-foreground truncate">{p.title}</h4>
                            <p className="text-xs text-muted-foreground">{p.totalSignatures} / {p.signatureThreshold} signatures &middot; {p.status}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </TabsContent>

          {/* TAB 2: CIVIC DECISION INTELLIGENCE PLATFORM */}
          <TabsContent value="analytics" className="space-y-8">
            <CipeDecisionIntelligence />
          </TabsContent>

          {/* TAB 3: INSTITUTION WORKSPACE */}
          <TabsContent value="publish">
            <Card className="border-border">
              <CardHeader>
                <CardTitle className="text-2xl font-black uppercase tracking-tight flex items-center gap-2">
                  <Building2 className="w-6 h-6 text-blue-600" />
                  Publish Public Consultation or Policy Review
                </CardTitle>
                <CardDescription>
                  For Government Ministries, County Assemblies, Regulatory Bodies, Universities, and Professional Associations.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* This tab previously had its own inline create-consultation
                    form, calling cipe.createInstitutionalConsultation --
                    a second, less rigorous path (free-text issuer name, no
                    real organization linkage, published immediately with no
                    draft/review step) writing to the same `consultations`
                    table that /admin/consultations (AdminOfficialConsultations.tsx,
                    backed by participation.adminCreateOfficialConsultation)
                    already handles correctly: real verifiedIssuerId, a
                    draft-then-open lifecycle, and admin-only access. Rather
                    than maintain two competing systems for the same entity,
                    this tab now points to the one that's actually correct. */}
                <div className="text-center py-10 space-y-4">
                  <ShieldCheck className="w-10 h-10 text-muted-foreground mx-auto" />
                  <div className="space-y-1">
                    <p className="font-bold text-sm">Official consultations are published by HAKI admins</p>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      Publishing here asserts your institution's official authority to run a public consultation, so it goes through the HAKI admin console — with a real verified-issuer link and a review step before it opens to the public.
                    </p>
                  </div>
                  {isAdmin ? (
                    <Link href="/admin/consultations">
                      <Button className="gap-2 font-bold uppercase tracking-wider text-xs h-11 px-8 shadow-sm">
                        Go to Consultation Admin
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  ) : (
                    <p className="text-xs text-muted-foreground">Contact the HAKI team to get your institution's consultation published.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>

  );
}

function StatGroup({ icon, value, label, small }: { icon: React.ReactNode; value: string; label: string; small?: boolean }) {
  return (
    <div className="flex shrink-0 snap-start items-center gap-2.5 min-w-[9rem] sm:min-w-0 sm:shrink">
      {icon}
      <div className="min-w-0">
        <div className={small ? "text-xs font-black text-foreground leading-tight truncate" : "text-lg font-black text-foreground leading-tight"}>{value}</div>
        <div className="text-[10px] text-muted-foreground font-semibold">{label}</div>
      </div>
    </div>
  );
}

function ConsultationCard({ item, highlightQuery = "" }: { item: any, highlightQuery?: string }) {

  const isClosingSoon = new Date(item.collectionWindowEnd).getTime() - Date.now() < 14 * 24 * 60 * 60 * 1000;

  const renderHighlighted = (text: string) => {
    if (!highlightQuery || !highlightQuery.trim()) return text;
    const parts = text.split(new RegExp(`(${highlightQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, i) => 
      part.toLowerCase() === highlightQuery.toLowerCase() ? (
        <mark key={i} className="bg-amber-200 dark:bg-amber-900/60 text-inherit font-bold px-0.5 rounded">{part}</mark>
      ) : part
    );
  };

  const handleShare = (platform: "whatsapp" | "twitter" | "copy") => {
    const shareUrl = `${window.location.origin}/cipe/${item.slug}`;
    const text = `Review Public Participation: ${item.title} (${item.verifiedIssuerName})`;
    if (platform === "whatsapp") {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text + " - " + shareUrl)}`, "_blank");
    } else if (platform === "twitter") {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`, "_blank");
    } else {
      navigator.clipboard.writeText(shareUrl);
      toast.success("Direct link copied to clipboard!");
    }
  };

  return (
    <Card className="hover:border-blue-300 dark:hover:border-blue-700 transition-all shadow-none overflow-hidden border-border">
      <div className="flex flex-col md:flex-row">
        <div className="p-6 flex-1 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-[10px] uppercase font-bold py-0.5 bg-blue-50/50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800">
              {item.category || "General Policy"}
            </Badge>
            <Badge variant="outline" className="text-[10px] uppercase font-bold py-0.5 text-muted-foreground">
              {item.jurisdiction || "National"}
            </Badge>
            {item.dataStatus === "illustrative" && (
              <Badge variant="outline" className="text-[10px] uppercase font-bold py-0.5 bg-amber-50/50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                Test / Illustrative
              </Badge>
            )}
            {item.collectionWindowEnd && (
              <span className={`text-[11px] font-semibold flex items-center gap-1 ml-auto ${isClosingSoon ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>
                <Clock className="w-3.5 h-3.5" />
                Closes {new Date(item.collectionWindowEnd).toLocaleDateString("en-KE", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            )}
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xl font-black tracking-tight text-foreground leading-snug">
              {renderHighlighted(item.title)}
            </h3>
            <p className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              {renderHighlighted(item.verifiedIssuerName || "")}
            </p>
            <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed pt-1">
              {renderHighlighted(item.issueSummary || item.description || "")}
            </p>
          </div>

          {/* Key tags & counters */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-border text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <Users className="w-4 h-4 text-emerald-600" />
              {item.responseCount || 0} Responses
            </div>
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <FileText className="w-4 h-4 text-purple-600" />
              {item.memorandaCount || 0} Memoranda
            </div>
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <Sparkles className="w-4 h-4 text-amber-500" />
              {item.askHakiCount || 0} Ask HAKI Queries
            </div>
          </div>
        </div>

        <div className="bg-muted p-6 flex flex-col justify-center border-t md:border-t-0 md:border-l border-border min-w-[220px] space-y-3">
          <Link href={`/cipe/${item.slug}`}>
            <Button className="w-full gap-2 font-bold uppercase tracking-wider text-xs h-10 shadow-sm">
              Explore & Participate
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleShare("whatsapp")}
            className="w-full text-xs font-bold gap-1.5 text-emerald-600 hover:text-emerald-700 border-emerald-200"
          >
            <Globe2 className="w-3.5 h-3.5" />
            Share
          </Button>
        </div>
      </div>
    </Card>
  );
}
