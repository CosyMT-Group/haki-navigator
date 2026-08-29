/**
 * OIC — Intelligence & Forecasts.
 *
 * Master directive §14: never blur Observed / Derived / Predicted /
 * Recommended. Observed and Recommended are real here (real rows from
 * Operations/Trust, mechanically translated into next actions). Predicted
 * is honestly absent -- ops_analytics_snapshots (the only table that could
 * hold time-series depth for forecasting) has zero rows for every
 * organization; building a forecast without history would be fabrication,
 * not intelligence.
 */
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight, CheckCircle2, Eye, Lightbulb, Compass, AlertTriangle, RefreshCw } from "lucide-react";
import { Link } from "wouter";

function Layer({ icon: Icon, label, tone }: { icon: React.ElementType; label: string; tone: string }) {
  return (
    <Badge className={`text-[10px] font-bold uppercase tracking-wider border gap-1 ${tone}`}>
      <Icon className="h-3 w-3" />{label}
    </Badge>
  );
}

export function IntelligenceForecastsPanel({ organizationId, organizationSlug }: { organizationId: number; organizationSlug: string }) {
  // Aggregate operations/trust telemetry, not second-by-second data -- a
  // short default staleTime just meant an extra refetch on every
  // remount/refocus.
  const queryOptions = { staleTime: 60_000 };
  const ops = trpc.ops.getMyOrganizationOperations.useQuery({ organizationSlug }, queryOptions);
  const trust = trpc.ops.getOrganisationTrustProfile.useQuery({ entityType: "business_profile", entityId: organizationId }, queryOptions);

  if (ops.isLoading || trust.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (ops.isError || trust.isError) {
    return (
      <Card className="rounded-2xl border-red-200 bg-white">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="w-6 h-6 text-red-500 mx-auto" />
          <p className="text-sm text-slate-700 font-medium">Couldn't load intelligence right now.</p>
          <p className="text-xs text-slate-400">This is a connection problem, not a sign there's nothing to show.</p>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => { ops.refetch(); trust.refetch(); }}>
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!ops.data || !trust.data) {
    return (
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8"><p className="text-sm text-slate-500">Intelligence isn't available right now — this organization couldn't be resolved.</p></CardContent>
      </Card>
    );
  }

  const { bottlenecks, offeringLandscape, geographicOperations } = ops.data;
  const { trend, recentSignals } = trust.data;
  const qs = `?org=${encodeURIComponent(organizationSlug)}`;

  type Action = { observed: string; derived?: string; recommendation: string; href: string; cta: string };
  const actions: Action[] = [];

  if (bottlenecks.total > 0) {
    actions.push({
      observed: `${bottlenecks.total} operational bottleneck(s) currently on file with warning severity or higher.`,
      recommendation: "Resolve open operational bottlenecks.",
      href: `/business/intelligence/services-performance${qs}`,
      cta: "Review",
    });
  }
  const unreviewed = recentSignals.filter((s) => s.reviewStatus === "pending" || !s.reviewStatus);
  if (unreviewed.length > 0) {
    actions.push({
      observed: `${unreviewed.length} signal(s) reported in the last 30 days have not been reviewed.`,
      recommendation: "Review pending trust signals.",
      href: `/business/intelligence/customers-journeys${qs}`,
      cta: "Review",
    });
  }
  if (trend.direction === "declining") {
    actions.push({
      observed: "Service completion rate is trending down vs. the prior period.",
      derived: "The decline is concentrated in the most recent measured period, not a long-run pattern (insufficient history to say more).",
      recommendation: "Investigate the recent performance decline.",
      href: `/business/intelligence/services-performance${qs}`,
      cta: "View trend",
    });
  }
  if (offeringLandscape.total === 0) {
    actions.push({
      observed: "No services or products are on file.",
      recommendation: "Publish a service or product catalogue — HAKI cannot generate intelligence for offerings that don't exist.",
      href: "/business/dashboard",
      cta: "Add offerings",
    });
  }
  if (geographicOperations.total === 0) {
    actions.push({
      observed: "No locations are on file.",
      recommendation: "Publish at least one location.",
      href: "/business/dashboard",
      cta: "Add a location",
    });
  }

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-6 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Layer icon={Eye} label="Observed" tone="bg-slate-100 text-slate-600 border-slate-200" />
            <Layer icon={Lightbulb} label="Derived" tone="bg-blue-50 text-blue-700 border-blue-200" />
            <Layer icon={Compass} label="Recommended" tone="bg-emerald-50 text-emerald-700 border-emerald-200" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            <span className="font-bold text-slate-500">Predicted</span> is not shown for this organization. Forecasting requires real historical
            depth this platform doesn't have yet for any organization (no populated time-series snapshots exist) — showing a number here would be
            fabricated, not intelligence. Everything below is a mechanical, traceable translation of real evidence into next actions.
          </p>
        </CardContent>
      </Card>

      {actions.length === 0 ? (
        <Card className="rounded-2xl border-slate-200 bg-white">
          <CardContent className="p-8 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            <p className="text-sm text-slate-700">No evidence-backed action items right now — nothing flagged across operations or trust.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {actions.map((a, i) => (
            <Card key={i} className="rounded-2xl border-slate-200 bg-white">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start gap-2">
                  <Layer icon={Eye} label="Observed" tone="bg-slate-100 text-slate-600 border-slate-200" />
                  <p className="text-xs text-slate-600 flex-1">{a.observed}</p>
                </div>
                {a.derived && (
                  <div className="flex items-start gap-2">
                    <Layer icon={Lightbulb} label="Derived" tone="bg-blue-50 text-blue-700 border-blue-200" />
                    <p className="text-xs text-slate-600 flex-1">{a.derived}</p>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 pt-1">
                  <div className="flex items-start gap-2 min-w-0">
                    <Layer icon={Compass} label="Recommended" tone="bg-emerald-50 text-emerald-700 border-emerald-200" />
                    <p className="text-sm font-bold text-slate-900 flex-1">{a.recommendation}</p>
                  </div>
                  <Link href={a.href} className="shrink-0 inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl" style={{ backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" }}>
                    {a.cta}<ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
