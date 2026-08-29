import React, { useState, useEffect, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart3, ShieldCheck, Activity, Globe, Download, FileText, CheckCircle2, Calendar, Filter, ArrowUpRight, GitCompare, BookmarkPlus, Bookmark, Share2, Trash2, Edit2, Star, ChevronLeft, ChevronRight, ArrowUpDown, Mic, AlertTriangle } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import * as XLSX from "xlsx";
import { InteractiveRow } from "@/components/InteractiveRow";

// Illustrative example chart data only — there is no real cross-industry
// interaction-volume telemetry pipeline in this codebase. This does not
// respond to the date-range/industry filters above it (MASTER/10: no
// simulated live data).
const MOCK_TIME_SERIES = [
  { date: "Aug 01", volume: 1240000, comp1: 980000, comp2: 750000, comp3: 620000, interactions: 450000, confidence: 98 },
  { date: "Aug 05", volume: 1380000, comp1: 1050000, comp2: 810000, comp3: 690000, interactions: 520000, confidence: 99 },
  { date: "Aug 10", volume: 1520000, comp1: 1190000, comp2: 890000, comp3: 740000, interactions: 610000, confidence: 99 },
  { date: "Aug 15", volume: 1680000, comp1: 1310000, comp2: 960000, comp3: 810000, interactions: 740000, confidence: 100 },
];

