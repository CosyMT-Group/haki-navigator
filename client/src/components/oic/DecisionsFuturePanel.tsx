/**
 * OIC — Decisions & Future Intelligence.
 *
 * Not a forecasting or recommendation engine -- HAKI has no predictive model
 * and building one to fill this screen would be fabrication. What's real:
 * a mechanical, traceable translation of the same evidence Executive/Trust/
 * Operations already surfaced into concrete next actions. Every item here
 * links back to the screen holding the evidence it's based on. No item
 * appears unless a real underlying row justifies it.
 */
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "wouter";

export function DecisionsFuturePanel({ organizationId, organizationSlug }: { organizationId: number; organizationSlug: string }) {
  const ops = trpc.ops.getMyOrganizationOperations.useQuery({ organizationSlug });
  const trust = trpc.ops.getOrganisationTrustProfile.useQuery({ entityType: "business_profile", entityId: organizationId });

  if (ops.isLoading || trust.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!ops.data || !trust.data) {
    return (
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8">
          <p className="text-sm text-slate-500">Decision support isn't available right now — this organization couldn't be resolved.</p>
        </CardContent>
      </Card>
    );
  }

  const { bottlenecks, offeringLandscape, geographicOperations } = ops.data;
  const { trend, recentSignals } = trust.data;
  const qs = `?org=${encodeURIComponent(organizationSlug)}`;

  type Action = { title: string; reason: string; href: string; cta: string };
  const actions: Action[] = [];

  if (bottlenecks.total > 0) {
    actions.push({
      title: "Resolve open operational bottlenecks",
      reason: `${bottlenecks.total} bottleneck(s) are currently on file with warning severity or higher.`,
      href: `/business/intelligence/services-operations${qs}`,
      cta: "Review bottlenecks",
    });
  }

  const unreviewed = recentSignals.filter((s) => s.reviewStatus === "pending" || !s.reviewStatus);
  if (unreviewed.length > 0) {
    actions.push({
      title: "Review pending trust signals",
      reason: `${unreviewed.length} signal(s) reported in the last 30 days have not been reviewed.`,
      href: `/business/intelligence/trust-risk${qs}`,
      cta: "Review signals",
    });
  }

  if (trend.direction === "declining") {
    actions.push({
      title: "Investigate the recent performance decline",
      reason: "Service completion rate is trending down compared with the prior period.",
      href: `/business/intelligence/trust-risk${qs}`,
      cta: "View trend detail",
    });
  }

  if (offeringLandscape.total === 0) {
    actions.push({
      title: "Publish a service or product catalogue",
      reason: "No services or products are on file — HAKI cannot generate any operational or trust intelligence for offerings that don't exist.",
      href: "/business/dashboard",
      cta: "Add offerings",
    });
  }

  if (geographicOperations.total === 0) {
    actions.push({
      title: "Publish at least one location",
      reason: "No locations are on file for this organization.",
      href: "/business/dashboard",
      cta: "Add a location",
    });
  }

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8 space-y-2">
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            This screen mechanically translates real evidence from Trust and Operations into next actions — it is not a forecast or a
            recommendation model. HAKI does not have enough historical data on any organization yet to responsibly predict outcomes,
            so no projections are shown here.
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
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-slate-900">{a.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{a.reason}</p>
                </div>
                <Link
                  href={a.href}
                  className="shrink-0 inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl"
                  style={{ backgroundColor: "var(--oic-primary)", color: "var(--oic-on-primary)" }}
                >
                  {a.cta}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
