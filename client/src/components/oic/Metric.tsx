/**
 * Shared OIC "evidence" metric cell — extracted from the Executive Command
 * Center rebuild (Command Center Dossier, Phase 0: shared shell) so every
 * layer's supporting-evidence strip renders identically instead of each
 * panel reinventing its own metric tile. A value, a label, an optional
 * provenance popover, an optional sub-line — nothing else.
 */
export function Metric({
  label,
  value,
  sub,
  provenance,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  provenance?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5">
        <div className="font-display text-2xl font-bold tabular-nums text-[var(--oic-text)]">{value}</div>
        {provenance}
      </div>
      <div className="text-[10px] uppercase tracking-[0.1em] text-[var(--oic-text-muted)]">{label}</div>
      {sub && <div className="text-[10px] text-[var(--oic-text-muted)] opacity-80">{sub}</div>}
    </div>
  );
}
