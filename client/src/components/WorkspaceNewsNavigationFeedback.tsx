import React, { useEffect, useState, type ReactNode } from "react";

export const WORKSPACE_NEWS_TRANSITION_MS = 180;

export type WorkspaceNewsRoute = "workspace" | "news" | null;

export function getWorkspaceNewsRoute(path: string): WorkspaceNewsRoute {
  if (path === "/workspace") return "workspace";
  if (path === "/news") return "news";
  return null;
}

// Renders bare (no AppLayout of its own) -- the persistent shell around it
// is mounted once by App.tsx, not per-navigation, so wrapping here would
// double up the header for the brief window this shell is shown.
function LoadingShell({ route }: { route: Exclude<WorkspaceNewsRoute, null> }) {
  const isWorkspace = route === "workspace";
  const label = isWorkspace ? "Loading your workspace" : "Loading notice inbox";

  return (
    <main className="container max-w-5xl py-10" aria-busy="true" aria-live="polite">
      <div className="route-feedback-skeleton space-y-6" role="status">
        <span className="sr-only">{label}</span>
        {isWorkspace ? (
          <>
            <div className="max-w-2xl space-y-3">
              <div className="skeleton h-3 w-32" />
              <div className="skeleton h-10 w-64 max-w-full" />
              <div className="skeleton h-5 w-full max-w-xl" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton h-36 rounded-2xl" />)}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="skeleton h-8 w-8 rounded-full" />
                <div className="skeleton h-7 w-44" />
              </div>
              <div className="skeleton h-10 w-full sm:w-72" />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton h-10" />)}
            </div>
            <div className="space-y-3">
              {[1, 2, 3].map((item) => <div key={item} className="skeleton h-28 rounded-2xl" />)}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export function WorkspaceNewsNavigationFeedback({ path, children }: { path: string; children: ReactNode }) {
  const route = getWorkspaceNewsRoute(path);
  const [isReady, setIsReady] = useState(route === null);

  useEffect(() => {
    if (route === null) {
      setIsReady(true);
      return;
    }

    const timer = window.setTimeout(() => setIsReady(true), WORKSPACE_NEWS_TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [route]);

  if (route !== null && !isReady) {
    return <LoadingShell route={route} />;
  }

  return <div className={route !== null ? "route-feedback-content" : undefined}>{children}</div>;
}
