/**
 * KnowledgeBase — Universal data-driven browse page for all CKM entity types.
 * Replaces any hardcoded institution/category lists.
 * All data comes from the CKM API.
 */
import { useState, useEffect } from "react";
import AppLayout from "@/components/AppLayout";
import { useLocation, Link } from "wouter";
import {
  Search, Building2, MapPin, Scale, GitBranch, BookOpen,
  Briefcase, CalendarHeart, Filter, X, ExternalLink, Clock,
  CheckCircle2, AlertTriangle, ShieldCheck, IdCard, ChevronRight
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { EntityList } from "../components/EntityCard";
import { Skeleton } from "../components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../components/ui/dialog";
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
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setOrgType(undefined)}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${!orgType ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40"}`}
        >
          All
        </button>
        {ORG_TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => setOrgType(t.value === orgType ? undefined : t.value)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${orgType === t.value ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40"}`}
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
          emptyMessage="No organisations found matching your criteria."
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
    "identity", "legal", "healthcare", "land", "business", "finance"
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setDomain(undefined)}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${!domain ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40"}`}
        >
          All
        </button>
        {DOMAINS.map(d => (
          <button
            key={d}
            onClick={() => setDomain(d === domain ? undefined : d)}
            className={`text-xs px-3 py-1.5 rounded-full border capitalize transition-colors ${domain === d ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40"}`}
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
          emptyMessage="No workflows found matching your criteria."
        />
      )}
    </div>
  );
}

// ─── Laws Tab ─────────────────────────────────────────────────────────────────
function LawsTab({ search, jurisdiction, onSelectLaw }: { search: string; jurisdiction: string; onSelectLaw: (law: any) => void }) {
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
        actionLabel: "Read Summary & Details",
        onAction: () => onSelectLaw(law),
      }))}
      emptyMessage="No laws found."
    />
  );
}

// ─── Locations / Offices Tab ──────────────────────────────────────────────────
function LocationsTab({ search, jurisdiction, onSelectLocation }: { search: string; jurisdiction: string; onSelectLocation: (loc: any) => void }) {
  const [type, setType] = useState<string | undefined>();

  const { data, isLoading } = trpc.ckm.listLocations.useQuery({
    jurisdictionCode: jurisdiction,
    search: search || undefined,
    locationType: type,
    limit: 50,
    offset: 0,
  });

  const TYPES = [
    { value: "office", label: "Public Offices" },
    { value: "judicial", label: "Courts & Judicial" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setType(undefined)}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${!type ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40"}`}
        >
          All Locations
        </button>
        {TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => setType(t.value === type ? undefined : t.value)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${type === t.value ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40"}`}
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
          items={(data ?? []).map((loc: any) => ({
            entityType: "location" as CKMEntityType,
            id: loc.id,
            slug: loc.slug,
            title: loc.name,
            subtitle: loc.addressCity ? `${loc.addressStreet || ""}, ${loc.addressCity}` : undefined,
            description: loc.addressCounty ? `County: ${loc.addressCounty}` : undefined,
            badge: loc.locationType,
            verificationStatus: loc.verificationStatus as any,
            website: loc.googleMapsUrl ?? undefined,
            actionLabel: "View Map & Directions",
            onAction: () => onSelectLocation(loc),
          }))}
          emptyMessage="No office locations found matching your query."
        />
      )}
    </div>
  );
}

// ─── Articles Tab ─────────────────────────────────────────────────────────────
function ArticlesTab({ search, jurisdiction, onSelectArticle }: { search: string; jurisdiction: string; onSelectArticle: (art: any) => void }) {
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
        onAction: () => onSelectArticle(art),
      }))}
      emptyMessage="No articles found."
    />
  );
}

