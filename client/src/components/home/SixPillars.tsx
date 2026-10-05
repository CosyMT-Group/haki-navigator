import { Link } from "wouter";
import { Siren, Compass, Building2, Briefcase, Vote, Megaphone, type LucideIcon } from "lucide-react";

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
  href: string;
  Icon: LucideIcon;
  chipClass: string;
}

const PILLARS: Pillar[] = [
  {
    key: "emergency",
    label: "Emergency",
    tagline: "Get urgent help when you need it",
    href: "/emergency",
    Icon: Siren,
    chipClass: "bg-destructive text-destructive-foreground",
  },
  {
    key: "services",
    label: "Services",
    tagline: "Follow the right steps to get things done",
    href: "/navigate",
    Icon: Compass,
    chipClass: "bg-[oklch(0.52_0.17_250)] text-white",
  },
  {
    key: "organizations",
    label: "Organizations",
    tagline: "Discover organizations, what they do and how to reach them",
    href: "/directory",
    Icon: Building2,
    chipClass: "bg-primary text-primary-foreground",
  },
  {
    key: "opportunities",
    label: "Opportunities",
    tagline: "Find jobs, funding, tenders, training and more",
    href: "/opportunities",
    Icon: Briefcase,
    chipClass: "bg-[oklch(0.62_0.15_75)] text-white",
  },
  {
    key: "participation",
    label: "Participation",
    tagline: "Take part in decisions that affect you",
    href: "/cipe",
    Icon: Vote,
    chipClass: "bg-[oklch(0.56_0.19_320)] text-white",
  },
  {
    key: "notices",
    label: "Notices",
    tagline: "Stay informed about important announcements and changes",
    href: "/notices",
    Icon: Megaphone,
    chipClass: "bg-[oklch(0.55_0.11_200)] text-white",
  },
];

export function SixPillars() {
  return (
    <section aria-labelledby="pillars-heading" className="container py-5 sm:py-10">
      <p id="pillars-heading" className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground mb-3 sm:mb-4">
        Six ways in — go straight to what you need
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
        {PILLARS.map((pillar) => (
          <Link
            key={pillar.key}
            href={pillar.href}
            className="group flex flex-col gap-2.5 sm:gap-3 rounded-2xl border border-border bg-card p-3.5 sm:p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ transitionDuration: "150ms" }}
          >
            <span
              className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${pillar.chipClass}`}
              aria-hidden="true"
            >
              <pillar.Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm sm:text-[15px] font-bold text-foreground leading-tight">
                {pillar.label}
              </span>
              <span className="mt-1 block text-[11px] sm:text-xs text-muted-foreground leading-snug line-clamp-2">
                {pillar.tagline}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
