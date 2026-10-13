import { ContextualBackButton } from "@/components/ContextualBackButton";
import { shouldShowGlobalNavigationTrail } from "@shared/navigationUtility";
import { ChevronRight, Home } from "lucide-react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

type TrailPart = { label: string; href?: string };

const ROUTE_TRAILS: Array<{ test: (path: string) => boolean; parts: TrailPart[]; fallback: string }> = [
  { test: path => path === "/navigate", parts: [{ label: "Navigate" }], fallback: "/" },
  { test: path => path === "/search", parts: [{ label: "Universal Search" }], fallback: "/navigate" },
  { test: path => path === "/knowledge", parts: [{ label: "Knowledge Base" }], fallback: "/" },
  { test: path => path.startsWith("/knowledge/"), parts: [{ label: "Knowledge Base", href: "/knowledge" }, { label: "Document Detail" }], fallback: "/knowledge" },
  { test: path => path === "/my-journeys", parts: [{ label: "My Journeys" }], fallback: "/navigate" },
  { test: path => path.startsWith("/journey/"), parts: [{ label: "My Journeys", href: "/my-journeys" }, { label: "Journey Workflow" }], fallback: "/my-journeys" },
  { test: path => path.startsWith("/resume"), parts: [{ label: "Resume Journey" }], fallback: "/my-journeys" },
  { test: path => path === "/directory" || path.startsWith("/directory"), parts: [{ label: "Business Directory" }], fallback: "/" },
  { test: path => path === "/notices" || path.startsWith("/notices"), parts: [{ label: "Notices Inbox" }], fallback: "/" },
  { test: path => path === "/cipe" || path.startsWith("/cipe"), parts: [{ label: "Public Participation" }], fallback: "/" },
  { test: path => path.startsWith("/orchestrate/") || path.startsWith("/intake/"), parts: [{ label: "Navigate", href: "/navigate" }, { label: "Guided Journey Intake" }], fallback: "/navigate" },
  { test: path => path === "/offline", parts: [{ label: "Offline Packs" }], fallback: "/" },
  { test: path => path === "/emergency", parts: [{ label: "Emergency Services" }], fallback: "/" },
  { test: path => path === "/opportunities", parts: [{ label: "Opportunities" }], fallback: "/" },
  { test: path => path === "/household", parts: [{ label: "Household Management" }], fallback: "/" },
  { test: path => path === "/profile", parts: [{ label: "User Profile" }], fallback: "/" },
  { test: path => path.startsWith("/accessibility"), parts: [{ label: "Accessibility & Barriers" }], fallback: "/" },
  { test: path => path.startsWith("/admin"), parts: [{ label: "System Administration" }], fallback: "/" },
  // Real bug found live: no entry existed for /business/intelligence/* (the
  // Organization Intelligence Center's 7 layers), so it fell through to the
  // generic per-segment fallback and showed just "Business" -- not meaningful
  // for a dedicated executive dashboard with its own identity.
  { test: path => path.startsWith("/business/intelligence"), parts: [{ label: "Organization Intelligence Center" }], fallback: "/" },
];

function getTrail(path: string): { parts: TrailPart[]; fallback: string } {
  const matched = ROUTE_TRAILS.find(route => route.test(path));
  if (matched) return matched;

  // Fallback: derive human-readable section name from the path segments instead of generic "Current page"
  const segments = path.split("/").filter(Boolean);
  const primarySegment = segments[0] ? segments[0].replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()) : "Section Overview";
  return {
    parts: [{ label: primarySegment }],
    fallback: "/"
  };
}

/**
 * A global contextual trail for canonical entry, journey, emergency, and offline routes.
 * CKM detail surfaces retain their dedicated CKMBreadcrumb to avoid duplicate page-local trails.
 */
export default function NavigationUtilityBar() {
  const [location] = useLocation();
  if (!shouldShowGlobalNavigationTrail(location)) return null;
  const trail = getTrail(location);
  // OIC's own layout is a full-bleed dark-sidebar + content shell, not the
  // centered `.container` every other route sits inside -- the centered
  // breadcrumb above it read as misaligned, floating independent of the
  // dark panel's left edge beneath it. Flush left padding here matches
  // OicShell's own content padding (px-4 sm:px-6) instead. "Home" is also
  // dropped on these routes: it leaves the Intelligence Center entirely,
  // which isn't a meaningful "up" step from inside it the way Back is.
  const isOic = location.startsWith("/business/intelligence");

  return (
    <nav className="border-b border-border/50 bg-muted/20" aria-label="Breadcrumb">
      <div className={cn("flex min-h-10 items-center gap-2 overflow-x-auto py-1.5 text-xs", isOic ? "px-4 sm:px-6" : "container")}>
        <ContextualBackButton fallbackHref={trail.fallback} className="shrink-0" />
        <span className="h-4 w-px bg-border/70" aria-hidden="true" />
        {!isOic && (
          <Link href="/" className="inline-flex shrink-0 items-center gap-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm">
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Home</span>
          </Link>
        )}
        {trail.parts.map((part, index) => (
          <div key={`${part.label}-${index}`} className="inline-flex shrink-0 items-center gap-1.5">
            {!(isOic && index === 0) && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />}
            {part.href ? (
              <Link href={part.href} className="text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm">
                {part.label}
              </Link>
            ) : (
              <span className="font-medium text-foreground" aria-current="page">{part.label}</span>
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}
