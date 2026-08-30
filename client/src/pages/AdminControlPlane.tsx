import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Flag, Settings, Megaphone, FlaskConical, Zap, ShieldAlert, History, BarChart3,
  Power, PowerOff, AlertTriangle, CheckCircle, Clock, Globe, RefreshCw, Plus, Edit
} from "lucide-react";

// ── Kill Switch capability labels ─────────────────────────────────────────────
const CAPABILITIES = [
  { key: "ai",               label: "AI Engine",           icon: "🤖" },
  { key: "notifications",    label: "Notifications",        icon: "🔔" },
  { key: "search",           label: "Search",               icon: "🔍" },
  { key: "maps",             label: "Maps",                 icon: "🗺️" },
  { key: "offline_downloads",label: "Offline Downloads",    icon: "📥" },
  { key: "reporting",        label: "Reporting",            icon: "📊" },
  { key: "analytics",        label: "Analytics",            icon: "📈" },
  { key: "marketplace",      label: "Marketplace",          icon: "🏪" },
  { key: "premium_services", label: "Premium Services",     icon: "⭐" },
  { key: "experiments",      label: "Experiments",          icon: "🧪" },
  { key: "knowledge_base",   label: "Knowledge Base",       icon: "📚" },
  { key: "emergency_engine", label: "Emergency Engine",     icon: "🚨" },
  { key: "udre",             label: "Rules Engine (UDRE)",  icon: "⚙️" },
];

