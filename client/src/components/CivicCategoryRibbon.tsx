import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type CivicCategoryRibbonItem = {
  id: string;
  label: string;
  count: number;
  icon: LucideIcon;
};

type CivicCategoryRibbonProps = {
  items: CivicCategoryRibbonItem[];
  activeId: string;
  onSelect: (id: string) => void;
  tone: "emerald" | "blue";
};

const toneClasses = {
  emerald: {
    active: "bg-emerald-600 text-white border-emerald-600 shadow-xs",
    activeBadge: "bg-white text-emerald-700",
    idle: "bg-white text-slate-700 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50",
    idleBadge: "bg-emerald-50 text-emerald-700",
    icon: "text-emerald-700",
  },
  blue: {
    active: "bg-blue-600 text-white border-blue-600 shadow-xs",
    activeBadge: "bg-white text-blue-700",
    idle: "bg-white text-slate-700 border-blue-200 hover:border-blue-400 hover:bg-blue-50",
    idleBadge: "bg-blue-50 text-blue-700",
    icon: "text-blue-700",
  },
} as const;

export function CivicCategoryRibbon({ items, activeId, onSelect, tone }: CivicCategoryRibbonProps) {
  const classes = toneClasses[tone];

  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1 scrollbar-none" role="tablist" aria-label="Filter civic content by category">
      <div className="flex min-w-max items-center gap-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(item.id)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
                active ? classes.active : classes.idle,
                tone === "emerald" ? "focus-visible:ring-emerald-500" : "focus-visible:ring-blue-500",
              )}
            >
              <Icon className={cn("h-3.5 w-3.5 shrink-0", active ? "text-current" : classes.icon)} />
              <span>{item.label}</span>
              {item.count > 0 && (
                <span className={cn("min-w-[20px] rounded-full px-1.5 py-0.5 text-center text-[10px] leading-none", active ? classes.activeBadge : classes.idleBadge)}>
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
