import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { Button } from "@/components/ui/button";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import {
  ArrowRight,
  Shield,
  Compass,
  PlayCircle,
  AlertCircle,
  Mic,
  Search,
} from "lucide-react";
import { HomeNoticePanel } from "@/components/HomeNoticePanel";
import { HomeCipePanel } from "@/components/HomeCipePanel";
import { JourneyIntentSearch } from "@/components/JourneyIntentSearch";
import { SixPillars } from "@/components/home/SixPillars";
import { TopStrip } from "@/components/TopStrip";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function Home() {
  const { isAuthenticated } = useAuth();
  const { activeJourney, setActiveJourney, accessibilitySettings } = useUserPlatform();
  const [, navigate] = useLocation();
  const [situationInput, setSituationInput] = useState("");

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

      {/* ── Hero: a clean search over Nairobi, not a marketing banner.
          Deliberately its own fixed-contrast "band" independent of the
          site's light/dark theme (white text, a real Nairobi skyline photo)
          — a photo can't promise the contrast a flat background token can,
          so this section opts out of --color-foreground/--color-background
          for its own text/background only; every section below it returns
          to the normal themed page. ── */}
      <section className="relative overflow-hidden min-h-[420px] sm:min-h-[460px] lg:min-h-[500px] flex items-center pt-8 pb-10 sm:pt-14 sm:pb-16">
        <img
          src="/images/nairobi-skyline.png"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[65%_55%]"
        />
        {/* The strip above is a separate video with its own warm color --
            there's a hard cut no matter what sits below it. This is a
            seam-softener, not a wash: ~20px tall, gone by the time it
            reaches the headline, so it doesn't touch "100% clear" anywhere
            that matters. Nothing else sits on the photo: no scrim, no
            wash, no blur -- legibility for the text below comes entirely
            from its own drop-shadow. */}
        <div className="absolute inset-x-0 top-0 h-5 sm:h-6 bg-gradient-to-b from-[oklch(0.72_0.12_55)]/60 to-transparent pointer-events-none" />

        <div className="container relative">
          <div className="max-w-xl">
            <p
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-[oklch(0.88_0.1_85)] mb-2.5 sm:mb-4"
              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.95), 0 2px 6px rgba(0,0,0,0.85), 0 6px 20px rgba(0,0,0,0.6)" }}
            >
              Human Navigation Infrastructure
            </p>

            <h1
              className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-2.5 sm:mb-4 tracking-tight leading-[1.08]"
              style={{ textShadow: "0 1px 3px rgba(0,0,0,0.95), 0 3px 10px rgba(0,0,0,0.85), 0 10px 32px rgba(0,0,0,0.65)" }}
            >
              Navigate life's{" "}
              <span
                className="text-[oklch(0.80_0.14_80)]"
                style={{ textShadow: "0 1px 3px rgba(0,0,0,0.95), 0 3px 10px rgba(0,0,0,0.85), 0 10px 32px rgba(0,0,0,0.65)" }}
              >
                situations with clarity.
              </span>
            </h1>

            <p
              className="text-sm sm:text-base text-white leading-relaxed mb-5 sm:mb-8 max-w-lg"
              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.95), 0 2px 6px rgba(0,0,0,0.85), 0 6px 18px rgba(0,0,0,0.6)" }}
            >
              Complex institutional journeys, turned into clear, verified, step-by-step action plans —
              for the people navigating them, not the systems that created them.
            </p>

            {/* Clean search — one pill, not a boxed console: an icon, an
                input, the mic, and a send action. Dark translucent (not
                blurred) so the skyline still reads through it. */}
            <div
              className="text-sm font-semibold text-white mb-1"
              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.9), 0 3px 10px rgba(0,0,0,0.6)" }}
            >
              What do you need?
            </div>
            <label htmlFor="home-situation-input" className="sr-only">
              Search, ask or find information
            </label>
            <div className="relative flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 shadow-xl shadow-black/30 pl-4 pr-1.5 py-1.5">
              <Search className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
              <input
                id="home-situation-input"
                type="text"
                value={situationInput}
                onChange={(e) => setSituationInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAskHaki()}
                placeholder="Search, ask or find information"
                className="flex-1 min-w-0 bg-transparent text-white placeholder:text-white/50 text-sm outline-none px-2.5 py-2"
              />
              <JourneyIntentSearch query={situationInput} onSelect={() => setSituationInput("")} />
              <button
                type="button"
                onClick={toggleVoice}
                title={isListening ? "Listening..." : "Voice input"}
                className={cn(
                  "shrink-0 rounded-full border transition-all flex items-center justify-center h-10 w-10 cursor-pointer",
                  isListening
                    ? "bg-destructive/20 text-red-200 border-destructive/40 animate-pulse"
                    : "bg-white/10 hover:bg-white/20 text-white/80 border-white/15"
                )}
                aria-label="Voice input"
              >
                <Mic className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleAskHaki()}
                title="Send"
                className="shrink-0 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-smooth-fast flex items-center justify-center h-10 w-10 cursor-pointer"
                aria-label="Send"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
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

      {/* ── Public Participation (CIPE) & Notice Board Gateway Cards --
          held here per explicit instruction while the other repeat-of-the-
          six-pillars sections (HAKI Intelligence, Opportunities rail,
          Featured Journeys) were removed from this page -- their
          components, queries, and backend routers are untouched, only the
          render call here was removed, since other surfaces may still
          depend on the same data. ── */}
      <section className="container py-6 sm:py-14 border-t border-border/60">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <HomeCipePanel />
          <HomeNoticePanel />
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
