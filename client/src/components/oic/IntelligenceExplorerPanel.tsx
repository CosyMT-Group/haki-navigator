/**
 * OIC — Intelligence Explorer (Section 7, per the product/UX reference
 * mock). Deliberately not a new data source: it re-reads the exact same
 * three real queries every other section already calls
 * (ops.getMyOrganizationOperations, ops.getOrganisationTrustProfile,
 * ops.getOrganizationDemandIntelligence) and lets the user pick any single
 * real metric to drill into, with its full evidence trail (source table,
 * sample size, freshness) always visible alongside it. No metric appears
 * here that isn't already shown, in less explorable form, somewhere else
 * in the Intelligence Center -- this is a lens on the same canonical data,
 * not a parallel intelligence system.
 *
 * Executive Intelligence Architecture pass (Phase 7): this layer's
 * architecture already matched the reference mock's ambition (Section B
 * of the dossier marks it "aligned" rather than a gap) -- the only change
 * here is the same stated-headline hero Layers 1-6 use, replacing a
 * generic "Explore a real metric" label with a real count. The
 * selector + dominant-detail/evidence-sidebar layout is unchanged.
 */
import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Telescope, AlertTriangle, RefreshCw, Database } from "lucide-react";

// The shell themes via inline `--oic-*` custom properties, not a `.dark`
// class toggle -- shadcn's `bg-popover`/`bg-background` tokens the Select
// dropdown uses by default won't pick up the dark palette automatically,
// so its trigger/content get explicit overrides below.
const DARK_FIELD = "bg-[var(--oic-surface)] border-[var(--oic-border)] text-[var(--oic-text)]";

type Provenance = { kind: string; source: string; period?: string; sample?: string; confidence?: string };
type Metric = {
  key: string;
  category: string;
  label: string;
  value: string;
  provenance: Provenance;
  detail: React.ReactNode;
};

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-[var(--oic-text-muted)]">{label}</span>
      <span className="font-bold text-[var(--oic-text)] text-right">{value}</span>
    </div>
  );
}

