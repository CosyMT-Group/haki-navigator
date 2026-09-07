import { useState, useEffect } from "react";
import CipeDecisionIntelligence from "@/components/CipeDecisionIntelligence";
import IntelligentPollExperience from "@/components/IntelligentPollExperience";
import SurveyEngine from "@/components/engagement/SurveyEngine";
import PetitionEngine from "@/components/engagement/PetitionEngine";
import HearingEngine from "@/components/engagement/HearingEngine";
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
  RefreshCw, ClipboardCheck, Gavel, Calendar, Users2
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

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

  // Real backend, real (currently small/zero) data -- SURVEY/HEARING/
  // PETITION are new CIPE domains (2026-09-06) with working tRPC APIs but
  // no dedicated frontend yet. These tabs are the honest placeholder: real
  // queries, real empty states, never fabricated content.
  const { data: surveys } = trpc.surveys.listSurveys.useQuery();
  const { data: hearings } = trpc.hearings.listHearings.useQuery();
  const { data: petitions } = trpc.petitions.listPetitions.useQuery();
  const [selectedSurveySlug, setSelectedSurveySlug] = useState<string | null>(null);
  const [selectedHearingSlug, setSelectedHearingSlug] = useState<string | null>(null);
  const [selectedPetitionSlug, setSelectedPetitionSlug] = useState<string | null>(null);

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

        {/* Top Impact Stats Grid -- Stage 3 civic-integrity fix: these were
            fabricated literals ("14,250+", "342", "28,900", "84.5%")
            unconditionally shown regardless of real platform activity.
            Now sourced from cipe.getCivicAnalytics's real aggregates. Two
            metrics (Ask HAKI queries, reading completion) have no counting
            infrastructure wired yet -- shown as an honest "Not yet tracked"
            state rather than a fabricated or misleadingly-zero number. */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatCard
            icon={<BookOpen className="w-5 h-5 text-blue-600" />}
            label="Active Consultations"
            value={(analytics?.overallStats.activeConsultations ?? consultations?.length ?? 0).toString()}
            subtext="Open for participation"
          />
          <StatCard
            icon={<Users className="w-5 h-5 text-emerald-600" />}
            label="Citizen Participants"
            value={(analytics?.overallStats.totalParticipants ?? 0).toLocaleString()}
            subtext="Recorded responses"
          />
          <StatCard
            icon={<FileText className="w-5 h-5 text-purple-600" />}
            label="Formal Memoranda"
            value={(analytics?.overallStats.totalMemoranda ?? 0).toLocaleString()}
            subtext="Institutional submissions"
          />
          <StatCard
            icon={<Sparkles className="w-5 h-5 text-amber-600" />}
            label="Ask HAKI Queries"
            value="Not yet tracked"
            subtext="Pre-participation AI guidance"
          />
          <StatCard
            icon={<ShieldCheck className="w-5 h-5 text-teal-600" />}
            label="Knowledge Completion"
            value="Not yet tracked"
            subtext="Informed participation rate"
          />
        </div>

        {/* Main Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted p-1 rounded-2xl gap-1 flex flex-wrap sm:flex-nowrap h-auto sm:h-9">
            <TabsTrigger value="consultations" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl flex-1 sm:flex-none">
              <BookOpen className="w-4 h-4 shrink-0 text-blue-600" />
              <span className="truncate">Consultations ({consultations?.length || 0})</span>
            </TabsTrigger>
            <TabsTrigger value="polls" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl flex-1 sm:flex-none bg-blue-50/50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
              <Vote className="w-4 h-4 shrink-0 text-blue-600" />
              <span className="truncate">Polls (&lt; 30s)</span>
            </TabsTrigger>
            <TabsTrigger value="surveys" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl flex-1 sm:flex-none">
              <ClipboardCheck className="w-4 h-4 shrink-0 text-purple-600" />
              <span className="truncate">Surveys ({surveys?.length || 0})</span>
            </TabsTrigger>
            <TabsTrigger value="hearings" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl flex-1 sm:flex-none">
              <Gavel className="w-4 h-4 shrink-0 text-teal-600" />
              <span className="truncate">Hearings ({hearings?.length || 0})</span>
            </TabsTrigger>
            <TabsTrigger value="petitions" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl flex-1 sm:flex-none">
              <FileText className="w-4 h-4 shrink-0 text-rose-600" />
              <span className="truncate">Petitions ({petitions?.length || 0})</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl flex-1 sm:flex-none">
              <BarChart3 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="truncate">Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="publish" className="gap-2 font-bold text-xs uppercase tracking-wider rounded-xl flex-1 sm:flex-none">
              <Building2 className="w-4 h-4 shrink-0 text-amber-600" />
              <span className="truncate">Institution</span>
            </TabsTrigger>
          </TabsList>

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

          {/* TAB: INTELLIGENT POLL EXPERIENCE */}
          <TabsContent value="polls" className="space-y-6">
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

            <IntelligentPollExperience pollSlug="finance-bill-2026-digital-tax" />
          </TabsContent>

          {/* TAB: SURVEYS -- real backend (server/routers/surveys.ts) with a
              real participate flow (SurveyEngine). Honest empty state when
              nothing is published, never fabricated content. */}
          <TabsContent value="surveys" className="space-y-4">
            {selectedSurveySlug ? (
              <div className="space-y-3">
                <Button variant="outline" size="sm" onClick={() => setSelectedSurveySlug(null)} className="text-xs font-bold">← Back to Surveys</Button>
                <SurveyEngine surveySlug={selectedSurveySlug} />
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

          {/* TAB: HEARINGS -- real backend (server/routers/hearings.ts) with
              a real registration/minutes flow (HearingEngine). Scheduling/
              registration/minutes, not a vote -- see the count rendered as
              slots, not responses. */}
          <TabsContent value="hearings" className="space-y-4">
            {selectedHearingSlug ? (
              <div className="space-y-3">
                <Button variant="outline" size="sm" onClick={() => setSelectedHearingSlug(null)} className="text-xs font-bold">← Back to Hearings</Button>
                <HearingEngine hearingSlug={selectedHearingSlug} />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900">
                  <Gavel className="w-6 h-6 text-teal-600 shrink-0" />
                  <div>
                    <h3 className="font-bold text-sm text-teal-950 dark:text-teal-100">Public Hearings</h3>
                    <p className="text-xs text-teal-800 dark:text-teal-300">Scheduled events with limited oral-submission slots. Outcome is published minutes, not a percentage.</p>
                  </div>
                </div>
                {!hearings || hearings.length === 0 ? (
                  <Card className="border-dashed border-2 py-16 text-center">
                    <CardContent className="space-y-2">
                      <Calendar className="w-12 h-12 text-muted-foreground mx-auto" />
                      <h3 className="text-lg font-bold text-foreground">No hearings scheduled yet</h3>
                      <p className="text-sm text-muted-foreground max-w-md mx-auto">Convening bodies can schedule public hearings with registration slots through their CIPE workspace.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {hearings.map((h: any) => (
                      <Card key={h.id} onClick={() => setSelectedHearingSlug(h.slug)} className="hover:border-teal-400 transition-colors cursor-pointer">
                        <CardContent className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-foreground truncate">{h.title}</h4>
                            <p className="text-xs text-muted-foreground">{new Date(h.scheduledStart).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} &middot; {h.status}</p>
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
                <PetitionEngine petitionSlug={selectedPetitionSlug} />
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

function StatCard({ icon, label, value, subtext }: { icon: React.ReactNode, label: string, value: string, subtext: string }) {
  return (
    <Card className="border-border shadow-none">
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{label}</span>
          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
            {icon}
          </div>
        </div>
        <div>
          <p className="text-xl font-black text-foreground">{value}</p>
          <p className="text-[10px] text-muted-foreground">{subtext}</p>
        </div>
      </CardContent>
    </Card>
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
