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
  } as React.CSSProperties;
}
