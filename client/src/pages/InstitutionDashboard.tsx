import React from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Building2, 
  ShieldCheck, 
  ExternalLink, 
  Plus, 
  BarChart3, 
  Settings, 
  History, 
  CheckCircle2, 
  Clock, 
  Info,
  Activity,
  ArrowUpRight
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function InstitutionDashboard() {
  const { data, isLoading } = trpc.institutions.getDashboard.useQuery();

  if (isLoading) return <AppLayout><div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-muted rounded"></div></div></AppLayout>;

  if (!data) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-6">
          <div className="w-20 h-20 bg-muted rounded-3xl flex items-center justify-center mx-auto">
            <Building2 className="w-10 h-10 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-black uppercase tracking-tight">Access Restricted</h1>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">
              You are not registered as an institution administrator. If you believe this is an error, please contact the Haki Navigator governance team.
            </p>
          </div>
          <Button variant="outline" className="h-12 font-bold uppercase tracking-wider px-8">
            Contact Support
          </Button>
        </div>
      </AppLayout>
    );
  }

  const { institution, catalogue, metrics, observations } = data;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 bg-foreground rounded-2xl flex items-center justify-center text-background">
                <Building2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="uppercase text-[10px] font-bold py-0">
                    {institution.institutionType.replace("_", " ")}
                  </Badge>
                  {institution.isVerified && (
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none gap-1 py-0.5 text-[10px] font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 fill-emerald-500" />
                      Verified Profile
                    </Badge>
                  )}
                </div>
                <h1 className="text-3xl font-black uppercase tracking-tight">{institution.name}</h1>
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="h-12 font-bold uppercase tracking-wider gap-2">
              <Settings className="w-4 h-4" />
              Manage Profile
            </Button>
            {institution.websiteUrl && (
              <Button variant="ghost" className="h-12 font-bold uppercase tracking-wider gap-2" asChild>
                <a href={institution.websiteUrl} target="_blank" rel="noopener noreferrer">
                  Official Site
                  <ExternalLink className="w-4 h-4" />
                </a>
              </Button>
            )}
          </div>
        </header>

        {/* Disclaimer */}
        <div className="p-4 bg-primary/5 border border-primary/20 rounded-2xl flex items-start gap-3">
          <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-xs font-medium text-foreground leading-relaxed">
            <span className="font-black uppercase tracking-wider mr-2">Operational Dashboard:</span>
            This view is for internal institutional management only. Service catalogue and metric data is not visible to the public until explicitly approved for publication in the public transparency hub.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content: Service Catalogue */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                <Activity className="w-5 h-5 text-rose-600" />
                Service Catalogue
              </h2>
              {/* Fixed-tone dark CTA (not brand primary) -- matches the
                  equivalent "distinct admin action" treatment on
                  BusinessDashboard's Intelligence button. */}
              <Button size="sm" className="bg-foreground hover:bg-foreground/90 text-background font-bold uppercase tracking-wider gap-2">
                <Plus className="w-4 h-4" />
                Add Service
              </Button>
            </div>

            <Card className="border-border shadow-none overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-muted border-b border-border">
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Service Name</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Category</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Delivery Time</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Status</th>
                      <th className="px-6 py-4 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {catalogue.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground font-medium italic">
                          No services listed in catalogue yet.
                        </td>
                      </tr>
                    ) : (
                      catalogue.map((service) => (
                        <tr key={service.id} className="hover:bg-muted transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-bold text-foreground">{service.serviceName}</div>
                            <div className="text-[10px] text-muted-foreground font-bold uppercase">{service.serviceChannel}</div>
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="secondary" className="text-[10px] font-bold py-0">
                              {service.serviceCategory || "Uncategorized"}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-xs font-bold text-muted-foreground">
                            {service.statedDeliveryTimeLabel || "Not stated"}
                          </td>
                          <td className="px-6 py-4">
                            {service.isActive ? (
                              <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-black uppercase">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Active
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-muted-foreground text-[10px] font-black uppercase">
                                <Clock className="w-3.5 h-3.5" />
                                Inactive
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <ArrowUpRight className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Sidebar: Metrics & Observations */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                Performance
              </h2>
              <Button variant="outline" size="sm" className="font-bold uppercase tracking-wider gap-2">
                <Plus className="w-4 h-4" />
                Metric
              </Button>
            </div>

            <Card className="border-border shadow-none overflow-hidden">
              <CardHeader className="p-4 bg-muted border-b border-border flex flex-row items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Recent Observations</h3>
                <History className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="p-0 divide-y divide-border">
                {observations.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground text-xs font-medium italic">
                    No metric observations recorded.
                  </div>
                ) : (
                  observations.map(({ metric_observations: obs, service_metric_definitions: def }) => (
                    <div key={obs.id} className="p-4 space-y-2 hover:bg-muted transition-colors">
                      <div className="flex justify-between items-start">
                        <div className="space-y-0.5">
                          <div className="text-xs font-black uppercase text-foreground">{def.metricName}</div>
                          <div className="text-[10px] font-bold text-muted-foreground uppercase">
                            {format(new Date(obs.observationDate), "MMM d, yyyy")}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-black text-primary">
                            {parseFloat(obs.observedValue as string).toLocaleString()}
                            <span className="text-[10px] ml-1 text-muted-foreground uppercase">{def.unit}</span>
                          </div>
                          <Badge className={cn(
                            "text-[8px] font-bold uppercase py-0 px-1",
                            obs.dataQualityState === "verified" ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"
                          )}>
                            {obs.dataQualityState}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-[10px] text-muted-foreground italic">
                        Source: {def.collectionMethod.replace("_", " ")}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 gap-3">
              <Button className="h-14 font-black uppercase tracking-wider">
                Record New Observation
              </Button>
              <Button variant="outline" className="h-14 border-border font-black uppercase tracking-wider">
                Correction Requests
              </Button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
