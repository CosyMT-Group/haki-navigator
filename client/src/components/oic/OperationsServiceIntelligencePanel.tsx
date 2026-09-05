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
 * correct, a simulated one is not.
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
    <Card className="rounded-2xl border-slate-200 bg-white">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-900">{title}</h2>
          </div>
          <Badge
            className={cn(
              "text-[10px] font-bold uppercase tracking-wider shrink-0",
              provenance.tone === "live"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-slate-100 text-slate-500 border border-slate-200"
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
  return <p className="text-xs text-slate-400 leading-relaxed">{children}</p>;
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
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-2xl border-red-200 bg-white">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-slate-700 font-medium">Couldn't load Operations & Service intelligence right now.</p>
          <p className="text-xs text-slate-400">This is a connection problem, not a sign there's nothing to show.</p>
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
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8">
          <p className="text-sm text-slate-500">
            Operations & Service intelligence isn't available right now — this organization couldn't be resolved.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { offeringLandscape, geographicOperations, operationalStatus, servicePerformance, trend, serviceExperience, bottlenecks, insights } = data;

  return (
    <div className="space-y-4">
      {/* I: Operational Insights — summary first, evidence below */}
      <Card className="rounded-2xl border" style={{ borderColor: "var(--oic-primary)", backgroundColor: "color-mix(in srgb, var(--oic-primary) 6%, white)" }}>
        <CardContent className="p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider" style={{ color: "var(--oic-primary)" }}>Operational Insights</h2>
          </div>
          {insights.length === 0 ? (
            <EmptyNote>No operational signals to summarize yet.</EmptyNote>
          ) : (
            <ul className="space-y-1.5">
              {insights.map((insight, i) => (
                <li key={i} className="text-sm text-slate-700 leading-relaxed flex gap-2">
                  <span style={{ color: "var(--oic-primary)" }}>•</span>
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* A: Service/Offering Landscape */}
        <SectionCard icon={Package} title="Service & Offering Landscape" provenance={{ label: offeringLandscape.total > 0 ? "On file" : "Empty", tone: offeringLandscape.total > 0 ? "live" : "empty" }}>
          {offeringLandscape.total === 0 ? (
            <EmptyNote>No services or products are published yet.</EmptyNote>
          ) : (
            <>
              <div className="flex gap-4 text-center">
                <div className="flex-1">
                  <div className="text-2xl font-black text-slate-900">{offeringLandscape.byType.service}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Services</div>
                </div>
                <div className="flex-1">
                  <div className="text-2xl font-black text-slate-900">{offeringLandscape.byType.product}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Products</div>
                </div>
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {offeringLandscape.list.slice(0, 8).map((o: any) => (
                  <div key={o.id} className="text-xs text-slate-600 flex items-center justify-between border-b border-slate-100 pb-1.5">
                    <span className="truncate">{o.offeringName}</span>
                    <Badge variant="outline" className="text-[9px] border-slate-200 text-slate-400 shrink-0 ml-2">{o.offeringType}</Badge>
                  </div>
                ))}
              </div>
            </>
          )}
        </SectionCard>

        {/* G: Geographic Operations */}
        <SectionCard icon={MapPin} title="Geographic Operations" provenance={{ label: geographicOperations.total > 0 ? "On file" : "Empty", tone: geographicOperations.total > 0 ? "live" : "empty" }}>
          {geographicOperations.total === 0 ? (
            <EmptyNote>No locations are published yet.</EmptyNote>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {geographicOperations.list.map((l: any) => (
                <div key={l.id} className="text-xs text-slate-600 border-b border-slate-100 pb-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold truncate text-slate-800">{l.locationName}</span>
                    <Badge variant="outline" className="text-[9px] border-slate-200 text-slate-400 shrink-0 ml-2">{l.locationType}</Badge>
                  </div>
                  {(l.town || l.county) && <div className="text-slate-400">{[l.town, l.county].filter(Boolean).join(", ")}</div>}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* B: Operational Status */}
        <SectionCard icon={Activity} title="Operational Status" provenance={{ label: operationalStatus.dataStatus === "observed" ? "Recorded" : "Not yet connected", tone: operationalStatus.dataStatus === "observed" ? "live" : "empty" }}>
          {operationalStatus.dataStatus === "unavailable" ? (
            <EmptyNote>
              No operational status has ever been recorded for this organization. HAKI's operational status
              layer (ops_entity_status) is real and generic, but no status has been submitted for this
              organization yet.
            </EmptyNote>
          ) : (
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Status</span>
                <span className="font-bold text-slate-900">{operationalStatus.status.operationalStatus}</span>
              </div>
              {operationalStatus.status.availabilityPct != null && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Availability</span>
                  <span className="font-bold text-slate-900">{operationalStatus.status.availabilityPct}%</span>
                </div>
              )}
              {operationalStatus.status.operationalConfidence != null && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Confidence</span>
                  <span className="font-bold text-slate-900">{operationalStatus.status.operationalConfidence}%</span>
                </div>
              )}
            </div>
          )}
        </SectionCard>

        {/* C/D: Service Performance & Performance Metrics */}
        <SectionCard icon={Gauge} title="Service Performance" provenance={{ label: servicePerformance.dataStatus === "calculated" ? `${servicePerformance.periods.length} period(s)` : "Not yet connected", tone: servicePerformance.dataStatus === "calculated" ? "live" : "empty" }}>
          {servicePerformance.dataStatus === "unavailable" ? (
            <EmptyNote>
              No service performance has been recorded — completion rates, wait times, and SLA compliance
              are not yet available for this organization.
            </EmptyNote>
          ) : (
            <div className="space-y-2">
              {servicePerformance.periods.slice(0, 3).map((p: any, i: number) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">{p.periodStart ? new Date(p.periodStart).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "—"}</span>
                  <span className="font-bold text-slate-900">{p.completionRatePct != null ? `${Number(p.completionRatePct).toFixed(0)}% completion` : "—"}</span>
                </div>
              ))}
              <div className="flex items-center gap-1.5 pt-1 text-[10px] text-slate-400">
                {trend.direction === "improving" && <TrendingUp className="w-3 h-3 text-emerald-500" />}
                {trend.direction === "declining" && <TrendingDown className="w-3 h-3 text-red-500" />}
                {trend.direction === "stable" && <Minus className="w-3 h-3 text-slate-400" />}
                <span className="capitalize">{trend.direction.replace("_", " ")}</span>
              </div>
            </div>
          )}
        </SectionCard>

        {/* E: Service Experience */}
        <SectionCard icon={MessageSquare} title="Service Experience" provenance={{ label: serviceExperience.citizenFeedback.total > 0 ? "Recorded" : "Empty", tone: serviceExperience.citizenFeedback.total > 0 ? "live" : "empty" }}>
          {serviceExperience.citizenFeedback.total === 0 ? (
            <EmptyNote>No citizen feedback has been submitted for this organization yet.</EmptyNote>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" />
                <span className="text-lg font-black text-slate-900">{serviceExperience.citizenFeedback.avgRating}</span>
                <span className="text-xs text-slate-400">/ 5 across {serviceExperience.citizenFeedback.total} report(s)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(serviceExperience.citizenFeedback.byExperienceType).filter(([, c]) => (c as number) > 0).map(([type, count]) => (
                  <Badge key={type} variant="outline" className="text-[9px] border-slate-200 text-slate-500 capitalize">{type}: {count as number}</Badge>
                ))}
              </div>
            </div>
          )}
          {serviceExperience.operationalTelemetry.dataStatus === "unavailable" && (
            <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-100">
              Platform-wide operational telemetry (ops_citizen_experiences) has no records for this organization yet.
            </p>
          )}
        </SectionCard>

        {/* F: Bottlenecks */}
        <SectionCard icon={AlertTriangle} title="Bottlenecks" provenance={{ label: bottlenecks.total > 0 ? `${bottlenecks.total} active` : "None recorded", tone: bottlenecks.total > 0 ? "live" : "empty" }}>
          {bottlenecks.total === 0 ? (
            <EmptyNote>No warning-level or higher operational signals are on file for this organization.</EmptyNote>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {bottlenecks.list.map((s: any) => (
                <div key={s.id} className="text-xs text-slate-600 border-b border-slate-100 pb-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold truncate text-slate-800">{s.title}</span>
                    <Badge className={cn("text-[9px] shrink-0 ml-2", s.severity === "critical" || s.severity === "emergency" ? "bg-red-50 text-red-700 border border-red-200" : "bg-amber-50 text-amber-700 border border-amber-200")}>
                      {s.severity}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        No simulated data is shown here. Every figure above is either the organization's own on-file catalogue,
        real citizen feedback, or real operational telemetry — sections without recorded data say so explicitly.
      </p>
    </div>
  );
}
