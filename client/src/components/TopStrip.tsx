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
//  3. A compact square-video card beside the heading/search, instead of a
//     standalone strip above the hero. object-cover (not the old
//     object-contain) is the right call for a square tile -- cropping a
//     square thumbnail to fill its frame is the normal, expected pattern
//     for compact video art, not the "never crop real footage" concern
//     that applied to the old wide letterbox strip.
//  4. The video became a full-height right-hand column next to a now-
//     taller left column (heading + search + the pillar grid, see
//     Home.tsx) -- a fixed-aspect square video no longer fills that height
//     on its own. Card is `h-full flex flex-col`; the video stays a real
//     square (sized off its own width, not stretched/distorted to fill
//     leftover height), and the info panel below it grows (`flex-1`,
//     centered) to absorb whatever vertical space the square doesn't use,
//     so the card's bottom edge still lines up with the pillar grid's
//     bottom edge instead of leaving a dead gap.
//  5. This pass: two real bugs. First, "View profile" used the org's own
//     `businessMedia.actionUrl` when set -- one real ad (LIFCOT) had that
//     pointed at an external site, which wouter's client-side router can't
//     navigate to (silent SecurityError, fixed server-side in
//     businesses.ts's listHomeVideoAds). Second, the first (platform-intro)
//     slot was a one-off "Watch the full clip" -> /watch/haki-preview, the
//     only card that didn't go to a real organization profile. Haki
//     Navigator Technologies Ltd is itself a real, verified, claimed
//     listing in this same directory (id 3341) -- connected the slot to
//     that real profile instead, so all six cards behave identically; no
//     more bespoke platform-only flow. Nothing fabricated: every field
//     below (including this first slot's) is a real row this query/the
//     directory already has.
export function TopStrip() {
  const [, navigate] = useLocation();
  const [index, setIndex] = useState(0);

  const adsQuery = trpc.businesses.listHomeVideoAds.useQuery({ limit: 10 });

  const playlist = [
    {
      key: "haki-preview",
      src: "/videos/kenya-preview.mp4",
      actionUrl: "/directory/haki-navigator-technologies-ltd-muuzza1u",
      title: "See Haki Navigator in action",
      businessName: "Haki Navigator Technologies Ltd",
      businessCategory: "Civic Technology (GovTech)",
      businessLogoUrl: "/haki_logo-Zerobg.png",
      isVerified: true,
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
    })),
  ];

  const current = playlist[index % playlist.length];
  const advance = () => setIndex((i) => (i + 1) % playlist.length);

  return (
    <div className="flex h-full w-full max-w-full flex-col overflow-hidden rounded-2xl border-2 shadow-xl shadow-black/20" style={{ borderColor: "#002B49", backgroundColor: "#EAF4FB" }}>
      {/* The square video itself -- the only clickable element in the
          card (not the whole card), since a real interactive "View
          profile" link sits below it. shrink-0: its own aspect-square
          height is sized off the card's width, never compressed or
          stretched by the flex column around it. */}
      <button
        type="button"
        onClick={() => navigate(current.actionUrl)}
        aria-label={`Watch: ${current.businessName} — ${current.title}, full video`}
        className="group relative block aspect-square w-full shrink-0 cursor-pointer bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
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
        {current.isVerified && (
          <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-1.5 py-0.5 text-[9px] font-semibold text-white">
            <ShieldCheck className="h-2.5 w-2.5" />
            Verified
          </span>
        )}
      </button>

      {/* Below the video: whose content this is, and the one action the
          card exists to offer. Real logo, real name, real category --
          whatever this query already returns, never fabricated. flex-1 +
          centered: this panel is what grows to fill whatever height the
          square video doesn't use, instead of a fixed-height block that
          would leave dead space under it on a tall column. */}
      <div className="flex flex-1 flex-col justify-center gap-2.5 px-3 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-md" style={{ backgroundColor: "#002B49" }}>
            {current.businessLogoUrl ? (
              <img src={current.businessLogoUrl} alt="" className="h-full w-full object-contain p-0.5" />
            ) : (
              <Building2 className="h-4 w-4 text-white/80" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold" style={{ color: "#002B49" }}>{current.businessName}</p>
            {current.businessCategory && <p className="truncate text-[10px] text-[#002B49]/60">{current.businessCategory}</p>}
          </div>
        </div>

        <Link
          href={current.actionUrl}
          className="block w-full rounded-full py-1.5 text-center text-[11px] font-semibold text-white transition-colors"
          style={{ backgroundColor: "#002B49" }}
        >
          View profile →
        </Link>
      </div>
    </div>
  );
}
