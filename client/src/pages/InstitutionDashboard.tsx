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

  if (isLoading) return <AppLayout><div className="p-8 animate-pulse space-y-4" role="status" aria-label="Loading institution dashboard"><div className="h-12 w-3/4 bg-slate-200 rounded"></div></div></AppLayout>;
  
  if (!data) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-6" role="alert" aria-labelledby="institution-access-heading">
          <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto">
            <Building2 className="w-10 h-10 text-slate-400" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 id="institution-access-heading" className="text-3xl font-black uppercase tracking-tight">Access Restricted</h1>
            <p className="text-slate-500 text-lg max-w-md mx-auto">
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
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8" aria-labelledby="institution-dashboard-heading">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center text-white">
                <Building2 className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="uppercase text-[10px] font-bold py-0">
                    {institution.institutionType.replace("_", " ")}
                  </Badge>
                  {institution.isVerified && (
                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none gap-1 py-0.5 text-[10px] font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 fill-emerald-500" aria-hidden="true" />
                      Verified Profile
                    </Badge>
                  )}
                </div>
                <h1 id="institution-dashboard-heading" className="text-3xl font-black uppercase tracking-tight">{institution.name}</h1>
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
        <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-start gap-3">
              <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs font-medium text-indigo-900 leading-relaxed">
            <span className="font-black uppercase tracking-wider mr-2">Operational Dashboard:</span>
            This view is for internal institutional management only. Service catalogue and metric data is not visible to the public until explicitly approved for publication in the public transparency hub.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content: Service Catalogue */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                <Activity className="w-5 h-5 text-rose-600" aria-hidden="true" />
                Service Catalogue
              </h2>
              <Button size="sm" className="bg-slate-900 hover:bg-slate-800 font-bold uppercase tracking-wider gap-2">
                <Plus className="w-4 h-4" />
                Add Service
              </Button>
            </div>

            <Card className="surface-panel shadow-none overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <caption className="sr-only">Institution service catalogue</caption>
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th scope="col" className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Service Name</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Category</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Delivery Time</th>
                      <th scope="col" className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                      <th className="px-6 py-4 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {catalogue.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-medium italic">
                          No services listed in catalogue yet.
                        </td>
                      </tr>
                    ) : (
                      catalogue.map((service) => (
                        <tr key={service.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">{service.serviceName}</div>
                            <div className="text-[10px] text-slate-400 font-bold uppercase">{service.serviceChannel}</div>
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="secondary" className="text-[10px] font-bold py-0">
                              {service.serviceCategory || "Uncategorized"}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-xs font-bold text-slate-600">
                            {service.statedDeliveryTimeLabel || "Not stated"}
                          </td>
                          <td className="px-6 py-4">
                            {service.isActive ? (
                              <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-black uppercase">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Active
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-slate-400 text-[10px] font-black uppercase">
                                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                Inactive
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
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
                <BarChart3 className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                Performance
              </h2>
              <Button variant="outline" size="sm" className="font-bold uppercase tracking-wider gap-2">
                <Plus className="w-4 h-4" />
                Metric
              </Button>
            </div>

            <Card className="surface-panel shadow-none overflow-hidden">
              <CardHeader className="p-4 bg-slate-50 border-b border-slate-200 flex flex-row items-center justify-between">
                <h3 id="institution-observations-heading" className="text-xs font-black uppercase tracking-widest text-slate-400">Recent Observations</h3>
                <History className="w-4 h-4 text-slate-300" aria-hidden="true" />
              </CardHeader>
              <CardContent className="p-0 divide-y divide-slate-100">
                {observations.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs font-medium italic">
                    No metric observations recorded.
                  </div>
                ) : (
                  observations.map(({ metric_observations: obs, service_metric_definitions: def }) => (
                    <div key={obs.id} className="p-4 space-y-2 hover:bg-slate-50 transition-colors">
                      <div className="flex justify-between items-start">
                        <div className="space-y-0.5">
                          <div className="text-xs font-black uppercase text-slate-900">{def.metricName}</div>
                          <div className="text-[10px] font-bold text-slate-400 uppercase">
                            {format(new Date(obs.observationDate), "MMM d, yyyy")}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-black text-indigo-600">
                            {parseFloat(obs.observedValue as string).toLocaleString()}
                            <span className="text-[10px] ml-1 text-slate-400 uppercase">{def.unit}</span>
                          </div>
                          <Badge className={cn(
                            "text-[8px] font-bold uppercase py-0 px-1",
                            obs.dataQualityState === "verified" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                          )}>
                            {obs.dataQualityState}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-500 italic">
                        Source: {def.collectionMethod.replace("_", " ")}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 gap-3">
              <Button className="h-14 bg-indigo-600 hover:bg-indigo-700 font-black uppercase tracking-wider">
                Record New Observation
              </Button>
              <Button variant="outline" className="h-14 border-slate-200 font-black uppercase tracking-wider">
                Correction Requests
              </Button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
