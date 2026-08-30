import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ChevronLeft, ChevronRight, ExternalLink, AlertTriangle, RefreshCw } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

// A rotating advertiser-board strip -- the digital equivalent of the
// stadium-perimeter LED boards that cycle through sponsors, which is the
// same reference point TopStrip.tsx is built on. Auto-advances, pauses on
// hover/focus, keyboard-navigable (Left/Right).
//
// Real, database-backed (advertisements table / advertisements.listActive)
// -- no hardcoded slot list. Honesty note (real, not just a code comment):
// each seeded row's content is a genuine, verified current event/program
// (checked against the organization's own site/press coverage), not
// invented copy -- but isDemo=true because the ad-*placement* relationship
// itself isn't real: HAKI Navigator has no paid ad-sales deal with any
// external organization here today. The page discloses that distinction
// explicitly (see VideoPreview.tsx's section subtitle) so a real visitor is
// never left assuming a partnership that doesn't exist. Each slot without
// its own videoUrl falls back to the one real clip this app has
// (kenya-preview.mp4), differentiated by name/description/link and an
// HAKI-token accent gradient stored per-row, not by mimicking any
// organization's actual brand colors or logo.

const DEFAULT_VIDEO = "/videos/kenya-preview.mp4";
const DEFAULT_ACCENT = "from-primary/85 via-primary/40 to-transparent";
const ROTATE_MS = 4500;

/** True only for a real, currently-active paid placement -- never shown speculatively. */
function isSponsored(ad: { planTier: string; sponsoredUntil: string | Date | null }): boolean {
  return ad.planTier === "sponsored" && !!ad.sponsoredUntil && new Date(ad.sponsoredUntil).getTime() > Date.now();
}

function BoardSkeleton() {
  return <div className="aspect-[21/9] sm:aspect-[3/1] rounded-2xl skeleton" />;
}

export function AdBoardRotator() {
  const { data: slots, isLoading, isError, refetch } = trpc.advertisements.listActive.useQuery();
  const recordClick = trpc.advertisements.recordClick.useMutation();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Keep the active index in range if the slot list changes size underneath it.
  useEffect(() => {
    if (slots && index >= slots.length) setIndex(0);
  }, [slots, index]);

  useEffect(() => {
    if (paused || !slots || slots.length <= 1) return;
    timerRef.current = setInterval(() => {
      setIndex((i) => (i + 1) % slots.length);
    }, ROTATE_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [paused, slots]);

  if (isLoading) return <BoardSkeleton />;

  if (isError) {
    return (
      <div className="aspect-[21/9] sm:aspect-[3/1] rounded-2xl border border-destructive/20 bg-destructive/5 flex flex-col items-center justify-center gap-2 text-center px-4">
        <AlertTriangle className="w-5 h-5 text-destructive" />
        <p className="text-xs text-muted-foreground">Couldn't load the advertiser board.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <RefreshCw className="w-3 h-3" />
          Try again
        </button>
      </div>
    );
  }

  if (!slots || slots.length === 0) {
    return (
      <div className="aspect-[21/9] sm:aspect-[3/1] rounded-2xl border border-border bg-muted/40 flex items-center justify-center px-4">
        <p className="text-xs text-muted-foreground">No advertiser slots yet.</p>
      </div>
    );
  }

  const go = (delta: number) => {
    setIndex((i) => (i + delta + slots.length) % slots.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
  };

  const active = slots[Math.min(index, slots.length - 1)];
  const handleActivate = () => recordClick.mutate({ id: active.id });

  const content = (
    <div className="relative flex h-full w-full items-end overflow-hidden">
      <video
        src={active.videoUrl || DEFAULT_VIDEO}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className={cn("absolute inset-0 bg-gradient-to-t", active.accentColor || DEFAULT_ACCENT)} />
      {isSponsored(active) && (
        <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
          Sponsored
        </span>
      )}
      <div className="relative z-10 flex w-full items-end justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-base sm:text-lg font-bold text-white leading-tight truncate">{active.name}</p>
          {active.description && (
            <p className="text-xs sm:text-sm text-white/85 leading-snug mt-0.5">{active.description}</p>
          )}
        </div>
        {active.isExternal && (
          <span className="shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white">
            <ExternalLink className="h-4 w-4" />
          </span>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-border bg-black shadow-sm"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={handleKeyDown}
    >
      <div className="aspect-[21/9] sm:aspect-[3/1]">
        {active.isExternal ? (
          <a
            href={active.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleActivate}
            className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
            aria-label={`Open ${active.name}'s official site in a new tab`}
          >
            {content}
          </a>
        ) : (
          <Link
            href={active.href}
            onClick={handleActivate}
            className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
            aria-label={`Go to ${active.name}`}
          >
            {content}
          </Link>
        )}
      </div>

      {slots.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
            aria-label="Previous advertiser"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
            aria-label="Next advertiser"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5" role="tablist" aria-label="Advertiser slots">
            {slots.map((slot, i) => (
              <button
                key={slot.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${slot.name}`}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-5 bg-white" : "w-1.5 bg-white/40 hover:bg-white/60"
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
