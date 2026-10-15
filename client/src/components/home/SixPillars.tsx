import { Link } from "wouter";
import { Siren, Compass, Building2, Briefcase, Vote, Megaphone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * HAKI's six primary pillars — the top-level shape of the whole product,
 * not a "services" catch-all. Per the product rule this encodes: each
 * pillar gets its own color identity (carried only by the icon chip, kept
 * off the tile body so six tinted-card backgrounds don't compete with each
 * other) and links straight to its real destination — no intermediate
 * "choose a category" step. They stay cross-linked at the content layer
 * (a notice can point at the org that issued it, an opportunity at the
 * organization offering it, etc.) — this grid is just the front door.
 *
 * Fixed 6-item grid, so the breakpoints are chosen for exactly 6, not a
 * generic N-item wrap: 2 cols (3 rows) on phones, 3 cols (2 rows) from
 * tablet, a single row of 6 from desktop up.
 */
interface Pillar {
  key: string;
  label: string;
  tagline: string;
  // Short-form, 5-6 words -- the "hero" variant's panel art replaces the
  // name with this once the name itself moves onto the image (see below),
  // so this needs to read standalone without the label sitting above it.
  heroTagline: string;
  href: string;
  Icon: LucideIcon;
  chipClass: string;
  // No real per-category photography exists in this app yet (checked --
  // only a Nairobi skyline hero photo and unrelated screenshots live under
  // client/public). Rather than source unlicensed stock photos unilaterally
  // for a public civic platform, each pillar gets a generated gradient +
  // oversized watermark icon as its "image" -- real color identity already
  // established by chipClass, just extended into a fuller tile treatment.
  // Swap `imageGradient` for a real photo's background-image later if the
  // user supplies licensed per-category photography.
  imageGradient: string;
}

// Real feedback, live: order now matches the header nav's own order
// (strictHeaderNavLinks in AppLayout.tsx) -- Emergency / Services /
// Participation / Notices / Organizations / Opportunities -- so the grid
// reads correctly both as one row of 6 on wide screens AND as two rows of
// 3 on narrower ones (row 1: Emergency/Services/Participation, row 2:
// Notices/Organizations/Opportunities), instead of an arbitrary grouping.
const PILLARS: Pillar[] = [
  {
    key: "emergency",
    label: "Emergency",
    tagline: "Get urgent help when you need it",
    heroTagline: "Get urgent help, right now",
    href: "/emergency",
    Icon: Siren,
    chipClass: "bg-destructive text-destructive-foreground",
    imageGradient: "linear-gradient(135deg, oklch(0.62 0.21 25), oklch(0.40 0.19 25))",
  },
  {
    key: "services",
    label: "Services",
    tagline: "Follow the right steps to get things done",
    heroTagline: "Clear steps for getting things done",
    href: "/navigate",
    Icon: Compass,
    chipClass: "bg-[oklch(0.52_0.17_250)] text-white",
    imageGradient: "linear-gradient(135deg, oklch(0.60 0.17 250), oklch(0.38 0.16 250))",
  },
  {
    key: "participation",
    label: "Participation",
    tagline: "Take part in decisions that affect you",
    heroTagline: "Have a say in decisions",
    href: "/cipe",
    Icon: Vote,
    chipClass: "bg-[oklch(0.56_0.19_320)] text-white",
    imageGradient: "linear-gradient(135deg, oklch(0.60 0.19 320), oklch(0.38 0.17 320))",
  },
  {
    key: "notices",
    label: "Notices",
    tagline: "Stay informed about important announcements and changes",
    heroTagline: "Stay informed on what's changing",
    href: "/notices",
    Icon: Megaphone,
    chipClass: "bg-[oklch(0.55_0.11_200)] text-white",
    imageGradient: "linear-gradient(135deg, oklch(0.58 0.11 200), oklch(0.36 0.10 200))",
  },
  {
    key: "organizations",
    label: "Organizations",
    tagline: "Discover organizations, what they do and how to reach them",
    heroTagline: "Find who to contact, and how",
    href: "/directory",
    Icon: Building2,
    chipClass: "bg-primary text-primary-foreground",
    imageGradient: "linear-gradient(135deg, oklch(0.55 0.13 160), oklch(0.34 0.11 160))",
  },
  {
    key: "opportunities",
    label: "Opportunities",
    tagline: "Find jobs, funding, tenders, training and more",
    heroTagline: "Jobs, funding, tenders, and training",
    href: "/opportunities",
    Icon: Briefcase,
    chipClass: "bg-[oklch(0.62_0.15_75)] text-white",
    imageGradient: "linear-gradient(135deg, oklch(0.68 0.16 75), oklch(0.46 0.14 75))",
  },
];

interface SixPillarsProps {
  // "default": the original standalone section (own heading, padding,
  // themed bg-card tiles) used everywhere this already shipped.
  // "hero": embedded directly inside Home's photo hero, no heading/section
  // padding of its own (the hero provides both), and opaque pale-navy
  // tiles instead of bg-card -- the exact same "opaque so it reads against
  // any part of the photo" reasoning the hero's own search pill already
  // uses, not a new translucent-glass style invented just for this.
  variant?: "default" | "hero";
  // Real feedback, live: the hero grid used to switch to one row of 6 at
  // `lg`, which only worked while pillars had the whole container width
  // to themselves. Now that the video is a real right-hand column next to
  // them, that width is gone for good at any viewport -- `compact` locks
  // the grid at 3 columns (2 rows) always, a deliberate layout instead of
  // an accidental wrap.
  compact?: boolean;
}

export function SixPillars({ variant = "default", compact = false }: SixPillarsProps) {
  const isHero = variant === "hero";

  const grid = (
    <div className={cn("grid grid-cols-3", !compact && "lg:grid-cols-6", isHero ? "gap-2 sm:gap-3" : "gap-2.5 sm:gap-3.5")}>
      {PILLARS.map((pillar) =>
        isHero ? (
          // Hero tile: a real image area (generated gradient + an
          // oversized watermark icon standing in for per-category
          // photography, see imageGradient's own comment) carries the
          // pillar's name in its top-right corner -- real feedback,
          // explicit: "the name can sit on top right side of the image."
          // The strip below, which used to hold that same name, now
          // carries a short (5-6 word) description instead so the tile
          // isn't just a bare label twice.
          <Link
            key={pillar.key}
            href={pillar.href}
            className="group flex flex-col overflow-hidden rounded-xl border-2 shadow-lg shadow-black/20 transition-all hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ borderColor: "#002B49" }}
          >
            <span
              className="relative flex h-14 sm:h-16 shrink-0 items-start justify-end overflow-hidden p-1.5"
              style={{ backgroundImage: pillar.imageGradient }}
              aria-hidden="true"
            >
              <pillar.Icon className="absolute -bottom-2 -left-2 h-11 w-11 text-white/25" strokeWidth={1.5} />
              <span className="relative rounded-md bg-black/25 px-1.5 py-0.5 text-[10px] sm:text-xs font-bold text-white leading-tight text-right backdrop-blur-sm">
                {pillar.label}
              </span>
            </span>
            <span className="min-w-0 px-2 py-1.5 sm:px-2.5 sm:py-2" style={{ backgroundColor: "#EAF4FB" }}>
              <span className="block text-[10px] sm:text-[11px] font-medium leading-snug line-clamp-2" style={{ color: "#002B49" }}>
                {pillar.heroTagline}
              </span>
            </span>
          </Link>
        ) : (
          <Link
            key={pillar.key}
            href={pillar.href}
            className="group flex flex-col gap-2 rounded-xl border border-border bg-card p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-4"
          >
            <span
              className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105 ${pillar.chipClass}`}
              aria-hidden="true"
            >
              <pillar.Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs sm:text-sm font-bold leading-tight text-foreground">
                {pillar.label}
              </span>
              <span className="mt-1 block text-[11px] sm:text-xs text-muted-foreground leading-snug line-clamp-2">
                {pillar.tagline}
              </span>
            </span>
          </Link>
        )
      )}
    </div>
  );

  if (isHero) return grid;

  return (
    <section aria-labelledby="pillars-heading" className="container py-5 sm:py-10">
      <p id="pillars-heading" className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground mb-3 sm:mb-4">
        Six ways in — go straight to what you need
      </p>
      {grid}
    </section>
  );
}
