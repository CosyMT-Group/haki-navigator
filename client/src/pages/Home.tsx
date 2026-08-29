import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import { JourneyStateChip } from "@/components/JourneyStateChip";
import { getLoginUrl } from "@/const";
import {
  ArrowRight,
  Shield,
  ShieldCheck,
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
  Mic,
  ShieldAlert,
} from "lucide-react";
import { HomeNoticePanel } from "@/components/HomeNoticePanel";
import { HomeCipePanel } from "@/components/HomeCipePanel";
import { JourneyIntentSearch } from "@/components/JourneyIntentSearch";
import { InteractiveRow } from "@/components/InteractiveRow";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";

// DOMAINS is now loaded from the taxonomy API — see taxonomyQuery below

const EXAMPLE_SITUATIONS = [
  "My landlord is trying to evict me without notice",
  "I need to register my newborn's birth",
  "I was fired without proper notice",
  "I want to start a small business",
  "I need to apply for a passport",
  "I want to get health insurance",
];

const HOME_NAVIGATION_ACTIONS = [
  { href: "/navigate", label: "Start a journey", description: "Turn a situation into next steps", icon: Compass },
  { href: "/organizations", label: "Find a service", description: "Explore verified providers", icon: Store },
  { href: "/notices", label: "Official notices", description: "Check public updates", icon: BookOpen },
  { href: "/cipe", label: "Have your say", description: "Join public participation", icon: Users },
  { href: "/preventive", label: "Avoid problems early", description: "Before-you-begin checklists by domain", icon: ShieldAlert },
] as const;

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { activeJourney, setActiveJourney } = useUserPlatform();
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

  const nudgeJourneyId = nudgeJourney?.id;
  useEffect(() => {
    if (nudgeJourney && activeJourney?.id !== nudgeJourney.id) {
      const nj = nudgeJourney as any;
      setActiveJourney({
        id: nj.id,
        title: nj.template?.title || nj.title || "Active Public Journey",
        currentStepIndex: nj.currentStepIndex ?? 0,
        totalSteps: nj.totalSteps ?? 5,
        progressPercentage: Math.round(((nj.currentStepIndex ?? 0) / (nj.totalSteps ?? 5)) * 100),
      });
    }
  }, [nudgeJourneyId, activeJourney?.id, setActiveJourney]);

  // Founder roadmap home summary
  const founderSummaryQuery = trpc.founder.getHomeSummary.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 60 * 1000,
  });
  const founderSummary = founderSummaryQuery.data;

  const [isListening, setIsListening] = useState(false);

  const toggleVoice = () => {
    if (!isListening) {
      setIsListening(true);
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setSituationInput(transcript);
          setIsListening(false);
        };
        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
        recognition.start();
      } else {
        // No Web Speech API in this browser -- there is no real transcript
        // to offer. Previously this silently filled the input with a fixed
        // canned sentence ("My landlord is trying to evict me") as if it had
        // heard the user speak, which is misleading regardless of what they
        // actually said. Say plainly that voice input isn't available here.
        setIsListening(false);
        toast.error("Voice input isn't supported in this browser. Try typing your situation instead.");
      }
    } else {
      setIsListening(false);
    }
  };

  const handleAskHaki = (overrideText?: string) => {
    const text = typeof overrideText === "string" ? overrideText : (situationInput.trim() || selectedExample || "My landlord is trying to evict me");
    if (text) {
      navigate(`/navigate?q=${encodeURIComponent(text)}`);
    } else {
      navigate("/navigate");
    }
  };

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden pt-3 pb-6 sm:pt-4 sm:pb-8">
        {/* Background texture */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/4 via-background to-accent/4 pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/8 rounded-full blur-3xl pointer-events-none" />

        <div className="container relative">
          <div className="w-full">
            {/* Top header row: Badge left, EMERGENCY button top right aligned with branding */}
            <div className="flex items-center justify-between gap-2 sm:gap-4 mb-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-xs font-semibold text-primary shrink min-w-0">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate max-w-[170px] xs:max-w-[220px] sm:max-w-none">Kenya's life-navigation platform</span>
              </div>

              <Button
                onClick={() => navigate("/emergency")}
                className="bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider px-3.5 py-2 rounded-xl shadow-md flex items-center gap-1.5 shrink-0 border border-red-500 transition-all hover:scale-[1.02] active:scale-[0.98] min-h-[36px]"
                aria-label="Access Emergency Services"
              >
                <AlertTriangle className="h-4 w-4 text-white animate-pulse shrink-0" />
                <span className="whitespace-nowrap">EMERGENCY</span>
              </Button>
            </div>

            <div className="max-w-3xl">
              {/* Headline */}
              <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-foreground mb-3 text-left tracking-tight leading-tight">
                Navigate life's <span className="gradient-text">situations with clarity.</span>
              </h1>

              {/* Concise Body Text */}
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6 text-left">
                Haki Navigator turns complex institutional journeys into clear, verified, step-by-step action plans.
              </p>

              {/* Situation intake / Ask Haki Gateway Card */}
              <div className="overflow-hidden rounded-xl border border-primary/25 bg-card shadow-xs max-w-2xl mb-2">
                {/* Slim Header Banner with Input, Voice, & Action.
                    Was a hardcoded blue gradient (#002B49/#003B63/#0284C7) --
                    disconnected from HAKI's actual forest-green identity, on
                    the single most-seen element in the app. Now built along
                    the same hue family (155→172) the existing .gradient-text
                    utility already uses. All three stops are fixed literals,
                    not var(--color-primary) -- this banner always shows white
                    text regardless of site theme, and the CSS variable would
                    jump to a *brighter* green in dark mode (tuned for dark
                    backgrounds elsewhere), breaking the gradient's smoothness
                    and this banner's own white-text contrast. */}
                <div
                  className="p-2.5 sm:p-3 text-white"
                  style={{ background: "linear-gradient(90deg, oklch(0.20 0.05 155) 0%, oklch(0.38 0.12 155) 55%, oklch(0.55 0.16 172) 100%)" }}
                >
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">

                    {/* Left: Icon + Title + Direct White Input Space */}
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      {/* Message Icon Container */}
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-white/20 p-1.5 shadow-2xs flex items-center justify-center shrink-0 border border-white/30">
                        <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-white stroke-[2.5]" />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                          <h2 className="text-xs sm:text-sm font-bold tracking-tight text-white font-display shrink-0 flex items-center gap-1">
                            <span>Ask Haki</span>
                            <span className="text-white/90 font-semibold">— What's your situation?</span>
                          </h2>
                        </div>

                        {/* White Writing Space -- deliberately fixed
                            dark-on-white, not theme tokens: this input has a
                            fixed bg-white "paper" surface regardless of site
                            theme, so its text must stay fixed-dark too --
                            text-foreground would turn near-white in dark
                            mode and vanish against this bg-white. */}
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            value={situationInput}
                            onChange={(e) => {
                              setSituationInput(e.target.value);
                              setSelectedExample(null);
                            }}
                            onKeyDown={(e) => e.key === "Enter" && handleAskHaki()}
                            placeholder="Describe your situation in plain language"
                            className="w-full bg-white text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm outline-none px-2.5 py-1 rounded-md shadow-2xs font-medium border border-white/40 focus:ring-2 focus:ring-white/50"
                          />
                          <JourneyIntentSearch query={situationInput} onSelect={() => setSituationInput("")} />
                        </div>
                      </div>
                    </div>

                    {/* Right Side: Microphone + Ask Haki Button */}
                    <div className="flex items-center gap-1.5 shrink-0 justify-end sm:self-end">
                      {/* Voice Mic Button */}
                      <button
                        type="button"
                        onClick={toggleVoice}
                        title={isListening ? "Listening..." : "Voice input"}
                        className={cn(
                          "p-1.5 rounded-md border transition-all shrink-0 flex items-center justify-center h-8 w-8 cursor-pointer",
                          isListening
                            ? "bg-red-500 text-white border-red-300 animate-pulse"
                            : "bg-white/20 hover:bg-white/30 text-white border-white/20"
                        )}
                        aria-label="Voice Input"
                      >
                        <Mic className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </button>

                      {/* Ask Haki Button -- fixed bg-white surface (same
                          reasoning as the input above), so the text needs a
                          fixed color too. Using var(--color-primary) would
                          still be wrong here: in dark mode that variable
                          flips to a *brighter* green (for dark backgrounds),
                          which would lose contrast against this always-white
                          button. Pinned to the light-mode primary shade
                          literally, replacing the old unrelated navy hex. */}
                      <Button
                        style={{ color: "oklch(0.38 0.12 155)" }}
                        className="shrink-0 gap-1 bg-white hover:bg-primary/10 font-bold px-3 py-1 rounded-md shadow-2xs h-8 flex items-center justify-center transition-all text-xs cursor-pointer border border-white/40"
                        onClick={() => handleAskHaki()}
                      >
                        <span>Ask Haki</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      </Button>
                    </div>

                  </div>
                </div>


              </div>

              <nav aria-label="Popular home destinations" className="mt-5 max-w-3xl">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Choose your route</p>
                  <Link href="/navigate" className="text-xs font-semibold text-primary hover:underline">Explore all services</Link>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {HOME_NAVIGATION_ACTIONS.map(({ href, label, description, icon: Icon }) => (
                    <Link key={href} href={href} className="group rounded-xl border border-border/80 bg-card/90 p-3 shadow-2xs transition-smooth hover:-translate-y-0.5 hover:border-primary/35 hover:bg-primary/5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-4 w-4" />
                      </div>
                      <p className="text-xs font-bold text-foreground">{label}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{description}</p>
                    </Link>
                  ))}
                </div>
              </nav>
            </div>
          </div>
        </div>
      </section>

      {/* ── Unfinished Task Trail Banner ── */}
      {isAuthenticated && nudgeJourney && (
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



      {/* ── BUILDING HAKI NAVIGATOR — Enhanced Founder Roadmap Banner ── */}
      <section className="container py-4">
        <InteractiveRow
          className="relative overflow-hidden rounded-2xl border border-primary/25 bg-card p-4 sm:p-5 cursor-pointer group transition-all hover:border-primary/50 hover:shadow-md"
          onActivate={() => navigate("/roadmap/building-haki-navigator")}
          aria-label="Open Building Haki Navigator founder roadmap"
        >
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <Rocket className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-bold text-sm text-foreground tracking-tight uppercase">
                    BUILDING HAKI NAVIGATOR
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                    Live Roadmap
                  </span>
                  <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                    Stage 1: Core Civic Engine
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                  <span>Founder's open build ledger</span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <BarChart3 className="h-3 w-3 text-primary" />
                    <strong className="text-foreground">{founderSummary ? founderSummary.progress.completedTasks : "—"}</strong> completed
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Flag className="h-3 w-3 text-amber-500" />
                    <strong className="text-foreground">{founderSummary ? founderSummary.progress.inProgressTasks : "—"}</strong> in progress
                  </span>
                </div>
              </div>
            </div>

            {/* Stage 3 civic-integrity fix: this public, all-visitor Home
                widget previously fell back to a specific fabricated
                "60% Complete" / "12 completed" / "3 in progress" whenever
                founderSummary hadn't loaded yet (or a query error occurred),
                indistinguishable from the real roadmap-derived numbers. */}
            <div className="flex items-center gap-4 shrink-0">
              <div className="hidden md:flex flex-col items-end text-xs">
                <span className="font-bold text-primary">{founderSummary ? `${founderSummary.progress.percent}% Complete` : "Loading…"}</span>
                <div className="w-28 h-2 rounded-full bg-muted overflow-hidden mt-1 border border-border/50">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${founderSummary?.progress.percent ?? 0}%` }}
                  />
                </div>
              </div>
              <Button
                size="sm"
                className="gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90 font-bold px-4 py-2 rounded-xl shadow-xs shrink-0"
                onClick={(e) => { e.stopPropagation(); navigate("/roadmap/building-haki-navigator"); }}
              >
                <span>{founderSummary && founderSummary.progress.completedTasks > 0 ? "Continue Roadmap" : "Start Roadmap"}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </InteractiveRow>
      </section>

      {/* ── Public Participation (CIPE) & Notice Board Gateway Cards (2-Column Grid) ── */}
      <section className="container py-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <HomeCipePanel />
          <HomeNoticePanel />
        </div>
      </section>

      {/* ── Taxonomy Domain Directory Gateway ── */}
      <section className="container py-12">
        <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
          <div>
            <span className="text-[10px] font-bold text-primary tracking-[0.2em] uppercase">
              Institutional Taxonomy Directory
            </span>
            <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">
              Navigate Any Area of Life
            </h2>
            <p className="text-muted-foreground text-xs sm:text-sm mt-1">
              Select a domain directory below to filter verified action plans and institutional workflows.
            </p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs font-bold" onClick={() => navigate("/navigate")}>
            <span>View All Taxonomy Domains</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Business Directory Entry */}
          <Link href="/directory">
            <Card className="hover:border-primary/40 hover:shadow-md transition-all cursor-pointer h-full group bg-card">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  <Store className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors truncate">Verified Business Directory</h3>
                  <p className="text-xs text-muted-foreground line-clamp-1">Official service provider directory across Kenya</p>
                  <p className="text-[11px] font-semibold text-primary flex items-center gap-1 pt-0.5">
                    Explore Directory <ChevronRight className="h-3 w-3" />
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>

          {/* Accessibility Hub Entry */}
          <Link href="/accessibility">
            <Card className="hover:border-primary/40 hover:shadow-md transition-all cursor-pointer h-full group bg-card">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 shrink-0 group-hover:bg-amber-600 group-hover:text-white transition-all">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors truncate">Accessibility & Inclusion</h3>
                  <p className="text-xs text-muted-foreground line-clamp-1">Report barriers and customize your experience</p>
                  <p className="text-[11px] font-semibold text-primary flex items-center gap-1 pt-0.5">
                    Open Hub <ChevronRight className="h-3 w-3" />
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
          {taxonomyQuery.isLoading
            ? Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl skeleton" />
              ))
            : taxonomyQuery.isError
            ? (
                <div className="sm:col-span-2 lg:col-span-3 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-6 text-center">
                  <p className="text-sm text-muted-foreground">Couldn't load domain directories right now.</p>
                  <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => taxonomyQuery.refetch()}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Try again
                  </Button>
                </div>
              )
            : taxonomyDomains.slice(0, 9).map((cat: any) => (
                <Link
                  key={cat.slug}
                  href={`/navigate?domain=${cat.journeyDomain}`}
                  className="group text-left p-4 rounded-2xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <DomainBadge domain={cat.journeyDomain} size="sm" />
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Gateway</span>
                    </div>
                    <p className="font-bold text-foreground text-sm leading-snug">{cat.label}</p>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{cat.description ?? "Verified Kenyan institutional framework guide."}</p>
                  </div>
                  <div className="pt-2 mt-2 border-t border-border/50 flex items-center justify-between text-xs text-primary font-semibold">
                    <span>Explore Domain Router</span>
                    <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* ── Featured Action-Plan Journeys Gateway ── */}
      <section className="bg-muted/30 border-y border-border/60 py-12">
        <div className="container">
          <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
            <div>
              <span className="text-[10px] font-bold text-primary tracking-[0.2em] uppercase">
                Step-by-Step Verified Action Plans
              </span>
              <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">Featured Institutional Journeys</h2>
              <p className="text-sm text-muted-foreground mt-0.5">High-value guides designed to resolve complex life situations in Kenya.</p>
            </div>
            <Button variant="outline" size="sm" className="gap-1.5 font-bold text-xs" onClick={() => navigate("/navigate")}>
              <span>Explore Full Journey Library</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {templatesQuery.isLoading
              ? [1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-36 rounded-2xl skeleton" />)
              : templatesQuery.isError
              ? (
                  <div className="sm:col-span-2 lg:col-span-3 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border p-6 text-center">
                    <p className="text-sm text-muted-foreground">Couldn't load featured journeys right now.</p>
                    <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => templatesQuery.refetch()}>
                      <RefreshCw className="h-3.5 w-3.5" />
                      Try again
                    </Button>
                  </div>
                )
              : (templatesQuery.data ?? []).slice(0, 6).map((template: any) => (
                  <Link
                    key={template.id}
                    href={`/journey/template/${template.id}`}
                    className="group text-left p-4.5 rounded-2xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <DomainBadge domain={template.domain as Domain} size="sm" />
                        <span className="text-[11px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Clock className="w-3 h-3 text-primary" />
                          ~{template.estimatedDays} days
                        </span>
                      </div>
                      <h3 className="font-bold text-foreground text-sm leading-snug group-hover:text-primary transition-colors">
                        {template.title}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {template.description}
                      </p>
                      {/* Primary Outcome Statement */}
                      <div className="p-2 rounded-xl bg-primary/5 border border-primary/10 text-[11px] font-medium text-foreground flex items-start gap-1.5">
                        <Zap className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                        <span className="line-clamp-1"><strong>Outcome:</strong> Verified step-by-step institutional plan</span>
                      </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-border/50 flex items-center justify-between text-xs">
                      <ProvenanceChip tier="official" sourceName="Verified Framework" compact />
                      <span className="font-semibold text-primary flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        Launch Router <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </Link>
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
            { q: "I need to register my business in Kenya", domain: "business" as Domain, time: "5–10 days", href: "/start-a-business" },
            { q: "I want to apply for a HELB student loan", domain: "education" as Domain, time: "14–21 days" },
            { q: "My landlord is refusing to return my deposit", domain: "legal" as Domain, time: "14–30 days" },
            { q: "I need to register for SHA health insurance", domain: "healthcare" as Domain, time: "1–3 days" },
          ].map(({ q, domain, time, href }) => (
            <Link
              key={q}
              href={href ?? `/navigate?q=${encodeURIComponent(q)}`}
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
            </Link>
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
            <h2 className="font-display text-lg sm:text-xl font-bold text-foreground mb-4">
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
          <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">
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
    </>
  );
}
