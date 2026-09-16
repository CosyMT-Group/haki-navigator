import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertTriangle, CheckCircle2, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReadinessChecklistProps {
  items: string[];
  title?: string;
  className?: string;
}

/**
 * A self-check list a founder ticks through before starting or visiting an
 * office -- tracked in-memory only (nothing is saved; this is a personal
 * readiness aid, not journey progress, so it resets on reload by design).
 */
export function ReadinessChecklist({ items, title = "Readiness checklist", className }: ReadinessChecklistProps) {
  const [checked, setChecked] = useState<Set<string>>(new Set());

  if (items.length === 0) return null;

  const readyCount = items.filter((item) => checked.has(item)).length;
  const pct = Math.round((readyCount / items.length) * 100);
  const missing = items.length - readyCount;

  const toggle = (item: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(item)) next.delete(item);
      else next.add(item);
      return next;
    });
  };

  return (
    <div className={cn("rounded-2xl border border-border bg-card p-4 space-y-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-display font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
          <ClipboardList className="h-3.5 w-3.5 text-primary" />
          {title}
        </p>
        <span className={cn(
          "text-xs font-semibold",
          pct === 100 ? "text-emerald-600" : "text-foreground"
        )}>
          {pct}% ready
        </span>
      </div>

      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", pct === 100 ? "bg-emerald-500" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="space-y-1.5">
        {items.map((item) => {
          const isChecked = checked.has(item);
          return (
            <li key={item}>
              <label className="flex items-start gap-2.5 cursor-pointer group">
                <Checkbox
                  checked={isChecked}
                  onCheckedChange={() => toggle(item)}
                  className="mt-0.5"
                />
                <span
                  className={cn(
                    "text-sm leading-snug transition-smooth",
                    isChecked ? "text-muted-foreground line-through decoration-muted-foreground/50" : "text-foreground group-hover:text-foreground"
                  )}
                >
                  {item}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {pct === 100 ? (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900/40 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          You've checked off everything on this list.
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/40 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          Missing {missing} item{missing === 1 ? "" : "s"} — check them off as you gather them.
        </div>
      )}
    </div>
  );
}
