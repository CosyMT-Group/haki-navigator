import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accessibility,
  AlertCircle,
  CheckCircle2,
  Clock,
  Users,
  FileText,
  ChevronDown
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const statusColors: Record<string, string> = {
  reported: "bg-blue-100 text-blue-700",
  under_review: "bg-amber-100 text-amber-700",
  action_taken: "bg-emerald-100 text-emerald-700",
  dismissed: "bg-slate-100 text-slate-500",
};

const statusIcons: Record<string, React.ReactNode> = {
  reported: <AlertCircle className="w-3 h-3" />,
  under_review: <Clock className="w-3 h-3" />,
  action_taken: <CheckCircle2 className="w-3 h-3" />,
  dismissed: <CheckCircle2 className="w-3 h-3" />,
};

const accessibilityTypeColors: Record<string, string> = {
  mobility: "bg-violet-100 text-violet-700",
  visual: "bg-blue-100 text-blue-700",
  hearing: "bg-indigo-100 text-indigo-700",
  cognitive: "bg-amber-100 text-amber-700",
  other: "bg-slate-100 text-slate-600",
};

export default function AdminAccessibility() {
  const { data: reports, isLoading: reportsLoading, refetch: refetchReports } = trpc.accessibility.adminListReports.useQuery();
  const { data: profiles, isLoading: profilesLoading } = trpc.accessibility.adminListProfiles.useQuery();

  const updateStatus = trpc.accessibility.adminUpdateReportStatus.useMutation({ onSuccess: () => refetchReports() });

  const openCount = reports?.filter(r => r.status === "reported").length ?? 0;
  const reviewCount = reports?.filter(r => r.status === "under_review").length ?? 0;
  const resolvedCount = reports?.filter(r => r.status === "action_taken").length ?? 0;
  const profileCount = profiles?.length ?? 0;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-4">
          <ContextualBackButton fallbackHref="/admin" />
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 uppercase tracking-wider">
            <Accessibility className="w-3 h-3" />
            Admin Panel
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-black uppercase tracking-tight">Accessibility & Inclusion</h1>
            <p className="text-slate-500 text-lg">Review barrier reports and manage inclusion profiles.</p>
          </div>
        </header>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "New Reports", value: openCount, color: "text-blue-600" },
            { label: "Under Review", value: reviewCount, color: "text-amber-600" },
            { label: "Action Taken", value: resolvedCount, color: "text-emerald-600" },
            { label: "Inclusion Profiles", value: profileCount, color: "text-indigo-600" },
          ].map(({ label, value, color }) => (
            <Card key={label} className="border-slate-200 shadow-none">
              <CardContent className="p-5 text-center space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
                <p className={cn("text-3xl font-black", color)}>{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="reports">
          <TabsList className="bg-slate-100 p-1 rounded-xl">
            <TabsTrigger value="reports" className="rounded-lg font-bold uppercase text-xs tracking-wider">
              Barrier Reports
            </TabsTrigger>
            <TabsTrigger value="profiles" className="rounded-lg font-bold uppercase text-xs tracking-wider">
              Inclusion Profiles
            </TabsTrigger>
          </TabsList>

          {/* Reports Tab */}
          <TabsContent value="reports" className="mt-6 space-y-3">
            {reportsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 bg-slate-100 animate-pulse rounded-2xl" />
              ))
            ) : !reports || reports.length === 0 ? (
              <div className="py-20 text-center space-y-3 border-2 border-dashed border-slate-100 rounded-3xl">
                <Accessibility className="w-12 h-12 text-slate-200 mx-auto" />
                <p className="text-slate-500 font-bold">No barrier reports yet</p>
              </div>
            ) : (
              reports.map((report) => (
                <Card key={report.id} className="border-slate-200 shadow-none hover:border-indigo-200 transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={cn("text-[10px] font-bold uppercase gap-1", statusColors[report.status] || "bg-slate-100 text-slate-600")}>
                            {statusIcons[report.status]}
                            {report.status.replace("_", " ")}
                          </Badge>
                          <Badge className={cn("text-[10px] font-bold uppercase", accessibilityTypeColors[report.accessibilityType] || "bg-slate-100 text-slate-600")}>
                            {report.accessibilityType}
                          </Badge>
                          <span className="text-[10px] font-bold text-slate-400 uppercase">{report.targetType.replace("_", " ")}</span>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed line-clamp-2">{report.issueDescription}</p>
                        {report.suggestedImprovement && (
                          <p className="text-xs text-slate-400 italic line-clamp-1">Suggestion: {report.suggestedImprovement}</p>
                        )}
                        <p className="text-[10px] font-bold text-slate-400 uppercase">
                          Report #{report.id} • {report.createdAt ? format(new Date(report.createdAt), "MMM d, yyyy") : "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {report.status === "reported" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs font-bold uppercase border-amber-200 text-amber-700 hover:bg-amber-50"
                            onClick={() => updateStatus.mutate({ id: report.id, status: "under_review" })}
                          >
                            Review
                          </Button>
                        )}
                        {report.status === "under_review" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs font-bold uppercase border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            onClick={() => updateStatus.mutate({ id: report.id, status: "action_taken" })}
                          >
                            Mark Done
                          </Button>
                        )}
                        {(report.status === "reported" || report.status === "under_review") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs font-bold uppercase text-slate-400 hover:text-slate-600"
                            onClick={() => updateStatus.mutate({ id: report.id, status: "dismissed" })}
                          >
                            Dismiss
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Profiles Tab */}
          <TabsContent value="profiles" className="mt-6 space-y-3">
            {profilesLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 bg-slate-100 animate-pulse rounded-2xl" />
              ))
            ) : !profiles || profiles.length === 0 ? (
              <div className="py-20 text-center space-y-3 border-2 border-dashed border-slate-100 rounded-3xl">
                <Users className="w-12 h-12 text-slate-200 mx-auto" />
                <p className="text-slate-500 font-bold">No inclusion profiles yet</p>
              </div>
            ) : (
              profiles.map((p: any) => (
                <Card key={p.id} className="border-slate-200 shadow-none">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-sm font-black uppercase tracking-tight">User #{p.userId}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase">
                            {p.preferredLanguage?.toUpperCase() || "—"} • {p.readingLevel || "—"} reading level
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {p.assistiveTechUsed && (
                          <Badge variant="outline" className="text-[10px] font-bold uppercase text-slate-500 max-w-[160px] truncate">
                            {p.assistiveTechUsed}
                          </Badge>
                        )}
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                          {p.updatedAt ? format(new Date(p.updatedAt), "MMM d") : "—"}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
