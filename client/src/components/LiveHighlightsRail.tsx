import { useRef } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { InteractiveRow } from "@/components/InteractiveRow";

// A horizontally-scrolling "Live" rail -- the pattern X uses for its Live
// Spaces carousel -- built as a real, reusable component rather than a
// one-off. Only one card exists today (an honest HAKI platform preview, per
// the user's own "for now put HAKI as an example" scope) but the shape is
// ready for genuinely live items later (an open consultation closing soon, a
// new poll, a breaking notice) without a rebuild -- see `LiveHighlight` below.
export interface LiveHighlight {
  id: string;
  title: string;
  description: string;
  badge?: string;
  onActivate: () => void;
}

// No real video asset exists anywhere in this repo yet -- rather than wire
// up a <video>/thumbnail that would silently fail to play (or fake a working
// player), this card is honest about being a preview: a play affordance that
// tells you a real walkthrough is coming, not one that pretends to show it.
const DEFAULT_HIGHLIGHTS: LiveHighlight[] = [
  {
    id: "haki-preview",
    title: "See Haki Navigator in 60 seconds",
    description: "A short walkthrough of how Haki turns a situation into verified next steps.",
    badge: "Preview",
    onActivate: () => toast.info("A short walkthrough is in production — for now, try Navigate to see it live yourself."),
  },
];

function HighlightCard({ item }: { item: LiveHighlight }) {
  return (
    <InteractiveRow
      onActivate={item.onActivate}
      className="group relative flex-shrink-0 w-64 sm:w-72 snap-start cursor-pointer overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <div className="relative aspect-video w-full bg-gradient-to-br from-primary/15 via-primary/5 to-accent/10 flex items-center justify-center">
        {item.badge && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-background/90 backdrop-blur px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-foreground border border-border/60">
            <span className="h-1.5 w-1.5 rounded-full bg-destructive animate-pulse" />
            {item.badge}
          </span>
        )}
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-background/90 border border-border shadow-sm text-primary transition-transform group-hover:scale-110">
          <Play className="h-4.5 w-4.5 ml-0.5" fill="currentColor" />
        </span>
      </div>
      <div className="p-3.5">
        <p className="text-sm font-semibold text-foreground leading-snug">{item.title}</p>
        <p className="mt-1 text-xs text-muted-foreground leading-relaxed line-clamp-2">{item.description}</p>
      </div>
    </InteractiveRow>
  );
}

export function LiveHighlightsRail({ items = DEFAULT_HIGHLIGHTS, className }: { items?: LiveHighlight[]; className?: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * (el.clientWidth * 0.8), behavior: "smooth" });
  };

  if (items.length === 0) return null;

  return (
    <section className={cn("container py-4", className)} aria-label="Live highlights">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-destructive animate-pulse" aria-hidden="true" />
          <h2 className="font-display text-sm sm:text-base font-bold text-foreground uppercase tracking-wide">Live</h2>
        </div>
        {/* Arrow controls are a desktop/pointer convenience -- the rail is
            natively swipeable on touch via scroll-snap, no JS needed there. */}
        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border/60 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Scroll live highlights left"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border/60 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            aria-label="Scroll live highlights right"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {items.map((item) => (
          <HighlightCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