export function IntelligenceExplorerPanel({ organizationId, organizationSlug }: { organizationId: number; organizationSlug: string }) {
  const queryOptions = { staleTime: 60_000 };
  const ops = trpc.ops.getMyOrganizationOperations.useQuery({ organizationSlug }, queryOptions);
  const trust = trpc.ops.getOrganisationTrustProfile.useQuery({ entityType: "business_profile", entityId: organizationId }, queryOptions);
  const demand = trpc.ops.getOrganizationDemandIntelligence.useQuery({ organizationSlug }, queryOptions);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const isLoading = ops.isLoading || trust.isLoading || demand.isLoading;
  const isError = ops.isError || trust.isError || demand.isError;

  const metrics: Metric[] = useMemo(() => {
    if (!ops.data || !trust.data) return [];
    const list: Metric[] = [];
    const { offeringLandscape, geographicOperations, bottlenecks, servicePerformance, trend, serviceExperience } = ops.data;
    const { qualityScore, provisionalQualitySignal, recentSignals, experienceAggregates, statisticalReliability, sectorBenchmark } = trust.data;

    list.push({
      key: "offerings", category: "Catalogue", label: "Services & products on file", value: String(offeringLandscape.total),
      provenance: { kind: "Organization-provided", source: "business_service_offerings" },
      detail: (
        <div className="space-y-1.5 max-h-56 overflow-y-auto">
          {offeringLandscape.list.length === 0 ? <p className="text-xs text-[var(--oic-text-muted)]">No offerings published yet.</p> : offeringLandscape.list.map((o: any) => (
            <div key={o.id} className="flex items-center justify-between text-xs border-b border-[var(--oic-border)] pb-1"><span className="truncate text-[var(--oic-text)]">{o.offeringName}</span><Badge variant="outline" className="text-[9px] ml-2 shrink-0 border-[var(--oic-border)] text-[var(--oic-text-muted)]">{o.offeringType}</Badge></div>
          ))}
        </div>
      ),
    });

    list.push({
      key: "locations", category: "Catalogue", label: "Locations on file", value: String(geographicOperations.total),
      provenance: { kind: "Organization-provided", source: "business_locations" },
      detail: (
        <div className="space-y-1.5 max-h-56 overflow-y-auto">
          {geographicOperations.list.length === 0 ? <p className="text-xs text-[var(--oic-text-muted)]">No locations published yet.</p> : geographicOperations.list.map((l: any) => (
            <div key={l.id} className="text-xs text-[var(--oic-text-muted)] border-b border-[var(--oic-border)] pb-1"><span className="font-bold text-[var(--oic-text)]">{l.locationName}</span> — {[l.town, l.county].filter(Boolean).join(", ") || "no town/county on file"}</div>
          ))}
        </div>
      ),
    });

    list.push({
      key: "bottlenecks", category: "Operations", label: "Open bottlenecks", value: String(bottlenecks.total),
      provenance: { kind: "Observed", source: "ops_signals", period: "Warning severity or higher, currently unresolved" },
      detail: (
        <div className="space-y-1.5 max-h-56 overflow-y-auto">
          {bottlenecks.list.length === 0 ? <p className="text-xs text-[var(--oic-text-muted)]">None recorded.</p> : bottlenecks.list.map((s: any) => (
            <div key={s.id} className="flex items-center justify-between text-xs border-b border-[var(--oic-border)] pb-1"><span className="truncate text-[var(--oic-text)]">{s.title}</span><Badge className="text-[9px] ml-2 shrink-0 bg-[var(--oic-border)] text-[var(--oic-text-muted)]">{s.severity}</Badge></div>
          ))}
        </div>
      ),
    });

    list.push({
      key: "service-performance", category: "Operations", label: "Completion rate trend", value: trend.direction.replace("_", " "),
      provenance: { kind: "Derived", source: "ops_service_performance", period: `${servicePerformance.periods.length} recorded period(s)` },
      detail: (
        <div className="space-y-1.5 max-h-56 overflow-y-auto">
          {servicePerformance.periods.length === 0 ? <p className="text-xs text-[var(--oic-text-muted)]">No performance periods recorded yet.</p> : servicePerformance.periods.map((p: any, i: number) => (
            <Row key={i} label={p.periodStart ? new Date(p.periodStart).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "—"} value={p.completionRatePct != null ? `${Number(p.completionRatePct).toFixed(0)}% completion` : "—"} />
          ))}
        </div>
      ),
    });

    list.push({
      key: "feedback", category: "Operations", label: "Citizen feedback average rating", value: serviceExperience.citizenFeedback.avgRating != null ? `${serviceExperience.citizenFeedback.avgRating} / 5` : "—",
      provenance: { kind: "Observed", source: "business_feedback", sample: `${serviceExperience.citizenFeedback.total} report(s)` },
      detail: (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(serviceExperience.citizenFeedback.byExperienceType).filter(([, c]) => (c as number) > 0).map(([type, count]) => (
            <Badge key={type} variant="outline" className="text-[9px] capitalize border-[var(--oic-border)] text-[var(--oic-text-muted)]">{type}: {count as number}</Badge>
          ))}
          {serviceExperience.citizenFeedback.total === 0 && <p className="text-xs text-[var(--oic-text-muted)]">No feedback submitted yet.</p>}
        </div>
      ),
    });

    list.push({
      key: "trust-score", category: "Trust", label: "Trust score",
      value: qualityScore?.score != null ? `${Number(qualityScore.score).toFixed(0)} / 100` : provisionalQualitySignal ? `${provisionalQualitySignal.avgRating} / 5 (provisional)` : "—",
      provenance: qualityScore?.score != null
        ? { kind: "Calculated", source: "ops_quality_scores", confidence: statisticalReliability.replace("_", " ") }
        : provisionalQualitySignal
          ? { kind: "Calculated", source: "business_feedback (provisional, not administrative)", sample: `${provisionalQualitySignal.totalReports} report(s)` }
          : { kind: "Calculated", source: "ops_quality_scores" },
      detail: (
        <div className="space-y-1">
          <Row label="Organization score" value={qualityScore?.score != null ? Number(qualityScore.score).toFixed(0) : "—"} />
          <Row label="Sector average" value={sectorBenchmark?.sectorAvgScore != null ? Number(sectorBenchmark.sectorAvgScore).toFixed(0) : "—"} />
          <Row label="Sector entities scored" value={String(sectorBenchmark?.sectorEntityCount ?? 0)} />
          {provisionalQualitySignal && qualityScore?.score == null && (
            <p className="text-[10px] text-[var(--oic-text-muted)] pt-1 border-t border-[var(--oic-border)]">{provisionalQualitySignal.methodology}</p>
          )}
        </div>
      ),
    });

    list.push({
      key: "trust-signals", category: "Trust", label: "Recent trust signals (30d)", value: String(recentSignals.length),
      provenance: { kind: "Observed", source: "ops_signals", period: "Trailing 30 days" },
      detail: (
        <div className="space-y-1.5 max-h-56 overflow-y-auto">
          {recentSignals.length === 0 ? <p className="text-xs text-[var(--oic-text-muted)]">None recorded.</p> : recentSignals.map((s) => (
            <div key={s.id} className="flex items-center justify-between text-xs border-b border-[var(--oic-border)] pb-1"><span className="truncate text-[var(--oic-text)]">{s.title}</span><Badge className="text-[9px] ml-2 shrink-0 bg-[var(--oic-border)] text-[var(--oic-text-muted)]">{s.severity}</Badge></div>
          ))}
        </div>
      ),
    });

    const totalExp = Number(experienceAggregates?.totalExperiences ?? 0);
    const completions = Number(experienceAggregates?.completions ?? 0);
    list.push({
      key: "journey-completion", category: "Customers", label: "Journey completion rate", value: totalExp > 0 ? `${Math.round((completions / totalExp) * 100)}%` : "—",
      provenance: { kind: "Observed", source: "ops_citizen_experiences", sample: `${totalExp} recorded experience(s)` },
      detail: <Row label="Completed of total" value={`${completions} of ${totalExp}`} />,
    });

    if (demand.data) {
      list.push({
        key: "demand", category: "Market", label: "Category search demand (90d)", value: demand.data.dataStatus === "observed" ? String(demand.data.totalSearches) : "0 (awaiting data)",
        provenance: { kind: "Observed", source: "analytics_events (eventType=search)", period: "Trailing 90 days", sample: demand.data.organization.category ? `Category: ${demand.data.organization.category}` : undefined },
        detail: demand.data.dataStatus === "unavailable" ? (
          <p className="text-xs text-[var(--oic-text-muted)]">{demand.data.reason === "no_category_on_file" ? "No category on file to scope demand to." : "No searches recorded for this category in the last 90 days yet."}</p>
        ) : (
          <div className="space-y-1.5 max-h-56 overflow-y-auto">
            {demand.data.byCounty.map((c, i) => <Row key={i} label={c.county} value={String(c.count)} />)}
          </div>
        ),
      });
    }

    return list;
  }, [ops.data, trust.data, demand.data]);

  const grouped = useMemo(() => {
    const map = new Map<string, Metric[]>();
    for (const m of metrics) map.set(m.category, [...(map.get(m.category) ?? []), m]);
    return map;
  }, [metrics]);

  const selected = metrics.find((m) => m.key === selectedKey) ?? metrics[0] ?? null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-[var(--oic-text-muted)]" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-2xl border-red-500/30 bg-[var(--oic-card)]">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-700 mx-auto" />
          <p className="text-sm text-[var(--oic-text)] font-medium">Couldn't load intelligence to explore right now.</p>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { ops.refetch(); trust.refetch(); demand.refetch(); }}>
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!selected) {
    return (
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-8"><p className="text-sm text-[var(--oic-text-muted)]">No real metrics are available to explore yet for this organization.</p></CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero: a real stated headline, matching Layers 1-6. */}
      <div className="space-y-1">
        <h1 className="font-display text-[22px] sm:text-[26px] font-bold leading-tight text-[var(--oic-text)]">
          {metrics.length} real metric{metrics.length === 1 ? "" : "s"} available to explore.
        </h1>
        <p className="text-sm text-[var(--oic-text-muted)]">
          Every metric below is the exact same real data shown elsewhere in this Intelligence Center — this is a single filterable lens on it, not a separate system.
        </p>
      </div>

      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Telescope className="h-4 w-4" style={{ color: "var(--oic-primary-fg)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-[var(--oic-text)]">Pick a metric</h2>
          </div>
          <Select value={selected.key} onValueChange={setSelectedKey}>
            <SelectTrigger className={`w-full sm:w-96 ${DARK_FIELD}`}><SelectValue /></SelectTrigger>
            <SelectContent className={DARK_FIELD}>
              {[...grouped.entries()].map(([category, items]) => (
                <div key={category}>
                  <div className="px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-[var(--oic-text-muted)]">{category}</div>
                  {items.map((m) => <SelectItem key={m.key} value={m.key} className="text-[var(--oic-text)] focus:bg-[var(--oic-border)] focus:text-[var(--oic-text)]">{m.label}</SelectItem>)}
                </div>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)] lg:col-span-2">
          <CardContent className="p-6 space-y-4">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[var(--oic-text-muted)]">{selected.category}</div>
              <h3 className="text-sm font-black text-[var(--oic-text)]">{selected.label}</h3>
              <div className="text-3xl font-black text-[var(--oic-text)] mt-1">{selected.value}</div>
            </div>
            <div className="pt-3 border-t border-[var(--oic-border)]">{selected.detail}</div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
          <CardContent className="p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[var(--oic-text-muted)]" />
              <h3 className="text-sm font-black uppercase tracking-wider text-[var(--oic-text)]">Data & Evidence</h3>
            </div>
            <Row label="Type" value={selected.provenance.kind} />
            <Row label="Source" value={selected.provenance.source} />
            {selected.provenance.period && <Row label="Period" value={selected.provenance.period} />}
            {selected.provenance.sample && <Row label="Sample" value={selected.provenance.sample} />}
            {selected.provenance.confidence && <Row label="Confidence" value={selected.provenance.confidence} />}
            <Row label="Privacy" value="Aggregated" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
