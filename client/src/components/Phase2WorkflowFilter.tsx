import React from "react";
import { Filter, RotateCcw, Check, Sparkles, Search, Wifi, Banknote, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface Phase2WorkflowFilterState {
  ecosystem: string;
  onlineOnly: boolean;
  feeType: string; // "all" | "free" | "paid"
  query: string;
}

interface Phase2WorkflowFilterProps {
  filterState: Phase2WorkflowFilterState;
  onChange: (newState: Phase2WorkflowFilterState) => void;
  onReset: () => void;
  className?: string;
  totalResultsCount?: number;
}

export const WORKFLOW_ECOSYSTEM_OPTIONS = [
  { value: "all", label: "All Ecosystems" },
  { value: "identity", label: "Identity & National ID" },
  { value: "civil", label: "Civil & Birth Registration" },
  { value: "taxation", label: "Taxation & KRA" },
  { value: "business", label: "Business & Trade" },
  { value: "legal", label: "Legal & Justice" },
  { value: "healthcare", label: "Healthcare & Social" },
];

export function Phase2WorkflowFilter({
  filterState,
  onChange,
  onReset,
  className,
  totalResultsCount
}: Phase2WorkflowFilterProps) {
  const activeCount =
    (filterState.ecosystem !== "all" ? 1 : 0) +
    (filterState.onlineOnly ? 1 : 0) +
    (filterState.feeType !== "all" ? 1 : 0) +
    (filterState.query.trim() !== "" ? 1 : 0);

  const handleEcosystemChange = (val: string) => {
    onChange({ ...filterState, ecosystem: val });
  };

  const handleFeeChange = (val: string) => {
    onChange({ ...filterState, feeType: val });
  };

  const handleOnlineToggle = () => {
    onChange({ ...filterState, onlineOnly: !filterState.onlineOnly });
  };

  const handleQueryChange = (q: string) => {
    onChange({ ...filterState, query: q });
  };

  return (
    <div className={cn("w-full bg-slate-50/80 rounded-xl border border-slate-200/90 shadow-3xs p-2 space-y-1.5 transition-all text-xs", className)}>
      {/* Top Header: Phase 2 Indicator + Active Badge + Reset */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/60 text-[11px]">
        <div className="flex items-center gap-1.5">
          <Badge className="bg-indigo-900 text-indigo-100 hover:bg-indigo-900 text-[9px] font-black uppercase tracking-wider px-1.5 py-0 h-4 rounded">
            Phase 2 Workflow Engine
          </Badge>
          <span className="text-slate-500 font-bold text-[10px] hidden sm:inline">
            Ecosystem & Category Filter
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {typeof totalResultsCount === "number" && (
            <span className="text-[10px] font-extrabold text-slate-500">
              {totalResultsCount} {totalResultsCount === 1 ? "workflow" : "workflows"}
            </span>
          )}

          {activeCount > 0 && (
            <Badge className="bg-indigo-600 text-white font-black text-[9px] px-1.5 py-0 h-4 rounded-full">
              {activeCount} Active
            </Badge>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="h-5 px-1.5 text-[10px] font-bold text-slate-500 hover:text-slate-900 gap-1 rounded hover:bg-slate-200/60"
            title="Reset workflow filters"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {/* Ultra-Compact 50% Reduced Control Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-1.5">
        {/* 1. Keyword Search */}
        <div className="space-y-0.5">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">
            Search
          </label>
          <div className="relative flex items-center">
            <Search className="w-3 h-3 absolute left-2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search workflows..."
              value={filterState.query}
              onChange={(e) => handleQueryChange(e.target.value)}
              className="w-full h-6.5 pl-6 pr-2 text-[11px] font-medium bg-white border border-slate-200/90 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 placeholder:text-slate-400 shadow-3xs"
            />
          </div>
        </div>

        {/* 2. Ecosystem / Category Select */}
        <div className="space-y-0.5">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block truncate">
            Ecosystem / Category
          </label>
          <select
            value={filterState.ecosystem}
            onChange={(e) => handleEcosystemChange(e.target.value)}
            className={cn(
              "w-full h-6.5 px-1.5 text-[11px] font-extrabold rounded-md border transition-all cursor-pointer shadow-3xs truncate",
              filterState.ecosystem !== "all"
                ? "bg-indigo-50 border-indigo-300 text-indigo-950 font-black ring-1 ring-indigo-300/40"
                : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-100/80"
            )}
          >
            {WORKFLOW_ECOSYSTEM_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Fee Structure */}
        <div className="space-y-0.5">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block truncate">
            Fee Structure
          </label>
          <select
            value={filterState.feeType}
            onChange={(e) => handleFeeChange(e.target.value)}
            className={cn(
              "w-full h-6.5 px-1.5 text-[11px] font-extrabold rounded-md border transition-all cursor-pointer shadow-3xs truncate",
              filterState.feeType !== "all"
                ? "bg-indigo-50 border-indigo-300 text-indigo-950 font-black ring-1 ring-indigo-300/40"
                : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-100/80"
            )}
          >
            <option value="all">All Fee Types</option>
            <option value="free">Free Services Only</option>
            <option value="paid">Official Fee Required</option>
          </select>
        </div>

        {/* 4. Online Access Toggle */}
        <div className="space-y-0.5">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider block truncate">
            Access Mode
          </label>
          <button
            type="button"
            onClick={handleOnlineToggle}
            className={cn(
              "w-full h-6.5 px-2 text-[11px] font-extrabold rounded-md border flex items-center justify-center gap-1 transition-all cursor-pointer shadow-3xs",
              filterState.onlineOnly
                ? "bg-emerald-600 text-white border-emerald-700 shadow-xs"
                : "bg-white hover:bg-slate-100/80 border-slate-200/90 text-slate-800"
            )}
          >
            <Wifi className={cn("w-3 h-3", filterState.onlineOnly ? "text-white" : "text-emerald-600")} />
            <span>{filterState.onlineOnly ? "Online Available" : "All Access Modes"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
