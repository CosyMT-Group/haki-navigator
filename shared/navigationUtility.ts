/**
 * Page-specific CKM trails remain authoritative on these detail and operational paths.
 * The global utility bar must not render a second breadcrumb on them.
 */
export const PAGE_SPECIFIC_BREADCRUMB_PREFIXES = [
  "/knowledge/",
  "/trust/organisations/",
  "/admin/ops",
  "/directory",
  "/browse",
] as const;

export function shouldShowGlobalNavigationTrail(path: string) {
  return path !== "/" && !PAGE_SPECIFIC_BREADCRUMB_PREFIXES.some(prefix => path === prefix || path.startsWith(prefix));
}
