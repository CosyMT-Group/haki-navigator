import { ContextualBackButton } from "@/components/ContextualBackButton";
import { shouldShowGlobalNavigationTrail } from "@shared/navigationUtility";
import { ChevronRight, Home } from "lucide-react";
import { Link, useLocation } from "wouter";

type TrailPart = { label: string; href?: string };

const ROUTE_TRAILS: Array<{ test: (path: string) => boolean; parts: TrailPart[]; fallback: string }> = [
  { test: path => path === "/navigate", parts: [{ label: "Navigate" }], fallback: "/" },
  { test: path => path === "/search", parts: [{ label: "Search" }], fallback: "/navigate" },
  { test: path => path === "/knowledge", parts: [{ label: "Knowledge" }], fallback: "/" },
  { test: path => path.startsWith("/knowledge/"), parts: [{ label: "Knowledge", href: "/knowledge" }, { label: "Detail" }], fallback: "/knowledge" },
  { test: path => path === "/my-journeys", parts: [{ label: "My journeys" }], fallback: "/navigate" },
  { test: path => path.startsWith("/journey/"), parts: [{ label: "My journeys", href: "/my-journeys" }, { label: "Journey" }], fallback: "/my-journeys" },
  { test: path => path.startsWith("/resume"), parts: [{ label: "Resume journey" }], fallback: "/my-journeys" },
  { test: path => path.startsWith("/orchestrate/") || path.startsWith("/intake/"), parts: [{ label: "Navigate", href: "/navigate" }, { label: "Guided journey" }], fallback: "/navigate" },
  { test: path => path === "/offline", parts: [{ label: "Offline packs" }], fallback: "/" },
  { test: path => path === "/emergency", parts: [{ label: "Emergency" }], fallback: "/" },
  { test: path => path === "/opportunities", parts: [{ label: "Opportunities" }], fallback: "/" },
  { test: path => path === "/household", parts: [{ label: "Household" }], fallback: "/" },
  { test: path => path === "/profile", parts: [{ label: "Profile" }], fallback: "/" },
  { test: path => path.startsWith("/accessibility"), parts: [{ label: "Accessibility" }], fallback: "/" },
];

function getTrail(path: string): { parts: TrailPart[]; fallback: string } {
  const [pathname, queryString = ""] = path.split("?");
  if (pathname === "/navigate") {
    const categoryPath = new URLSearchParams(queryString).get("categoryPath");
    if (categoryPath) {
      const labels = categoryPath.split(" / ").filter(Boolean);
      return {
        parts: [
          { label: "Browse", href: "/" },
          ...labels.map((label, index) => ({
            label,
            href: index < labels.length - 1 ? "/navigate" : undefined,
          })),
          { label: "Navigate" },
        ],
        fallback: "/navigate",
      };
    }
  }
  return ROUTE_TRAILS.find(route => route.test(pathname)) ?? { parts: [{ label: "Current page" }], fallback: "/" };
}

/**
 * A global contextual trail for canonical entry, journey, emergency, and offline routes.
 * CKM detail surfaces retain their dedicated CKMBreadcrumb to avoid duplicate page-local trails.
 */
export default function NavigationUtilityBar() {
  const [location] = useLocation();
  const queryString = typeof window !== "undefined" ? window.location.search : "";
  const locationWithQuery = `${location}${queryString}`;
  if (!shouldShowGlobalNavigationTrail(location)) return null;
  const trail = getTrail(locationWithQuery);

  return (
    <nav className="border-b border-border/50 bg-muted/20" aria-label="Breadcrumb">
      <div className="container flex min-h-10 items-center gap-2 overflow-x-auto py-1.5 text-xs">
        <ContextualBackButton fallbackHref={trail.fallback} className="shrink-0" />
        <span className="h-4 w-px bg-border/70" aria-hidden="true" />
        <Link href="/" className="inline-flex shrink-0 items-center gap-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm">
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Home</span>
        </Link>
        {trail.parts.map((part, index) => (
          <div key={`${part.label}-${index}`} className="inline-flex shrink-0 items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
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
