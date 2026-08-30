/**
 * AdminCKM — Knowledge Population Framework admin panel.
 * Allows admins to add, edit, and manage all CKM entity types.
 * No hardcoded categories — all entity types are data-driven.
 */
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { keepPreviousData } from "@tanstack/react-query";
import {
  Building2, GitBranch, Scale, BookOpen, MapPin, Phone,
  Briefcase, CalendarHeart, Globe, Plus, Search, Edit,
  CheckCircle, AlertCircle, Clock, RefreshCw, Database,
  Upload, Download, ArrowLeft, ShieldCheck,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";
import { toast } from "sonner";

// Search boxes here fired a query per keystroke -- debounce so typing
// doesn't hammer the backend with a new request on every character.
function useDebouncedValue(value: string, delayMs = 300): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function PanelErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 py-8 text-center px-4">
      <AlertCircle className="w-5 h-5 text-destructive" />
      <p className="text-sm text-foreground">Couldn't load this data — connection problem, not a sign the list is empty.</p>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
        <RefreshCw className="w-3.5 h-3.5" /> Retry
      </Button>
    </div>
  );
}

// ─── Entity Stats Card ────────────────────────────────────────────────────────
function EntityStatCard({
  icon: Icon,
  label,
  count,
  verified,
  stale,
  color,
}: {
  icon: React.ElementType;
  label: string;
  count: number | string;
  verified?: number;
  stale?: number;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-3 mb-3">
          <div className={`p-2 rounded-lg ${color}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold text-foreground">{count}</p>
          </div>
        </div>
        {(verified !== undefined || stale !== undefined) && (
          <div className="flex gap-3 text-xs">
            {verified !== undefined && (
              <span className="flex items-center gap-1 text-emerald-600">
                <CheckCircle className="w-3 h-3" /> {verified} verified
              </span>
            )}
            {stale !== undefined && stale > 0 && (
              <span className="flex items-center gap-1 text-amber-600">
                <AlertCircle className="w-3 h-3" /> {stale} stale
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Organisations Panel ──────────────────────────────────────────────────────
function OrganisationsPanel() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const { data, isLoading, isError, refetch } = trpc.ckm.listOrganisations.useQuery({
    jurisdictionCode: "KE",
    search: debouncedSearch || undefined,
    limit: 100,
    offset: 0,
  }, { placeholderData: keepPreviousData });

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search organisations..." className="pl-8 h-9 text-sm" />
        </div>
        <Button size="sm" onClick={() => refetch()}>
          <RefreshCw className="w-3.5 h-3.5" />
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : isError ? (
        <PanelErrorState onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {(data ?? []).map((org: any) => (
            <div key={org.id} className="flex items-center gap-3 p-3 border rounded-lg bg-card hover:bg-muted">
              <div className="p-1.5 bg-indigo-100 rounded-md flex-shrink-0">
                <Building2 className="w-3.5 h-3.5 text-indigo-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{org.name}</p>
                <p className="text-xs text-muted-foreground">{org.orgType} · {org.jurisdictionCode}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {org.verificationStatus === "verified" && <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
                {org.verificationStatus === "stale" && <AlertCircle className="w-3.5 h-3.5 text-amber-500" />}
                <Badge variant={org.isActive ? "secondary" : "destructive"} className="text-xs">
                  {org.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
          ))}
          {data?.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No organisations yet. Use the seed script to populate initial data.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Workflows Panel ──────────────────────────────────────────────────────────
function WorkflowsPanel() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const { data, isLoading, isError, refetch } = trpc.ckm.listWorkflows.useQuery({
    jurisdictionCode: "KE",
    search: debouncedSearch || undefined,
    limit: 100,
    offset: 0,
  }, { placeholderData: keepPreviousData });

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search workflows..." className="pl-8 h-9 text-sm" />
        </div>
        <Button size="sm" onClick={() => refetch()}>
          <RefreshCw className="w-3.5 h-3.5" />
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : isError ? (
        <PanelErrorState onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {(data ?? []).map((wf: any) => (
            <div key={wf.id} className="flex items-center gap-3 p-3 border rounded-lg bg-card hover:bg-muted">
              <div className="p-1.5 bg-orange-100 rounded-md flex-shrink-0">
                <GitBranch className="w-3.5 h-3.5 text-orange-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{wf.title}</p>
                <p className="text-xs text-muted-foreground truncate">{wf.situation}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {wf.offlineAvailable && <Badge variant="outline" className="text-xs text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800">Offline</Badge>}
                {wf.verificationStatus === "verified" && <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
              </div>
            </div>
          ))}
          {data?.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No workflows yet. Use the seed script to populate initial data.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Laws Panel ───────────────────────────────────────────────────────────────
function LawsPanel() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const { data, isLoading, isError, refetch } = trpc.ckm.listLaws.useQuery({
    jurisdictionCode: "KE",
    search: debouncedSearch || undefined,
    limit: 100,
    offset: 0,
  }, { placeholderData: keepPreviousData });

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search laws..." className="pl-8 h-9 text-sm" />
      </div>
      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : isError ? (
        <PanelErrorState onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {(data ?? []).map((law: any) => (
            <div key={law.id} className="flex items-center gap-3 p-3 border rounded-lg bg-card">
              <div className="p-1.5 bg-purple-100 rounded-md flex-shrink-0">
                <Scale className="w-3.5 h-3.5 text-purple-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{law.title}</p>
                <p className="text-xs text-muted-foreground">{law.citation} · {law.lawType}</p>
              </div>
              <Badge variant="outline" className="text-xs flex-shrink-0">{law.status}</Badge>
            </div>
          ))}
          {data?.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">No laws yet.</div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Articles Panel ───────────────────────────────────────────────────────────
function ArticlesPanel() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const { data, isLoading, isError, refetch } = trpc.ckm.listArticles.useQuery({
    jurisdictionCode: "KE",
    search: debouncedSearch || undefined,
    limit: 100,
    offset: 0,
  }, { placeholderData: keepPreviousData });

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search articles..." className="pl-8 h-9 text-sm" />
      </div>
      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : isError ? (
        <PanelErrorState onRetry={() => refetch()} />
      ) : (
        <div className="space-y-2">
          {(data ?? []).map((art: any) => (
            <div key={art.id} className="flex items-center gap-3 p-3 border rounded-lg bg-card">
              <div className="p-1.5 bg-muted rounded-md flex-shrink-0">
                <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{art.title}</p>
                <p className="text-xs text-muted-foreground truncate">{art.summary}</p>
              </div>
              {art.verificationStatus === "verified" && <CheckCircle className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />}
            </div>
          ))}
          {data?.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">No articles yet.</div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Seed Instructions Panel ──────────────────────────────────────────────────
function SeedPanel() {
  const seedOfflinePacks = trpc.offline.seedDefaultPacks.useMutation({
    onSuccess: (data) => toast.success(`Seeded ${data.seeded} offline packs`),
    onError: (err) => toast.error(err.message),
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="w-4 h-4" />
            Knowledge Population
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded-lg p-4">
            <p className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2">Run Seed Scripts</p>
            <p className="text-xs text-blue-700 dark:text-blue-300 mb-3">
              Populate the CKM database with Kenya data by running these scripts from the project root:
            </p>
            <div className="space-y-2">
              <Card className="rounded-md p-2 gap-0 shadow-none font-mono text-xs text-foreground">
                node scripts/seed-taxonomy.mjs
              </Card>
              <Card className="rounded-md p-2 gap-0 shadow-none font-mono text-xs text-foreground">
                node scripts/seed-ckm-kenya.mjs
              </Card>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-foreground">Quick Actions</p>
            <Button
              size="sm"
              variant="outline"
              className="w-full justify-start"
              onClick={() => seedOfflinePacks.mutate()}
              disabled={seedOfflinePacks.isPending}
            >
              <Download className="w-3.5 h-3.5 mr-2" />
              Seed Default Offline Packs
            </Button>
          </div>

          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-lg p-4">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-2">Adding New Data</p>
            <p className="text-xs text-amber-800 dark:text-amber-200">
              To add a new country, organisation, workflow, law, or category — add a row to the corresponding CKM table.
              No code changes required. The UI renders from data automatically.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminCKM() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-4">
        <ShieldCheck className="h-12 w-12 text-muted-foreground" />
        <h1 className="font-display text-2xl font-semibold">Admin Access Required</h1>
        <p className="text-muted-foreground max-w-sm">You need admin privileges to access the CKM panel.</p>
        <Button onClick={() => navigate("/")} variant="outline" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Haki Navigator
        </Button>
      </div>
    );
  }

  // Stats queries -- counts show "—" rather than a fabricated-looking "0"
  // when the query itself failed, so a connection problem never reads as
  // "there is genuinely nothing here."
  const { data: orgs, isError: orgsError } = trpc.ckm.listOrganisations.useQuery({ jurisdictionCode: "KE", limit: 200, offset: 0 });
  const { data: workflows, isError: workflowsError } = trpc.ckm.listWorkflows.useQuery({ jurisdictionCode: "KE", limit: 200, offset: 0 });
  const { data: laws, isError: lawsError } = trpc.ckm.listLaws.useQuery({ jurisdictionCode: "KE", limit: 200, offset: 0 });
  const { data: articles, isError: articlesError } = trpc.ckm.listArticles.useQuery({ jurisdictionCode: "KE", limit: 200, offset: 0 });

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => navigate("/admin")}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Admin Dashboard
          </button>
          <h1 className="text-2xl font-bold text-foreground">CKM Knowledge Base</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Canonical Knowledge Model — all data-driven, no hardcoded content.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <EntityStatCard
          icon={Building2}
          label="Organisations"
          count={orgsError ? "—" : orgs?.length ?? 0}
          verified={orgs?.filter((o: any) => o.verificationStatus === "verified").length}
          color="bg-indigo-100 text-indigo-700"
        />
        <EntityStatCard
          icon={GitBranch}
          label="Workflows"
          count={workflowsError ? "—" : workflows?.length ?? 0}
          verified={workflows?.filter((w: any) => w.verificationStatus === "verified").length}
          color="bg-orange-100 text-orange-700"
        />
        <EntityStatCard
          icon={Scale}
          label="Laws"
          count={lawsError ? "—" : laws?.length ?? 0}
          verified={laws?.filter((l: any) => l.verificationStatus === "verified").length}
          color="bg-purple-100 text-purple-700"
        />
        <EntityStatCard
          icon={BookOpen}
          label="Articles"
          count={articlesError ? "—" : articles?.length ?? 0}
          verified={articles?.filter((a: any) => a.verificationStatus === "verified").length}
          color="bg-slate-100 text-slate-700"
        />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="organisations">
        <TabsList className="flex-wrap h-auto gap-1 bg-muted p-1">
          <TabsTrigger value="organisations" className="text-xs">
            <Building2 className="w-3.5 h-3.5 mr-1" /> Organisations
          </TabsTrigger>
          <TabsTrigger value="workflows" className="text-xs">
            <GitBranch className="w-3.5 h-3.5 mr-1" /> Workflows
          </TabsTrigger>
          <TabsTrigger value="laws" className="text-xs">
            <Scale className="w-3.5 h-3.5 mr-1" /> Laws
          </TabsTrigger>
          <TabsTrigger value="articles" className="text-xs">
            <BookOpen className="w-3.5 h-3.5 mr-1" /> Articles
          </TabsTrigger>
          <TabsTrigger value="seed" className="text-xs">
            <Database className="w-3.5 h-3.5 mr-1" /> Seed & Import
          </TabsTrigger>
        </TabsList>

        <TabsContent value="organisations" className="mt-6"><OrganisationsPanel /></TabsContent>
        <TabsContent value="workflows" className="mt-6"><WorkflowsPanel /></TabsContent>
        <TabsContent value="laws" className="mt-6"><LawsPanel /></TabsContent>
        <TabsContent value="articles" className="mt-6"><ArticlesPanel /></TabsContent>
        <TabsContent value="seed" className="mt-6"><SeedPanel /></TabsContent>
      </Tabs>
    </div>
  );
}
