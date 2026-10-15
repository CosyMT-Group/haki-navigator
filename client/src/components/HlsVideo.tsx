import { useEffect, useRef } from "react";

interface HlsVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
}

// Real organization media (e.g. LIFCOT's gallery clips) is served as HLS
// (.m3u8) -- a bare <video src> only plays that in Safari. This attaches
// hls.js in every other browser and falls through to a plain src for
// non-HLS URLs, so it's a drop-in replacement for <video>.
//
// hls.js is dynamically imported, not a static top-level import -- real
// regression caught live: TopStrip.tsx (Home's video-ad strip) is part of
// the EAGER bundle (Home.tsx ships un-lazy, see App.tsx's own comments on
// why), so a static `import Hls from "hls.js"` here put the whole library
// on every single page load's critical path the moment TopStrip started
// using this component, nearly doubling the main bundle (733KB -> 1.3MB)
// -- directly undoing the code-splitting work already documented in
// App.tsx. Most real sources (including the one local non-HLS clip
// TopStrip always plays first) never need hls.js at all; loading it only
// when an actual .m3u8 URL shows up on a browser that can't play it
// natively keeps it off the critical path for everyone else.
export function HlsVideo({ src, ...rest }: HlsVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    const isHls = /\.m3u8(\?|$)/i.test(src);
    if (!isHls || video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      return;
    }

    let cancelled = false;
    let hls: import("hls.js").default | undefined;

    import("hls.js").then(({ default: Hls }) => {
      if (cancelled) return;
      if (!Hls.isSupported()) {
        video.src = src;
        return;
      }
      // Real organization clips can be shot in high-res portrait (e.g.
      // 1080x1920) -- most of that resolution is wasted when the element
      // on screen renders much smaller (the header strip is ~64px tall).
      // capLevelToPlayerSize picks the rendition that actually matches the
      // displayed size instead of always grabbing the top bitrate, so
      // loading stays light regardless of how big the source file is.
      hls = new Hls({
        capLevelToPlayerSize: true,
        maxBufferLength: 15,
        maxMaxBufferLength: 30,
      });
      hls.loadSource(src);
      hls.attachMedia(video);
    });

    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [src]);

  return <video ref={videoRef} {...rest} />;
}
