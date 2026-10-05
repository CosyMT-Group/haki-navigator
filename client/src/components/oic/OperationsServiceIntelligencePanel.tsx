/**
 * OIC — Operations & Service Intelligence (Section 3, per the product/UX
 * reference mock).
 *
 * Reconnects real, already-live data (the organization's own service/product
 * catalogue, its locations, and its citizen feedback) with HAKI's
 * entity-generic operational intelligence layer (ops_entity_status /
 * ops_signals / ops_service_performance / ops_citizen_experiences), addressed
 * with entityType="business_profile".
 *
 * Every section renders its own honest state: real data where it exists,
 * an explicit "not yet recorded" disclosure where it doesn't. No section
 * fabricates a number, chart, or trend to fill space — per the OIC
 * directive's data-honesty rule, a truncated intelligence chain is
 * correct, a simulated one is not. The Service Performance radar below is
 * built only from real ops_service_performance columns of the latest
 * recorded period -- this table is expected to be empty for most
 * organizations right now, so the honest-empty state is the common case,
 * not a bug.
 *
 * Executive Intelligence Architecture pass (Phase 3): opens on the single
 * highest-priority real insight as a stated headline instead of a labeled
 * card, and gains the same Metric-based evidence strip Layers 1 and 2
 * already use -- one visual system, not three. The dominant Service
 * Performance radar (added in the previous pass) is unchanged in both
 * logic and position. No query, no data shape, and no honest-empty branch
 * changed; only composition did.
 */
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Package,
  MapPin,
  Activity,
  Gauge,
  MessageSquare,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  Lightbulb,
  Star,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip } from "recharts";
import { useOicFocusTarget } from "@/pages/oic/useOicFocus";
import { Metric } from "./Metric";

function EvidenceStrip({ children }: { children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-5">
          <Gauge className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--oic-text-muted)]">Evidence</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">{children}</div>
      </CardContent>
    </Card>
  );
}

