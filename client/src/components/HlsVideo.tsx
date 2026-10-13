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
      const hls = new Hls();
      hls.loadSource(src);
      hls.attachMedia(video);
      return () => hls.destroy();
    }
    video.src = src;
  }, [src]);

  return <video ref={videoRef} {...rest} />;
}