const ROLLOUT_MODES = ["global", "country", "county", "role", "user_group", "beta", "percentage", "device_version"];
const ANNOUNCEMENT_TYPES = ["info", "warning", "critical", "maintenance", "emergency", "outage"];
const EXPERIMENT_TYPES = ["ab", "multivariate", "feature", "ui", "navigation", "search"];

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab() {
  const { data: stats, isError, refetch } = trpc.pcp.getDashboardStats.useQuery();
  return (
    <div className="space-y-6">
      {isError && (
        <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3 flex items-center justify-between gap-3">
          <span className="text-sm text-foreground">Couldn't load control plane stats — figures below show "—", not zero.</span>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5 shrink-0">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: "Feature Flags",    value: isError ? "—" : stats?.totalFlags ?? 0,          icon: Flag,       color: "text-blue-600" },
          { label: "Flags Enabled",    value: isError ? "—" : stats?.enabledFlags ?? 0,         icon: CheckCircle,color: "text-green-600" },
          { label: "Config Entries",   value: isError ? "—" : stats?.totalConfig ?? 0,          icon: Settings,   color: "text-purple-600" },
          { label: "Announcements",    value: isError ? "—" : stats?.activeAnnouncements ?? 0,  icon: Megaphone,  color: "text-orange-600" },
          { label: "Running Expts",    value: isError ? "—" : stats?.runningExperiments ?? 0,   icon: FlaskConical,color: "text-teal-600" },
          { label: "Kill Switches",    value: isError ? "—" : stats?.killedSwitches ?? 0,       icon: ShieldAlert,color: stats?.killedSwitches ? "text-red-600" : "text-muted-foreground" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 text-center">
              <Icon className={`h-6 w-6 mx-auto mb-1 ${color}`} />
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-xs text-muted-foreground">{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Platform Control Plane</CardTitle>
          <CardDescription>
            This dashboard provides operational control over Haki Navigator. All changes take effect immediately
            without redeployment. Every change is versioned and auditable.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {[
              { label: "Feature Flags", desc: "Enable or disable features by jurisdiction, county, role, or percentage rollout." },
              { label: "Remote Config", desc: "Change platform behaviour (cache TTLs, AI model, search settings) without code." },
              { label: "Kill Switches", desc: "Immediately disable any platform capability with one click. No deployment required." },
              { label: "Announcements", desc: "Broadcast maintenance notices, government outages, and emergency alerts." },
              { label: "Experiments", desc: "Run A/B tests on UI, navigation, and search. Collect anonymous metrics only." },
              { label: "Audit History", desc: "Every flag and config change is permanently logged with author and reason." },
            ].map(({ label, desc }) => (
              <div key={label} className="border rounded-lg p-3">
                <div className="font-medium text-sm">{label}</div>
                <div className="text-xs text-muted-foreground mt-1">{desc}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Feature Flags Tab ─────────────────────────────────────────────────────────
function FlagsTab() {
  const { toast } = useToast();
  const { data: flags, refetch } = trpc.pcp.listFlags.useQuery({});
  const upsertFlag = trpc.pcp.upsertFlag.useMutation({
    onSuccess: () => { toast({ title: "Flag saved" }); refetch(); },
    onError: (err) => toast({ title: "Failed to save flag", description: err.message, variant: "destructive" }),
  });
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ key: "", displayName: "", description: "", enabled: false, rolloutMode: "global", rolloutPct: 100, jurisdictionCode: "", county: "", owner: "", reason: "" });

  const openNew = () => { setForm({ key: "", displayName: "", description: "", enabled: false, rolloutMode: "global", rolloutPct: 100, jurisdictionCode: "", county: "", owner: "", reason: "" }); setEditing("new"); };
  const openEdit = (f: any) => { setForm({ ...f, reason: "" }); setEditing(f.key); };
  const save = () => { upsertFlag.mutate(form as any); setEditing(null); };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Feature Flags ({flags?.length ?? 0})</h3>
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" />New Flag</Button>
      </div>

      {editing && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader><CardTitle className="text-sm">{editing === "new" ? "New Feature Flag" : `Edit: ${editing}`}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Key</Label><Input value={form.key} onChange={e => setForm(p => ({ ...p, key: e.target.value }))} placeholder="feature.my_feature" disabled={editing !== "new"} /></div>
              <div><Label>Display Name</Label><Input value={form.displayName} onChange={e => setForm(p => ({ ...p, displayName: e.target.value }))} /></div>
            </div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Rollout Mode</Label>
                <Select value={form.rolloutMode} onValueChange={v => setForm(p => ({ ...p, rolloutMode: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ROLLOUT_MODES.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Rollout %</Label><Input type="number" min={0} max={100} value={form.rolloutPct} onChange={e => setForm(p => ({ ...p, rolloutPct: Number(e.target.value) }))} /></div>
              <div><Label>Jurisdiction</Label><Input value={form.jurisdictionCode} onChange={e => setForm(p => ({ ...p, jurisdictionCode: e.target.value }))} placeholder="KE" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Owner</Label><Input value={form.owner} onChange={e => setForm(p => ({ ...p, owner: e.target.value }))} /></div>
              <div><Label>Reason for Change</Label><Input value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} /></div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.enabled} onCheckedChange={v => setForm(p => ({ ...p, enabled: v }))} />
              <Label>{form.enabled ? "Enabled" : "Disabled"}</Label>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={save}>Save Flag</Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {(flags ?? []).map((f: any) => (
          <div key={f.key} className="flex items-center justify-between border rounded-lg px-4 py-3">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-medium">{f.key}</span>
                <Badge variant={f.enabled ? "default" : "secondary"}>{f.enabled ? "ON" : "OFF"}</Badge>
                <Badge variant="outline" className="text-xs">{f.rolloutMode}</Badge>
                {f.jurisdictionCode && <Badge variant="outline" className="text-xs">{f.jurisdictionCode}</Badge>}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">{f.displayName} {f.description ? `— ${f.description}` : ""}</div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => openEdit(f)}><Edit className="h-3 w-3" /></Button>
          </div>
        ))}
        {(flags ?? []).length === 0 && <div className="text-center text-muted-foreground py-8 text-sm">No feature flags yet. Create the first one.</div>}
      </div>
    </div>
  );
}

// ── Kill Switches Tab ─────────────────────────────────────────────────────────
function KillSwitchesTab() {
  const { toast } = useToast();
  const { data: switches, isLoading, isError, refetch } = trpc.pcp.listKillSwitches.useQuery();
  const toggle = trpc.pcp.toggleKillSwitch.useMutation({
    onSuccess: (_, vars) => {
      toast({ title: vars.kill ? `⚠️ ${vars.capability} KILLED` : `✅ ${vars.capability} restored`, variant: vars.kill ? "destructive" : "default" });
      refetch();
    },
    onError: (err, vars) => {
      toast({ title: `Failed to ${vars.kill ? "kill" : "restore"} ${vars.capability}`, description: err.message || "The action did not take effect — try again.", variant: "destructive" });
    },
  });
  const switchMap = new Map((switches ?? []).map((s: any) => [s.capability, s]));

  return (
    <div className="space-y-4">
      <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg p-4 text-sm text-red-800 dark:text-red-300">
        <strong>Kill switches take effect immediately.</strong> No deployment required. Use only in emergencies or planned maintenance.
      </div>
      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground text-sm">Loading current switch states…</div>
      ) : isError ? (
        <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-4 flex items-center justify-between gap-3">
          <span className="text-sm text-foreground">
            <strong>Couldn't load kill-switch states.</strong> Every capability below is shown as its default (ACTIVE) — this does NOT mean it's actually active, it means the real state is currently unknown. Do not treat this as confirmation of platform health.
          </span>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5 shrink-0">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      ) : null}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {CAPABILITIES.map(({ key, label, icon }) => {
          const sw = switchMap.get(key) as any;
          const isKilled = sw?.isKilled ?? false;
          return (
            <div key={key} className={`border rounded-lg p-4 flex items-center justify-between ${isKilled ? "border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30" : "border-border"}`}>
              <div className="flex items-center gap-3">
                <span className="text-xl">{icon}</span>
                <div>
                  <div className="font-medium text-sm">{label}</div>
                  {isKilled && sw?.reason && <div className="text-xs text-red-600 mt-0.5">Reason: {sw.reason}</div>}
                  {isKilled && sw?.killedAt && <div className="text-xs text-muted-foreground">Killed: {new Date(sw.killedAt).toLocaleString()}</div>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isKilled
                  ? <Badge variant="destructive" className="text-xs">KILLED</Badge>
                  : <Badge variant="outline" className="text-xs text-green-600">ACTIVE</Badge>
                }
                <Button
                  size="sm"
                  variant={isKilled ? "outline" : "destructive"}
                  onClick={() => toggle.mutate({ capability: key, kill: !isKilled, reason: isKilled ? "Restored" : "Manual kill" })}
                >
                  {isKilled ? <><Power className="h-3 w-3 mr-1" />Restore</> : <><PowerOff className="h-3 w-3 mr-1" />Kill</>}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Announcements Tab ─────────────────────────────────────────────────────────
function AnnouncementsTab() {
  const { toast } = useToast();
  const { data: announcements, refetch } = trpc.pcp.listAnnouncements.useQuery({});
  const upsert = trpc.pcp.upsertAnnouncement.useMutation({
    onSuccess: () => { toast({ title: "Announcement saved" }); refetch(); },
    onError: (err) => toast({ title: "Failed to save announcement", description: err.message, variant: "destructive" }),
  });
  const deactivate = trpc.pcp.deactivateAnnouncement.useMutation({
    onSuccess: () => { toast({ title: "Announcement deactivated" }); refetch(); },
    onError: (err) => toast({ title: "Failed to deactivate announcement", description: err.message, variant: "destructive" }),
  });
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ key: "", type: "info", priority: 50, titleEn: "", bodyEn: "", isDismissible: true, jurisdictionCode: "", startsAt: new Date().toISOString().slice(0, 16), endsAt: "", isActive: true });

  const save = () => { upsert.mutate({ ...form, startsAt: new Date(form.startsAt).toISOString(), endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : undefined } as any); setEditing(null); };

  const typeColor: Record<string, string> = { info: "bg-blue-100 text-blue-800", warning: "bg-yellow-100 text-yellow-800", critical: "bg-red-100 text-red-800", maintenance: "bg-muted text-muted-foreground", emergency: "bg-red-200 text-red-900", outage: "bg-orange-100 text-orange-800" };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Announcements ({announcements?.length ?? 0})</h3>
        <Button size="sm" onClick={() => { setForm({ key: "", type: "info", priority: 50, titleEn: "", bodyEn: "", isDismissible: true, jurisdictionCode: "", startsAt: new Date().toISOString().slice(0, 16), endsAt: "", isActive: true }); setEditing("new"); }}><Plus className="h-4 w-4 mr-1" />New</Button>
      </div>

      {editing && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader><CardTitle className="text-sm">New Announcement</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label>Key</Label><Input value={form.key} onChange={e => setForm(p => ({ ...p, key: e.target.value }))} placeholder="maintenance.2026-07" /></div>
              <div>
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ANNOUNCEMENT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Priority (0–100)</Label><Input type="number" value={form.priority} onChange={e => setForm(p => ({ ...p, priority: Number(e.target.value) }))} /></div>
            </div>
            <div><Label>Title (English)</Label><Input value={form.titleEn} onChange={e => setForm(p => ({ ...p, titleEn: e.target.value }))} /></div>
            <div><Label>Body (English)</Label><Textarea value={form.bodyEn} onChange={e => setForm(p => ({ ...p, bodyEn: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label>Jurisdiction</Label><Input value={form.jurisdictionCode} onChange={e => setForm(p => ({ ...p, jurisdictionCode: e.target.value }))} placeholder="KE (blank = all)" /></div>
              <div><Label>Starts At</Label><Input type="datetime-local" value={form.startsAt} onChange={e => setForm(p => ({ ...p, startsAt: e.target.value }))} /></div>
              <div><Label>Ends At</Label><Input type="datetime-local" value={form.endsAt} onChange={e => setForm(p => ({ ...p, endsAt: e.target.value }))} /></div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2"><Switch checked={form.isDismissible} onCheckedChange={v => setForm(p => ({ ...p, isDismissible: v }))} /><Label>Dismissible</Label></div>
              <div className="flex items-center gap-2"><Switch checked={form.isActive} onCheckedChange={v => setForm(p => ({ ...p, isActive: v }))} /><Label>Active</Label></div>
            </div>
            <div className="flex gap-2"><Button size="sm" onClick={save}>Save</Button><Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button></div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {(announcements ?? []).map((a: any) => (
          <div key={a.key} className={`border rounded-lg p-4 ${!a.isActive ? "opacity-50" : ""}`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeColor[a.type] ?? "bg-muted text-muted-foreground"}`}>{a.type.toUpperCase()}</span>
                  <span className="font-medium text-sm">{a.titleEn}</span>
                  {!a.isActive && <Badge variant="secondary" className="text-xs">Inactive</Badge>}
                </div>
                {a.bodyEn && <div className="text-xs text-muted-foreground">{a.bodyEn}</div>}
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                  <span><Clock className="h-3 w-3 inline mr-1" />{new Date(a.startsAt).toLocaleDateString()}</span>
                  {a.endsAt && <span>→ {new Date(a.endsAt).toLocaleDateString()}</span>}
                  {a.jurisdictionCode && <span><Globe className="h-3 w-3 inline mr-1" />{a.jurisdictionCode}</span>}
                </div>
              </div>
              {a.isActive && <Button size="sm" variant="ghost" className="text-red-600" onClick={() => deactivate.mutate({ key: a.key })}>Deactivate</Button>}
            </div>
          </div>
        ))}
        {(announcements ?? []).length === 0 && <div className="text-center text-muted-foreground py-8 text-sm">No announcements yet.</div>}
      </div>
    </div>
  );
}

// ── Experiments Tab ───────────────────────────────────────────────────────────
function ExperimentsTab() {
  const { toast } = useToast();
  const { data: experiments, refetch } = trpc.pcp.listExperiments.useQuery({});
  const upsert = trpc.pcp.upsertExperiment.useMutation({
    onSuccess: () => { toast({ title: "Experiment saved" }); refetch(); },
    onError: (err) => toast({ title: "Failed to save experiment", description: err.message, variant: "destructive" }),
  });
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ key: "", name: "", description: "", hypothesis: "", status: "draft", type: "ab", rolloutPct: 50, jurisdictionCode: "", variants: [{ variantKey: "control", name: "Control", weight: 50 }, { variantKey: "treatment", name: "Treatment", weight: 50 }] });

  const statusColor: Record<string, string> = { draft: "bg-muted text-muted-foreground", running: "bg-green-100 text-green-700", paused: "bg-yellow-100 text-yellow-700", completed: "bg-blue-100 text-blue-700", cancelled: "bg-red-100 text-red-700" };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Experiments ({experiments?.length ?? 0})</h3>
        <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-4 w-4 mr-1" />New Experiment</Button>
      </div>

      {editing && (
        <Card className="border-teal-200 bg-teal-50">
          <CardHeader><CardTitle className="text-sm">New Experiment</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Key</Label><Input value={form.key} onChange={e => setForm(p => ({ ...p, key: e.target.value }))} placeholder="exp.search_layout_v2" /></div>
              <div><Label>Name</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} /></div>
            </div>
            <div><Label>Hypothesis</Label><Textarea value={form.hypothesis} onChange={e => setForm(p => ({ ...p, hypothesis: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{EXPERIMENT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Rollout %</Label><Input type="number" min={0} max={100} value={form.rolloutPct} onChange={e => setForm(p => ({ ...p, rolloutPct: Number(e.target.value) }))} /></div>
              <div><Label>Jurisdiction</Label><Input value={form.jurisdictionCode} onChange={e => setForm(p => ({ ...p, jurisdictionCode: e.target.value }))} placeholder="KE" /></div>
            </div>
            <div className="flex gap-2"><Button size="sm" onClick={() => { upsert.mutate(form as any); setEditing(null); }}>Save</Button><Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button></div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {(experiments ?? []).map((e: any) => (
          <div key={e.key} className="border rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor[e.status] ?? "bg-muted text-muted-foreground"}`}>{e.status.toUpperCase()}</span>
                  <span className="font-medium text-sm">{e.name}</span>
                  <Badge variant="outline" className="text-xs">{e.type}</Badge>
                  <Badge variant="outline" className="text-xs">{e.rolloutPct}%</Badge>
                </div>
                {e.hypothesis && <div className="text-xs text-muted-foreground italic">{e.hypothesis}</div>}
                {e.variants?.length > 0 && (
                  <div className="flex gap-2 mt-2">
                    {e.variants.map((v: any) => (
                      <span key={v.variantKey} className="text-xs bg-muted text-muted-foreground rounded px-2 py-0.5">{v.name} ({v.weight}%)</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        {(experiments ?? []).length === 0 && <div className="text-center text-muted-foreground py-8 text-sm">No experiments yet.</div>}
      </div>
    </div>
  );
}

// ── Remote Config Tab ─────────────────────────────────────────────────────────
function ConfigTab() {
  const { toast } = useToast();
  const { data: configs, refetch } = trpc.pcp.listConfig.useQuery({});
  const upsert = trpc.pcp.upsertConfig.useMutation({
    onSuccess: () => { toast({ title: "Config saved" }); refetch(); },
    onError: (err) => toast({ title: "Failed to save config", description: err.message, variant: "destructive" }),
  });
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ key: "", scope: "global", jurisdictionCode: "", valueType: "string", value: "", description: "", isSecret: false, reason: "" });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Remote Configuration ({configs?.length ?? 0})</h3>
        <Button size="sm" onClick={() => setEditing(true)}><Plus className="h-4 w-4 mr-1" />New Entry</Button>
      </div>

      {editing && (
        <Card className="border-purple-200 bg-purple-50">
          <CardHeader><CardTitle className="text-sm">New Config Entry</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Key</Label><Input value={form.key} onChange={e => setForm(p => ({ ...p, key: e.target.value }))} placeholder="platform.cache_ttl_seconds" /></div>
              <div>
                <Label>Scope</Label>
                <Select value={form.scope} onValueChange={v => setForm(p => ({ ...p, scope: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["global", "country", "county", "organisation", "feature"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label>Value Type</Label>
                <Select value={form.valueType} onValueChange={v => setForm(p => ({ ...p, valueType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["string", "number", "boolean", "json", "array"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2"><Label>Value</Label><Input value={form.value} onChange={e => setForm(p => ({ ...p, value: e.target.value }))} /></div>
            </div>
            <div><Label>Description</Label><Input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></div>
            <div><Label>Reason for Change</Label><Input value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} /></div>
            <div className="flex gap-2"><Button size="sm" onClick={() => { upsert.mutate(form as any); setEditing(false); }}>Save</Button><Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button></div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {(configs ?? []).map((c: any) => (
          <div key={`${c.key}-${c.scope}`} className="flex items-center justify-between border rounded-lg px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-medium">{c.key}</span>
                <Badge variant="outline" className="text-xs">{c.scope}</Badge>
                <Badge variant="outline" className="text-xs">{c.valueType}</Badge>
                {c.jurisdictionCode && <Badge variant="outline" className="text-xs">{c.jurisdictionCode}</Badge>}
              </div>
              {c.description && <div className="text-xs text-muted-foreground mt-0.5">{c.description}</div>}
            </div>
            <div className="text-xs text-muted-foreground">v{c.version}</div>
          </div>
        ))}
        {(configs ?? []).length === 0 && <div className="text-center text-muted-foreground py-8 text-sm">No config entries yet.</div>}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AdminControlPlane() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6 text-primary" />
          Platform Control Plane
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Operational control over platform behaviour. All changes take effect immediately without redeployment.
        </p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex flex-wrap gap-1 h-auto">
          <TabsTrigger value="overview"><BarChart3 className="h-3 w-3 mr-1" />Overview</TabsTrigger>
          <TabsTrigger value="flags"><Flag className="h-3 w-3 mr-1" />Feature Flags</TabsTrigger>
          <TabsTrigger value="config"><Settings className="h-3 w-3 mr-1" />Config</TabsTrigger>
          <TabsTrigger value="kill"><ShieldAlert className="h-3 w-3 mr-1" />Kill Switches</TabsTrigger>
          <TabsTrigger value="announcements"><Megaphone className="h-3 w-3 mr-1" />Announcements</TabsTrigger>
          <TabsTrigger value="experiments"><FlaskConical className="h-3 w-3 mr-1" />Experiments</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4"><OverviewTab /></TabsContent>
        <TabsContent value="flags" className="mt-4"><FlagsTab /></TabsContent>
        <TabsContent value="config" className="mt-4"><ConfigTab /></TabsContent>
        <TabsContent value="kill" className="mt-4"><KillSwitchesTab /></TabsContent>
        <TabsContent value="announcements" className="mt-4"><AnnouncementsTab /></TabsContent>
        <TabsContent value="experiments" className="mt-4"><ExperimentsTab /></TabsContent>
      </Tabs>
    </div>
  );
}
