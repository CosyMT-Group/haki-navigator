import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ShieldCheck,
  ArrowLeft,
  Loader2,
  Users,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { InteractiveRow } from "@/components/InteractiveRow";

// ─── Workspace Row Component ─────────────────────────────────────────────────

function WorkspaceRow({ workspace }: { workspace: any }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const detailsQuery = trpc.founder.adminGetWorkspace.useQuery(
    { workspaceId: workspace.id },
    { enabled: isExpanded }
  );

  return (
    <div className="border-b border-border last:border-0">
      <InteractiveRow
        className={cn(
          "flex items-center gap-4 p-4 cursor-pointer hover:bg-muted/30 transition-colors",
          isExpanded && "bg-muted/50"
        )}
        onActivate={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-foreground truncate">{workspace.title}</h3>
            <Badge variant="outline" className="text-[10px] uppercase tracking-wider h-4">
              {workspace.slug}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {workspace.ownerName} ({workspace.ownerEmail})
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {new Date(workspace.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="w-48 hidden sm:block">
          <div className="flex items-center justify-between text-[10px] mb-1">
            <span className="text-muted-foreground">Overall Progress</span>
            <span className="font-medium">{workspace.progress.percent}%</span>
          </div>
          <Progress value={workspace.progress.percent} className="h-1.5" />
        </div>

        <div className="shrink-0">
          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </InteractiveRow>

      {isExpanded && (
        <div className="bg-muted/20 p-4 sm:p-6 border-t border-border animate-in slide-in-from-top-1 duration-200">
          {detailsQuery.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          ) : detailsQuery.data ? (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-3 gap-4">
                <StatCard 
                  label="Total Tasks" 
                  value={detailsQuery.data.progress.totalTasks} 
                  icon={BookOpen} 
                />
                <StatCard 
                  label="Completed" 
                  value={detailsQuery.data.progress.completedTasks} 
                  icon={CheckCircle2}
                  color="text-emerald-600"
                />
                <StatCard 
                  label="In Progress" 
                  value={detailsQuery.data.progress.inProgressTasks} 
                  icon={Clock}
                  color="text-amber-600"
                />
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Roadmap Stages
                </h4>
                <div className="grid gap-3">
                  {detailsQuery.data.stages.map((stage: any) => (
                    <Card key={stage.id} className="border-border shadow-none bg-background">
                      <CardHeader className="p-3 pb-0 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
                            {stage.stageNumber}
                          </Badge>
                          <CardTitle className="text-sm font-semibold">{stage.title}</CardTitle>
                        </div>
                        <div className="text-[10px] text-muted-foreground font-medium">
                          {stage.tasks.filter((t: any) => t.status === 'completed').length} / {stage.tasks.length} tasks
                        </div>
                      </CardHeader>
                      <CardContent className="p-3 pt-2">
                        <div className="flex flex-wrap gap-1.5">
                          {stage.tasks.map((task: any) => (
                            <div 
                              key={task.id} 
                              className={cn(
                                "h-2 w-8 rounded-full",
                                task.status === 'completed' ? "bg-emerald-500" :
                                task.status === 'in_progress' ? "bg-amber-500" :
                                task.status === 'awaiting_evidence' ? "bg-indigo-500" :
                                "bg-muted"
                              )}
                              title={`${task.title}: ${task.status}`}
                            />
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-end">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="gap-2"
                  onClick={() => window.open(`/roadmap/${workspace.slug}`, '_blank')}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Live Page
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-4 space-y-2">
              <p className="text-muted-foreground text-sm">Couldn't load workspace details.</p>
              <Button variant="outline" size="sm" onClick={() => detailsQuery.refetch()} className="gap-1.5">
                <Loader2 className={cn("h-3.5 w-3.5", detailsQuery.isFetching && "animate-spin")} />
                Retry
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }: { label: string, value: any, icon: any, color?: string }) {
  return (
    <div className="bg-background border border-border rounded-xl p-3 flex items-center gap-3">
      <div className={cn("p-2 rounded-lg bg-muted", color)}>
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">{label}</p>
        <p className="text-lg font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}

// ─── Main Page Component ─────────────────────────────────────────────────────

export default function AdminFounderRoadmap() {
  const [, navigate] = useLocation();
  const { user, loading: authLoading } = useAuth();
  const workspacesQuery = trpc.founder.adminGetAllWorkspaces.useQuery();

  // Auth guard
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-4">
        <ShieldCheck className="h-12 w-12 text-muted-foreground" />
        <h1 className="font-display text-2xl font-semibold">Admin Access Required</h1>
        <p className="text-muted-foreground max-w-sm">
          This dashboard is restricted to administrators. Please sign in with an admin account.
        </p>
        <Button onClick={() => navigate("/")} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Haki Navigator
        </Button>
      </div>
    );
  }

  return (
      <div className="container py-8 max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 -ml-2 text-muted-foreground"
                onClick={() => navigate("/admin")}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">Admin Only</Badge>
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground">Founder Roadmap Admin</h1>
            <p className="text-muted-foreground mt-1">
              Monitor all workspaces, track aggregate progress, and audit founder activities.
            </p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
            <Users className="h-4 w-4" />
            <span className="font-medium text-foreground">{workspacesQuery.data?.length ?? 0}</span>
            <span>Workspaces</span>
          </div>
        </div>

        {/* Main Content */}
        <Card className="border-border shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 border-b border-border py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                All Founder Workspaces
              </CardTitle>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 text-xs gap-1.5"
                onClick={() => workspacesQuery.refetch()}
              >
                <Loader2 className={cn("h-3 w-3", workspacesQuery.isFetching && "animate-spin")} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {workspacesQuery.isLoading ? (
              <div className="p-8 space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-16 w-full rounded-xl" />
                ))}
              </div>
            ) : workspacesQuery.isError ? (
              <div className="p-12 text-center space-y-3">
                <div className="flex justify-center">
                  <div className="p-4 rounded-full bg-destructive/10">
                    <AlertCircle className="h-8 w-8 text-destructive" />
                  </div>
                </div>
                <h3 className="font-semibold text-foreground">Couldn't load workspaces</h3>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                  This is a connection problem, not a sign no founders have started the roadmap.
                </p>
                <Button variant="outline" size="sm" onClick={() => workspacesQuery.refetch()} className="gap-1.5">
                  <Loader2 className={cn("h-3.5 w-3.5", workspacesQuery.isFetching && "animate-spin")} />
                  Retry
                </Button>
              </div>
            ) : workspacesQuery.data && workspacesQuery.data.length > 0 ? (
              <div className="divide-y divide-border">
                {workspacesQuery.data.map((ws: any) => (
                  <WorkspaceRow key={ws.id} workspace={ws} />
                ))}
              </div>
            ) : (
              <div className="p-12 text-center space-y-3">
                <div className="flex justify-center">
                  <div className="p-4 rounded-full bg-muted">
                    <AlertCircle className="h-8 w-8 text-muted-foreground" />
                  </div>
                </div>
                <h3 className="font-semibold text-foreground">No workspaces found</h3>
                <p className="text-sm text-muted-foreground max-w-xs mx-auto">
                  Founder workspaces will appear here once users start the "Building Haki Navigator" roadmap.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Aggregate Stats (Optional placeholder for future) */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
           {/* Future: Add aggregate metrics like avg progress, most blocked stage, etc. */}
        </div>
      </div>
  );
}
