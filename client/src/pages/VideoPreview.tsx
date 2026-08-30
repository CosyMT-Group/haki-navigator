import ContextualBackButton from "@/components/ContextualBackButton";

// The click-through destination for TopStrip.tsx's banner -- shows the same
// clip full-size, with real controls and sound available (native <video>
// controls, unmuted by default here since this page IS the user's own
// navigation action, not an autoplay-on-load surprise elsewhere).
export default function VideoPreview() {
  return (
    <div className="container max-w-4xl py-6 sm:py-8">
      <div className="mb-4">
        <ContextualBackButton fallbackHref="/" />
      </div>
      <h1 className="font-display text-xl sm:text-2xl font-bold text-foreground mb-1">
        See Haki Navigator in action
      </h1>
      <p className="text-sm text-muted-foreground mb-6">
        A short look at how Haki turns a situation into verified, step-by-step next steps.
      </p>
      <div className="overflow-hidden rounded-2xl border border-border bg-black shadow-sm">
        <video
          src="/videos/kenya-preview.mp4"
          controls
          autoPlay
          muted
          playsInline
          className="aspect-video w-full"
        >
          Your browser doesn't support embedded video.{" "}
          <a href="/videos/kenya-preview.mp4" className="underline">Download the clip instead.</a>
        </video>
      </div>
    </div>
  );
}
