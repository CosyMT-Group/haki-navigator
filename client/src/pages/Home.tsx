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
      {/* ── Hero: a clean search over Nairobi, not a marketing banner.
          Deliberately its own fixed-contrast "band" independent of the
          site's light/dark theme (white text, a real Nairobi skyline photo)
          — a photo can't promise the contrast a flat background token can,
          so this section opts out of --color-foreground/--color-background
          for its own text/background only; every section below it returns
          to the normal themed page.
          Real feedback, live: heading + search used to dominate the whole
          band with nothing else on it, then the six pillars sat in their
          own plain white section below with a hard cut -- borrowed the
          organization-profile page's cohesiveness instead (one continuous
          surface, not header-then-separate-content). Heading and search
          shrunk to make room; the six pillars now sit directly on the same
          photo, in the same opaque-pale-navy tile treatment the search
          pill already established for "must read against any part of the
          photo."
          This pass: explicit "redo the entire top part" feedback, twice
          over. First the video strip moved from its own full-width band
          above this section to sitting beside the heading/search -- but
          that only matched the SHORT top row, so the six pillars (still
          full container width below both) had nowhere narrower to go and
          kept rendering one long row of 6 regardless of the video.
          Explicit follow-up: the video needs to be a real right-hand
          column spanning the WHOLE hero's height, with the pillars moved
          inside the left column below the search -- at that narrower
          width six tiles genuinely don't fit in one row anymore, so the
          grid is deliberately 3-across/2-rows now (SixPillars' own
          `compact` prop), not an accident of cramped space. `lg:items-stretch`
          (the flex default -- simply not overriding it) is what makes the
          video column's height match the left column's real content
          height with no measurement needed; TopStrip fills that with
          `h-full` and lets its own info panel grow to absorb the
          difference instead of leaving dead space under a fixed-aspect
          video. ── */}
      <section className="relative overflow-hidden min-h-[460px] sm:min-h-[520px] lg:min-h-[560px] flex items-center pt-6 pb-6 sm:pt-8 sm:pb-8">
        <img
          src="/images/nairobi-skyline.png"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-[65%_55%]"
        />

        {/* Real bug found live: this used the page body's `.container`
            (max-width: 1200px, index.css), but the header above it now
            uses its own wider row (max-w-1440px -- see AppLayout.tsx's own
            comment on why). The header's right edge sat ~71px further
            right than the hero's, so the video card -- right-aligned
            within the narrower hero container -- read as floating short
            of the actual right edge of the page instead of flush against
            it ("hanging in between"). Matches the header's width here so
            the two sections, which are explicitly one visual composition,
            share the same right edge. */}
        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-5 sm:gap-6 lg:gap-8">
            <div className="max-w-2xl flex-1 min-w-0 flex flex-col justify-center">
              {/* Dark navy (the logo's own navy, #002B49), one line at every
                  width -- fluid clamp() sizing shrinks it to fit rather than
                  wrapping, instead of a fixed size that would wrap on
                  narrow screens. A light halo-shadow, not a dark one: dark
                  text needs a light glow to stay readable against whatever
                  part of the photo it crosses, the inverse of what the old
                  white headline needed. */}
              <h1
                className="font-display font-bold tracking-tight leading-[1.1] whitespace-nowrap mb-3 sm:mb-4"
                style={{
                  color: "#002B49",
                  fontSize: "clamp(0.9rem, 3.2vw, 2rem)",
                  textShadow: "0 1px 2px rgba(255,255,255,0.9), 0 2px 10px rgba(255,255,255,0.65), 0 1px 1px rgba(255,255,255,0.95)",
                }}
              >
                Navigate life's situations with clarity.
              </h1>

              {/* Clean search — one pill, not a boxed console: an icon, an
                  input, the mic, and a send action. Logo colors (navy
                  border/text, light-blue fill) -- opaque, so it reads
                  clearly against any part of the photo behind it, not
                  translucent-on-photo like the rest of this page's chrome.
                  Real feedback, live: grown back up (h-8 -> h-11 buttons,
                  wider pill) -- restores its presence as the page's
                  primary action, not a footnote next to the heading. */}
              <label htmlFor="home-situation-input" className="sr-only">
                Search, ask or find information
              </label>
              <div className="relative flex items-center gap-1.5 rounded-full border-2 pl-5 pr-1.5 py-1.5 shadow-xl shadow-black/30" style={{ borderColor: "#002B49", backgroundColor: "#EAF4FB" }}>
                <Search className="h-5 w-5 shrink-0" style={{ color: "#002B49" }} aria-hidden="true" />
                <input
                  id="home-situation-input"
                  type="text"
                  value={situationInput}
                  onChange={(e) => setSituationInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAskHaki()}
                  placeholder="Search, ask or find information"
                  className="flex-1 min-w-0 bg-transparent text-sm sm:text-base outline-none px-2.5 py-2"
                  style={{ color: "#002B49" }}
                />
                <JourneyIntentSearch query={situationInput} onSelect={() => setSituationInput("")} />
                <button
                  type="button"
                  onClick={toggleVoice}
                  title={isListening ? "Listening..." : "Voice input"}
                  className={cn(
                    "shrink-0 rounded-full border transition-all flex items-center justify-center h-11 w-11 cursor-pointer",
                    isListening
                      ? "bg-destructive/15 text-destructive border-destructive/40 animate-pulse"
                      : "hover:bg-[#002B49]/10 border-transparent"
                  )}
                  style={isListening ? undefined : { color: "#002B49" }}
                  aria-label="Voice input"
                >
                  <Mic className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleAskHaki()}
                  title="Send"
                  className="shrink-0 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-smooth-fast flex items-center justify-center h-11 w-11 cursor-pointer"
                  aria-label="Send"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>

              {/* Six pillars -- moved inside the left column, directly
                  below the search, now that the video is a full-height
                  right column rather than a short top-row element.
                  Deliberately 3-across/2-rows (SixPillars' `compact`
                  prop) at this narrower column width -- not the one-row-
                  of-6 layout, which only ever fit when pillars had the
                  whole container width to themselves. */}
              <div className="mt-5 sm:mt-6">
                <p
                  className="font-mono text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.2em] mb-2"
                  style={{ color: "#002B49", textShadow: "0 1px 2px rgba(255,255,255,0.9), 0 1px 6px rgba(255,255,255,0.6)" }}
                >
                  Six ways in — go straight to what you need
                </p>
                <SixPillars variant="hero" compact />
              </div>
            </div>

            {/* The video-ad card -- now a true right-hand column spanning
                the full hero height (lg:items-stretch, the flex default),
                not just the short heading/search row. */}
            <div className="w-full sm:w-72 lg:w-64 xl:w-72 shrink-0 mx-auto sm:mx-0">
              <TopStrip />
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
