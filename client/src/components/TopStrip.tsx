import { useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { HlsVideo } from "@/components/HlsVideo";
import { Building2, ShieldCheck } from "lucide-react";

// Home's video-ad card. Real feedback, in order:
//  1. One hardcoded clip on an endless `loop` -> a real rotating playlist of
//     every organization's own published video ad (businesses.
//     listHomeVideoAds), advancing on the video's own `onEnded` event.
//  2. A full-width horizontal strip above the hero, taller each pass, with
//     side columns filling letterbox space around an object-contain clip.
//  3. This pass: explicit redesign -- "push the video to the right section
//     in a square kind and below we have information and clickable to view
//     profile." No longer a standalone strip above the hero; now a compact
//     square-video card that sits inside the hero's top row, beside the
//     heading/search (see Home.tsx). A square card is a fundamentally
//     different shape than the old wide letterbox strip, so object-cover
//     (not the old object-contain) is the right call here -- cropping a
//     square thumbnail to fill its frame is the normal, expected pattern
//     for a compact video tile (same as any video platform's own square
//     preview art), not the "never crop real footage" concern that applied
//     to the old wide strip. Nothing fabricated: every field below is a
//     real column this query already returns.
export function TopStrip() {
  const [, navigate] = useLocation();
  const [index, setIndex] = useState(0);

  const adsQuery = trpc.businesses.listHomeVideoAds.useQuery({ limit: 10 });

  const playlist = [
    {
      key: "haki-preview",
      src: "/videos/kenya-preview.mp4",
      actionUrl: "/watch/haki-preview",
      title: "See Haki Navigator in action",
      businessName: "Haki Navigator",
      businessCategory: "Platform introduction",
      businessLogoUrl: "/haki_logo-Zerobg.png",
      isVerified: false,
      isPlatform: true,
    },
    ...(adsQuery.data ?? []).map((ad) => ({
      key: `ad-${ad.id}`,
      src: ad.mediaUrl,
      actionUrl: ad.actionUrl,
      title: ad.title,
      businessName: ad.businessName,
      businessCategory: ad.businessCategory,
      businessLogoUrl: ad.businessLogoUrl,
      isVerified: ad.isVerified,
      isPlatform: false,
    })),
  ];

  const current = playlist[index % playlist.length];
  const advance = () => setIndex((i) => (i + 1) % playlist.length);

  return (
    <div className="w-full max-w-full overflow-hidden rounded-2xl border-2 shadow-xl shadow-black/20" style={{ borderColor: "#002B49", backgroundColor: "#EAF4FB" }}>
      {/* The square video itself -- the only clickable element in the
          card (not the whole card), since a real interactive "View
          profile" link sits below it. */}
      <button
        type="button"
        onClick={() => navigate(current.actionUrl)}
        aria-label={`Watch: ${current.businessName} — ${current.title}, full video`}
        className="group relative block aspect-square w-full cursor-pointer bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
      >
        <HlsVideo
          key={current.key}
          src={current.src}
          autoPlay
          muted
          playsInline
          preload="metadata"
          onEnded={advance}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover transition-opacity group-hover:opacity-90"
        />
        {playlist.length > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-gradient-to-t from-black/60 to-transparent px-3 pb-1.5 pt-6">
            {playlist.map((item, i) => (
              <span key={item.key} className={i === index % playlist.length ? "h-1.5 w-3 rounded-full bg-white" : "h-1.5 w-1.5 rounded-full bg-white/40"} />
            ))}
          </div>
        )}
        {!current.isPlatform && current.isVerified && (
          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-1.5 py-0.5 text-[9px] font-semibold text-white">
            <ShieldCheck className="h-2.5 w-2.5" />
            Verified
          </span>
        )}
      </button>

      {/* Below the video: whose content this is, and the one action the
          card exists to offer. Real logo, real name, real category --
          whatever this query already returns, never fabricated. */}
      <div className="flex items-center gap-2 px-2.5 pt-2">
        <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-md" style={{ backgroundColor: "#002B49" }}>
          {current.businessLogoUrl ? (
            <img src={current.businessLogoUrl} alt="" className="h-full w-full object-contain p-0.5" />
          ) : (
            <Building2 className="h-3.5 w-3.5 text-white/80" />
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold" style={{ color: "#002B49" }}>{current.businessName}</p>
          {current.businessCategory && <p className="truncate text-[10px] text-[#002B49]/60">{current.businessCategory}</p>}
        </div>
      </div>

      <div className="px-2.5 pb-2.5 pt-1.5">
        {current.isPlatform ? (
          <button
            type="button"
            onClick={() => navigate(current.actionUrl)}
            className="block w-full cursor-pointer rounded-full border py-1.5 text-center text-[11px] font-semibold transition-colors hover:bg-black/5"
            style={{ borderColor: "#002B49", color: "#002B49" }}
          >
            Watch the full clip
          </button>
        ) : (
          <Link
            href={current.actionUrl}
            className="block w-full rounded-full py-1.5 text-center text-[11px] font-semibold text-white transition-colors"
            style={{ backgroundColor: "#002B49" }}
          >
            View profile →
          </Link>
        )}
      </div>
    </div>
  );
}
