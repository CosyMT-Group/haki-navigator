import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Shared compact-panel primitive for the Organizations section (Hub/Explore/
// Search), lifted from the density pattern already proven in the OIC
// Executive Command Center redesign (client/src/components/oic/
// ExecutiveCommandCenterPanel.tsx's local `Panel`: rounded-2xl border p-5
// space-y-4) -- reusing the app's own semantic tokens (bg-card/border-border)
// rather than OIC's scoped --oic-* CSS variables, since this isn't part of
// the OIC subsystem.
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3", className)}>
      {children}
    </div>
  );
}

// A smaller, denser variant for compact rows/tiles inside a Panel (e.g. a
// single stat or quick-link) -- matches ExecutiveCommandCenterPanel's
// EvidenceTile (rounded-xl, px-4 py-3.5).
export function MicroPanel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-border bg-card px-4 py-3.5", className)}>
      {children}
    </div>
  );
}
