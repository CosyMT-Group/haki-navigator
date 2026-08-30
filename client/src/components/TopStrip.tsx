import { useLocation } from "wouter";

// A thin, full-bleed video strip spanning edge-to-edge between the app
// header and the page content -- the same footprint as a stadium-perimeter
// advertising board. Shape/scroll pattern is inspired by X's "Live" rail
// (a small pill card with a badge, headline, and status indicator) without
// copying its layout wholesale: this is one continuous banner, not a
// multi-card carousel, because there's exactly one real clip to show today.
//
// Renders with no horizontal padding/max-width of its own by design -- it
// must be mounted as a direct child of AppLayout's <main> (which has none
// either), not inside a page's own `.container`, or it won't reach the
// screen edges.
//
// The clip is real (client/public/videos/kenya-preview.mp4), autoplays
// muted+looped as a background loop (the only autoplay pattern browsers
// reliably allow), and is honestly labeled "Preview" rather than "Live" --
// it's a pre-recorded walkthrough, not an actual live broadcast, and this
// codebase treats mislabeling real content as a real bug, not a detail.
export function TopStrip() {
  const [, navigate] = useLocation();

  return (
    <button
      type="button"
      onClick={() => navigate("/watch/haki-preview")}
      aria-label="Watch: See Haki Navigator in action, full video"
      className="group relative block w-full h-14 sm:h-16 overflow-hidden bg-black cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
    >
      <video
        src="/videos/kenya-preview.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-75 transition-opacity group-hover:opacity-90"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-black/75" />
      <div className="relative flex h-full items-center justify-center gap-2 px-4">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground/90" />
          Preview
        </span>
        <span className="truncate text-xs font-semibold text-white sm:text-sm">
          See Haki Navigator in action — tap to watch the full clip
        </span>
      </div>
    </button>
  );
}
