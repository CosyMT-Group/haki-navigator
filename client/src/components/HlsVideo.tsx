import { useEffect, useRef } from "react";
import Hls from "hls.js";

interface HlsVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
}

// Real organization media (e.g. LIFCOT's gallery clips) is served as HLS
// (.m3u8) -- a bare <video src> only plays that in Safari. This attaches
// hls.js in every other browser and falls through to a plain src for
// non-HLS URLs, so it's a drop-in replacement for <video>.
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
    if (Hls.isSupported()) {
      // Real organization clips can be shot in high-res portrait (e.g.
      // 1080x1920) -- most of that resolution is wasted when the element
      // on screen renders much smaller (the header strip is ~64px tall).
      // capLevelToPlayerSize picks the rendition that actually matches the
      // displayed size instead of always grabbing the top bitrate, so
      // loading stays light regardless of how big the source file is.
      const hls = new Hls({
        capLevelToPlayerSize: true,
        maxBufferLength: 15,
        maxMaxBufferLength: 30,
      });
      hls.loadSource(src);
      hls.attachMedia(video);
      return () => hls.destroy();
    }
    video.src = src;
  }, [src]);

  return <video ref={videoRef} {...rest} />;
}
