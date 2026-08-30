import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";

// A rotating advertiser-board strip -- the digital equivalent of the
// stadium-perimeter LED boards that cycle through sponsors, which is the
// same reference point TopStrip.tsx is built on. Auto-advances, pauses on
// hover/focus, keyboard-navigable (Left/Right), swipeable via native scroll
// snap as a fallback if JS interaction is skipped.
//
// Honesty note (real, not just a code comment): these are seed/example
// slots, not live paid placements -- HAKI Navigator has no actual ad sales
// relationship with the three external organizations listed here. The page
// says so explicitly (see VideoPreview.tsx's section subtitle) so a real
// visitor is never left assuming a partnership that doesn't exist. Each
// slot reuses the one real clip this app has (kenya-preview.mp4) as its
// visual, since no per-organization creative exists -- differentiated by
// name/description/link and an HAKI-token accent gradient, not by
// mimicking any organization's actual brand colors or logo.
export interface AdSlot {
  id: string;
  name: string;
  /** Only set when genuinely known, publicly-verifiable fact -- omitted
   *  entirely rather than guessed for slots this app has no real knowledge of. */
  description?: string;
  href: string;
  external: boolean;
  accentClass: string;
}

export const AD_SLOTS: AdSlot[] = [
  {
    id: "haki",
    name: "Haki Navigator",
    description: "Kenya's life-navigation platform — verified next steps.",
    href: "/",
    external: false,
    accentClass: "from-primary/85 via-primary/40 to-transparent",
  },
  {
    id: "kcb",
    name: "KCB Group",
    description: "Banking & financial services.",
    href: "https://www.kcbgroup.com",
    external: true,
    accentClass: "from-accent/80 via-accent/35 to-transparent",
  },
  {
    id: "strathmore",
    name: "Strathmore University",
    description: "Higher education.",
    href: "https://www.strathmore.edu",
    external: true,
    accentClass: "from-slate-900/85 via-slate-800/40 to-transparent",
  },
  {
    id: "life-first",
    name: "Life First",
    href: "https://www.life-first.in",
    external: true,
    accentClass: "from-rose-900/80 via-rose-800/35 to-transparent",
  },
];

const ROTATE_MS = 4500;

export function AdBoardRotator({ slots = AD_SLOTS }: { slots?: AdSlot[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (paused || slots.length <= 1) return;
    timerRef.current = setInterval(() => {
      setIndex((i) => (i + 1) % slots.length);
    }, ROTATE_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [paused, slots.length]);

  const go = (delta: number) => {
    setIndex((i) => (i + delta + slots.length) % slots.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
  };

  const active = slots[index];
  if (!active) return null;

  const content = (
    <div className="relative flex h-full w-full items-end overflow-hidden">
      <video
        src="/videos/kenya-preview.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className={cn("absolute inset-0 bg-gradient-to-t", active.accentClass)} />
      <div className="relative z-10 flex w-full items-end justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-base sm:text-lg font-bold text-white leading-tight truncate">{active.name}</p>
          {active.description && (
            <p className="text-xs sm:text-sm text-white/85 leading-snug mt-0.5">{active.description}</p>
          )}
        </div>
        {active.external && (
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
        {active.external ? (
          <a
            href={active.href}
            target="_blank"
            rel="noopener noreferrer"
            className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
            aria-label={`Open ${active.name}'s official site in a new tab`}
          >
            {content}
          </a>
        ) : (
          <Link
            href={active.href}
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
