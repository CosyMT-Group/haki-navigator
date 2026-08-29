/**
 * OIC — Customers & Journeys.
 *
 * Real journey-outcome telemetry (ops_citizen_experiences.outcomeType
 * already distinguishes journey_completed / journey_abandoned / integrity
 * issues) reframed as the discover→...→outcome funnel the master
 * directive describes. HAKI observes journey OUTCOMES and satisfaction
 * today, not every intermediate funnel stage (no per-step discovery/
 * compare/enquire tracking exists yet) -- that gap is disclosed honestly,
 * not filled with an invented step-by-step conversion chart.
 */
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Route, MessageSquare, AlertTriangle, HelpCircle, RefreshCw } from "lucide-react";
import { MetricProvenance } from "./MetricProvenance";

function SectionCard({ icon: Icon, title, children, provenance }: { icon: React.ElementType; title: string; children: React.ReactNode; provenance?: React.ReactNode }) {
  return (
    <Card className="rounded-2xl border-slate-200 bg-white">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "var(--oic-primary)" }} />
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-900">{title}</h2>
          </div>
          {provenance}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

export function CustomersJourneysPanel({ organizationId }: { organizationId: number }) {
  // Aggregate trust/journey telemetry, not second-by-second data -- a short
  // default staleTime just meant an extra refetch on every remount/refocus.
  const { data, isLoading, isError, refetch } = trpc.ops.getOrganisationTrustProfile.useQuery(
    { entityType: "business_profile", entityId: organizationId },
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
          <p className="text-sm text-slate-700 font-medium">Couldn't load journey intelligence right now.</p>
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
        <CardContent className="p-8"><p className="text-sm text-slate-500">Journey intelligence isn't available right now — this organization couldn't be resolved.</p></CardContent>
      </Card>
    );
  }

  const { experienceAggregates, outcomeDistribution, statisticalReliability } = data;
  const totalExp = Number(experienceAggregates?.totalExperiences ?? 0);
  const completions = Number(experienceAggregates?.completions ?? 0);
  const abandonments = Number(experienceAggregates?.abandonments ?? 0);
  const integrityAlerts = Number(experienceAggregates?.integrityAlerts ?? 0);
  const completionRate = totalExp > 0 ? Math.round((completions / totalExp) * 100) : null;

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl border-slate-200 bg-white">
        <CardContent className="p-8 space-y-2">
          <p className="text-xs text-slate-400 leading-relaxed">
            HAKI observes real journey <strong>outcomes</strong> (completed, abandoned) and citizen-reported satisfaction for this organization. It does not
            yet track every intermediate stage (discovery → understanding → comparison → enquiry) — that would require step-level event capture that
            doesn't exist on the platform yet. What's shown below is real, not a reconstructed funnel.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard
          icon={Route}
          title="Journey Outcomes"
          provenance={totalExp > 0 && <MetricProvenance kind="observed" source="ops_citizen_experiences" sample={`${totalExp} recorded experience(s)`} confidence={statisticalReliability.replace("_", " ")} />}
        >
          {totalExp === 0 ? (
            <p className="text-xs text-slate-400">No journey outcomes have been recorded for this organization yet.</p>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="text-3xl font-black text-slate-900">{completionRate}%</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">completion rate ({completions} of {totalExp})</div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Abandoned</span>
                <span className="font-bold text-slate-700">{abandonments}</span>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard icon={MessageSquare} title="Satisfaction & Effort">
          {totalExp === 0 ? (
            <p className="text-xs text-slate-400">No citizen-reported satisfaction is on file yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Avg satisfaction</span>
                <span className="font-bold text-slate-900">{experienceAggregates?.avgSatisfaction != null ? Number(experienceAggregates.avgSatisfaction).toFixed(0) : "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Avg effort</span>
                <span className="font-bold text-slate-900">{experienceAggregates?.avgEffort != null ? Number(experienceAggregates.avgEffort).toFixed(0) : "—"}</span>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard icon={AlertTriangle} title="Integrity Signals">
          <div className="text-3xl font-black text-slate-900">{integrityAlerts}</div>
          <p className="text-[10px] uppercase tracking-wider text-slate-400">reports of pressure or unofficial payment requests</p>
        </SectionCard>
      </div>

      <SectionCard icon={HelpCircle} title="Outcome Breakdown (90 days)">
        {outcomeDistribution.length === 0 ? (
          <p className="text-xs text-slate-400">No journey outcomes recorded in the last 90 days.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {outcomeDistribution.map((o) => (
              <Badge key={o.outcomeType} variant="outline" className="text-[10px] border-slate-200 text-slate-600 capitalize">
                {o.outcomeType?.replace(/_/g, " ")}: <span className="font-black ml-1">{Number(o.count)}</span>
              </Badge>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
