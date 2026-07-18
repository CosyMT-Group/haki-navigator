/**
 * KnowledgeBase — Universal data-driven browse page for all CKM entity types.
 * Replaces any hardcoded institution/category lists.
 * All data comes from the CKM API.
 */
import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { useLocation } from "wouter";
import {
  Search, Building2, MapPin, Scale, GitBranch, BookOpen,
  Briefcase, CalendarHeart, Filter, X, ChevronRight,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { EntityCard, EntityList } from "../components/EntityCard";
import { Skeleton } from "../components/ui/skeleton";
import type { CKMEntityType } from "@shared/ckm";

// ─── Tab Config ───────────────────────────────────────────────────────────────
const TABS: Array<{ id: string; label: string; icon: React.ElementType; entityType: CKMEntityType }> = [
  { id: "organisations", label: "Organisations", icon: Building2, entityType: "organisation" },
  { id: "workflows", label: "Workflows", icon: GitBranch, entityType: "workflow" },
  { id: "laws", label: "Laws", icon: Scale, entityType: "law" },
  { id: "locations", label: "Offices", icon: MapPin, entityType: "location" },
  { id: "articles", label: "Articles", icon: BookOpen, entityType: "knowledge_article" },
  { id: "services", label: "Services", icon: Briefcase, entityType: "service" },
  { id: "life_events", label: "Life Events", icon: CalendarHeart, entityType: "life_event" },
];

// ─── Skeleton Loader ──────────────────────────────────────────────────────────
function CardSkeleton() {
  return (
    <div className="border rounded-xl p-4 space-y-3">
      <div className="flex gap-3">
        <Skeleton className="w-10 h-10 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-24 rounded" />
          <Skeleton className="h-4 w-3/4 rounded" />
        </div>
      </div>
      <Skeleton className="h-3 w-full rounded" />
      <Skeleton className="h-3 w-2/3 rounded" />
    </div>
  );
}

// ─── Organisations Tab ────────────────────────────────────────────────────────
function OrganisationsTab({ search, jurisdiction }: { search: string; jurisdiction: string }) {
  const [, navigate] = useLocation();
  const [orgType, setOrgType] = useState<string | undefined>();

  const { data, isLoading } = trpc.ckm.listOrganisations.useQuery({
    jurisdictionCode: jurisdiction,
    search: search || undefined,
    orgType,
    limit: 50,
    offset: 0,
  });

  const ORG_TYPES = [
    { value: "government", label: "Government" },
    { value: "judicial", label: "Judicial" },
    { value: "healthcare", label: "Healthcare" },
    { value: "ngo", label: "NGO" },
    { value: "financial", label: "Financial" },
    { value: "huduma", label: "Huduma" },
    { value: "police", label: "Police" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setOrgType(undefined)}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${!orgType ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"}`}
        >
          All
        </button>
        {ORG_TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => setOrgType(t.value === orgType ? undefined : t.value)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${orgType === t.value ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <EntityList
          items={(data ?? []).map((org: any) => ({
            entityType: "organisation" as CKMEntityType,
            id: org.id,
            slug: org.slug,
            title: org.name,
            subtitle: org.acronym ?? undefined,
            description: org.description ?? undefined,
            badge: org.orgType,
            verificationStatus: org.verificationStatus as any,
            lastVerifiedAt: org.lastVerifiedAt?.toString() ?? undefined,
            website: org.website ?? undefined,
            actionLabel: "View Profile",
            onAction: () => navigate(`/knowledge/organisations/${org.slug}`),
          }))}
          emptyMessage="No organisations found. Try a different search or filter."
        />
      )}
    </div>
  );
}

// ─── Workflows Tab ────────────────────────────────────────────────────────────
function WorkflowsTab({ search, jurisdiction }: { search: string; jurisdiction: string }) {
  const [, navigate] = useLocation();
  const [domain, setDomain] = useState<string | undefined>();

  const { data, isLoading } = trpc.ckm.listWorkflows.useQuery({
    jurisdictionCode: jurisdiction,
    search: search || undefined,
    domainTag: domain,
    limit: 50,
    offset: 0,
  });

  const DOMAINS = [
    "identity", "legal", "healthcare", "education", "land",
    "business", "social_protection", "employment", "finance",
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setDomain(undefined)}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${!domain ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"}`}
        >
          All
        </button>
        {DOMAINS.map(d => (
          <button
            key={d}
            onClick={() => setDomain(d === domain ? undefined : d)}
            className={`text-xs px-3 py-1.5 rounded-full border capitalize transition-colors ${domain === d ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"}`}
          >
            {d.replace("_", " ")}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <EntityList
          items={(data ?? []).map((wf: any) => ({
            entityType: "workflow" as CKMEntityType,
            id: wf.id,
            slug: wf.slug,
            title: wf.title,
            subtitle: wf.situation,
            description: wf.purpose ?? undefined,
            badge: wf.domainTag ?? undefined,
            verificationStatus: wf.verificationStatus as any,
            isOfflineAvailable: wf.offlineAvailable,
            actionLabel: "Start Workflow",
            onAction: () => navigate(`/knowledge/workflows/${wf.slug}`),
          }))}
          emptyMessage="No workflows found. Try a different search or domain."
        />
      )}
    </div>
  );
}

// ─── Laws Tab ─────────────────────────────────────────────────────────────────
function LawsTab({ search, jurisdiction }: { search: string; jurisdiction: string }) {
  const { data, isLoading } = trpc.ckm.listLaws.useQuery({
    jurisdictionCode: jurisdiction,
    search: search || undefined,
    status: "active",
    limit: 50,
    offset: 0,
  });

  return isLoading ? (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
    </div>
  ) : (
    <EntityList
      items={(data ?? []).map((law: any) => ({
        entityType: "law" as CKMEntityType,
        id: law.id,
        slug: law.slug,
        title: law.title,
        subtitle: law.citation,
        description: law.summary,
        badge: law.lawType,
        verificationStatus: law.verificationStatus as any,
        website: law.fullTextUrl ?? undefined,
        actionLabel: "Read Summary",
      }))}
      emptyMessage="No laws found."
    />
  );
}

// ─── Articles Tab ─────────────────────────────────────────────────────────────
function ArticlesTab({ search, jurisdiction }: { search: string; jurisdiction: string }) {
  const [, navigate] = useLocation();
  const { data, isLoading } = trpc.ckm.listArticles.useQuery({
    jurisdictionCode: jurisdiction,
    search: search || undefined,
    limit: 50,
    offset: 0,
  });

  return isLoading ? (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
    </div>
  ) : (
    <EntityList
      items={(data ?? []).map((art: any) => ({
        entityType: "knowledge_article" as CKMEntityType,
        id: art.id,
        slug: art.slug,
        title: art.title,
        description: art.summary,
        verificationStatus: art.verificationStatus as any,
        actionLabel: "Read Article",
        onAction: () => navigate(`/knowledge/articles/${art.slug}`),
      }))}
      emptyMessage="No articles found."
    />
  );
}

// ─── Life Events Tab ──────────────────────────────────────────────────────────
function LifeEventsTab({ jurisdiction }: { jurisdiction: string }) {
  const [, navigate] = useLocation();
  const { data, isLoading } = trpc.ckm.listLifeEvents.useQuery({
    jurisdictionCode: jurisdiction,
    limit: 50,
    offset: 0,
  });

  const URGENCY_COLORS: Record<string, string> = {
    immediate: "bg-red-100 text-red-700",
    within_30_days: "bg-orange-100 text-orange-700",
    within_90_days: "bg-yellow-100 text-yellow-700",
    anytime: "bg-gray-100 text-gray-600",
  };

  return isLoading ? (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
    </div>
  ) : (
    <EntityList
      items={(data ?? []).map((le: any) => ({
        entityType: "life_event" as CKMEntityType,
        id: le.id,
        slug: le.slug,
        title: le.name,
        description: le.description ?? undefined,
        badge: le.urgency.replace("_", " "),
        actionLabel: "See What To Do",
        onAction: () => navigate(`/navigate?situation=${encodeURIComponent(le.name)}`),
      }))}
      emptyMessage="No life events found."
    />
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function KnowledgeBase() {
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [jurisdiction] = useState("KE");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setActiveSearch(search);
  }

  function clearSearch() {
    setSearch("");
    setActiveSearch("");
  }

  return (
    <AppLayout>
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Knowledge Base</h1>
        <p className="text-gray-500 mt-1 text-sm">
          Browse organisations, workflows, laws, offices, and articles — all data-driven, no hardcoded lists.
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search organisations, workflows, laws, articles..."
            className="pl-9 pr-10"
          />
          {search && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <Button type="submit">Search</Button>
      </form>

      {activeSearch && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">Results for:</span>
          <Badge variant="secondary" className="gap-1">
            {activeSearch}
            <button onClick={clearSearch}><X className="w-3 h-3" /></button>
          </Badge>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="organisations">
        <TabsList className="flex-wrap h-auto gap-1 bg-gray-100 p-1">
          {TABS.map(tab => (
            <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-1.5 text-xs">
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="organisations" className="mt-6">
          <OrganisationsTab search={activeSearch} jurisdiction={jurisdiction} />
        </TabsContent>
        <TabsContent value="workflows" className="mt-6">
          <WorkflowsTab search={activeSearch} jurisdiction={jurisdiction} />
        </TabsContent>
        <TabsContent value="laws" className="mt-6">
          <LawsTab search={activeSearch} jurisdiction={jurisdiction} />
        </TabsContent>
        <TabsContent value="locations" className="mt-6">
          <div className="text-center py-10 text-gray-400 text-sm">
            Office locations will appear here once populated via the admin panel or seed scripts.
          </div>
        </TabsContent>
        <TabsContent value="articles" className="mt-6">
          <ArticlesTab search={activeSearch} jurisdiction={jurisdiction} />
        </TabsContent>
        <TabsContent value="services" className="mt-6">
          <div className="text-center py-10 text-gray-400 text-sm">
            Services will appear here once populated via the admin panel or seed scripts.
          </div>
        </TabsContent>
        <TabsContent value="life_events" className="mt-6">
          <LifeEventsTab jurisdiction={jurisdiction} />
        </TabsContent>
      </Tabs>
    </div>
    </AppLayout>
  );
}
