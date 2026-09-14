/**
 * Metric provenance disclosure (OIC master directive §19). Every metric
 * that uses this must be able to answer "where did this number come from?"
 * -- source, period, sample, confidence, freshness. Reused across every
 * OIC screen rather than each screen inventing its own info-icon.
 */
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Info } from "lucide-react";

export type ProvenanceKind = "observed" | "calculated" | "derived" | "organization_provided" | "unavailable";

const KIND_LABEL: Record<ProvenanceKind, string> = {
  observed: "Observed",
  calculated: "Calculated",
  derived: "Derived",
  organization_provided: "Organization-provided",
  unavailable: "Unavailable",
};

export function MetricProvenance({
  kind,
  source,
  period,
  sample,
  confidence,
  updatedAt,
}: {
  kind: ProvenanceKind;
  source: string;
  period?: string;
  sample?: string;
  confidence?: string;
  updatedAt?: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button aria-label="Metric source and confidence" className="inline-flex text-[var(--oic-text-muted)] hover:text-[var(--oic-text)] transition-colors">
          <Info className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 text-xs space-y-2 bg-[var(--oic-card)] border-[var(--oic-border)] text-[var(--oic-text)]" side="top">
        <Row label="Type" value={KIND_LABEL[kind]} />
        <Row label="Source" value={source} />
        {period && <Row label="Period" value={period} />}
        {sample && <Row label="Sample" value={sample} />}
        {confidence && <Row label="Confidence" value={confidence} />}
        <Row label="Last updated" value={updatedAt || "Today"} />
        <Row label="Privacy" value="Aggregated" />
      </PopoverContent>
    </Popover>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[var(--oic-text-muted)]">{label}</span>
      <span className="font-bold text-[var(--oic-text)] text-right">{value}</span>
    </div>
  );
}
