// Organization-branded theme for the Intelligence Center. Every color here
// comes from business_profiles.primaryColor/secondaryColor/accentColor --
// real, per-organization data, not a hardcoded palette. An organization that
// hasn't set its own colors falls back to that column's own DB default
// (a neutral navy/slate/amber set), which still renders correctly on a light
// page -- there is no special-cased "no brand" path, every organization goes
// through the same computation.
export type OicOrgColors = {
  primaryColor?: string | null;
  secondaryColor?: string | null;
  accentColor?: string | null;
};

const FALLBACK = { primary: "#0f172a", secondary: "#1e293b", accent: "#f59e0b" };

function isValidHex(value: string | null | undefined): value is string {
  return !!value && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
}

// Relative luminance (WCAG) -- decides whether white or near-black text sits
// legibly on a given brand color, since organizations' real brand colors
// span the full range from near-white to near-black.
function contrastTextColor(hex: string): "#ffffff" | "#0f172a" {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return luminance > 0.45 ? "#0f172a" : "#ffffff";
}

function hexToHsl(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let hue = 0, sat = 0;
  if (max !== min) {
    const d = max - min;
    sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) hue = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue /= 6;
  }
  return [hue * 360, sat * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = h / 360, ss = s / 100, ll = l / 100;
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r: number, g: number, b: number;
  if (ss === 0) {
    r = g = b = ll;
  } else {
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    r = hue2rgb(p, q, hh + 1 / 3);
    g = hue2rgb(p, q, hh);
    b = hue2rgb(p, q, hh - 1 / 3);
  }
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// `primaryFg` is the organization's brand color, adjusted specifically for
// use AS foreground (text/icon/underline/thin accent borders) against the
// Command Center's own paper surface -- never used as the surface color
// itself (see OIC_SURFACE below). `primary` stays exactly what it is for use
// as a SOLID button background (paired with the WCAG-computed `onPrimary`).
//
// Most organizations' real brand colors (and FALLBACK.primary, #0f172a) are
// already dark enough to read cleanly as ink on paper and pass through
// unchanged. The ceiling only engages for the minority with a pale or
// bright brand color (a light pastel, a saturated yellow) -- capped at 40%
// lightness with saturation floored just enough that a heavily-darkened hue
// doesn't go muddy, so the organization's real hue still reads as
// recognizably theirs, just dark enough to stand on a light page.
function legibleOnLight(hex: string): string {
  const [h, s, l] = hexToHsl(hex);
  const cappedL = Math.min(l, 40);
  const flooredS = l > 40 ? Math.max(s, 35) : s;
  return hslToHex(h, flooredS, cappedL);
}

export function resolveOicTheme(colors: OicOrgColors) {
  const primary = isValidHex(colors.primaryColor) ? colors.primaryColor : FALLBACK.primary;
  const secondary = isValidHex(colors.secondaryColor) ? colors.secondaryColor : FALLBACK.secondary;
  const accent = isValidHex(colors.accentColor) ? colors.accentColor : FALLBACK.accent;
  return {
    primary,
    secondary,
    accent,
    onPrimary: contrastTextColor(primary),
    onAccent: contrastTextColor(accent),
    primaryFg: legibleOnLight(primary),
    isCustomBrand: isValidHex(colors.primaryColor) && colors.primaryColor!.toLowerCase() !== FALLBACK.primary,
  };
}

export type OicTheme = ReturnType<typeof resolveOicTheme>;

// Structural surface tokens for the OIC shell (page background, card
// background, borders, and text) -- deliberately NOT derived from the
// organization's brand color, so a brand color never has to double as a
// readable page background.
//
// Command Center redesign, round two: the prior version of this file was a
// conventional dark SaaS-dashboard palette (near-black surface, slate
// cards). Read in full back-to-back against the brief it was built for --
// "an executive command environment for CEOs and institutional leaders,"
// explicitly not "typical SaaS" -- that reads as exactly the generic pattern
// it was trying to avoid: every analytics dashboard defaults to dark mode
// with colored alert chips, which makes dark-mode-by-default a trope, not a
// differentiator. A closed briefing book -- paper, ink, a single quiet
// accent reserved for the organization's own brand -- reads as considered
// and expensive in a way a dark dashboard increasingly doesn't.
// `surface`/`card` are warm, barely-there off-whites (not stark #fff, which
// reads clinical) with the same faint forest-hue bias (155) the ink tones
// below carry, so the page is recognizably HAKI's paper, not generic paper.
// `cardRaised` and the new `hover` wash both use the same hue for the same
// reason -- an interactive surface should feel cut from the same stock as
// the page, not borrowed from a neutral gray scale.
const OIC_SURFACE = {
  surface: "oklch(0.975 0.006 85)",
  card: "oklch(0.995 0.003 85)",
  cardRaised: "oklch(0.96 0.008 85)",
  border: "oklch(0.895 0.008 85)",
  text: "oklch(0.17 0.014 155)",
  textMuted: "oklch(0.5 0.015 155)",
  hover: "oklch(0.17 0.014 155 / 0.045)",
};

// Semantic status colors -- deliberately NOT derived from the organization's
// brand accent (a brand color can legitimately be red or amber, which must
// never be mistaken for "critical"/"warning"). Fixed across every
// organization, same role as --color-destructive in the app-wide token set,
// extended with the full severity ladder OIC's signal data actually uses.
// Recalibrated as deep, saturated ink tones (not the pale-on-dark tones the
// previous dark palette needed) -- these need to read as confident color on
// a light page, closer to a wax-seal red or ochre than a screen alert.
export const OIC_SEMANTIC = {
  critical: "oklch(0.5 0.19 25)",
  criticalSoft: "oklch(0.5 0.19 25 / 0.1)",
  warning: "oklch(0.48 0.13 70)",
  warningSoft: "oklch(0.48 0.13 70 / 0.1)",
  good: "oklch(0.42 0.1 155)",
  goodSoft: "oklch(0.42 0.1 155 / 0.1)",
};

// CSS custom properties consumed by every OIC screen's Tailwind arbitrary
// values (e.g. bg-[var(--oic-primary)]) -- one computation point, applied on
// the shell's root element so it cascades to every screen automatically.
export function oicThemeStyle(theme: OicTheme): React.CSSProperties {
  return {
    "--oic-primary": theme.primary,
    "--oic-secondary": theme.secondary,
    "--oic-accent": theme.accent,
    "--oic-on-primary": theme.onPrimary,
    "--oic-on-accent": theme.onAccent,
    "--oic-primary-fg": theme.primaryFg,
    "--oic-surface": OIC_SURFACE.surface,
    "--oic-card": OIC_SURFACE.card,
    "--oic-card-raised": OIC_SURFACE.cardRaised,
    "--oic-border": OIC_SURFACE.border,
    "--oic-text": OIC_SURFACE.text,
    "--oic-text-muted": OIC_SURFACE.textMuted,
    "--oic-hover": OIC_SURFACE.hover,
    "--oic-critical": OIC_SEMANTIC.critical,
    "--oic-critical-soft": OIC_SEMANTIC.criticalSoft,
    "--oic-warning": OIC_SEMANTIC.warning,
    "--oic-warning-soft": OIC_SEMANTIC.warningSoft,
    "--oic-good": OIC_SEMANTIC.good,
    "--oic-good-soft": OIC_SEMANTIC.goodSoft,
  } as React.CSSProperties;
}
