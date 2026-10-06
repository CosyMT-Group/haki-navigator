import React from "react";
import {
  getCategoryFilterDefinition,
  CategoryFilterDefinition
} from "@/lib/categoryFilterMetadata";
import { ECOSYSTEMS } from "@/lib/ecosystemIntelligence";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RotateCcw, Landmark } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ActiveFiltersState {
  categoryKey: string;
  categoryName: string;
  county: string;
  verifiedOnly: boolean;
  dynamicValues: Record<string, string>; // filterId -> selectedValue
  query?: string;
}

interface CategoryFilterBarProps {
  activeCategoryKey: string;
  onCategoryChange: (categoryKey: string) => void;
  filtersState: ActiveFiltersState;
  onFilterChange: (newFilters: ActiveFiltersState) => void;
  onReset: () => void;
  className?: string;
}

export function CategoryFilterBar({
  activeCategoryKey,
  onCategoryChange,
  filtersState,
  onFilterChange,
  onReset,
  className
}: CategoryFilterBarProps) {
  const currentDef: CategoryFilterDefinition = getCategoryFilterDefinition(activeCategoryKey);
  const activeEco = ECOSYSTEMS.find((eco) => eco.key === activeCategoryKey);
  const ActiveSectorIcon = activeEco?.icon || Landmark;
  // The real ecosystem name (from filtersState, sourced from the shared
  // ECOSYSTEMS definitions) always displays correctly -- currentDef's own
  // categoryName is only meaningful for the 12 ecosystems with an authored
  // filter set; for the other 16 it would otherwise show a raw slug.
  const fullEcosystemName = filtersState.categoryName || currentDef.categoryName;
  // Short display label for this card's own header -- same taxonomy/display
  // separation as the gateway and Explore pages; falls back to the full
  // name if this key has no ECOSYSTEMS entry (shouldn't happen for a real key).
  const shortEcosystemName = activeEco?.displayName ?? fullEcosystemName;

  // Calculate active filters count
  const activeCount = 
    (filtersState.county && filtersState.county !== "All" ? 1 : 0) +
    (filtersState.verifiedOnly ? 1 : 0) +
    Object.values(filtersState.dynamicValues).filter(v => v && v !== "All").length;

  const handleDynamicSelectChange = (filterId: string, value: string) => {
    const updated = {
      ...filtersState,
      dynamicValues: {
        ...filtersState.dynamicValues,
        [filterId]: value
      }
    };
    onFilterChange(updated);
  };

  // Real redundancy found live (user walkthrough, 2026-10-06): this bar's
  // own "Verification" toggle and the sidebar filter panel further down the
  // same page both control the exact same `showOnlyVerified` state -- two
  // separate switches for one setting, each visible at the same time,
  // reading as "did my click actually do anything?" Verification now lives
  // in exactly one place (the sidebar); this bar is just the ecosystem
  // switcher plus whichever domain-specific filters that ecosystem has.

  if (currentDef.filters.length === 0) {
    // No authored domain filter set for this ecosystem (16 of 28 don't have
    // one) -- the ecosystem switcher alone doesn't need this much chrome.
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <span className="text-sm text-muted-foreground font-semibold shrink-0">Ecosystem</span>
        <select
          value={activeCategoryKey}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="h-9 max-w-xs rounded-xl border border-border bg-card px-3 text-sm font-bold text-foreground cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30"
        >
          {ECOSYSTEMS.map((eco) => (
            <option key={eco.key} value={eco.key}>{eco.displayName}</option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className={cn("w-full bg-card rounded-2xl border border-border shadow-2xs p-4 sm:p-5 space-y-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 text-primary shrink-0">
            <ActiveSectorIcon className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black text-foreground truncate">{shortEcosystemName}</p>
            <p className="text-[11px] text-muted-foreground font-semibold">Refine by what matters for this sector</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={activeCategoryKey}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-bold text-foreground cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30"
            aria-label="Switch ecosystem"
          >
            {ECOSYSTEMS.map((eco) => (
              <option key={eco.key} value={eco.key}>{eco.displayName}</option>
            ))}
          </select>

          {activeCount > 0 && (
            <Badge className="bg-primary/10 text-primary border border-primary/20 font-extrabold text-xs px-2.5 py-1 rounded-full">
              {activeCount} active
            </Badge>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-9 px-2.5 text-xs font-bold text-muted-foreground hover:text-foreground gap-1.5 rounded-xl"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {currentDef.filters.map((filter) => {
          const currentValue = filtersState.dynamicValues[filter.id] || "All";
          const isActive = currentValue !== "All" && currentValue !== "";
          return (
            <div key={filter.id} className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase text-muted-foreground tracking-wide truncate block">
                {filter.label}
              </label>
              <select
                value={currentValue}
                onChange={(e) => handleDynamicSelectChange(filter.id, e.target.value)}
                className={cn(
                  "w-full h-10 px-3 text-sm font-semibold rounded-xl border transition-colors cursor-pointer truncate focus:outline-none focus:ring-2 focus:ring-primary/30",
                  isActive
                    ? "bg-primary/10 border-primary/30 text-primary"
                    : "bg-background hover:bg-muted border-border text-foreground"
                )}
              >
                <option value="All">{filter.placeholder}</option>
                {filter.options.map((opt) => {
                  const val = typeof opt === "string" ? opt : opt.value;
                  const lbl = typeof opt === "string" ? opt : opt.label;
                  return (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  );
                })}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
