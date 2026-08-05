import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import { JourneyStateChip } from "@/components/JourneyStateChip";
import { getLoginUrl } from "@/const";
import {
  ArrowRight,
  Shield,
  Compass,
  BookOpen,
  Users,
  Zap,
  ChevronRight,
  MapPin,
  Search,
  AlertTriangle,
  Phone,
  Clock,
  Star,
  TrendingUp,
  PlayCircle,
  AlertCircle,
  Rocket,
  Flag,
  BarChart3,
  Store,
  MessageSquare,
  FileCheck,
  Library,
  LifeBuoy,
} from "lucide-react";
import { HomeNoticePanel } from "@/components/HomeNoticePanel";
import { cn } from "@/lib/utils";

// DOMAINS is now loaded from the taxonomy API — see taxonomyQuery below

const EXAMPLE_SITUATIONS = [
  "My landlord is trying to evict me without notice",
  "I need to register my newborn's birth",
  "I was fired without proper notice",
  "I want to start a small business",
  "I need to apply for a passport",
  "I want to get health insurance",
];

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [situationInput, setSituationInput] = useState("");
  const [selectedExample, setSelectedExample] = useState<string | null>(null);

  const templatesQuery = trpc.journey.listTemplates.useQuery({ limit: 6 });

  // Taxonomy-driven domain grid (replaces hardcoded DOMAINS array)
  const taxonomyQuery = trpc.taxonomy.list.useQuery(
    { jurisdiction: "KE", parentSlug: null, includeChildren: false },
    { staleTime: 5 * 60 * 1000 }
  );
  const taxonomyDomains = (taxonomyQuery.data ?? []).filter((c: any) => c.journeyDomain);

  // Fetch active (unfinished) journeys for the trail nudge banner
  const myJourneysQuery = trpc.journey.myJourneys.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const activeJourneys = (myJourneysQuery.data ?? []).filter(
    (j: any) => j.state !== "S5_JOURNEY_COMPLETE" && j.isActive
  );
  const blockedJourneys = activeJourneys.filter((j: any) => j.state === "S3A_BLOCKED");
  const inProgressJourneys = activeJourneys.filter((j: any) => j.state !== "S3A_BLOCKED");
  // Most recent in-progress journey to nudge
  const nudgeJourney = inProgressJourneys[0] ?? blockedJourneys[0] ?? null;

  // Founder roadmap home summary
  const founderSummaryQuery = trpc.founder.getHomeSummary.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
  const founderSummary = founderSummaryQuery.data;

  const handleNavigate = () => {
    const text = situationInput.trim() || selectedExample;
    if (text) {
      navigate(`/navigate?q=${encodeURIComponent(text)}`);
    } else {
      navigate("/navigate");
    }
  };

  return (
    <AppLayout>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        {/* Background texture */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/4 via-background to-accent/4 pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/8 rounded-full blur-3xl pointer-events-none" />

        <div className="container relative py-16 sm:py-24">
          <div className="max-w-3xl">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-primary mb-6 animate-fade-in text-center pl-[14px] pr-[14px]">
              <MapPin className="h-3 w-3" />
              Kenya's life-navigation platform
            </div>

            {/* Headline */}
            <h1 className="font-display sm:text-5xl lg:text-6xl font-bold text-foreground mb-4 animate-fade-in text-left text-[30px]" style={{ animationDelay: "60ms" }}>
              Navigate life's hardest
              <br />
              <span className="gradient-text">situations with clarity.</span>
            </h1>

            <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl animate-fade-in" style={{ animationDelay: "120ms" }}>
              From government bureaucracy to legal disputes, healthcare access to business registration —
              Haki Navigator turns complex institutional journeys into clear, verified, step-by-step action plans.
            </p>

            {/* Situation intake */}
            <div className="bg-card rounded-2xl border border-border shadow-sm p-4 mb-4 animate-fade-in" style={{ animationDelay: "180ms" }}>
              <p className="text-xs font-medium text-muted-foreground mb-2.5 flex items-center gap-1.5">
                <Search className="h-3 w-3" />
                What's your situation?
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={situationInput}
                  onChange={(e) => { setSituationInput(e.target.value); setSelectedExample(null); }}
                  onKeyDown={(e) => e.key === "Enter" && handleNavigate()}
                  placeholder="e.g. My landlord is trying to evict me without notice…"
                  className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
                />
                <Button
                  className="shrink-0 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={handleNavigate}
                >
                  Navigate
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Example situations */}
            <div className="flex flex-wrap gap-2 animate-fade-in" style={{ animationDelay: "240ms" }}>
              {EXAMPLE_SITUATIONS.slice(0, 4).map((ex) => (
                <button
                  key={ex}
                  onClick={() => { setSelectedExample(ex); setSituationInput(""); navigate(`/navigate?q=${encodeURIComponent(ex)}`); }}
                  className={cn(
                    "text-xs px-3 py-1.5 rounded-full border transition-smooth",
                    selectedExample === ex
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-primary/30"
                  )}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Emergency Quick-Access Banner ── */}
      <section className="border-b border-destructive/20 bg-destructive/4">
        <div className="container py-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-destructive/10">
                <AlertTriangle className="h-4 w-4 text-destructive" />
              </div>
              <div>
                <p className="text-xs font-semibold text-destructive">Emergency? Help is 2 taps away.</p>
                <p className="text-xs text-muted-foreground">Police: 999 · Ambulance: 112 · GBV: 1195 · Childline: 116</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="tel:999"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-destructive text-white text-xs font-bold hover:bg-destructive/90 transition-colors"
              >
                <Phone className="h-3 w-3" />
                Call 999
              </a>
              <button
                onClick={() => navigate("/emergency")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-destructive/30 text-destructive text-xs font-semibold hover:bg-destructive/8 transition-colors"
              >
                All Contacts
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Unfinished Task Trail Banner ── */}
      {/* Loading skeleton while journeys are fetching */}
      {isAuthenticated && myJourneysQuery.isLoading && (
        <section className="border-b border-primary/10 bg-primary/3 py-3" aria-busy="true" aria-label="Loading active journeys">
          <div className="container">
            <div className="flex items-center gap-3 animate-pulse">
              <div className="h-7 w-7 rounded-lg bg-primary/15 shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3 w-48 rounded-full bg-primary/15" />
                <div className="h-2.5 w-32 rounded-full bg-slate-200 dark:bg-slate-700" />
              </div>
              <div className="h-7 w-20 rounded-full bg-primary/15" />
            </div>
          </div>
        </section>
      )}
      {/* Error state if journey fetch fails */}
      {isAuthenticated && myJourneysQuery.isError && (
        <section className="border-b border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20 py-3" role="alert" aria-live="polite">
          <div className="container">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Could not load your active journeys.
                <button
                  onClick={() => myJourneysQuery.refetch()}
                  className="ml-1.5 underline hover:no-underline font-medium"
                >
                  Retry
                </button>
              </p>
            </div>
          </div>
        </section>
      )}
      {isAuthenticated && !myJourneysQuery.isLoading && nudgeJourney && (
        <section className={cn(
          "border-b py-3",
          nudgeJourney.state === "S3A_BLOCKED"
            ? "border-orange-200 bg-orange-50 dark:border-orange-900/40 dark:bg-orange-950/20"
            : "border-primary/20 bg-primary/5"
        )}>
          <div className="container">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg shrink-0",
                  nudgeJourney.state === "S3A_BLOCKED"
                    ? "bg-orange-100 dark:bg-orange-900/30"
                    : "bg-primary/10"
                )}>
                  {nudgeJourney.state === "S3A_BLOCKED" ? (
                    <AlertCircle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  ) : (
                    <PlayCircle className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div>
                  <p className={cn(
                    "text-xs font-semibold",
                    nudgeJourney.state === "S3A_BLOCKED" ? "text-orange-700 dark:text-orange-400" : "text-primary"
                  )}>
                    {nudgeJourney.state === "S3A_BLOCKED"
                      ? "You have a blocked step — let's get you unstuck."
                      : "Pick up where you left off."}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {nudgeJourney.template?.title ?? "Journey"}
                    {activeJourneys.length > 1 && ` · and ${activeJourneys.length - 1} more active`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {activeJourneys.length > 1 && (
                  <button
                    onClick={() => navigate("/my-journeys")}
                    className="text-xs text-muted-foreground hover:text-foreground transition-smooth px-2 py-1"
                  >
                    View all ({activeJourneys.length})
                  </button>
                )}
                <Button
                  size="sm"
                  className={cn(
                    "gap-1.5 text-xs h-7",
                    nudgeJourney.state === "S3A_BLOCKED"
                      ? "bg-orange-600 hover:bg-orange-700 text-white"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  )}
                  onClick={() => navigate(`/journey/${nudgeJourney.id}`)}
                >
                  {nudgeJourney.state === "S3A_BLOCKED" ? "Retry Step" : "Continue"}
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Trust strip ── */}
      <section className="border-y border-border/60 bg-muted/30 py-4">
        <div className="container">
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-primary" />
              <span>Every step is source-verified</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-primary" />
              <span>AI-powered situation matching</span>
            </div>
            <div className="flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-primary" />
              <span>Kenya-specific guidance</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-primary" />
              <span>Household & delegated access</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── BUILDING HAKI NAVIGATOR — Founder Roadmap Entry Panel ── */}
      <section className="container py-6">
        <div
          className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-background to-primary/3 p-5 sm:p-6 cursor-pointer group transition-all hover:border-primary/40 hover:shadow-md"
          onClick={() => navigate("/roadmap/building-haki-navigator")}
          role="button"
          tabIndex={0}
          onKeyDown={(e: React.KeyboardEvent) => e.key === "Enter" && navigate("/roadmap/building-haki-navigator")}
          aria-label="Open Building Haki Navigator founder roadmap"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-primary/3 to-transparent pointer-events-none" />
          <div className="relative">
            <div className="flex items-start justify-between gap-4 mb-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Live Roadmap
              </span>
              <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                <span className="text-2xl font-bold text-primary leading-none">
                  {founderSummary ? `${founderSummary.progress.percent}%` : "0%"}
                </span>
                <span className="text-[10px] text-muted-foreground">complete</span>
              </div>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-black text-foreground tracking-tight mb-0.5">
              BUILDING HAKI NAVIGATOR
            </h2>
            <p className="text-sm text-muted-foreground mb-4">From idea to national project</p>
            <div className="h-1.5 w-full rounded-full bg-border/60 mb-4 overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all duration-700"
                style={{ width: `${founderSummary?.progress.percent ?? 0}%` }}
              />
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
              <div className="flex items-center gap-1">
                <BarChart3 className="h-3 w-3 text-primary" />
                <span><span className="font-semibold text-foreground">{founderSummary?.progress.completedTasks ?? 0}</span> completed</span>
              </div>
              <div className="flex items-center gap-1">
                <Flag className="h-3 w-3 text-amber-500" />
                <span><span className="font-semibold text-foreground">{founderSummary?.progress.inProgressTasks ?? 0}</span> in progress</span>
              </div>
              <span><span className="font-semibold text-foreground">{founderSummary?.progress.notStartedTasks ?? 0}</span> not started</span>
            </div>
            <div className="flex items-center justify-between">
              <Button
                size="sm"
                className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={(e) => { e.stopPropagation(); navigate("/roadmap/building-haki-navigator"); }}
              >
                <Rocket className="h-3.5 w-3.5" />
                {founderSummary && founderSummary.progress.completedTasks > 0 ? "Continue roadmap" : "Start roadmap"}
              </Button>
              <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </div>
        </div>
      </section>

      {/* ── Trusted Notice Board ── */}
      <section className="container py-6">
        <HomeNoticePanel />
      </section>

      {/* ── Community Pulse ── */}
      <section className="container py-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <h2 className="font-display text-xl font-bold tracking-tight uppercase">Community Pulse</h2>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-xs font-bold uppercase tracking-wider text-primary"
            onClick={() => navigate("/pulse")}
          >
            View All <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
        <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="font-black text-lg uppercase tracking-tight">Your Voice Matters</h3>
            <p className="text-sm text-slate-500 max-w-sm">
              Participate in informal community feedback pulses and help shape local initiatives.
            </p>
          </div>
          <Button 
            className="font-black uppercase text-xs h-11 px-8 shadow-lg shadow-primary/20"
            onClick={() => navigate("/pulse")}
          >
            Open Pulse Inbox
          </Button>
        </div>
      </section>

      {/* ── Official Consultations ── */}
      <section className="container py-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-blue-600" />
            <h2 className="font-display text-xl font-bold tracking-tight uppercase">Official Consultations</h2>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs font-bold uppercase tracking-wider text-blue-600"
            onClick={() => navigate("/admin/consultations")}
          >
            View All <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
        <div className="p-6 bg-blue-50 rounded-3xl border border-blue-100 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="font-black text-lg uppercase tracking-tight text-blue-900">Verified Issuer Consultations</h3>
            <p className="text-sm text-blue-700 max-w-sm">
              Participate in official government and institutional consultations with full audit trail and receipt.
            </p>
          </div>
          <Button
            className="font-black uppercase text-xs h-11 px-8 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200"
            onClick={() => navigate("/admin/consultations")}
          >
            Open Consultations
          </Button>
        </div>
      </section>

      {/* ── Taxonomy Domain Grid ── */}
      <section className="container py-16">
        <div className="text-center mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground mb-2">
            Navigate any domain of life
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto text-sm">
            Haki Navigator covers the full spectrum of institutional complexity in Kenya.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3">
          {/* Business Directory Entry */}
          <Link href="/directory">
            <Card className="hover:border-indigo-600 hover:shadow-md transition-all cursor-pointer h-full group">
              <CardContent className="p-6 flex flex-col items-center text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  <Store className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black uppercase tracking-tight text-sm group-hover:text-indigo-600 transition-colors">Business Directory</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Verified Services</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          {/* Resource Hub Entry */}
          <Link href="/resources">
            <Card className="hover:border-violet-600 hover:shadow-md transition-all cursor-pointer h-full group">
              <CardContent className="p-6 flex flex-col items-center text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-violet-50 flex items-center justify-center text-violet-600 group-hover:bg-violet-600 group-hover:text-white transition-all">
                  <Library className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black uppercase tracking-tight text-sm group-hover:text-violet-600 transition-colors">Resource Hub</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Guides & Forms</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          {/* Support Center Entry */}
          <Link href="/support">
            <Card className="hover:border-rose-600 hover:shadow-md transition-all cursor-pointer h-full group">
              <CardContent className="p-6 flex flex-col items-center text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-all">
                  <LifeBuoy className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black uppercase tracking-tight text-sm group-hover:text-rose-600 transition-colors">Support Center</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Help & Feedback</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          {taxonomyQuery.isLoading
            ? Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl skeleton" />
              ))
            : taxonomyDomains.slice(0, 9).map((cat: any) => (
                <button
                  key={cat.slug}
                  onClick={() => navigate(`/navigate?domain=${cat.journeyDomain}`)}
                  className="group text-left p-4 rounded-2xl border border-border bg-card hover:border-primary/30 hover:shadow-md transition-smooth"
                >
                  <div className="mb-3">
                    <DomainBadge domain={cat.journeyDomain} size="sm" />
                  </div>
                  <p className="font-semibold text-foreground text-sm mb-0.5">{cat.label}</p>
                  <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{cat.description ?? ""}</p>
                  <p className="text-xs text-primary flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-smooth">
                    {cat.exampleQuery ?? cat.label}
                    <ChevronRight className="h-3 w-3" />
                  </p>
                </button>
              ))}
        </div>
      </section>

      {/* ── Featured journeys ── */}
      <section className="bg-muted/30 border-y border-border/60 py-16">
        <div className="container">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">Common journeys</h2>
              <p className="text-sm text-muted-foreground mt-1">Verified, step-by-step guides for Kenya's most common situations.</p>
            </div>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate("/navigate")}>
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {templatesQuery.isLoading
              ? [1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-32 rounded-2xl skeleton" />)
              : (templatesQuery.data ?? []).slice(0, 6).map((template: any) => (
                  <button
                    key={template.id}
                    onClick={() => navigate(`/journey/template/${template.id}`)}
                    className="group text-left p-4 rounded-2xl border border-border bg-card hover:border-primary/30 hover:shadow-md transition-smooth"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <DomainBadge domain={template.domain as Domain} size="sm" />
                      <span className="text-xs text-muted-foreground">
                        ~{template.estimatedDays}d
                      </span>
                    </div>
                    <h3 className="font-semibold text-foreground text-sm leading-tight mb-1">
                      {template.title}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {template.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <ProvenanceChip tier="official" sourceName="Kenya Gov" compact />
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-smooth" />
                    </div>
                  </button>
                ))}
          </div>
        </div>
      </section>

      {/* ── Quick Access ── */}
      <section className="container py-10">
        <h2 className="font-display text-xl font-bold text-foreground mb-5 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          Most searched situations in Kenya
        </h2>
        <div className="grid sm:grid-cols-2 gap-2">
          {[
            { q: "I lost my national ID and need a replacement", domain: "government" as Domain, time: "3–5 days" },
            { q: "My employer hasn't paid my salary for 2 months", domain: "employment" as Domain, time: "7–14 days" },
            { q: "I need to register my business in Kenya", domain: "business" as Domain, time: "5–10 days" },
            { q: "I want to apply for a HELB student loan", domain: "education" as Domain, time: "14–21 days" },
            { q: "My landlord is refusing to return my deposit", domain: "legal" as Domain, time: "14–30 days" },
            { q: "I need to register for SHA health insurance", domain: "healthcare" as Domain, time: "1–3 days" },
          ].map(({ q, domain, time }) => (
            <button
              key={q}
              onClick={() => navigate(`/navigate?q=${encodeURIComponent(q)}`)}
              className="group flex items-center gap-3 p-3.5 rounded-xl border border-border bg-card hover:border-primary/30 hover:shadow-sm transition-smooth text-left"
            >
              <DomainBadge domain={domain} size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground leading-tight truncate">{q}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Clock className="h-3 w-3" />
                  ~{time}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-smooth shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {/* ── Provenance section ── */}
      <section className="container py-16">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-medium text-primary mb-4">
              <Shield className="h-3 w-3" />
              Trust by design
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground mb-4">
              Every step shows its source.
              <br />
              <span className="gradient-text">Not just instructions — evidence.</span>
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-6">
              Every piece of guidance in Haki Navigator carries a Provenance Chip — a visible indicator of the source,
              verification tier, and freshness date. You can always inspect where the information came from and when it was last verified.
            </p>
            <div className="space-y-3">
              {[
                { tier: "official" as const, label: "Official", desc: "Sourced directly from Kenyan government portals, legislation, and official publications." },
                { tier: "verified" as const, label: "Verified", desc: "Cross-checked by our legal and policy team against primary sources." },
                { tier: "community" as const, label: "Community", desc: "Contributed by practitioners and verified against known standards." },
              ].map(({ tier, label, desc }) => (
                <div key={tier} className="flex items-start gap-3">
                  <ProvenanceChip tier={tier} compact />
                  <p className="text-sm text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Example Action Step</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">2</span>
                <h3 className="font-semibold text-foreground text-sm">Visit the Sub-County Civil Registration Office</h3>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed pl-8">
                Visit the nearest Sub-County Civil Registration Office within 6 months of birth.
                Bring both parents' National IDs and the hospital notification form.
              </p>
            </div>
            <div className="pl-8 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Fee:</span> Free within 6 months · KES 50 after
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Where:</span> Huduma Centre or Sub-County Office
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Hours:</span> Mon–Fri, 8:00 AM – 5:00 PM
              </div>
            </div>
            <div className="pl-8 pt-1">
              <ProvenanceChip
                tier="official"
                sourceName="Civil Registration Department Kenya"
                lastVerifiedAt="2024-11-01"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="bg-primary/5 border-t border-primary/10 py-16">
        <div className="container text-center max-w-xl mx-auto space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            Your situation, your rights, your next step.
          </h2>
          <p className="text-muted-foreground">
            Start by describing what's happening. Haki Navigator will match you to the right journey and guide you through every step.
          </p>
          <Button
            size="lg"
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 mt-2"
            onClick={() => navigate("/navigate")}
          >
            <Compass className="h-5 w-5" />
            Start navigating
          </Button>
        </div>
      </section>
    </AppLayout>
  );
}
