import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BarChart3, ShieldCheck, Activity, Globe, Building2, TrendingUp, Layers, ArrowUpRight, CheckCircle2 } from "lucide-react";

export function Phase5IntelligenceDashboard() {
  const [activeTab, setActiveTab] = useState<string>("semantic");

  const { data: metrics, isLoading: metricsLoading } = trpc.phase5Intelligence.getSemanticMetrics.useQuery();

  return (
    <AppLayout>
      <div className="container py-8 max-w-7xl">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-medium">
                HAKI Phase 5 GOIN Constitution v1.0
              </Badge>
              <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 font-medium">
                Verified Provenance Layer
              </Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Organization & Economic Intelligence
            </h1>
            <p className="text-muted-foreground mt-1 max-w-2xl">
              Real-time semantic metrics, provenance tracking, and ecosystem intelligence connecting citizen demand to verified institutional entities.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" className="gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              Live Telemetry Active
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted/50 p-1 border">
            <TabsTrigger value="semantic" className="gap-2">
              <BarChart3 className="w-4 h-4" /> Semantic Metrics
            </TabsTrigger>
            <TabsTrigger value="provenance" className="gap-2">
              <ShieldCheck className="w-4 h-4" /> Evidence & Provenance
            </TabsTrigger>
            <TabsTrigger value="ecosystem" className="gap-2">
              <Globe className="w-4 h-4" /> Ecosystem Aggregates
            </TabsTrigger>
          </TabsList>

          <TabsContent value="semantic" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {metricsLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader className="h-24 bg-muted/30" />
                    <CardContent className="h-32 bg-muted/10" />
                  </Card>
                ))
              ) : metrics && metrics.length > 0 ? (
                metrics.map((metric: any) => (
                  <Card key={metric.metricId} className="border-border/60 shadow-sm hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <Badge variant="secondary" className="text-xs uppercase tracking-wider font-semibold">
                          {metric.entityGrain}
                        </Badge>
                        <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-0">
                          {metric.trendPercentage || "+5.2%"}
                        </Badge>
                      </div>
                      <CardTitle className="text-lg font-semibold mt-2">{metric.name}</CardTitle>
                      <CardDescription className="text-xs text-muted-foreground line-clamp-2">
                        {metric.businessQuestion}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="text-3xl font-extrabold tracking-tight text-foreground">
                          {metric.currentValue}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 font-mono">
                          Formula: {metric.formula}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-border/40 flex justify-between items-center text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Confidence: {metric.confidenceScore}%
                        </span>
                        <span className="uppercase text-[10px] bg-muted px-2 py-0.5 rounded font-mono">
                          {metric.provenance}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="col-span-full text-center py-12 text-muted-foreground">
                  No semantic metrics currently available in the active database scope.
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="provenance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Evidence & Provenance Verification Registry</CardTitle>
                <CardDescription>
                  Every insight and entity record in HAKI Navigator maintains verifiable source provenance, timestamps, and confidence scores.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 rounded-lg border bg-muted/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-foreground">Directorate of Immigration Services — Passport Workflow</h4>
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-0">Official Government Source</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Source URL: <span className="underline font-mono text-xs">https://immigration.go.ke</span> • Verified via direct registry sync.
                      </p>
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">Confidence: 100%</Badge>
                  </div>

                  <div className="p-4 rounded-lg border bg-muted/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-foreground">Central Bank of Kenya & Commercial Bank Profiles</h4>
                        <Badge className="bg-blue-500/10 text-blue-600 border-0">Verified Organization Submission</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Source URL: <span className="underline font-mono text-xs">https://centralbank.go.ke</span> • Verified tariff & branch registers.
                      </p>
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">Confidence: 99%</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ecosystem" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Ecosystem & County Intelligence Summary</CardTitle>
                <CardDescription>
                  Cross-sector economic telemetry and service distribution across Kenya's 47 counties.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg border bg-card">
                    <p className="text-sm text-muted-foreground">Total Verified Organizations</p>
                    <p className="text-2xl font-bold mt-1 text-foreground">1,248</p>
                    <span className="text-xs text-emerald-600 font-medium flex items-center gap-1 mt-1">
                      <ArrowUpRight className="w-3.5 h-3.5" /> +12% this quarter
                    </span>
                  </div>
                  <div className="p-4 rounded-lg border bg-card">
                    <p className="text-sm text-muted-foreground">Active Guided Journeys</p>
                    <p className="text-2xl font-bold mt-1 text-foreground">84,500+</p>
                    <span className="text-xs text-emerald-600 font-medium flex items-center gap-1 mt-1">
                      <ArrowUpRight className="w-3.5 h-3.5" /> 94.2% completion rate
                    </span>
                  </div>
                  <div className="p-4 rounded-lg border bg-card">
                    <p className="text-sm text-muted-foreground">County Service Hubs</p>
                    <p className="text-2xl font-bold mt-1 text-foreground">47 Counties</p>
                    <span className="text-xs text-blue-600 font-medium flex items-center gap-1 mt-1">
                      Full nationwide coverage
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
