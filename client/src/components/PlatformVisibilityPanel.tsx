import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, AlertTriangle, Activity, GitMerge, Layers, ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";

function StatusBadge({ status }: { status?: string }) {
  const verified = Boolean(status && /(VERIFIED|FROZEN|COMPLETED|APPROVED)/i.test(status));
  return (
    <Badge className={verified ? "bg-emerald-100 text-emerald-800 border-emerald-300" : "bg-amber-100 text-amber-800 border-amber-300"}>
      {verified ? <CheckCircle2 className="h-3 w-3 mr-1" /> : <AlertTriangle className="h-3 w-3 mr-1" />}
      {status || "Loading"}
    </Badge>
  );
}

export default function PlatformVisibilityPanel() {
  const acp = trpc.acp.verifyArchitectureBaseline.useQuery(undefined, { staleTime: 60_000 });
  const upr = trpc.upr.verifyUprBaseline.useQuery(undefined, { staleTime: 60_000 });
  const clcf = trpc.clcf.getLifeCoverageAudit.useQuery(undefined, { staleTime: 60_000 });
  const pel = trpc.pel.verifyPlatformIntegration.useQuery(undefined, { staleTime: 60_000 });

  const cards = [
    {
      key: "acp",
      title: "Architecture Constitution",
      icon: ShieldCheck,
      status: acp.data?.status,
      detail: acp.data ? `${acp.data.auditSummary.constitutionsCount} constitutions · ${acp.data.auditSummary.dependencyNodesCount} dependency nodes` : "Loading architecture baseline…",
    },
    {
      key: "upr",
      title: "Universal Registry",
      icon: Layers,
      status: upr.data?.status,
      detail: upr.data ? `${upr.data.auditSummary.totalRegisteredObjects} registered objects · ${upr.data.auditSummary.duplicateCount} duplicates · ${upr.data.auditSummary.orphanCount} orphans` : "Loading registry baseline…",
    },
    {
      key: "clcf",
      title: "Life Coverage",
      icon: GitMerge,
      status: clcf.data?.status,
      detail: clcf.data ? `${clcf.data.totalLifeEventsCatalogued} life events · ${clcf.data.completeEventsCount} complete · ${clcf.data.partialEventsCount} partial · ${clcf.data.gapEventsCount} gaps` : "Loading life-coverage audit…",
    },
    {
      key: "pel",
      title: "Execution Baseline",
      icon: Activity,
      status: pel.data?.status,
      detail: pel.data ? `${pel.data.performanceMetrics.passedScenariosCount}/${pel.data.performanceMetrics.totalScenariosTested} scenarios passed · ${pel.data.performanceMetrics.averageLatencyMs}ms average` : "Loading execution baseline…",
    },
  ];

  const loading = acp.isLoading || upr.isLoading || clcf.isLoading || pel.isLoading;

  return (
    <Card className="border-indigo-200 bg-indigo-50/20">
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <GitMerge className="h-5 w-5 text-indigo-600" />
              Connected Platform Baselines
            </CardTitle>
            <CardDescription>
              Read-only visibility into the existing architecture, registry, life-coverage, and execution layers.
            </CardDescription>
          </div>
          {loading && <Skeleton className="h-6 w-28" />}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {cards.map(({ key, title, icon: Icon, status, detail }) => (
            <div key={key} className="rounded-lg border bg-background p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span className="text-sm font-semibold truncate">{title}</span>
                </div>
                <StatusBadge status={status} />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{detail}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