// ─── Services Tab ─────────────────────────────────────────────────────────────
function ServicesTab({ search, jurisdiction, onSelectService }: { search: string; jurisdiction: string; onSelectService: (svc: any) => void }) {
  const [type, setType] = useState<string | undefined>();

  const { data, isLoading } = trpc.ckm.listServices.useQuery({
    jurisdictionCode: jurisdiction,
    search: search || undefined,
    serviceType: type,
    limit: 50,
    offset: 0,
  });

  const TYPES = [
    { value: "administrative", label: "Administrative" },
    { value: "financial", label: "Financial / Tax" },
    { value: "healthcare", label: "Healthcare" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setType(undefined)}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${!type ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40"}`}
        >
          All Services
        </button>
        {TYPES.map(t => (
          <button
            key={t.value}
            onClick={() => setType(t.value === type ? undefined : t.value)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${type === t.value ? "bg-primary text-primary-foreground border-primary" : "bg-background text-muted-foreground border-border hover:border-primary/40"}`}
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
          items={(data ?? []).map((svc: any) => ({
            entityType: "service" as CKMEntityType,
            id: svc.id,
            slug: svc.slug,
            title: svc.name,
            subtitle: svc.baseFeeAmount ? `Fee: ${svc.feeCurrency} ${svc.baseFeeAmount}` : "Free Service",
            description: svc.description ?? undefined,
            badge: svc.serviceType,
            verificationStatus: svc.verificationStatus as any,
            website: svc.digitalChannelUrl ?? undefined,
            actionLabel: "View Portal & Service Details",
            onAction: () => onSelectService(svc),
          }))}
          emptyMessage="No government services found."
        />
      )}
    </div>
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
        badge: le.urgency ? le.urgency.replace("_", " ") : undefined,
        actionLabel: "See What To Do",
        onAction: () => navigate(`/navigate?situation=${encodeURIComponent(le.name)}`),
      }))}
      emptyMessage="No life events found."
    />
  );
}

// ─── Main Page Component ─────────────────────────────────────────────────────
// Every /knowledge/* route (organisations, workflows, laws, articles, the
// generic :section catch-all, and /knowledge?type=... query-param links used
// elsewhere in the app) rendered this same page, but it always defaulted to
// the "organisations" tab regardless of which one the URL promised -- so
// /knowledge/workflows, /knowledge/laws etc. silently showed Organisations.
// Only /knowledge/organisations "worked" by coincidence of matching the
// hardcoded default. This derives the real initial tab from the URL instead.
function resolveInitialKnowledgeTab(): string {
  const validIds = new Set(TABS.map(t => t.id));
  const path = window.location.pathname;
  const lastSegment = path.replace(/\/$/, "").split("/").pop() ?? "";
  if (validIds.has(lastSegment)) return lastSegment;

  const typeParam = new URLSearchParams(window.location.search).get("type");
  if (typeParam) {
    const byEntityType = TABS.find(t => t.entityType === typeParam);
    if (byEntityType) return byEntityType.id;
  }
  return "organisations";
}

export default function KnowledgeBase() {
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [jurisdiction] = useState("KE");
  const [activeTab, setActiveTab] = useState(resolveInitialKnowledgeTab);

  // Detail Modal state
  const [detailModal, setDetailModal] = useState<{
    isOpen: boolean;
    title: string;
    badge?: string;
    subtitle?: string;
    description?: string;
    contentHtml?: string;
    plainLanguage?: string;
    url?: string;
    urlLabel?: string;
    details?: Array<{ label: string; value: string }>;
  }>({ isOpen: false, title: "" });

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setActiveSearch(search);
  }

  function clearSearch() {
    setSearch("");
    setActiveSearch("");
  }

  function openLawModal(law: any) {
    setDetailModal({
      isOpen: true,
      title: law.title,
      badge: law.lawType?.toUpperCase(),
      subtitle: law.citation,
      description: law.summary,
      url: law.fullTextUrl,
      urlLabel: "View Full Statute on Kenya Law",
      details: [
        { label: "Jurisdiction", value: law.jurisdictionCode },
        { label: "Status", value: law.status },
        { label: "Verification", value: law.verificationStatus || "Unverified" },
      ],
    });
  }

  function openLocationModal(loc: any) {
    setDetailModal({
      isOpen: true,
      title: loc.name,
      badge: loc.locationType?.toUpperCase(),
      subtitle: loc.addressStreet ? `${loc.addressStreet}, ${loc.addressCity}` : loc.addressCity,
      description: loc.addressCounty ? `County Location: ${loc.addressCounty}, Kenya` : undefined,
      url: loc.googleMapsUrl,
      urlLabel: "Open Google Maps Directions",
      details: [
        { label: "City", value: loc.addressCity },
        { label: "County", value: loc.addressCounty || "Not specified" },
        { label: "Emergency Access", value: loc.isEmergencyAccessible ? "Yes (24/7)" : "Standard Hours" },
      ],
    });
  }

  function openServiceModal(svc: any) {
    setDetailModal({
      isOpen: true,
      title: svc.name,
      badge: svc.serviceType?.toUpperCase(),
      subtitle: svc.baseFeeAmount ? `Official Fee: ${svc.feeCurrency} ${svc.baseFeeAmount}` : "Free Service",
      description: svc.description,
      url: svc.digitalChannelUrl,
      urlLabel: "Open Digital Service Portal",
      details: [
        { label: "Availability", value: svc.availability || "Available" },
        { label: "Digital Channel", value: svc.isFullyDigital ? "Fully Online" : "Hybrid / Portal" },
        { label: "Est. Processing Time", value: `${svc.estProcessingDays || 1} day(s)` },
      ],
    });
  }

  function openArticleModal(art: any) {
    setDetailModal({
      isOpen: true,
      title: art.title,
      badge: "GUIDE",
      description: art.summary,
      plainLanguage: art.plainLanguageVersion,
      contentHtml: art.body,
      details: [
        { label: "Jurisdiction", value: art.jurisdictionCode || "KE" },
        { label: "Verification", value: art.verificationStatus || "Unverified" },
      ],
    });
  }

  // Stage 3 fix: real navigation targets (UniversalSearch's search-result
  // links) previously pointed at /knowledge/articles/${slug}, a route that
  // was never registered -- articles are viewed via this page's own modal,
  // not a separate detail route (unlike workflows/organisations, which do
  // have one). Rather than leaving that a dead link, this page now reads a
  // ?article=<slug> query param and opens the real article's modal
  // automatically when present, so the link actually delivers what it
  // promised.
  const deepLinkSlug = new URLSearchParams(window.location.search).get("article");
  const { data: deepLinkArticle } = trpc.ckm.getArticle.useQuery(
    { slug: deepLinkSlug ?? "" },
    { enabled: !!deepLinkSlug }
  );
  useEffect(() => {
    if (deepLinkArticle) openArticleModal(deepLinkArticle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLinkArticle]);

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Page Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Knowledge Base</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Browse verified Kenyan public sector organisations, canonical workflows, statutes, offices, and administrative services.
          </p>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search organisations, workflows, laws, offices, services..."
              className="pl-9 pr-10"
            />
            {search && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Button type="submit">Search</Button>
        </form>

        {activeSearch && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Active filter query:</span>
            <Badge variant="secondary" className="gap-1">
              {activeSearch}
              <button onClick={clearSearch}><X className="w-3 h-3" /></button>
            </Badge>
          </div>
        )}

        {/* Featured Domain: Identity — a curated cross-entity hub (ID
            card/passport workflows + office finder), distinct from the
            generic entity-type tabs below. Previously had zero inbound
            links anywhere in the app (MASTER/10 Track 6). */}
        <Link
          href="/knowledge/identity"
          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:border-primary/40 hover:bg-accent transition-smooth"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <IdCard className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Identity Documents</p>
              <p className="text-xs text-muted-foreground">National ID, passport, and identity workflows in one place</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </Link>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex-wrap h-auto gap-1 bg-muted p-1">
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
            <LawsTab search={activeSearch} jurisdiction={jurisdiction} onSelectLaw={openLawModal} />
          </TabsContent>
          <TabsContent value="locations" className="mt-6">
            <LocationsTab search={activeSearch} jurisdiction={jurisdiction} onSelectLocation={openLocationModal} />
          </TabsContent>
          <TabsContent value="articles" className="mt-6">
            <ArticlesTab search={activeSearch} jurisdiction={jurisdiction} onSelectArticle={openArticleModal} />
          </TabsContent>
          <TabsContent value="services" className="mt-6">
            <ServicesTab search={activeSearch} jurisdiction={jurisdiction} onSelectService={openServiceModal} />
          </TabsContent>
          <TabsContent value="life_events" className="mt-6">
            <LifeEventsTab jurisdiction={jurisdiction} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Detail Dialog Modal */}
      <Dialog open={detailModal.isOpen} onOpenChange={open => setDetailModal(prev => ({ ...prev, isOpen: open }))}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              {detailModal.badge && (
                <Badge variant="outline" className="text-xs font-semibold">
                  {detailModal.badge}
                </Badge>
              )}
              <Badge variant="secondary" className="text-[10px] bg-green-50 text-green-700 border-green-200 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Verified Data
              </Badge>
            </div>
            <DialogTitle className="text-xl font-bold text-foreground leading-snug">
              {detailModal.title}
            </DialogTitle>
            {detailModal.subtitle && (
              <DialogDescription className="text-sm font-medium text-primary">
                {detailModal.subtitle}
              </DialogDescription>
            )}
          </DialogHeader>

          <div className="space-y-4 py-2">
            {detailModal.description && (
              <div className="text-sm text-foreground bg-muted p-3 rounded-lg border border-border leading-relaxed">
                {detailModal.description}
              </div>
            )}

            {detailModal.plainLanguage && (
              <div className="bg-accent/10 border border-accent/30 p-3 rounded-lg text-xs text-accent-foreground space-y-1">
                <p className="font-semibold flex items-center gap-1 text-accent-foreground">
                  <CheckCircle2 className="w-3.5 h-3.5 text-accent-foreground" /> Key Takeaway (Plain Language)
                </p>
                <p>{detailModal.plainLanguage}</p>
              </div>
            )}

            {detailModal.details && detailModal.details.length > 0 && (
              <div className="grid grid-cols-2 gap-2 text-xs bg-card border border-border p-3 rounded-lg">
                {detailModal.details.map((d, idx) => (
                  <div key={idx}>
                    <span className="text-muted-foreground block">{d.label}</span>
                    <span className="font-medium text-foreground">{d.value}</span>
                  </div>
                ))}
              </div>
            )}

            {detailModal.url && (
              <div className="pt-2">
                <a
                  href={detailModal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {detailModal.urlLabel || "Open External Official Portal"}
                </a>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
