import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { useHomeLiveStats } from "@/hooks/useHomeLiveStats";
import { Button } from "@/components/ui/button";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import {
  ArrowRight,
  Shield,
  Compass,
  ChevronRight,
  Clock,
  PlayCircle,
  AlertCircle,
  RefreshCw,
  Mic,
  Briefcase,
  Bell,
  Users,
  Building2,
} from "lucide-react";
import { HomeNoticePanel } from "@/components/HomeNoticePanel";
import { HomeCipePanel } from "@/components/HomeCipePanel";
import { JourneyIntentSearch } from "@/components/JourneyIntentSearch";
import { SixPillars } from "@/components/home/SixPillars";
import { OrganizationIntelligencePreview } from "@/components/home/OrganizationIntelligencePreview";
import { OpportunitiesRail } from "@/components/home/OpportunitiesRail";
import { TopStrip } from "@/components/TopStrip";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const EXAMPLE_SITUATIONS = [
  "My landlord is trying to evict me without notice",
  "I need to register my newborn's birth",
  "I want to start a small business",
];

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { activeJourney, setActiveJourney, accessibilitySettings } = useUserPlatform();
  const [, navigate] = useLocation();
  const [situationInput, setSituationInput] = useState("");
  const liveStats = useHomeLiveStats();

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
        // to offer. Say plainly that voice input isn't available here,
        // rather than silently filling the input with a canned sentence.
        setIsListening(false);
        toast.error("Voice input isn't supported in this browser. Try typing your situation instead.");
      }
    } else {
      setIsListening(false);
    }
  };

  const handleAskHaki = (overrideText?: string) => {
    const text = typeof overrideText === "string" ? overrideText : situationInput.trim();
    if (text) {
      navigate(`/navigate?q=${encodeURIComponent(text)}`);
    } else {
      navigate("/navigate");
    }
  };

  return (
    <>
      <TopStrip />

      {/* ── Hero: a command console over Nairobi, not a marketing banner.
          Deliberately its own fixed-contrast "band" independent of the
          site's light/dark theme (white text, a real Nairobi skyline photo)
          — a photo can't promise the contrast a flat background token can,
          so this section opts out of --color-foreground/--color-background
          for its own text/background only; every section below it returns
          to the normal themed page. ── */}
      <section className="relative overflow-hidden min-h-[480px] sm:min-h-[540px] lg:min-h-[600px] flex items-center pt-8 pb-10 sm:pt-14 sm:pb-16 border-b border-border/60">
        <img
          src="/images/nairobi-skyline.png"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[65%_55%]"
        />
        {/* Color-grade wash: the photo's own blue sky otherwise sits as a
            fourth, unrelated hue family next to the warm strip above and
            the brand's green/gold/red palette below. A warm overlay-blend
            wash (not multiply, which would just muddy the blues) pulls the
            whole photo toward the same amber family as the strip and the
            headline's gradient-text, without hiding the skyline. */}
        <div className="absolute inset-0 bg-[oklch(0.70_0.13_60)]/25 mix-blend-overlay pointer-events-none" />
        {/* Seam blend: continues the strip's warm tone down into the hero
            for a couple dozen pixels instead of a hard cut between the two. */}
        <div className="absolute inset-x-0 top-0 h-16 sm:h-24 bg-gradient-to-b from-[oklch(0.74_0.14_55)]/50 to-transparent pointer-events-none" />
        {/* Left-to-right scrim: guarantees contrast for the thesis/console
            over the photo without flattening it on the right, where the
            live-stats panel carries its own opaque card background. Warm
            dusk tone (not navy) so it reads as one family with the strip
            and the brand's gold accent, not a competing blue. */}
        <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.16_0.035_50)]/92 via-[oklch(0.20_0.045_55)]/58 to-[oklch(0.20_0.045_55)]/5 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[oklch(0.14_0.035_50)]/55 via-transparent to-transparent pointer-events-none lg:hidden" />

        <div className="container relative">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-14 items-stretch">
            {/* Left: thesis + console */}
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-[oklch(0.86_0.09_85)] mb-2.5 sm:mb-4">
                Human Navigation Infrastructure
              </p>

              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-2.5 sm:mb-4 tracking-tight leading-[1.08] max-w-xl">
                Navigate life's{" "}
                <span className="bg-gradient-to-r from-[oklch(0.86_0.11_85)] to-[oklch(0.96_0.03_95)] bg-clip-text text-transparent">
                  situations with clarity.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-white/75 leading-relaxed mb-4 sm:mb-7 max-w-lg">
                Complex institutional journeys, turned into clear, verified, step-by-step action plans —
                for the people navigating them, not the systems that created them.
              </p>

              {/* Command console — frosted glass over the photo instead of
                  an opaque card, so the skyline reads through it rather than
                  sitting behind a flat white box. Internal text/inputs go
                  white-on-glass to match; the Navigate button stays the
                  normal solid primary button, since the one real action
                  here still needs to read as a button, not part of the
                  glass. */}
              <div className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl shadow-xl shadow-black/30 max-w-xl">
                <div className="p-3.5 sm:p-4">
                  <label htmlFor="home-situation-input" className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70 mb-2">
                    What do you need to navigate?
                  </label>
                  <div className="relative flex items-stretch gap-2">
                    <input
                      id="home-situation-input"
                      type="text"
                      value={situationInput}
                      onChange={(e) => setSituationInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAskHaki()}
                      placeholder="e.g. My landlord is trying to evict me without notice"
                      className="w-full bg-white/10 text-white placeholder:text-white/50 text-sm outline-none px-3.5 py-2.5 rounded-xl border border-white/15 focus:border-white/40 focus:bg-white/15 focus:ring-2 focus:ring-white/20 transition-smooth-fast"
                    />
                    <JourneyIntentSearch query={situationInput} onSelect={() => setSituationInput("")} />
                    <button
                      type="button"
                      onClick={toggleVoice}
                      title={isListening ? "Listening..." : "Voice input"}
                      className={cn(
                        "shrink-0 rounded-xl border transition-all flex items-center justify-center h-11 w-11 cursor-pointer",
                        isListening
                          ? "bg-destructive/20 text-red-200 border-destructive/40 animate-pulse"
                          : "bg-white/10 hover:bg-white/20 text-white/80 border-white/15"
                      )}
                      aria-label="Voice input"
                    >
                      <Mic className="h-4 w-4" />
                    </button>
                    <Button
                      className="shrink-0 gap-1.5 font-semibold px-4 h-11 rounded-xl"
                      onClick={() => handleAskHaki()}
                    >
                      <span className="hidden xs:inline">Navigate</span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 mt-3">
                    <span className="text-[11px] text-white/60 mr-0.5">Try:</span>
                    {EXAMPLE_SITUATIONS.map((example) => (
                      <button
                        key={example}
                        type="button"
                        onClick={() => handleAskHaki(example)}
                        className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/80 hover:border-white/40 hover:bg-white/20 hover:text-white transition-smooth-fast"
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: live instrument readout (lg+ only) — real numbers,
                shared cache with NavigationManifest below via useHomeLiveStats.
                Stretched to the left column's full height (items-stretch on
                the grid) and given five real rows instead of three, so it
                reads as a complete panel rather than a short card stranded
                above a block of empty background -- the exact "information
                left, whitespace right" imbalance this was flagged for.
                Same frosted-glass treatment as the console, for the same
                reason: the skyline should read through, not sit behind a
                flat card. */}
            <div className="hidden lg:flex lg:flex-col h-full rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl shadow-xl shadow-black/30 p-5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60 mb-4">
                Live on HAKI
              </p>
              <dl className="space-y-4">
                {[
                  { label: "Open opportunities", value: liveStats.opportunitiesCount, Icon: Briefcase },
                  { label: "Notices on the board", value: liveStats.noticesCount, Icon: Bell },
                  { label: "Open for participation", value: liveStats.participationCount, Icon: Users },
                  { label: "Verified organizations", value: liveStats.totalVerified, Icon: Building2 },
                  { label: "Life service areas", value: liveStats.lifeServiceDomainsCount, Icon: Compass },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3 border-b border-white/15 pb-3 last:border-b-0 last:pb-0">
                    <dt className="flex items-center gap-2 text-xs text-white/75">
                      <row.Icon className="h-3.5 w-3.5 shrink-0 text-[oklch(0.82_0.1_85)]" aria-hidden="true" />
                      {row.label}
                    </dt>
                    <dd className="font-mono text-lg font-bold text-white tabular-nums">
                      {liveStats.isLoading ? (
                        <span className="inline-block h-5 w-8 rounded-xl bg-white/20 animate-pulse align-middle" />
                      ) : (
                        row.value ?? "—"
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <Link
                href="/notices"
                className="mt-auto flex items-center gap-1 pt-4 text-xs font-semibold text-[oklch(0.84_0.1_85)] hover:text-white"
              >
                See what's happening <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Six Pillars: HAKI's top-level shape, for people who already know where they're headed ── */}
      <SixPillars />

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

      {/* ── HAKI Intelligence: the organization scoring layer ── */}
      <OrganizationIntelligencePreview />

      {/* ── Opportunities ── */}
      <OpportunitiesRail />

      {/* ── Public Participation (CIPE) & Notice Board Gateway Cards ── */}
      <section className="container py-6 sm:py-14 border-t border-border/60">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <HomeCipePanel />
          <HomeNoticePanel />
        </div>
      </section>

      {/* ── Featured Journeys, with domain filter chips folded into the same
          section header rather than a separate full-width band -- both
          ultimately point at /navigate, so there's no reason for them to be
          two sections apart. ── */}
      <section className="container py-6 sm:py-14 border-t border-border/60">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-primary mb-1.5 sm:mb-2">
              Featured journeys
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">Step-by-step, verified action plans.</h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/preventive" className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-smooth-fast">
              Avoid problems early
            </Link>
            <Button variant="outline" size="sm" className="gap-1.5 font-semibold text-xs shrink-0" onClick={() => navigate("/navigate")}>
              <span>Full library</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1 mb-5">
          {taxonomyQuery.isLoading
            ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="shrink-0 h-6 w-24 rounded-full skeleton" />)
            : taxonomyQuery.isError
            ? (
                <button onClick={() => taxonomyQuery.refetch()} className="shrink-0 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                  <RefreshCw className="h-3 w-3" /> Couldn't load domains — retry
                </button>
              )
            : taxonomyDomains.map((cat: any) => (
                <Link key={cat.slug} href={`/navigate?domain=${cat.journeyDomain}`} className="shrink-0 hover:opacity-80 transition-smooth">
                  <DomainBadge domain={cat.journeyDomain} size="md" />
                </Link>
              ))}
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
      </section>

      {/* ── Trust strip ── */}
      <section className="border-t border-border/60 bg-muted/20 py-3.5 sm:py-5">
        <div className="container flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2 shrink-0">
            <Shield className="h-4 w-4 text-primary" />
            <p className="text-xs font-semibold text-foreground">Every step shows its source —</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {[
              { tier: "official" as const, desc: "Government portals & legislation" },
              { tier: "verified" as const, desc: "Cross-checked by our policy team" },
              { tier: "community" as const, desc: "Contributed by practitioners" },
            ].map(({ tier, desc }) => (
              <div key={tier} className="flex items-center gap-1.5">
                <ProvenanceChip tier={tier} compact />
                <span className="text-xs text-muted-foreground">{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Closing ── */}
      <section className="border-t border-border/60 py-6 sm:py-14">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground mb-1.5">
              Whatever it is, there's a clearer way through it.
            </h2>
            <p className="text-sm text-muted-foreground">Describe your situation, or go straight to where you need to be.</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Button variant="outline" className="gap-1.5 font-semibold" onClick={() => navigate("/navigate")}>
              <Compass className="h-4 w-4" />
              Start a journey
            </Button>
            <Button
              className="gap-1.5 font-semibold"
              onClick={() => {
                const el = document.getElementById("home-situation-input");
                el?.scrollIntoView({ behavior: accessibilitySettings.reducedMotion ? "auto" : "smooth", block: "center" });
                el?.focus({ preventScroll: true });
              }}
            >
              Ask Haki <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
