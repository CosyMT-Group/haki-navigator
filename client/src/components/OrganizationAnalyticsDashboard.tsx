import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { 
  BarChart3, 
  Users, 
  Eye, 
  CheckCircle2, 
  MousePointerClick, 
  Clock, 
  TrendingUp, 
  Building2, 
  ShieldCheck, 
  Sparkles, 
  ArrowUpRight, 
  ChevronRight, 
  Filter, 
  Award, 
  AlertCircle,
  Percent,
  RefreshCw,
  ExternalLink
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  AreaChart, 
  Area 
} from "recharts";
import { cn } from "@/lib/utils";

export function OrganizationAnalyticsDashboard({ businessProfileId }: { businessProfileId?: number }) {
  const selectedProfileId = businessProfileId;

  const { data: analytics, isLoading, refetch } = trpc.notifications.getOrganizationAnalytics.useQuery({
    businessProfileId: selectedProfileId,
  });

  if (isLoading || !analytics) {
    return (
      <div className="p-12 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-semibold text-muted-foreground">Calculating Organization Announcement Intelligence & CTR...</p>
      </div>
    );
  }

  const isDurable = analytics.analyticsPersistence === "durable";
  const actionableInsight = analytics.recordedEventCount === 0
    ? "No recorded engagement events are available for this organization yet. Views and follow-through will appear after visitors interact with published announcements."
    : analytics.totalViews === 0
      ? "Events are recorded, but no announcement views are present in this scope. Review publication reach and notification delivery before changing content."
      : Number(analytics.ctr) < 5
        ? "Click-through is below 5% in the current scope. Review the announcement title, call to action, and official destination before changing distribution."
        : "Recorded engagement shows that visitors are reaching announcement actions. Compare the highest- and lowest-performing notices before reusing a content pattern.";

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500 text-slate-950">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-black tracking-tight text-foreground uppercase">
              Organization Announcement Analytics
            </h2>
            <Badge className={cn("border text-[10px] uppercase font-extrabold", isDurable ? "bg-emerald-500/20 text-emerald-700 border-emerald-500/30" : "bg-amber-500/20 text-amber-700 border-amber-500/30")}>
              {isDurable ? "Durable event store" : "Local fallback"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground max-w-2xl">
            Recorded delivery, engagement, read completion, and official destination click-through for this organization’s published notices.
          </p>
        </div>

        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => refetch()}
          className="h-9 text-xs font-bold gap-1.5 self-start md:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Metrics
        </Button>
      </div>

      <Card className="rounded-2xl border border-indigo-100 bg-indigo-50/40 shadow-none">
        <CardContent className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-indigo-800">Data provenance</p>
            <p className="text-xs text-indigo-900/80 mt-1">{analytics.recordedEventCount.toLocaleString()} recorded event{analytics.recordedEventCount === 1 ? "" : "s"} from <span className="font-semibold">{analytics.analyticsDataSource}</span>. Storage: <span className="font-semibold">{analytics.analyticsPersistence}</span>.</p>
          </div>
          <Badge variant="outline" className="w-fit border-indigo-200 bg-white text-indigo-700 text-[10px] uppercase font-bold">{businessProfileId ? "Organization scope" : "All organizations"}</Badge>
        </CardContent>
      </Card>

      {/* KPI Key Metric Cards Grid (Requirements #5 & #6) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Recorded engagement events */}
        <Card className="rounded-2xl border shadow-2xs hover:shadow-xs transition-shadow">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Recorded Events</span>
              <Users className="w-4 h-4 text-blue-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground">
              {analytics.recordedEventCount.toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Across {analytics.totalAnnouncements} Published Announcements</span>
              <span className="text-muted-foreground font-bold">Recorded scope</span>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Total Views & Unique Viewers */}
        <Card className="rounded-2xl border shadow-2xs hover:shadow-xs transition-shadow">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Views & Unique Viewers</span>
              <Eye className="w-4 h-4 text-amber-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground">
              {analytics.totalViews.toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Unique: {analytics.uniqueViewers.toLocaleString()}</span>
              <Badge variant="secondary" className="text-[10px] font-bold">
                {analytics.engagementRate}% Engagement
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Read Completion Rate */}
        <Card className="rounded-2xl border shadow-2xs hover:shadow-xs transition-shadow">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Read Completion Rate</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground text-emerald-600">
              {analytics.readCompletionRate}%
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{analytics.totalReadCompletions.toLocaleString()} Full Reads</span>
              <span className="flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300">
                <Clock className="w-3 h-3" />
                {Math.floor(analytics.avgTimeSpentSeconds / 60)}m {analytics.avgTimeSpentSeconds % 60}s avg
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Click Through Rate (CTR) & Conversions */}
        <Card className="rounded-2xl border border-amber-500/30 bg-amber-500/5 shadow-2xs hover:shadow-xs transition-shadow">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardDescription className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center justify-between">
              <span>Website CTR (Click Through)</span>
              <MousePointerClick className="w-4 h-4 text-amber-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-black tracking-tight text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <span>{analytics.ctr}%</span>
              <Badge className="bg-amber-500 text-slate-950 font-black text-[9px] uppercase">
                CTR
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{analytics.totalClickThroughs.toLocaleString()} Website Visits</span>
              <span className="text-amber-600 font-bold">Recorded clicks</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Engagement Trends Chart (Requirement #6) */}
      <Card className="rounded-3xl border">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-600" />
                Current Scope Engagement Snapshot
              </CardTitle>
              <CardDescription className="text-xs">
                Current recorded totals for this organization scope. Longer-term trends will accumulate as durable event history grows.
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-500" />
                <span>Recorded events</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <span>Views</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span>Website CTR</span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.engagementTrends}>
                <defs>
                  <linearGradient id="colorRecipients" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorCtr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(150,150,150,0.15)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: "#0f172a", borderRadius: "12px", color: "#fff", border: "none" }}
                  formatter={(val: any, name: any) => [
                    name === "clickThroughs" ? `${val} (${analytics.ctr}% CTR)` : val,
                    name === "recipients" ? "Recipients" : name === "views" ? "Views" : "Website Visits"
                  ]}
                />
                <Area type="monotone" dataKey="recipients" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRecipients)" />
                <Area type="monotone" dataKey="views" stroke="#f59e0b" fillOpacity={1} fill="url(#colorViews)" />
                <Area type="monotone" dataKey="clickThroughs" stroke="#10b981" fillOpacity={1} fill="url(#colorCtr)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-slate-200 shadow-none">
        <CardContent className="p-5 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-black uppercase tracking-tight">Actionable review</h3>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{actionableInsight}</p>
          </div>
        </CardContent>
      </Card>

      {/* Tables: Most Successful vs Least Engaged Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Successful Announcements */}
        <Card className="rounded-3xl border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <Award className="w-5 h-5" />
              Most Successful Announcements (High CTR)
            </CardTitle>
            <CardDescription className="text-xs">
              Announcements driving the highest engagement, completion, and official website conversion.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.mostSuccessful.map((item, idx) => (
              <div 
                key={item.id}
                className="p-3.5 rounded-2xl border bg-card hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <Badge variant="outline" className="text-[10px] font-bold text-emerald-600 border-emerald-500/30">
                      #{idx + 1} Top Performer
                    </Badge>
                    <h4 className="text-xs font-bold text-foreground line-clamp-1">{item.title}</h4>
                    <p className="text-[11px] text-muted-foreground">{item.businessName}</p>
                  </div>
                  <Badge className="bg-amber-500 text-slate-950 font-black text-xs px-2 py-0.5 flex-shrink-0">
                    {item.ctr}% CTR
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t text-[11px] text-muted-foreground">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase">Views</span>
                    <span className="font-bold text-foreground">{item.viewsCount}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold uppercase">Read Completion</span>
                    <span className="font-bold text-foreground">{item.readRate}%</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold uppercase">Website Visits</span>
                    <span className="font-bold text-amber-600">{item.clickThroughCount}</span>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Least Engaged Announcements */}
        <Card className="rounded-3xl border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <AlertCircle className="w-5 h-5 text-amber-600" />
              Optimization Needed (Low CTR)
            </CardTitle>
            <CardDescription className="text-xs">
              Announcements with lower engagement that could benefit from clearer titles or stronger calls to action.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {analytics.leastEngaged.map((item, idx) => (
              <div 
                key={item.id}
                className="p-3.5 rounded-2xl border bg-card hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <Badge variant="secondary" className="text-[10px] font-bold">
                      Needs Optimization
                    </Badge>
                    <h4 className="text-xs font-bold text-foreground line-clamp-1">{item.title}</h4>
                    <p className="text-[11px] text-muted-foreground">{item.businessName}</p>
                  </div>
                  <Badge variant="outline" className="text-xs font-bold">
                    {item.ctr}% CTR
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t text-[11px] text-muted-foreground">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase">Views</span>
                    <span className="font-bold text-foreground">{item.viewsCount}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold uppercase">Read Rate</span>
                    <span className="font-bold text-foreground">{item.readRate}%</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold uppercase">Website Visits</span>
                    <span className="font-bold text-foreground">{item.clickThroughCount}</span>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