export function Phase5IntelligenceDashboard() {
  const [activeTab, setActiveTab] = useState<string>("semantic");
  const [dateRange, setDateRange] = useState<string>("30d");
  const [customStartDate, setCustomStartDate] = useState<string>("2026-08-01");
  const [customEndDate, setCustomEndDate] = useState<string>("2026-08-15");
  const [selectedIndustry, setSelectedIndustry] = useState<string>("all");

  // Up to 3 industry comparison series
  const [isComparing, setIsComparing] = useState<boolean>(false);
  const [compIndustry1, setCompIndustry1] = useState<string>("finance");
  const [compIndustry2, setCompIndustry2] = useState<string>("telecom");
  const [compIndustry3, setCompIndustry3] = useState<string>("government");

  // Saved presets with management
  const [presets, setPresets] = useState<Array<{ id: string; name: string; dateRange: string; industry: string; isDefault: boolean }>>([
    { id: "1", name: "Q3 Finance Telemetry", dateRange: "30d", industry: "finance", isDefault: true }
  ]);
  const [presetName, setPresetName] = useState<string>("");
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editPresetNameValue, setEditPresetNameValue] = useState<string>("");
  const [shareToast, setShareToast] = useState<boolean>(false);

  // Raw metrics table sorting & pagination
  const [sortField, setSortField] = useState<string>("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [tablePage, setTablePage] = useState<number>(1);
  const pageSize = 5;

  const { data: metrics, isLoading: metricsLoading } = trpc.phase5Intelligence.getSemanticMetrics.useQuery();
  const aiMutation = trpc.phase5Intelligence.queryAiQuestion.useMutation();

  // Load default preset on mount if available
  useEffect(() => {
    const defaultP = presets.find(p => p.isDefault);
    if (defaultP) {
      setDateRange(defaultP.dateRange);
      setSelectedIndustry(defaultP.industry);
    }
  }, []);

  const handleExportCSV = () => {
    if (!metrics) return;
    const headers = ["Metric ID", "Name", "Business Question", "Current Value", "Provenance", "Confidence Score"];
    const rows = metrics.map((m: any) => [
      m.metricId,
      `"${m.name}"`,
      `"${m.businessQuestion}"`,
      m.currentValue,
      m.provenance,
      m.confidenceScore
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `haki_phase5_analytics_${dateRange}_${selectedIndustry}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportXLSX = () => {
    if (!metrics) return;
    const worksheetData = metrics.map((m: any) => ({
      "Metric ID": m.metricId,
      "Name": m.name,
      "Business Question": m.businessQuestion,
      "Current Value": m.currentValue,
      "Provenance": m.provenance,
      "Confidence Score": m.confidenceScore,
      "Time Window": m.timeWindow || dateRange,
    }));
    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Semantic Metrics");
    XLSX.writeFile(workbook, `haki_phase5_analytics_${dateRange}_${selectedIndustry}.xlsx`);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const handleSavePreset = () => {
    if (!presetName.trim()) return;
    const newId = Date.now().toString();
    setPresets([...presets, { id: newId, name: presetName.trim(), dateRange, industry: selectedIndustry, isDefault: presets.length === 0 }]);
    setPresetName("");
  };

  const handleSetDefaultPreset = (id: string) => {
    setPresets(presets.map(p => ({ ...p, isDefault: p.id === id })));
  };

  const handleDeletePreset = (id: string) => {
    setPresets(presets.filter(p => p.id !== id));
  };

  const handleShareView = () => {
    const params = new URLSearchParams({
      dr: dateRange,
      ind: selectedIndustry,
      comp: isComparing ? "1" : "0",
      c1: compIndustry1,
      c2: compIndustry2,
      c3: compIndustry3
    });
    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    navigator.clipboard.writeText(shareUrl);
    setShareToast(true);
    setTimeout(() => setShareToast(false), 3000);
  };

  // Sorted and paginated metrics for raw table
  const sortedMetrics = useMemo(() => {
    if (!metrics) return [];
    return [...metrics].sort((a: any, b: any) => {
      let valA = a[sortField];
      let valB = b[sortField];
      if (typeof valA === "string") {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }
      if (valA < valB) return sortDirection === "asc" ? -1 : 1;
      if (valA > valB) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [metrics, sortField, sortDirection]);

  const paginatedMetrics = useMemo(() => {
    const start = (tablePage - 1) * pageSize;
    return sortedMetrics.slice(start, start + pageSize);
  }, [sortedMetrics, tablePage]);

  const totalPages = Math.ceil((sortedMetrics.length || 1) / pageSize);

  const toggleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  return (

      <div className="container py-8 max-w-7xl space-y-8 print:p-0">
        {/* Header with Custom Date Picker & Export Actions */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-card p-6 rounded-3xl border shadow-xs print:border-none print:shadow-none">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-medium">
                HAKI Phase 5 GOIN Constitution v1.0
              </Badge>
              <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 font-medium">
                Illustrative Example — Not Yet Verified
              </Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Organization & Economic Intelligence Dashboard
            </h1>
            <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
              A preview of HAKI's intended semantic metrics, provenance tracking, and ecosystem intelligence capability. Most figures below are a worked example, not live measured data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <div className="flex items-center gap-2 bg-muted/40 p-1.5 rounded-2xl border">
              <Calendar className="w-4 h-4 text-muted-foreground ml-2" />
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[120px] h-8 text-xs border-0 bg-transparent shadow-none">
                  <SelectValue placeholder="Timeframe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Last 7 Days</SelectItem>
                  <SelectItem value="30d">Last 30 Days</SelectItem>
                  <SelectItem value="90d">Last 90 Days</SelectItem>
                  <SelectItem value="custom">Custom Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {dateRange === "custom" && (
              <div className="flex items-center gap-2 bg-muted/40 p-1.5 rounded-2xl border text-xs">
                <Label className="text-[10px] text-muted-foreground">From</Label>
                <Input type="date" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} className="h-7 w-32 text-xs bg-transparent border-0" />
                <Label className="text-[10px] text-muted-foreground">To</Label>
                <Input type="date" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} className="h-7 w-32 text-xs bg-transparent border-0" />
              </div>
            )}

            <div className="flex items-center gap-2 bg-muted/40 p-1.5 rounded-2xl border">
              <Filter className="w-4 h-4 text-muted-foreground ml-2" />
              <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
                <SelectTrigger className="w-[140px] h-8 text-xs border-0 bg-transparent shadow-none">
                  <SelectValue placeholder="All Industries" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Industries</SelectItem>
                  <SelectItem value="finance">Banking & Finance</SelectItem>
                  <SelectItem value="telecom">Telecommunications</SelectItem>
                  <SelectItem value="government">Government & Public</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-2 rounded-xl">
              <Download className="w-4 h-4 text-emerald-600" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportXLSX} className="gap-2 rounded-xl">
              <Download className="w-4 h-4 text-purple-600" /> Excel (.xlsx)
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-2 rounded-xl">
              <FileText className="w-4 h-4 text-blue-600" /> Print Report
            </Button>
            <Button variant="default" size="sm" onClick={handleShareView} className="gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white">
              <Share2 className="w-4 h-4" /> Share View
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-950/40 p-4 flex items-start gap-3 print:hidden">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900 dark:text-amber-200">
            <p className="font-bold">Illustrative example — not live or verified data</p>
            <p className="mt-1 leading-relaxed">
              This dashboard previews the format HAKI's semantic metrics, provenance registry, and ecosystem analytics will use once a real cross-organization data pipeline is connected. The chart, provenance entries, county figures, and AI summaries below are a worked example, not measurements of real platform activity. Filters (date range, industry, county selection) do not change illustrative example content.
            </p>
          </div>
        </div>

        {shareToast && (
          <div className="bg-emerald-500 text-white p-3 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-md print:hidden animate-fade-in">
            <span>Shareable view link successfully copied to clipboard!</span>
          </div>
        )}

        {/* Saved Presets & Management Panel */}
        <div className="flex flex-col gap-3 bg-card p-4 rounded-3xl border text-xs print:hidden">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-indigo-600" />
            <span className="font-bold text-foreground">Saved Filter Presets & Management</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {presets.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-2.5 rounded-2xl border bg-muted/30">
                <InteractiveRow
                  className="flex items-center gap-2 cursor-pointer truncate"
                  onActivate={() => { setDateRange(p.dateRange); setSelectedIndustry(p.industry); }}
                  aria-label={`Apply filter preset: ${p.name}`}
                >
                  {p.isDefault ? <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" /> : <Bookmark className="w-3 h-3 text-muted-foreground shrink-0" />}
                  <span className="font-semibold truncate">{p.name}</span>
                </InteractiveRow>
                <div className="flex items-center gap-1 shrink-0">
                  {!p.isDefault && (
                    <Button variant="ghost" size="icon-sm" onClick={() => handleSetDefaultPreset(p.id)} className="text-muted-foreground hover:text-amber-500" title="Set as default" aria-label="Set as default preset">
                      <Star className="w-3 h-3" />
                    </Button>
                  )}
                  <Button variant="ghost" size="icon-sm" onClick={() => handleDeletePreset(p.id)} className="text-muted-foreground hover:text-destructive" title="Delete preset" aria-label="Delete preset">
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2 border-t">
            <Input 
              placeholder="New preset name (e.g., Weekly Executive Review)..." 
              value={presetName} 
              onChange={(e) => setPresetName(e.target.value)}
              className="h-8 w-72 text-xs"
            />
            <Button size="sm" onClick={handleSavePreset} className="h-8 text-xs gap-1 rounded-xl">
              <BookmarkPlus className="w-3.5 h-3.5 text-emerald-600" /> Save Current Setup
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted/50 p-1 border print:hidden">
            <TabsTrigger value="semantic" className="gap-2">
              <BarChart3 className="w-4 h-4" /> Semantic Metrics
            </TabsTrigger>
            <TabsTrigger value="charts" className="gap-2">
              <Activity className="w-4 h-4" /> Multi-Industry Trends & Comparison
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
                  <Card key={metric.metricId} className="border-border/60 shadow-sm hover:shadow-md transition-shadow rounded-3xl">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <Badge variant="secondary" className="text-xs uppercase tracking-wider font-semibold">
                          {metric.entityGrain}
                        </Badge>
                        {metric.trendPercentage && (
                          <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-0">
                            {metric.trendPercentage}
                          </Badge>
                        )}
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
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {typeof metric.confidenceScore === "number" ? `Confidence: ${metric.confidenceScore}%` : "Not yet scored"}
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

          <TabsContent value="charts" className="space-y-6">
            <Card className="rounded-3xl border shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-xl">Multi-Industry Benchmark Comparison Overlay</CardTitle>
                  <CardDescription>
                    Illustrative example chart — demonstrates the intended comparison format with fixed sample data. Does not respond to the date-range/industry filters above.
                  </CardDescription>
                </div>
                <Button 
                  variant={isComparing ? "default" : "outline"} 
                  size="sm" 
                  onClick={() => setIsComparing(!isComparing)}
                  className="gap-2 rounded-xl print:hidden"
                >
                  <GitCompare className="w-4 h-4" /> {isComparing ? "Disable 3-Industry Overlay" : "Enable 3-Industry Overlay"}
                </Button>
              </CardHeader>

              {isComparing && (
                <CardContent className="pt-0 pb-2 flex flex-wrap items-center gap-4 bg-muted/20 p-4 mx-6 rounded-2xl border print:hidden">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Benchmarks (Up to 3):</span>
                  <Select value={compIndustry1} onValueChange={setCompIndustry1}>
                    <SelectTrigger className="w-[160px] h-8 text-xs bg-background">
                      <SelectValue placeholder="Benchmark 1" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="finance">Banking & Finance</SelectItem>
                      <SelectItem value="telecom">Telecommunications</SelectItem>
                      <SelectItem value="government">Government</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={compIndustry2} onValueChange={setCompIndustry2}>
                    <SelectTrigger className="w-[160px] h-8 text-xs bg-background">
                      <SelectValue placeholder="Benchmark 2" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="telecom">Telecommunications</SelectItem>
                      <SelectItem value="finance">Banking & Finance</SelectItem>
                      <SelectItem value="government">Government</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={compIndustry3} onValueChange={setCompIndustry3}>
                    <SelectTrigger className="w-[160px] h-8 text-xs bg-background">
                      <SelectValue placeholder="Benchmark 3" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="government">Government</SelectItem>
                      <SelectItem value="finance">Banking & Finance</SelectItem>
                      <SelectItem value="telecom">Telecommunications</SelectItem>
                    </SelectContent>
                  </Select>
                </CardContent>
              )}

              <CardContent className="h-[440px] pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={MOCK_TIME_SERIES} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      {isComparing && (
                        <>
                          <linearGradient id="colorComp1" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorComp2" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorComp3" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                          </linearGradient>
                        </>
                      )}
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tickLine={false} />
                    <YAxis tickLine={false} />
                    <Legend />
                    <Tooltip 
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-popover text-popover-foreground p-3 rounded-2xl border shadow-lg text-xs space-y-1">
                              <p className="font-bold text-sm">{label}</p>
                              <p className="text-emerald-600 font-semibold">Primary ({selectedIndustry}): {data.volume.toLocaleString()}</p>
                              {isComparing && (
                                <>
                                  <p className="text-blue-600 font-semibold">Benchmark 1 ({compIndustry1}): {data.comp1.toLocaleString()}</p>
                                  <p className="text-purple-600 font-semibold">Benchmark 2 ({compIndustry2}): {data.comp2.toLocaleString()}</p>
                                  <p className="text-amber-600 font-semibold">Benchmark 3 ({compIndustry3}): {data.comp3.toLocaleString()}</p>
                                </>
                              )}
                              <p>Interactions (Example): <span className="font-mono font-bold">{data.interactions.toLocaleString()}</span></p>
                              <div className="pt-2 border-t mt-1 text-[10px] text-muted-foreground space-y-0.5">
                                <p className="font-semibold text-amber-600">Illustrative example — not real registry data</p>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area type="monotone" name={`Primary (${selectedIndustry})`} dataKey="volume" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorVolume)" />
                    {isComparing && (
                      <>
                        <Area type="monotone" name={`Benchmark 1 (${compIndustry1})`} dataKey="comp1" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorComp1)" />
                        <Area type="monotone" name={`Benchmark 2 (${compIndustry2})`} dataKey="comp2" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorComp2)" />
                        <Area type="monotone" name={`Benchmark 3 (${compIndustry3})`} dataKey="comp3" stroke="#f59e0b" strokeWidth={2} fillOpacity={1} fill="url(#colorComp3)" />
                      </>
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* AI-Powered Trend & Anomaly Summary Section */}
            {(() => {
              const { data: aiSummary, isLoading: aiLoading } = trpc.phase5Intelligence.getAiSummary.useQuery({ industry: selectedIndustry, dateRange });
              return (
                <Card className="rounded-3xl border border-indigo-500/30 bg-indigo-500/5 shadow-sm">
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-amber-600 text-white border-0 text-[10px] uppercase font-bold tracking-wider">Illustrative Example</Badge>
                      <span className="text-xs text-muted-foreground font-mono">No real analytics pipeline connected yet</span>
                    </div>
                    <CardTitle className="text-base font-bold mt-1">Automated Industry Trend & Anomaly Insights</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    {aiLoading ? (
                      <p className="text-muted-foreground animate-pulse">Synthesizing telemetry data across selected industries...</p>
                    ) : aiSummary ? (
                      <>
                        <p className="text-foreground leading-relaxed">{aiSummary.summary}</p>
                        {aiSummary.anomalies && aiSummary.anomalies.length > 0 && (
                          <div className="p-3 bg-card rounded-2xl border space-y-1">
                            <p className="font-semibold text-foreground uppercase text-[10px] tracking-wider">Detected Regional Anomalies & Highlights:</p>
                            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                              {aiSummary.anomalies.map((anom: string, idx: number) => (
                                <li key={idx}>{anom}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        <div className="pt-3 border-t space-y-2">
                          <div className="flex items-center gap-2">
                            <Input 
                              placeholder="Ask AI about trends, anomalies, or regional metrics..." 
                              id="ai-question-input"
                              className="h-8 text-xs bg-background flex-1"
                              onKeyDown={async (e) => {
                                if (e.key === "Enter") {
                                  const val = (e.target as HTMLInputElement).value;
                                  if (!val.trim()) return;
                                  const res = await aiMutation.mutateAsync({ question: val, industry: selectedIndustry, dateRange });
                                  const ansContainer = document.getElementById("ai-answer-output");
                                  if (ansContainer) {
                                    ansContainer.innerText = res.answer;
                                    ansContainer.classList.remove("hidden");
                                  }
                                }
                              }}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 p-0 rounded-xl shrink-0"
                              title="Voice Search"
                              onClick={() => {
                                const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
                                if (!SpeechRecognition) {
                                  alert("Voice recognition is not supported in this browser.");
                                  return;
                                }
                                const recognition = new SpeechRecognition();
                                recognition.lang = "en-KE";
                                recognition.onstart = () => {
                                  const inputEl = document.getElementById("ai-question-input") as HTMLInputElement;
                                  if (inputEl) inputEl.placeholder = "Listening (speak now)...";
                                };
                                recognition.onresult = (event: any) => {
                                  const transcript = event.results[0][0].transcript;
                                  const inputEl = document.getElementById("ai-question-input") as HTMLInputElement;
                                  if (inputEl) {
                                    inputEl.value = transcript;
                                    inputEl.placeholder = "Ask AI about trends, anomalies, or regional metrics...";
                                  }
                                };
                                recognition.onerror = () => {
                                  const inputEl = document.getElementById("ai-question-input") as HTMLInputElement;
                                  if (inputEl) inputEl.placeholder = "Voice recognition error. Try again.";
                                };
                                recognition.start();
                              }}
                            >
                              <Mic className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                            </Button>
                            <Button 
                              size="sm" 
                              className="h-8 text-xs rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shrink-0"
                              onClick={async () => {
                                const inputEl = document.getElementById("ai-question-input") as HTMLInputElement;
                                if (!inputEl || !inputEl.value.trim()) return;
                                const res = await aiMutation.mutateAsync({ question: inputEl.value, industry: selectedIndustry, dateRange });
                                const ansContainer = document.getElementById("ai-answer-output");
                                if (ansContainer) {
                                  ansContainer.innerText = res.answer;
                                  ansContainer.classList.remove("hidden");
                                }
                              }}
                            >
                              Ask AI
                            </Button>
                          </div>
                          <div id="ai-answer-output" className="hidden p-3 bg-card rounded-xl border text-foreground font-medium text-xs"></div>
                        </div>
                      </>
                    ) : (
                      <p className="text-muted-foreground">No insight telemetry currently available for this filter scope.</p>
                    )}
                  </CardContent>
                </Card>
              );
            })()}

            {/* Sortable & Paginated Raw Metrics Table */}
            <Card className="rounded-3xl border shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Raw Comparison Metrics Table</CardTitle>
                <CardDescription>
                  Detailed semantic records matching the active industry and timeframe scope.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-2xl border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead className="cursor-pointer font-bold" onClick={() => toggleSort("name")}>
                          <div className="flex items-center gap-1">Metric Name <ArrowUpDown className="w-3 h-3" /></div>
                        </TableHead>
                        <TableHead className="cursor-pointer font-bold" onClick={() => toggleSort("entityGrain")}>
                          <div className="flex items-center gap-1">Grain <ArrowUpDown className="w-3 h-3" /></div>
                        </TableHead>
                        <TableHead className="cursor-pointer font-bold" onClick={() => toggleSort("currentValue")}>
                          <div className="flex items-center gap-1">Current Value <ArrowUpDown className="w-3 h-3" /></div>
                        </TableHead>
                        <TableHead className="cursor-pointer font-bold" onClick={() => toggleSort("confidenceScore")}>
                          <div className="flex items-center gap-1">Confidence <ArrowUpDown className="w-3 h-3" /></div>
                        </TableHead>
                        <TableHead className="font-bold">Provenance</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedMetrics.length > 0 ? (
                        paginatedMetrics.map((m: any) => (
                          <TableRow key={m.metricId}>
                            <TableCell className="font-medium text-foreground">{m.name}</TableCell>
                            <TableCell><Badge variant="outline" className="text-xs uppercase">{m.entityGrain}</Badge></TableCell>
                            <TableCell className="font-mono font-bold text-emerald-600">{m.currentValue}</TableCell>
                            <TableCell className="font-mono">{typeof m.confidenceScore === "number" ? `${m.confidenceScore}%` : "—"}</TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">{m.provenance}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                            No metrics available for table display.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination Controls */}
                <div className="flex justify-between items-center text-xs text-muted-foreground pt-2">
                  <span>Page {tablePage} of {totalPages || 1}</span>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={tablePage === 1} 
                      onClick={() => setTablePage(tablePage - 1)}
                      className="h-8 gap-1 rounded-xl"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Previous
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={tablePage >= totalPages} 
                      onClick={() => setTablePage(tablePage + 1)}
                      className="h-8 gap-1 rounded-xl"
                    >
                      Next <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="provenance" className="space-y-6">
            <Card className="rounded-3xl border shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">Evidence & Provenance Verification Registry</CardTitle>
                <CardDescription>
                  Illustrative example of the source-provenance format HAKI intends to maintain per record. These two entries are a worked example, not a claim about the actual verification status of any real institution's data.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl border bg-muted/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-foreground">Government Passport Workflow (Illustrative Example)</h4>
                        <Badge className="bg-amber-500/10 text-amber-600 border-0">Illustrative Example</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Example source format: an official government registry URL, with a sync timestamp once a real integration exists.
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border bg-muted/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-foreground">Financial Institution Branch Profiles (Illustrative Example)</h4>
                        <Badge className="bg-amber-500/10 text-amber-600 border-0">Illustrative Example</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Example source format: an organization-submitted registry, with a real confidence score once real submissions exist.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ecosystem" className="space-y-6">
            <Card className="rounded-3xl border shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">Ecosystem & County Economic Activity Map</CardTitle>
                <CardDescription>
                  Illustrative example — click any county below to see the intended drill-down format. Figures are a worked example, not measured county economic data.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(() => {
                    const { data: countyResult } = trpc.phase5Intelligence.getCountyAnalytics.useQuery({ industry: selectedIndustry, dateRange });
                    const [selectedCounty, setSelectedCounty] = useState<any>(null);
                    const counties = countyResult?.counties || [];
                    return (
                      <>
                        <div className="col-span-full md:col-span-2 space-y-3">
                          <div className="flex justify-between items-center px-1">
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">County Heatmap Intensity Scale</span>
                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
                              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-100 border border-emerald-300"></span> Low (&lt;3M)</span>
                              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span> Mid (3M-10M)</span>
                              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-700"></span> High (&gt;10M KES)</span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {counties.map((c: any) => {
                              const vol = c.economicVolume;
                              const heatBg = vol > 10000000 ? 'bg-emerald-600/15 border-emerald-600/40 text-emerald-950 dark:text-emerald-200 shadow-sm' : vol > 3000000 ? 'bg-emerald-500/10 border-emerald-500/25' : 'bg-card';
                              return (
                                <InteractiveRow
                                  key={c.countyCode}
                                  onActivate={() => setSelectedCounty(c)}
                                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${heatBg} ${selectedKey => selectedCounty?.countyCode === c.countyCode ? 'ring-2 ring-emerald-500 shadow-md' : 'hover:border-border/80'}`}
                                  title={`Economic Activity: KES ${vol.toLocaleString()} (${c.activeOrganizations} entities)`}
                                  aria-label={`View drill-down for ${c.countyName} county`}
                                >
                                  <div className="flex justify-between items-center">
                                    <span className="text-xs font-mono font-bold text-muted-foreground">Code {c.countyCode}</span>
                                    <Badge variant="outline" className="text-[10px] text-emerald-600 bg-emerald-500/10 border-0">{c.growthRate}</Badge>
                                  </div>
                                  <h4 className="font-bold text-foreground text-base mt-2">{c.countyName}</h4>
                                  <p className="text-xs text-muted-foreground mt-1">Volume: KES {(c.economicVolume / 1000000).toFixed(1)}M</p>
                                  <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{c.activeOrganizations} Entities • {c.primarySector}</p>
                                </InteractiveRow>
                              );
                            })}
                          </div>
                        </div>

                        <div className="p-5 rounded-3xl border bg-muted/20 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <Globe className="w-4 h-4 text-emerald-600" />
                              <h4 className="font-bold text-foreground">County Drill-Down Intelligence</h4>
                            </div>
                            {selectedCounty ? (
                              <div className="space-y-3 text-xs">
                                <p className="text-muted-foreground font-semibold text-sm text-foreground">{selectedCounty.countyName} County (Code {selectedCounty.countyCode})</p>
                                <div className="p-3 bg-card rounded-xl border space-y-1">
                                  <p>Economic Activity: <span className="font-mono font-bold text-emerald-600">KES {(selectedCounty.economicVolume).toLocaleString()}</span></p>
                                  <p>Entities (Example): <span className="font-mono font-bold">{selectedCounty.activeOrganizations}</span></p>
                                  <p>Dominant Sector: <span className="font-semibold">{selectedCounty.primarySector}</span></p>
                                  <p>Quarterly Growth: <span className="font-mono text-emerald-600 font-bold">{selectedCounty.growthRate}</span></p>
                                </div>
                                <p className="text-[10px] text-muted-foreground italic">Illustrative example — not a real county registry sync.</p>
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground mt-4">
                                Click any county card on the left to see the intended drill-down format (illustrative example).
                              </p>
                            )}
                          </div>
                          <Button variant="outline" size="sm" onClick={() => setSelectedCounty(null)} className="mt-4 rounded-xl text-xs">
                            Reset Selection
                          </Button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

  );
}
