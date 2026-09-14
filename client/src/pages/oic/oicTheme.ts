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
    isCustomBrand: isValidHex(colors.primaryColor) && colors.primaryColor!.toLowerCase() !== FALLBACK.primary,
  };
}

export type OicTheme = ReturnType<typeof resolveOicTheme>;

// Structural dark-surface tokens for the OIC shell (page background, card
// background, borders, and text) -- deliberately NOT derived from the
// organization's brand color. The mockup this redesign follows uses brand
// color sparingly, as an accent against neutral dark surfaces, not as the
// surface color itself (a light or near-black brand color would otherwise
// make the whole page unreadable). These values are the exact dark-mode
// values already defined for `.dark` in client/src/index.css
// (--color-background/--color-card/--color-border/--color-foreground/
// --color-muted-foreground) so the OIC's dark palette stays consistent with
// the rest of the app's own dark theme, not a separately invented one. OIC
// renders dark unconditionally (independent of the app-wide light/dark
// preference), matching the reference mockup.
const OIC_SURFACE = {
  surface: "oklch(0.12 0.015 240)",
  card: "oklch(0.16 0.015 240)",
  border: "oklch(0.24 0.015 240)",
  text: "oklch(0.94 0.005 240)",
  textMuted: "oklch(0.62 0.015 240)",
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
    "--oic-surface": OIC_SURFACE.surface,
    "--oic-card": OIC_SURFACE.card,
    "--oic-border": OIC_SURFACE.border,
    "--oic-text": OIC_SURFACE.text,
    "--oic-text-muted": OIC_SURFACE.textMuted,
  } as React.CSSProperties;
}
