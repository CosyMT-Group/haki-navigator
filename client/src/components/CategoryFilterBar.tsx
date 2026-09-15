import React from "react";
import {
  getCategoryFilterDefinition,
  CategoryFilterDefinition
} from "@/lib/categoryFilterMetadata";
import { ECOSYSTEMS } from "@/lib/ecosystemIntelligence";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Filter,
  RotateCcw,
  CheckCircle2,
  ChevronDown,
  Building2,
  Landmark,
  Layers,
  MapPin,
  Sparkles,
  Search
} from "lucide-react";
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
  const displayName = filtersState.categoryName || currentDef.categoryName;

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

  const handleVerifiedToggle = () => {
    onFilterChange({
      ...filtersState,
      verifiedOnly: !filtersState.verifiedOnly
    });
  };

  return (
    <div className={cn("w-full bg-slate-50/70 rounded-xl border border-slate-200/90 shadow-3xs p-2 sm:p-2.5 space-y-1.5 transition-all", className)}>
      
      {/* ULTRA-COMPACT HEADER: Active Sector Indicator + Primary Category Switcher + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1.5 border-b border-slate-200/60 text-[11px]">
        
        {/* Left: Domain Context Indicator & Sector Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-100/80 text-indigo-950 font-black shrink-0 text-[11px]">
            <ActiveSectorIcon className="w-3 h-3 text-indigo-700 shrink-0" />
            <span className="truncate">{displayName}</span>
          </div>

          <span className="text-slate-300 hidden sm:inline">•</span>

          {/* Primary Ecosystem Dropdown Switcher -- all 28 real ecosystems,
              not just the 12 with an authored domain filter set below. */}
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-slate-500 font-bold text-[10px] hidden md:inline">Ecosystem:</span>
            <select
              value={activeCategoryKey}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="h-6 px-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-md text-[10px] font-extrabold text-slate-800 focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-3xs"
            >
              {ECOSYSTEMS.map((eco) => (
                <option key={eco.key} value={eco.key}>
                  {eco.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Right: Active Filter Badges & Reset Action */}
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          {activeCount > 0 && (
            <Badge className="bg-indigo-600 text-white font-extrabold text-[9px] px-1.5 py-0 rounded-full h-4">
              {activeCount} Active
            </Badge>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-5 px-1.5 text-[10px] font-black text-slate-500 hover:text-slate-900 gap-1 rounded hover:bg-slate-200/60"
            title="Reset sector filters"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {/* ULTRA-COMPACT FORM ROW: Dynamic Context-Aware 5-6 Domain Filter Selectors */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
        {currentDef.filters.map((filter) => {
          const currentValue = filtersState.dynamicValues[filter.id] || "All";

          return (
            <div key={filter.id} className="space-y-0.5">
              <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider truncate block">
                {filter.label}
              </label>
              <select
                value={currentValue}
                onChange={(e) => handleDynamicSelectChange(filter.id, e.target.value)}
                className={cn(
                  "w-full h-6.5 px-1.5 text-[11px] font-extrabold rounded-md border transition-all cursor-pointer shadow-3xs truncate",
                  currentValue !== "All" && currentValue !== ""
                    ? "bg-indigo-50 border-indigo-300 text-indigo-950 font-black ring-1 ring-indigo-300/40"
                    : "bg-white hover:bg-slate-100/80 border-slate-200/90 text-slate-800"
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

        {/* Verification Status Quick Toggle inside thin row */}
        <div className="space-y-0.5 col-span-2 sm:col-span-1">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">
            Verification
          </label>
          <button
            onClick={handleVerifiedToggle}
            className={cn(
              "w-full h-6.5 px-2 text-[11px] font-extrabold rounded-md border flex items-center justify-center gap-1 transition-all cursor-pointer shadow-3xs",
              filtersState.verifiedOnly
                ? "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                : "bg-white hover:bg-slate-100/80 border-slate-200/90 text-slate-800"
            )}
          >
            <CheckCircle2 className={cn("w-3 h-3", filtersState.verifiedOnly ? "text-white" : "text-emerald-600")} />
            <span>{filtersState.verifiedOnly ? "Verified" : "All Profiles"}</span>
          </button>
        </div>
      </div>

    </div>
  );
}
