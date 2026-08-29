import React, { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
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
  ArrowUpRight,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const SERVICE_CHANNELS = ["in_person", "online", "phone", "hybrid", "other"] as const;
const COLLECTION_METHODS = ["self_reported", "citizen_reported", "operational_data", "survey", "other"] as const;

export default function InstitutionDashboard() {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const { data, isLoading, isError, refetch } = trpc.institutions.getDashboard.useQuery();

  const [serviceForm, setServiceForm] = useState<{ id?: number; serviceName: string; serviceCategory: string; serviceChannel: (typeof SERVICE_CHANNELS)[number]; statedDeliveryTimeLabel: string } | null>(null);
  const serviceMutation = trpc.institutions.updateServiceCatalogue.useMutation({
    onSuccess: () => {
      toast({ title: serviceForm?.id ? "Service updated" : "Service added" });
      setServiceForm(null);
      utils.institutions.getDashboard.invalidate();
    },
    onError: (err) => toast({ title: "Couldn't save this service", description: err.message, variant: "destructive" }),
  });

  const [metricForm, setMetricForm] = useState<{ metricName: string; unit: string; collectionMethod: (typeof COLLECTION_METHODS)[number] } | null>(null);
  const metricMutation = trpc.institutions.addMetricDefinition.useMutation({
    onSuccess: () => {
      toast({ title: "Metric added" });
      setMetricForm(null);
      utils.institutions.getDashboard.invalidate();
    },
    onError: (err) => toast({ title: "Couldn't add this metric", description: err.message, variant: "destructive" }),
  });

  const [observationForm, setObservationForm] = useState<{ metricDefinitionId: string; observedValue: string; observationDate: string; sourceNote: string } | null>(null);
  const observationMutation = trpc.institutions.recordObservation.useMutation({
    onSuccess: () => {
      toast({ title: "Observation recorded" });
      setObservationForm(null);
      utils.institutions.getDashboard.invalidate();
    },
    onError: (err) => toast({ title: "Couldn't record this observation", description: err.message, variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 animate-pulse">
        <div className="h-20 bg-muted rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-72 bg-muted rounded-2xl" />
          <div className="h-72 bg-muted rounded-2xl" />
        </div>
      </div>
    );
  }

  // A genuine query failure was previously indistinguishable from "you're
  // not registered as an institution admin" -- both fell through to the
  // same !data branch below.
  if (isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-20 h-20 bg-destructive/10 rounded-3xl flex items-center justify-center mx-auto">
          <AlertCircle className="w-10 h-10 text-destructive" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-black uppercase tracking-tight">Couldn't load your dashboard</h1>
          <p className="text-muted-foreground text-lg max-w-md mx-auto">This is a connection problem, not a sign of restricted access.</p>
        </div>
        <Button variant="outline" onClick={() => refetch()} className="h-12 font-bold uppercase tracking-wider px-8 gap-2">
          <RefreshCw className="w-4 h-4" /> Try again
        </Button>
      </div>
    );
  }

  if (!data) {
    return (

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
          <Link href="/support">
            <Button variant="outline" className="h-12 font-bold uppercase tracking-wider px-8">
              Contact Support
            </Button>
          </Link>
        </div>

    );
  }

  const { institution, catalogue, metrics, observations } = data;

  const submitService = () => {
    if (!serviceForm || !serviceForm.serviceName.trim()) return;
    serviceMutation.mutate({
      id: serviceForm.id,
      serviceName: serviceForm.serviceName.trim(),
      serviceCategory: serviceForm.serviceCategory.trim() || undefined,
      serviceChannel: serviceForm.serviceChannel,
      statedDeliveryTimeLabel: serviceForm.statedDeliveryTimeLabel.trim() || undefined,
    });
  };

  const submitMetric = () => {
    if (!metricForm || !metricForm.metricName.trim()) return;
    metricMutation.mutate({
      metricName: metricForm.metricName.trim(),
      unit: metricForm.unit.trim() || undefined,
      collectionMethod: metricForm.collectionMethod,
    });
  };

  const submitObservation = () => {
    if (!observationForm || !observationForm.metricDefinitionId || !observationForm.observedValue.trim()) return;
    const value = Number(observationForm.observedValue);
    if (Number.isNaN(value)) return;
    observationMutation.mutate({
      metricDefinitionId: Number(observationForm.metricDefinitionId),
      observedValue: value,
      observationDate: observationForm.observationDate || new Date().toISOString().slice(0, 10),
      sourceNote: observationForm.sourceNote.trim() || undefined,
    });
  };

  return (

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
            <Button variant="outline" disabled title="Profile editing isn't available yet — this dashboard shows your real, currently on-file information." className="h-12 font-bold uppercase tracking-wider gap-2 opacity-60">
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
              <Button
                size="sm"
                onClick={() => setServiceForm({ serviceName: "", serviceCategory: "", serviceChannel: "in_person", statedDeliveryTimeLabel: "" })}
                className="bg-foreground hover:bg-foreground/90 text-background font-bold uppercase tracking-wider gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Service
              </Button>
            </div>

            {serviceForm && (
              <Card className="border-border shadow-none">
                <CardContent className="p-4 space-y-3">
                  <div className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                    {serviceForm.id ? "Edit service" : "Add a service"}
                  </div>
                  <Input
                    placeholder="Service name"
                    value={serviceForm.serviceName}
                    onChange={(e) => setServiceForm((prev) => prev && { ...prev, serviceName: e.target.value })}
                    className="text-xs"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      placeholder="Category (e.g. Registration)"
                      value={serviceForm.serviceCategory}
                      onChange={(e) => setServiceForm((prev) => prev && { ...prev, serviceCategory: e.target.value })}
                      className="text-xs"
                    />
                    <Select value={serviceForm.serviceChannel} onValueChange={(value) => setServiceForm((prev) => prev && { ...prev, serviceChannel: value as (typeof SERVICE_CHANNELS)[number] })}>
                      <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {SERVICE_CHANNELS.map((c) => <SelectItem key={c} value={c} className="capitalize">{c.replace("_", " ")}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <Input
                    placeholder="Delivery time (e.g. 5 business days)"
                    value={serviceForm.statedDeliveryTimeLabel}
                    onChange={(e) => setServiceForm((prev) => prev && { ...prev, statedDeliveryTimeLabel: e.target.value })}
                    className="text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setServiceForm(null)} className="text-[10px] font-black uppercase">Cancel</Button>
                    <Button size="sm" disabled={!serviceForm.serviceName.trim() || serviceMutation.isPending} onClick={submitService} className="text-[10px] font-black uppercase">
                      {serviceMutation.isPending ? "Saving…" : serviceForm.id ? "Save changes" : "Add service"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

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
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setServiceForm({
                                id: service.id,
                                serviceName: service.serviceName,
                                serviceCategory: service.serviceCategory ?? "",
                                serviceChannel: service.serviceChannel as (typeof SERVICE_CHANNELS)[number],
                                statedDeliveryTimeLabel: service.statedDeliveryTimeLabel ?? "",
                              })}
                              className="h-8 w-8 p-0"
                              aria-label={`Edit ${service.serviceName}`}
                            >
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
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMetricForm({ metricName: "", unit: "", collectionMethod: "operational_data" })}
                className="font-bold uppercase tracking-wider gap-2"
              >
                <Plus className="w-4 h-4" />
                Metric
              </Button>
            </div>

            {metricForm && (
              <Card className="border-border shadow-none">
                <CardContent className="p-4 space-y-3">
                  <div className="text-xs font-black uppercase tracking-widest text-muted-foreground">Add a metric</div>
                  <Input
                    placeholder="Metric name (e.g. Average wait time)"
                    value={metricForm.metricName}
                    onChange={(e) => setMetricForm((prev) => prev && { ...prev, metricName: e.target.value })}
                    className="text-xs"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      placeholder="Unit (e.g. minutes)"
                      value={metricForm.unit}
                      onChange={(e) => setMetricForm((prev) => prev && { ...prev, unit: e.target.value })}
                      className="text-xs"
                    />
                    <Select value={metricForm.collectionMethod} onValueChange={(value) => setMetricForm((prev) => prev && { ...prev, collectionMethod: value as (typeof COLLECTION_METHODS)[number] })}>
                      <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {COLLECTION_METHODS.map((m) => <SelectItem key={m} value={m} className="capitalize">{m.replace("_", " ")}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setMetricForm(null)} className="text-[10px] font-black uppercase">Cancel</Button>
                    <Button size="sm" disabled={!metricForm.metricName.trim() || metricMutation.isPending} onClick={submitMetric} className="text-[10px] font-black uppercase">
                      {metricMutation.isPending ? "Saving…" : "Add metric"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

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

            {observationForm && (
              <Card className="border-border shadow-none">
                <CardContent className="p-4 space-y-3">
                  <div className="text-xs font-black uppercase tracking-widest text-muted-foreground">Record an observation</div>
                  {metrics.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Add a metric first, then you can record values for it.</p>
                  ) : (
                    <>
                      <Select value={observationForm.metricDefinitionId} onValueChange={(value) => setObservationForm((prev) => prev && { ...prev, metricDefinitionId: value })}>
                        <SelectTrigger className="text-xs"><SelectValue placeholder="Which metric?" /></SelectTrigger>
                        <SelectContent>
                          {metrics.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.metricName}{m.unit ? ` (${m.unit})` : ""}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <div className="grid grid-cols-2 gap-3">
                        <Input
                          type="number"
                          placeholder="Value"
                          value={observationForm.observedValue}
                          onChange={(e) => setObservationForm((prev) => prev && { ...prev, observedValue: e.target.value })}
                          className="text-xs"
                        />
                        <Input
                          type="date"
                          value={observationForm.observationDate}
                          onChange={(e) => setObservationForm((prev) => prev && { ...prev, observationDate: e.target.value })}
                          className="text-xs"
                        />
                      </div>
                      <Textarea
                        placeholder="Source note (optional)"
                        value={observationForm.sourceNote}
                        onChange={(e) => setObservationForm((prev) => prev && { ...prev, sourceNote: e.target.value })}
                        className="text-xs min-h-14"
                      />
                    </>
                  )}
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setObservationForm(null)} className="text-[10px] font-black uppercase">Cancel</Button>
                    <Button
                      size="sm"
                      disabled={!observationForm.metricDefinitionId || !observationForm.observedValue.trim() || observationMutation.isPending}
                      onClick={submitObservation}
                      className="text-[10px] font-black uppercase"
                    >
                      {observationMutation.isPending ? "Saving…" : "Record observation"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-1 gap-3">
              <Button
                onClick={() => setObservationForm({ metricDefinitionId: "", observedValue: "", observationDate: new Date().toISOString().slice(0, 10), sourceNote: "" })}
                className="h-14 font-black uppercase tracking-wider"
              >
                Record New Observation
              </Button>
              <Button variant="outline" disabled title="Correction requests aren't available yet." className="h-14 border-border font-black uppercase tracking-wider opacity-60">
                Correction Requests
              </Button>
            </div>
          </div>
        </div>
      </div>

  );
}
