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
// reliably allow). Plain video, no badge/text overlay -- per explicit
// instruction, this is the banner itself, nothing layered on top of it.
export function TopStrip() {
  const [, navigate] = useLocation();

  return (
    <button
      type="button"
      onClick={() => navigate("/watch/haki-preview")}
      aria-label="Watch: See Haki Navigator in action, full video"
      // box-border + max-w-full are belt-and-suspenders against this ever
      // exceeding the viewport width, on top of the parent chain (AppLayout's
      // <main>) already carrying no side padding of its own -- a fixed h-14/
      // h-16 strip with an absolutely-positioned, object-cover video inside
      // an overflow-hidden box cannot overflow horizontally regardless of
      // screen width or the video's own intrinsic dimensions.
      className="group relative block w-full max-w-full box-border h-14 sm:h-16 overflow-hidden bg-black cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
    >
      <video
        src="/videos/kenya-preview.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full max-w-full object-cover transition-opacity group-hover:opacity-90"
      />
    </button>
  );
}