// Cross-layer deep-link landing (Command Center Dossier, section D): wraps a
// SectionCard so the Executive Command Center's attention feed can scroll
// straight to the real evidence behind a flagged item, not just this page in
// general. Purely a visual/scroll affordance over data this panel already
// fetches -- no new query.
function FocusTarget({ focusKey, children }: { focusKey: string; children: React.ReactNode }) {
  const { ref, isFocused } = useOicFocusTarget(focusKey);
  return (
    <div ref={ref} className="rounded-2xl transition-shadow" style={isFocused ? { boxShadow: "0 0 0 2px var(--oic-primary)" } : undefined}>
      {children}
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  provenance,
  children,
}: {
  icon: React.ElementType;
  title: string;
  provenance: { label: string; tone: "live" | "empty" };
  children: React.ReactNode;
}) {
  return (
    <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "var(--oic-primary-fg)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-[var(--oic-text)]">{title}</h2>
          </div>
          <Badge
            className={cn(
              "text-[10px] font-bold uppercase tracking-wider shrink-0",
              provenance.tone === "live"
                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                : "bg-[var(--oic-border)] text-[var(--oic-text-muted)] border border-[var(--oic-border)]"
            )}
          >
            {provenance.label}
          </Badge>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-[var(--oic-text-muted)] leading-relaxed">{children}</p>;
}

// Only real, named numeric dimensions from ops_service_performance -- no
// invented "reliability"/"timeliness" labels beyond what these columns
// already mean. Falls back to uptimePct when operationalStabilityPct is
// absent, since either is a legitimate real stability signal.
function buildRadarData(period: any): Array<{ axis: string; value: number }> {
  const stability = period.operationalStabilityPct ?? period.uptimePct;
  const rows: Array<{ axis: string; value: number | null | undefined }> = [
    { axis: "SLA compliance", value: period.slaCompliancePct },
    { axis: "Resolution quality", value: period.resolutionQualityScore },
    { axis: "Stability", value: stability },
    { axis: "Completion rate", value: period.completionRatePct },
    { axis: "Citizen effort", value: period.citizenEffortScore },
  ];
  return rows.filter((r) => r.value != null).map((r) => ({ axis: r.axis, value: Number(r.value) }));
}

export function OperationsServiceIntelligencePanel({ organizationSlug }: { organizationSlug?: string } = {}) {
  // Operational/catalogue data doesn't change second-to-second -- a short
  // default staleTime just meant an extra refetch on every remount/refocus.
  const { data, isLoading, isError, refetch } = trpc.ops.getMyOrganizationOperations.useQuery(
    organizationSlug ? { organizationSlug } : undefined,
    { staleTime: 60_000 }
  );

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
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-[var(--oic-text)] font-medium">Couldn't load Operations & Service intelligence right now.</p>
          <p className="text-xs text-[var(--oic-text-muted)]">This is a connection problem, not a sign there's nothing to show.</p>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => refetch()}>
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-8">
          <p className="text-sm text-[var(--oic-text-muted)]">
            Operations & Service intelligence isn't available right now — this organization couldn't be resolved.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { offeringLandscape, geographicOperations, operationalStatus, servicePerformance, trend, serviceExperience, bottlenecks, insights } = data;
  const latestPeriod = servicePerformance.periods?.[0];
  const radarData = latestPeriod ? buildRadarData(latestPeriod) : [];
  const [headline, ...supportingInsights] = insights;

  return (
    <div className="space-y-8">
      {/* Hero: the single highest-priority real, mechanically-generated
          insight stated as a headline -- same "signal first" move Layers 1
          and 2 open on, not a separately-labeled card competing with the
          dominant surface below for attention. */}
      <div className="space-y-1">
        <h1 className="font-display text-[22px] sm:text-[26px] font-bold leading-tight text-[var(--oic-text)]">
          {headline ?? "No operational signals to summarize yet."}
        </h1>
        <p className="text-sm text-[var(--oic-text-muted)]">
          How well this organization is serving the demand it has — its own on-file catalogue, real operational status, and real service-performance telemetry, never simulated.
        </p>
      </div>

      <EvidenceStrip>
        <Metric label="Services & products" value={offeringLandscape.total} sub={`${geographicOperations.total} location(s) on file`} />
        <Metric
          label="Operational status"
          value={operationalStatus.dataStatus === "observed" ? operationalStatus.status.operationalStatus : "—"}
          sub={operationalStatus.dataStatus === "observed" ? undefined : "not yet recorded"}
        />
        <Metric label="Open bottlenecks" value={bottlenecks.total} sub={bottlenecks.total > 0 ? "needs attention" : "none recorded"} />
        <Metric
          label="Performance trend"
          value={
            <span className="inline-flex items-center gap-1 text-base">
              {trend.direction === "improving" && <TrendingUp className="w-4 h-4 text-emerald-500" />}
              {trend.direction === "declining" && <TrendingDown className="w-4 h-4 text-red-500" />}
              {(trend.direction === "stable" || trend.direction === "insufficient_data") && <Minus className="w-4 h-4 text-[var(--oic-text-muted)]" />}
              <span className="capitalize">{trend.direction.replace("_", " ")}</span>
            </span>
          }
        />
      </EvidenceStrip>

      {supportingInsights.length > 0 && (
        <Card className="rounded-2xl border" style={{ borderColor: "var(--oic-primary-fg)", backgroundColor: "color-mix(in srgb, var(--oic-primary) 10%, var(--oic-card))" }}>
          <CardContent className="p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4" style={{ color: "var(--oic-primary-fg)" }} />
              <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--oic-primary-fg)" }}>Also worth knowing</h2>
            </div>
            <ul className="space-y-1.5">
              {supportingInsights.map((insight, i) => (
                <li key={i} className="text-sm text-[var(--oic-text)] leading-relaxed flex gap-2">
                  <span style={{ color: "var(--oic-primary-fg)" }}>•</span>
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Dominant surface: the richest real visual on this screen (the
          performance radar) gets a full-width row of its own, per the
          dossier's "different intelligence needs different representation"
          principle -- not a quarter of an equal-weight grid cell. */}
      <FocusTarget focusKey="performance">
      <SectionCard icon={Gauge} title="Service Performance" provenance={{ label: servicePerformance.dataStatus === "calculated" ? `${servicePerformance.periods.length} period(s)` : "Not yet connected", tone: servicePerformance.dataStatus === "calculated" ? "live" : "empty" }}>
        {servicePerformance.dataStatus === "unavailable" ? (
          <EmptyNote>
            No service performance has been recorded — completion rates, wait times, and SLA compliance
            are not yet available for this organization.
          </EmptyNote>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6 items-center">
            {radarData.length >= 3 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="var(--oic-border)" />
                    <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11, fill: "var(--oic-text-muted)" }} />
                    <PolarRadiusAxis tick={{ fontSize: 9, fill: "var(--oic-text-muted)" }} axisLine={false} />
                    <Tooltip contentStyle={{ background: "var(--oic-card)", border: "1px solid var(--oic-border)", borderRadius: 8, fontSize: 11, color: "var(--oic-text)" }} />
                    <Radar dataKey="value" stroke="var(--oic-primary)" fill="var(--oic-primary)" fillOpacity={0.25} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyNote>The latest recorded period doesn't have enough scored dimensions yet for a performance radar.</EmptyNote>
            )}
            <div className="space-y-3 md:w-48">
              <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: trend.direction === "improving" ? "#34d399" : trend.direction === "declining" ? "#f87171" : "var(--oic-text-muted)" }}>
                {trend.direction === "improving" && <TrendingUp className="w-3.5 h-3.5" />}
                {trend.direction === "declining" && <TrendingDown className="w-3.5 h-3.5" />}
                {trend.direction === "stable" && <Minus className="w-3.5 h-3.5" />}
                <span className="capitalize">{trend.direction.replace("_", " ")}</span>
              </div>
              {servicePerformance.periods.slice(0, 3).map((p: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-xs border-b border-[var(--oic-border)] pb-1.5">
                  <span className="text-[var(--oic-text-muted)]">{p.periodStart ? new Date(p.periodStart).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "—"}</span>
                  <span className="font-bold text-[var(--oic-text)]">{p.completionRatePct != null ? `${Number(p.completionRatePct).toFixed(0)}%` : "—"}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </SectionCard>
      </FocusTarget>

      {/* Attention row: the two cards the Command Center's attention feed
          actually links to -- paired together since both answer "is
          something wrong right now," distinct from the catalogue data
          below. */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <FocusTarget focusKey="status">
        <SectionCard icon={Activity} title="Operational Status" provenance={{ label: operationalStatus.dataStatus === "observed" ? "Recorded" : "Not yet connected", tone: operationalStatus.dataStatus === "observed" ? "live" : "empty" }}>
          {operationalStatus.dataStatus === "unavailable" ? (
            <EmptyNote>
              No operational status has ever been recorded for this organization. HAKI's operational status
              layer (ops_entity_status) is real and generic, but no status has been submitted for this
              organization yet.
            </EmptyNote>
          ) : (
            <div className="space-y-2 text-xs text-[var(--oic-text-muted)]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--oic-text-muted)]">Status</span>
                <span className="font-bold text-[var(--oic-text)]">{operationalStatus.status.operationalStatus}</span>
              </div>
              {operationalStatus.status.availabilityPct != null && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--oic-text-muted)]">Availability</span>
                  <span className="font-bold text-[var(--oic-text)]">{operationalStatus.status.availabilityPct}%</span>
                </div>
              )}
              {operationalStatus.status.operationalConfidence != null && (
                <div className="flex items-center justify-between">
                  <span className="text-[var(--oic-text-muted)]">Confidence</span>
                  <span className="font-bold text-[var(--oic-text)]">{operationalStatus.status.operationalConfidence}%</span>
                </div>
              )}
            </div>
          )}
        </SectionCard>
        </FocusTarget>

        <FocusTarget focusKey="bottlenecks">
        <SectionCard icon={AlertTriangle} title="Bottlenecks" provenance={{ label: bottlenecks.total > 0 ? `${bottlenecks.total} active` : "None recorded", tone: bottlenecks.total > 0 ? "live" : "empty" }}>
          {bottlenecks.total === 0 ? (
            <EmptyNote>No warning-level or higher operational signals are on file for this organization.</EmptyNote>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {bottlenecks.list.map((s: any) => (
                <div key={s.id} className="text-xs text-[var(--oic-text-muted)] border-b border-[var(--oic-border)] pb-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold truncate text-[var(--oic-text)]">{s.title}</span>
                    <Badge className={cn("text-[9px] shrink-0 ml-2", s.severity === "critical" || s.severity === "emergency" ? "bg-red-500/10 text-red-400 border border-red-500/30" : "bg-amber-500/10 text-amber-400 border border-amber-500/30")}>
                      {s.severity}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
        </FocusTarget>
      </div>

      {/* Catalogue row: the organization's own on-file data -- real, but
          supporting context rather than attention-worthy on its own. */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard icon={Package} title="Service & Offering Landscape" provenance={{ label: offeringLandscape.total > 0 ? "On file" : "Empty", tone: offeringLandscape.total > 0 ? "live" : "empty" }}>
          {offeringLandscape.total === 0 ? (
            <EmptyNote>No services or products are published yet.</EmptyNote>
          ) : (
            <>
              <div className="flex gap-4 text-center">
                <div className="flex-1">
                  <div className="text-2xl font-black text-[var(--oic-text)]">{offeringLandscape.byType.service}</div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--oic-text-muted)]">Services</div>
                </div>
                <div className="flex-1">
                  <div className="text-2xl font-black text-[var(--oic-text)]">{offeringLandscape.byType.product}</div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--oic-text-muted)]">Products</div>
                </div>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {offeringLandscape.list.slice(0, 8).map((o: any) => (
                  <div key={o.id} className="text-xs text-[var(--oic-text-muted)] flex items-center justify-between border-b border-[var(--oic-border)] pb-1.5">
                    <span className="truncate">{o.offeringName}</span>
                    <Badge variant="outline" className="text-[9px] border-[var(--oic-border)] text-[var(--oic-text-muted)] shrink-0 ml-2">{o.offeringType}</Badge>
                  </div>
                ))}
              </div>
            </>
          )}
        </SectionCard>

        <SectionCard icon={MapPin} title="Geographic Operations" provenance={{ label: geographicOperations.total > 0 ? "On file" : "Empty", tone: geographicOperations.total > 0 ? "live" : "empty" }}>
          {geographicOperations.total === 0 ? (
            <EmptyNote>No locations are published yet.</EmptyNote>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {geographicOperations.list.map((l: any) => (
                <div key={l.id} className="text-xs text-[var(--oic-text-muted)] border-b border-[var(--oic-border)] pb-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold truncate text-[var(--oic-text)]">{l.locationName}</span>
                    <Badge variant="outline" className="text-[9px] border-[var(--oic-border)] text-[var(--oic-text-muted)] shrink-0 ml-2">{l.locationType}</Badge>
                  </div>
                  {(l.town || l.county) && <div className="text-[var(--oic-text-muted)] opacity-80">{[l.town, l.county].filter(Boolean).join(", ")}</div>}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      {/* E: Service Experience -- full width, closing the page: two
          distinct real sources (citizen feedback + platform telemetry)
          get room to be read as separate signals, not squeezed into a
          half-grid cell. */}
      <SectionCard icon={MessageSquare} title="Service Experience" provenance={{ label: serviceExperience.citizenFeedback.total > 0 ? "Recorded" : "Empty", tone: serviceExperience.citizenFeedback.total > 0 ? "live" : "empty" }}>
        {serviceExperience.citizenFeedback.total === 0 ? (
          <EmptyNote>No citizen feedback has been submitted for this organization yet.</EmptyNote>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              <span className="text-lg font-black text-[var(--oic-text)]">{serviceExperience.citizenFeedback.avgRating}</span>
              <span className="text-xs text-[var(--oic-text-muted)]">/ 5 across {serviceExperience.citizenFeedback.total} report(s)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(serviceExperience.citizenFeedback.byExperienceType).filter(([, c]) => (c as number) > 0).map(([type, count]) => (
                <Badge key={type} variant="outline" className="text-[9px] border-[var(--oic-border)] text-[var(--oic-text-muted)] capitalize">{type}: {count as number}</Badge>
              ))}
            </div>
          </div>
        )}
        {serviceExperience.operationalTelemetry.dataStatus === "unavailable" && (
          <p className="text-[10px] text-[var(--oic-text-muted)] opacity-80 pt-1 border-t border-[var(--oic-border)]">
            Platform-wide operational telemetry (ops_citizen_experiences) has no records for this organization yet.
          </p>
        )}
      </SectionCard>

      <p className="text-[11px] text-[var(--oic-text-muted)] opacity-80 text-center">
        No simulated data is shown here. Every figure above is either the organization's own on-file catalogue,
        real citizen feedback, or real operational telemetry — sections without recorded data say so explicitly.
      </p>
    </div>
  );
}
