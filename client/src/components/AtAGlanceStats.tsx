import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AtAGlanceStat {
  icon: LucideIcon;
  label: string;
  value: string;
}

interface AtAGlanceStatsProps {
  stats: AtAGlanceStat[];
  className?: string;
}

/** A compact row of key-fact cells (fee, timeline, steps, …) -- only ever fed
 *  verified/sourced values by the caller; never a placeholder for missing data. */
export function AtAGlanceStats({ stats, className }: AtAGlanceStatsProps) {
  if (stats.length === 0) return null;

  return (
    <div className={cn("grid rounded-2xl border border-border bg-card divide-x divide-border overflow-hidden", className)}
      style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
    >
      {stats.map((stat) => (
        <div key={stat.label} className="p-3.5 space-y-1 min-w-0">
          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
            <stat.icon className="h-3 w-3 shrink-0" />
            <span className="truncate">{stat.label}</span>
          </p>
          <p className="text-sm font-semibold text-foreground leading-tight truncate">{stat.value}</p>
        </div>
      ))}
    </div>
  );
}
