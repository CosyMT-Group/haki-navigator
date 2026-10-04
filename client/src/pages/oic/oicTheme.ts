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

// A real, previously-undiagnosed OIC bug, caught live while verifying the
// Command Center redesign: every screen uses `var(--oic-primary)` directly
// as TEXT/icon color in several places (section headings, the highlighted
// insight card, the "Ask HAKI"-style accents) -- correct when an
// organization has a bright custom brand color, but FALLBACK.primary
// (#0f172a, a near-black navy, used by every organization that hasn't set
// its own primaryColor -- the common case per live data) renders as
// near-invisible near-black-on-near-black text against the OIC's own dark
// surface. This isn't a hypothetical: confirmed live on East African
// Breweries' real Command Center ("Operating Picture" heading unreadable).
//
// The fix is a second token, not a change to `primary` itself -- `primary`
// still needs to stay exactly what it is for use as a SOLID button
// background (paired with the WCAG-computed `onPrimary`), which works fine
// even when primary is near-black. `primaryFg` is specifically for primary
// used AS foreground text/icon/border against the fixed dark OIC surface:
// same hue, same recognizable brand identity, with lightness and
// saturation floored only as far as legibility requires.
function legibleOnDark(hex: string): string {
  const [h, s, l] = hexToHsl(hex);
  const flooredL = Math.max(l, 62);
  const flooredS = l < 62 ? Math.max(s, 35) : s;
  return hslToHex(h, flooredS, flooredL);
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
    primaryFg: legibleOnDark(primary),
    isCustomBrand: isValidHex(colors.primaryColor) && colors.primaryColor!.toLowerCase() !== FALLBACK.primary,
  };
}

export type OicTheme = ReturnType<typeof resolveOicTheme>;

// Structural dark-surface tokens for the OIC shell (page background, card
// background, borders, and text) -- deliberately NOT derived from the
// organization's brand color. The mockup this redesign follows uses brand
// color sparingly, as an accent against neutral dark surfaces, not as the
// surface color itself (a light or near-black brand color would otherwise
// make the whole page unreadable).
//
// Executive Command Center redesign (see "Command Center Dossier"): these
// used to be the exact neutral-slate dark values from client/src/index.css's
// `.dark` (hue 240). That hue is correct for the rest of the app's dark mode,
// but on OIC it reads as a generic SaaS-dashboard dark, not HAKI's own --
// nothing here tied it back to HAKI's real brand identity
// (--color-primary's forest-green hue, 155, same family as business_profiles'
// own primaryColor default). Shifting hue from 240 -> 155 at the same
// lightness/chroma keeps every contrast ratio byte-for-byte identical (only
// the hue angle changed) while making the surface unmistakably HAKI's own
// dark, not a borrowed one. Same reasoning as the forest-biased neutral in
// the design dossier: a considered neutral carries a faint bias toward the
// brand hue; an unconsidered one doesn't.
const OIC_SURFACE = {
  surface: "oklch(0.12 0.015 155)",
  card: "oklch(0.16 0.015 155)",
  cardRaised: "oklch(0.19 0.016 155)",
  border: "oklch(0.24 0.015 155)",
  text: "oklch(0.94 0.005 155)",
  textMuted: "oklch(0.62 0.015 155)",
};

// Semantic status colors -- deliberately NOT derived from the organization's
// brand accent (a brand color can legitimately be red or amber, which must
// never be mistaken for "critical"/"warning"). Fixed across every
// organization, same role as --color-destructive in the app-wide token set,
// extended with the full severity ladder OIC's signal data actually uses.
export const OIC_SEMANTIC = {
  critical: "oklch(0.68 0.19 25)",
  criticalSoft: "oklch(0.68 0.19 25 / 0.14)",
  warning: "oklch(0.76 0.14 75)",
  warningSoft: "oklch(0.76 0.14 75 / 0.14)",
  good: "oklch(0.7 0.13 155)",
  goodSoft: "oklch(0.7 0.13 155 / 0.14)",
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
    "--oic-critical": OIC_SEMANTIC.critical,
    "--oic-critical-soft": OIC_SEMANTIC.criticalSoft,
    "--oic-warning": OIC_SEMANTIC.warning,
    "--oic-warning-soft": OIC_SEMANTIC.warningSoft,
    "--oic-good": OIC_SEMANTIC.good,
    "--oic-good-soft": OIC_SEMANTIC.goodSoft,
  } as React.CSSProperties;
}
