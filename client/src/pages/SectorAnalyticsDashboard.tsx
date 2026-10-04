import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BarChart3,
  PieChart,
  Building2,
  MapPin,
  Search,
  ArrowLeft,
  CheckCircle2,
  Layers,
  Globe,
  Award,
  Users,
  AlertTriangle,
  RefreshCw
} from "lucide-react";
import { Link, useLocation } from "wouter";

export default function SectorAnalyticsDashboard() {
  const [, navigate] = useLocation();
  // staleTime: this is aggregate ecosystem analytics, not a live feed
  // (the "Live Data Feed" badge below refers to the data being real/current
  // vs. fabricated, not sub-minute freshness) -- a longer staleTime avoids
  // an unnecessary refetch every time this page remounts or regains focus.
  const { data: analytics, isLoading, isError, refetch } = trpc.businesses.getEcosystemAnalytics.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
  });
  const [selectedSector, setSelectedSector] = useState("All");

  if (isLoading) {
    return (

        <div className="max-w-7xl mx-auto px-4 py-12 space-y-6 animate-pulse">
          <div className="h-40 bg-muted rounded-3xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-64 bg-muted rounded-3xl" />)}
          </div>
        </div>

    );
  }

  // A genuine query failure was previously indistinguishable from "zero
  // sectors/counties indexed" -- both fell through to the hardcoded
  // placeholder lists below (fabricated sector names and county labels
  // dressed up as real data). A real error now says so, with a retry.
  if (isError) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
        <div>
          <p className="text-sm font-semibold text-foreground">Couldn't load sector analytics right now.</p>
          <p className="text-xs text-muted-foreground mt-1">This is a connection problem, not a sign the data doesn't exist.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      </div>
    );
  }

  const categoryCounts = analytics?.categoryCounts || {};
  const countyCounts = analytics?.countyCounts || {};
  const topTrusted = analytics?.topTrusted || [];

  return (

      <div className="bg-background min-h-screen pb-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-6 rounded-3xl border border-border shadow-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => navigate("/directory")} className="p-0 h-auto text-primary hover:text-primary/80 text-xs font-bold gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Business Directory
                </Button>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-foreground font-display tracking-tight">
                Consolidated Sector Analytics Dashboard
              </h1>
              <p className="text-xs text-muted-foreground font-medium">
                Comprehensive economic intelligence across all indexed Kenyan industries, counties, and institutional registries.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-extrabold text-xs px-3 py-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Data Feed
              </Badge>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Stage 3 civic-integrity fix: this publicly-routed page
                (/directory/analytics) previously fell back to wildly
                fabricated numbers -- 2,480,000 total organizations and
                650,000 verified, against a real database of 3,358 total --
                shown under a "Live Data Feed" badge whenever the query
                hadn't loaded a truthy value (including on a genuine query
                error, not just the loading state the isLoading guard above
                already handles). Now shows the real value or an honest
                unavailable/not-yet-tracked state, never an invented number. */}
            <Card className="rounded-3xl border border-border p-6 bg-card space-y-1 shadow-xs">
              <div className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Total Indexed Entities</div>
              <div className="text-3xl font-black text-foreground font-display">
                {analytics ? analytics.totalOrganizations.toLocaleString() : "Unavailable"}
              </div>
            </Card>

            <Card className="rounded-3xl border border-border p-6 bg-card space-y-1 shadow-xs">
              <div className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Verified Organizations</div>
              <div className="text-3xl font-black text-primary font-display">
                {analytics ? analytics.totalVerified.toLocaleString() : "Unavailable"}
              </div>
            </Card>

            <Card className="rounded-3xl border border-border p-6 bg-card space-y-1 shadow-xs">
              <div className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Average Trust Rating</div>
              <div className="text-3xl font-black text-amber-500 font-display">
                {analytics?.averageRating != null ? `${analytics.averageRating} / 5.0` : "Not yet tracked"}
              </div>
              <p className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1 pt-1">
                Based on verified community feedback
              </p>
            </Card>

            <Card className="rounded-3xl border border-border p-6 bg-card space-y-1 shadow-xs">
              <div className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Digital Maturity Benchmark</div>
              <div className="text-lg font-black text-primary font-display pt-1 truncate">
                {analytics?.digitalMaturityBenchmark ?? "Not yet tracked"}
              </div>
              <p className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 pt-1">
                Resolution Rate: {analytics?.avgResolutionRate ?? "Not yet tracked"}
              </p>
            </Card>
          </div>

          {/* Sector Breakdown Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Sector Distribution */}
            <Card className="rounded-3xl border border-border p-6 bg-card space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <h3 className="text-base font-black text-foreground">Industry & Sector Distribution</h3>
                  <p className="text-xs text-muted-foreground">Indexed entities per economic sector.</p>
                </div>
                <Badge variant="outline" className="text-xs font-bold">All Sectors</Badge>
              </div>

              <div className="space-y-3">
                {Object.entries(categoryCounts).length > 0 ? (
                  Object.entries(categoryCounts).map(([cat, count]: [string, any], idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold text-foreground">
                        <span>{cat}</span>
                        <span className="text-foreground font-black">{count} entities</span>
                      </div>
                      <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                        <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min(100, Math.max(15, (Number(count) / 10) * 100))}%` }} />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground py-4 text-center">No sector data indexed yet.</p>
                )}
              </div>
            </Card>

            {/* County Regional Hubs */}
            <Card className="rounded-3xl border border-border p-6 bg-card space-y-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <h3 className="text-base font-black text-foreground">County Regional Hubs</h3>
                  <p className="text-xs text-muted-foreground">Distribution of economic activity across Kenyan counties.</p>
                </div>
                <Badge variant="outline" className="text-xs font-bold">47 Counties</Badge>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {Object.entries(countyCounts).length > 0 ? (
                  Object.entries(countyCounts).map(([county, count]: [string, any], idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-muted border border-border space-y-1">
                      <div className="text-xs font-bold text-muted-foreground">{county}</div>
                      <div className="text-lg font-black text-foreground">{count} Active</div>
                    </div>
                  ))
                ) : (
                  <p className="col-span-2 text-xs text-muted-foreground py-4 text-center">No county data indexed yet.</p>
                )}
              </div>
            </Card>

          </div>

          {/* Top Trusted Entities Table */}
          <Card className="rounded-3xl border border-border p-6 bg-card space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-base font-black text-foreground">Top Trusted & Verified Entities</h3>
                <p className="text-xs text-muted-foreground">Highest-rated organizations across national registries.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {topTrusted.map((org: any, idx: number) => (
                <div key={idx} className="p-4 rounded-2xl border border-border bg-muted/50 space-y-3 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold">Verified</Badge>
                      {org.rating ? (
                        <span className="text-xs font-bold text-amber-600 flex items-center gap-1">
                          ★ {org.rating}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-muted-foreground">Not yet rated</span>
                      )}
                    </div>
                    <h4 className="text-sm font-black text-foreground">{org.name}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-2">{org.description || org.tagline}</p>
                  </div>

                  <Link href={`/directory/${org.slug || "organization"}`}>
                    <Button variant="outline" className="w-full h-8 rounded-xl text-xs font-bold bg-card text-foreground hover:bg-muted border-border">
                      View Profile & Intelligence
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </Card>

        </div>
      </div>

  );
}
