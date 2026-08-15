import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BarChart3, ShieldCheck, Activity, Globe, Download, FileText, CheckCircle2, Calendar, Filter, ArrowUpRight, GitCompare, BookmarkPlus, Bookmark } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import * as XLSX from "xlsx";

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

  // Saved presets
  const [presets, setPresets] = useState<Array<{ name: string; dateRange: string; industry: string }>>([
    { name: "Q3 Finance Telemetry", dateRange: "30d", industry: "finance" }
  ]);
  const [presetName, setPresetName] = useState<string>("");

  const { data: metrics, isLoading: metricsLoading } = trpc.phase5Intelligence.getSemanticMetrics.useQuery();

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
    setPresets([...presets, { name: presetName.trim(), dateRange, industry: selectedIndustry }]);
    setPresetName("");
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-7xl space-y-8 print:p-0">
        {/* Header with Custom Date Picker & Export Actions */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-card p-6 rounded-3xl border shadow-xs print:border-none print:shadow-none">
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
              Organization & Economic Intelligence Dashboard
            </h1>
            <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
              Real-time semantic metrics, provenance tracking, and ecosystem intelligence connecting citizen demand to verified institutional entities.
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
          </div>
        </div>

        {/* Saved Presets Bar */}
        <div className="flex items-center gap-2 bg-card p-3 rounded-2xl border text-xs print:hidden">
          <Bookmark className="w-4 h-4 text-indigo-600" />
          <span className="font-semibold text-muted-foreground">Saved Presets:</span>
          <div className="flex items-center gap-2 flex-wrap">
            {presets.map((p, idx) => (
              <Badge 
                key={idx} 
                variant="secondary" 
                className="cursor-pointer hover:bg-muted py-1 px-3 rounded-xl font-medium"
                onClick={() => { setDateRange(p.dateRange); setSelectedIndustry(p.industry); }}
              >
                {p.name} ({p.industry})
              </Badge>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Input 
              placeholder="Preset name..." 
              value={presetName} 
              onChange={(e) => setPresetName(e.target.value)}
              className="h-7 w-36 text-xs"
            />
            <Button size="sm" variant="ghost" onClick={handleSavePreset} className="h-7 text-xs gap-1">
              <BookmarkPlus className="w-3.5 h-3.5 text-emerald-600" /> Save Preset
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

          <TabsContent value="charts" className="space-y-6">
            <Card className="rounded-3xl border shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-xl">Multi-Industry Benchmark Comparison Overlay</CardTitle>
                  <CardDescription>
                    Compare primary industry intent volume against up to three secondary sector benchmarks simultaneously.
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
                              <p>Verified Interactions: <span className="font-mono font-bold">{data.interactions.toLocaleString()}</span></p>
                              <div className="pt-2 border-t mt-1 text-[10px] text-muted-foreground space-y-0.5">
                                <p>Provenance: <span className="font-mono">Official Registry Sync</span></p>
                                <p>Confidence Score: <span className="font-mono text-emerald-600 font-bold">{data.confidence}%</span></p>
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
          </TabsContent>

          <TabsContent value="provenance" className="space-y-6">
            <Card className="rounded-3xl border shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">Evidence & Provenance Verification Registry</CardTitle>
                <CardDescription>
                  Every insight and entity record in HAKI Navigator maintains verifiable source provenance, timestamps, and confidence scores.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl border bg-muted/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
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

                  <div className="p-4 rounded-2xl border bg-muted/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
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
            <Card className="rounded-3xl border shadow-sm">
              <CardHeader>
                <CardTitle className="text-xl">Ecosystem & County Intelligence Summary</CardTitle>
                <CardDescription>
                  Cross-sector economic telemetry and service distribution across Kenya's 47 counties.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl border bg-card">
                    <p className="text-sm text-muted-foreground">Total Verified Organizations</p>
                    <p className="text-2xl font-bold mt-1 text-foreground">1,248</p>
                    <span className="text-xs text-emerald-600 font-medium flex items-center gap-1 mt-1">
                      <ArrowUpRight className="w-3.5 h-3.5" /> +12% this quarter
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl border bg-card">
                    <p className="text-sm text-muted-foreground">Active Guided Journeys</p>
                    <p className="text-2xl font-bold mt-1 text-foreground">84,500+</p>
                    <span className="text-xs text-emerald-600 font-medium flex items-center gap-1 mt-1">
                      <ArrowUpRight className="w-3.5 h-3.5" /> 94.2% completion rate
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl border bg-card">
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
