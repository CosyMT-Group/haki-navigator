import React, { useState } from "react";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accessibility,
  AlertCircle,
  CheckCircle2,
  Clock,
  Users,
  FileText,
  ChevronDown,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
  const { data: reports, isLoading: reportsLoading, isError: reportsError, refetch: refetchReports } = trpc.accessibility.adminListReports.useQuery();
  const { data: profiles, isLoading: profilesLoading, isError: profilesError, refetch: refetchProfiles } = trpc.accessibility.adminListProfiles.useQuery();
  const [statusFilter, setStatusFilter] = useState<"all" | "reported" | "under_review" | "action_taken" | "dismissed">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const updateStatus = trpc.accessibility.adminUpdateReportStatus.useMutation({
    onSuccess: () => refetchReports(),
    onError: (err) => toast.error(`Could not update report: ${err.message}`),
  });

  const openCount = reports?.filter(r => r.status === "reported").length ?? 0;
  const reviewCount = reports?.filter(r => r.status === "under_review").length ?? 0;
  const resolvedCount = reports?.filter(r => r.status === "action_taken").length ?? 0;
  const profileCount = profiles?.length ?? 0;
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredReports = (reports ?? []).filter((report) => {
    const matchesStatus = statusFilter === "all" || report.status === statusFilter;
    const searchable = [
      report.issueDescription,
      report.suggestedImprovement,
      report.targetReference,
      report.targetType,
      report.accessibilityType,
      String(report.id),
    ].filter(Boolean).join(" ").toLowerCase();
    return matchesStatus && (!normalizedSearch || searchable.includes(normalizedSearch));
  });

  return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-4">
          <ContextualBackButton fallbackHref="/admin" />
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary uppercase tracking-wider">
            <Accessibility className="w-3 h-3" />
            Admin Panel
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Accessibility & Inclusion</h1>
            <p className="text-muted-foreground text-lg">Review barrier reports and manage inclusion profiles.</p>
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
            <Card key={label} className="border-border shadow-none">
              <CardContent className="p-5 text-center space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{label}</p>
                <p className={cn("text-3xl font-black", color)}>{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="reports">
          <TabsList className="bg-muted p-1 rounded-xl">
            <TabsTrigger value="reports" className="rounded-lg font-bold uppercase text-xs tracking-wider">
              Barrier Reports
            </TabsTrigger>
            <TabsTrigger value="profiles" className="rounded-lg font-bold uppercase text-xs tracking-wider">
              Inclusion Profiles
            </TabsTrigger>
          </TabsList>

          {/* Reports Tab */}
          <TabsContent value="reports" className="mt-6 space-y-3">
            <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between rounded-2xl border border-border bg-muted/40 p-3">
              <div className="flex flex-wrap gap-2" aria-label="Filter barrier reports by status">
                {([
                  ["all", "All", reports?.length ?? 0],
                  ["reported", "New", openCount],
                  ["under_review", "Review", reviewCount],
                  ["action_taken", "Resolved", resolvedCount],
                  ["dismissed", "Dismissed", reports?.filter((report) => report.status === "dismissed").length ?? 0],
                ] as const).map(([value, label, count]) => (
                  <Button
                    key={value}
                    size="sm"
                    variant={statusFilter === value ? "default" : "outline"}
                    className="h-8 text-[10px] font-black uppercase tracking-wider"
                    onClick={() => setStatusFilter(value)}
                    aria-pressed={statusFilter === value}
                  >
                    {label} <span className="ml-1 opacity-80">{count}</span>
                  </Button>
                ))}
              </div>
              <Input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search report, service, location, or ID"
                aria-label="Search barrier reports"
                className="bg-background lg:max-w-sm"
              />
            </div>
            <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
              {filteredReports.length} {filteredReports.length === 1 ? "report" : "reports"} shown
            </p>
            {reportsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 bg-muted animate-pulse rounded-2xl" />
              ))
            ) : reportsError ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
                <AlertTriangle className="w-6 h-6 text-destructive" />
                <div>
                  <p className="text-sm font-bold text-foreground">Couldn't load barrier reports right now.</p>
                  <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there are none.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => refetchReports()} className="gap-1.5 font-bold uppercase text-xs">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Try again
                </Button>
              </div>
            ) : filteredReports.length === 0 ? (
              <div className="py-20 text-center space-y-3 border-2 border-dashed border-border rounded-3xl">
                <Accessibility className="w-12 h-12 text-muted-foreground/40 mx-auto" />
                <p className="text-muted-foreground font-bold">No barrier reports match this view</p>
                <p className="text-xs text-muted-foreground">Change the status filter or clear the search phrase to review other submissions.</p>
              </div>
            ) : (
              filteredReports.map((report) => (
                <Card key={report.id} className="border-border shadow-none hover:border-primary/40 transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={cn("text-[10px] font-bold uppercase gap-1", statusColors[report.status] || "bg-muted text-muted-foreground")}>
                            {statusIcons[report.status]}
                            {report.status.replace("_", " ")}
                          </Badge>
                          <Badge className={cn("text-[10px] font-bold uppercase", accessibilityTypeColors[report.accessibilityType] || "bg-muted text-muted-foreground")}>
                            {report.accessibilityType}
                          </Badge>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase">{report.targetType.replace("_", " ")}</span>
                        </div>
                        <p className="text-sm text-foreground leading-relaxed">{report.issueDescription}</p>
                        {report.targetReference && (
                          <div className="rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-foreground">
                            <span className="font-black uppercase tracking-wider text-[10px]">Reported context</span>
                            <p className="mt-1 break-words">{report.targetReference}</p>
                          </div>
                        )}
                        {report.suggestedImprovement && (
                          <p className="text-xs text-muted-foreground italic">Suggestion: {report.suggestedImprovement}</p>
                        )}
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">
                          Report #{report.id} • {report.createdAt ? format(new Date(report.createdAt), "MMM d, yyyy") : "—"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                        {report.status === "reported" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs font-bold uppercase border-amber-200 text-amber-700 hover:bg-amber-50"
                            onClick={() => updateStatus.mutate({ id: report.id, status: "under_review" })}
                            disabled={updateStatus.isPending}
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
                            disabled={updateStatus.isPending}
                          >
                            Mark Done
                          </Button>
                        )}
                        {(report.status === "reported" || report.status === "under_review") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs font-bold uppercase text-muted-foreground hover:text-foreground"
                            onClick={() => updateStatus.mutate({ id: report.id, status: "dismissed" })}
                            disabled={updateStatus.isPending}
                          >
                            Dismiss
                          </Button>
                        )}
                        {(report.status === "action_taken" || report.status === "dismissed") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs font-bold uppercase text-blue-600 hover:text-blue-700"
                            onClick={() => updateStatus.mutate({ id: report.id, status: "under_review" })}
                            disabled={updateStatus.isPending}
                          >
                            Reopen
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
                <div key={i} className="h-16 bg-muted animate-pulse rounded-2xl" />
              ))
            ) : profilesError ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
                <AlertTriangle className="w-6 h-6 text-destructive" />
                <div>
                  <p className="text-sm font-bold text-foreground">Couldn't load inclusion profiles right now.</p>
                  <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there are none.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => refetchProfiles()} className="gap-1.5 font-bold uppercase text-xs">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Try again
                </Button>
              </div>
            ) : !profiles || profiles.length === 0 ? (
              <div className="py-20 text-center space-y-3 border-2 border-dashed border-border rounded-3xl">
                <Users className="w-12 h-12 text-muted-foreground/40 mx-auto" />
                <p className="text-muted-foreground font-bold">No inclusion profiles yet</p>
              </div>
            ) : (
              profiles.map((p: any) => (
                <Card key={p.id} className="border-border shadow-none">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-sm font-black uppercase tracking-tight">User #{p.userId}</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase">
                            {p.preferredLanguage?.toUpperCase() || "—"} • {p.readingLevel || "—"} reading level
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {p.assistiveTechUsed && (
                          <Badge variant="outline" className="text-[10px] font-bold uppercase text-muted-foreground max-w-[160px] truncate">
                            {p.assistiveTechUsed}
                          </Badge>
                        )}
                        <span className="text-[10px] font-bold text-muted-foreground uppercase">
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
  );
}
