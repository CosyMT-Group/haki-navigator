import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import AppLayout from "@/components/AppLayout";
import { CKMBreadcrumb } from "@/components/CKMBreadcrumb";
import { LocationFinder } from "@/components/LocationFinder";
import { Phase2WorkflowFilter, Phase2WorkflowFilterState } from "@/components/Phase2WorkflowFilter";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  IdCard,
  RefreshCw,
  Baby,
  Receipt,
  ChevronRight,
  Clock,
  Banknote,
  Wifi,
  WifiOff,
  ShieldCheck,
  AlertTriangle,
  Phone,
  Globe,
  BookOpen,
  Download,
} from "lucide-react";

// ── Workflow card config ───────────────────────────────────────────────────────
const IDENTITY_WORKFLOWS = [
  {
    slug: "ke-first-national-id",
    icon: IdCard,
    ecosystem: "identity",
    color: "bg-blue-50 border-blue-200 hover:border-blue-400",
    iconColor: "text-blue-600",
    badgeColor: "bg-blue-100 text-blue-700",
    title: "Apply for First National ID",
    subtitle: "For citizens turning 18",
    feeText: "Free",
    isFree: true,
    durationText: "2–4 weeks",
    canDoOnline: true,
    steps: 6,
    urgency: null,
  },
  {
    slug: "ke-replace-national-id",
    icon: RefreshCw,
    ecosystem: "identity",
    color: "bg-orange-50 border-orange-200 hover:border-orange-400",
    iconColor: "text-orange-600",
    badgeColor: "bg-orange-100 text-orange-700",
    title: "Replace Lost or Damaged ID",
    subtitle: "Lost, stolen, or damaged ID",
    feeText: "KES 300",
    isFree: false,
    durationText: "2–4 weeks",
    canDoOnline: false,
    steps: 5,
    urgency: "Report loss to police first",
  },
  {
    slug: "ke-birth-certificate",
    icon: Baby,
    ecosystem: "civil",
    color: "bg-green-50 border-green-200 hover:border-green-400",
    iconColor: "text-green-600",
    badgeColor: "bg-green-100 text-green-700",
    title: "Birth Certificate Registration",
    subtitle: "Register a newborn baby",
    feeText: "Free (within 6 months)",
    isFree: true,
    durationText: "Same day – 7 days",
    canDoOnline: false,
    steps: 4,
    urgency: "Register within 6 months to avoid fees",
  },
  {
    slug: "ke-kra-pin",
    icon: Receipt,
    ecosystem: "taxation",
    color: "bg-purple-50 border-purple-200 hover:border-purple-400",
    iconColor: "text-purple-600",
    badgeColor: "bg-purple-100 text-purple-700",
    title: "KRA PIN Registration",
    subtitle: "Required for employment & business",
    feeText: "Free",
    isFree: true,
    durationText: "Instant — online",
    canDoOnline: true,
    steps: 4,
    urgency: null,
  },
];

// ── Quick contacts ────────────────────────────────────────────────────────────
const QUICK_CONTACTS = [
  { label: "Huduma Call Centre", value: "0800-221-000", type: "phone", note: "Toll-free" },
  { label: "IPRS Hotline", value: "+254-20-222-2022", type: "phone", note: null },
  { label: "KRA Contact Centre", value: "+254-20-281-0000", type: "phone", note: null },
  { label: "eCitizen Portal", value: "ecitizen.go.ke", type: "web", note: "Online services" },
  { label: "iTax Portal", value: "itax.kra.go.ke", type: "web", note: "KRA PIN registration" },
  { label: "EACC Anti-Corruption", value: "0800-720-682", type: "phone", note: "Toll-free, report corruption" },
];

export default function IdentityDomain() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState("workflows");

  // Phase 2 Workflow Filter State
  const [workflowFilterState, setWorkflowFilterState] = useState<Phase2WorkflowFilterState>({
    ecosystem: "all",
    onlineOnly: false,
    feeType: "all",
    query: "",
  });

  // Fetch workflows from CKM
  const { data: workflowsData, isLoading } = trpc.ckm.listWorkflows.useQuery({
    jurisdictionCode: "KE",
    taxonomyCategorySlug: "identity",
  });

  // Filtered workflows list based on compact Phase 2 filter criteria
  const filteredWorkflows = useMemo(() => {
    return IDENTITY_WORKFLOWS.filter((wf) => {
      // 1. Ecosystem / Category
      if (workflowFilterState.ecosystem !== "all") {
        if (wf.ecosystem !== workflowFilterState.ecosystem) return false;
      }

      // 2. Online Mode
      if (workflowFilterState.onlineOnly && !wf.canDoOnline) {
        return false;
      }

      // 3. Fee structure
      if (workflowFilterState.feeType === "free" && !wf.isFree) {
        return false;
      }
      if (workflowFilterState.feeType === "paid" && wf.isFree) {
        return false;
      }

      // 4. Keyword search
      if (workflowFilterState.query.trim() !== "") {
        const q = workflowFilterState.query.toLowerCase();
        const match =
          wf.title.toLowerCase().includes(q) ||
          wf.subtitle.toLowerCase().includes(q) ||
          wf.slug.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [workflowFilterState]);

  // Fetch knowledge articles
  const { data: articlesData } = trpc.ckm.listArticles.useQuery({
    jurisdictionCode: "KE",
    limit: 10,
  });

  // Fetch offline packs
  const { data: offlinePacksData } = trpc.ckm.listOfflinePacks.useQuery({
    jurisdictionCode: "KE",
  });

  // Pick the most recent active offline pack for Kenya
  const identityPack = offlinePacksData?.[0] ?? null;

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Breadcrumb */}
        <CKMBreadcrumb
          items={[
            { label: "Home", href: "/" },
            { label: "Knowledge Base", href: "/knowledge" },
            { label: "Identity & Civil Registration" },
          ]}
        />

        {/* Hero */}
        <div className="rounded-2xl bg-gradient-to-br from-primary to-primary/80 p-6 text-primary-foreground">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-primary-foreground/20 p-3">
              <IdCard className="h-8 w-8 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">Identity & Civil Registration</h1>
              <p className="mt-1 text-primary-foreground/80 text-sm leading-relaxed">
                National ID cards, birth certificates, and KRA PIN registration for Kenyan citizens.
                All services are free or have fixed, low official fees.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-xs">4 Workflows</Badge>
                <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-xs">19 Steps</Badge>
                <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-xs">Verified Information</Badge>
                <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-xs">Offline Available</Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Anti-corruption alert */}
        <Alert className="border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30">
          <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertDescription className="text-amber-800 dark:text-amber-200 text-sm">
            <strong>Zero Corruption Zone:</strong> All identity services are free or have fixed official fees.
            If anyone asks for unofficial payments, call the EACC toll-free on{" "}
            <strong>0800-720-682</strong>.
          </AlertDescription>
        </Alert>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
            <TabsTrigger value="workflows">Workflows</TabsTrigger>
            <TabsTrigger value="offices">Find Office</TabsTrigger>
            <TabsTrigger value="articles">Know Your Rights</TabsTrigger>
            <TabsTrigger value="contacts">Contacts</TabsTrigger>
          </TabsList>

          {/* ── WORKFLOWS TAB ── */}
          <TabsContent value="workflows" className="space-y-4 mt-4">
            <p className="text-sm text-muted-foreground">
              Select a workflow to see the complete step-by-step guide, required documents, fees, and your rights.
            </p>

            {/* DEDICATED COMPACT PHASE 2 WORKFLOW FILTER (50% REDUCED VISUAL SIZE) */}
            <Phase2WorkflowFilter
              filterState={workflowFilterState}
              onChange={setWorkflowFilterState}
              onReset={() =>
                setWorkflowFilterState({
                  ecosystem: "all",
                  onlineOnly: false,
                  feeType: "all",
                  query: "",
                })
              }
              totalResultsCount={filteredWorkflows.length}
            />

            {filteredWorkflows.length === 0 ? (
              <div className="text-center py-8 bg-muted border border-dashed border-border rounded-xl space-y-2">
                <p className="text-sm font-semibold text-foreground">No workflows match your active filter criteria</p>
                <p className="text-xs text-muted-foreground">Try selecting "All Ecosystems" or clearing search query filters.</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setWorkflowFilterState({
                      ecosystem: "all",
                      onlineOnly: false,
                      feeType: "all",
                      query: "",
                    })
                  }
                  className="h-7 text-xs font-bold mt-1"
                >
                  Reset Workflow Filters
                </Button>
              </div>
            ) : (
              filteredWorkflows.map((wf) => {
                const Icon = wf.icon;
                return (
                  <Card
                    key={wf.slug}
                    className={`cursor-pointer border-2 transition-all ${wf.color}`}
                    onClick={() => navigate(`/knowledge/workflows/${wf.slug}`)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className={`rounded-xl p-2.5 ${wf.badgeColor}`}>
                          <Icon className={`h-5 w-5 ${wf.iconColor}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-semibold text-foreground">{wf.title}</h3>
                              <p className="text-sm text-muted-foreground">{wf.subtitle}</p>
                            </div>
                            <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                          </div>

                          {wf.urgency && (
                            <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded-md px-2 py-1 w-fit">
                              <AlertTriangle className="h-3 w-3" />
                              {wf.urgency}
                            </div>
                          )}

                          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Banknote className="h-3 w-3" />
                              {wf.feeText}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {wf.durationText}
                            </span>
                            <span className="flex items-center gap-1">
                              {wf.canDoOnline ? (
                                <>
                                  <Wifi className="h-3 w-3 text-green-600 dark:text-green-400" />
                                  <span className="text-green-700 dark:text-green-400">Online available</span>
                                </>
                              ) : (
                                <>
                                  <WifiOff className="h-3 w-3" />
                                  In-person only
                                </>
                              )}
                            </span>
                            <span className="flex items-center gap-1">
                              <BookOpen className="h-3 w-3" />
                              {wf.steps} steps
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}

            {/* Offline pack download */}
            {identityPack && (
              <Card className="border-dashed border-border bg-muted">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-background p-2">
                        <Download className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">Download Offline Pack</p>
                        <p className="text-xs text-muted-foreground">
                          All 4 workflows available offline · ~{Math.round((identityPack as any).sizeKb / 1024 * 10) / 10} MB
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate("/offline")}
                    >
                      Download
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* ── OFFICES TAB ── */}
          <TabsContent value="offices" className="mt-4">
            <LocationFinder
              jurisdictionCode="KE"
              title="Find an Identity Services Office"
            />
          </TabsContent>

          {/* ── ARTICLES TAB ── */}
          <TabsContent value="articles" className="space-y-4 mt-4">
            <p className="text-sm text-muted-foreground">
              Know your rights and how to protect yourself from corruption.
            </p>

            {/* Static featured articles (always shown) */}
            {[
              {
                slug: "identity-citizen-rights-kenya",
                title: "Your Rights When Applying for Identity Documents",
                summary: "A plain-language guide to your legal rights under Kenyan law.",
                icon: ShieldCheck,
                color: "text-blue-600",
                bg: "bg-blue-50",
              },
              {
                slug: "identity-anti-corruption-guide",
                title: "Anti-Corruption Guide: Identity Services",
                summary: "How to identify and report corruption when applying for identity documents.",
                icon: AlertTriangle,
                color: "text-amber-600",
                bg: "bg-amber-50",
              },
              {
                slug: "identity-late-registration-guide",
                title: "Late Birth Registration: What to Do",
                summary: "How to register a birth that was not registered within the first 6 months.",
                icon: Baby,
                color: "text-green-600",
                bg: "bg-green-50",
              },
              {
                slug: "kra-pin-uses-kenya",
                title: "What You Need a KRA PIN For",
                summary: "All the transactions and services that require a KRA PIN in Kenya.",
                icon: Receipt,
                color: "text-purple-600",
                bg: "bg-purple-50",
              },
            ].map((article) => {
              const Icon = article.icon;
              // Stage 3 civic-integrity fix: these cards previously
              // navigated to /knowledge/articles/${slug} -- a route that
              // was never registered, and none of these 4 slugs correspond
              // to a real article in ckm_knowledge_articles or the
              // application's fallback content either. The topics are real
              // and useful (worth keeping visible as a roadmap of planned
              // guides) but no article has actually been written for any of
              // them yet -- shown as an honest "not yet published" state
              // rather than a click that led nowhere.
              return (
                <Card key={article.slug} className="opacity-75">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`rounded-lg p-2 ${article.bg}`}>
                        <Icon className={`h-4 w-4 ${article.color}`} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-medium text-sm text-foreground">{article.title}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">{article.summary}</p>
                        <p className="text-[11px] text-muted-foreground mt-1 italic">Guide not yet published</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          {/* ── CONTACTS TAB ── */}
          <TabsContent value="contacts" className="space-y-4 mt-4">
            <p className="text-sm text-muted-foreground">
              Official contacts for identity services. Do not use unofficial brokers or agents.
            </p>

            <div className="space-y-2">
              {QUICK_CONTACTS.map((contact) => (
                <Card key={contact.label} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-muted p-2">
                          {contact.type === "phone" ? (
                            <Phone className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Globe className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{contact.label}</p>
                          <p className="text-xs text-muted-foreground">{contact.value}</p>
                          {contact.note && (
                            <p className="text-xs text-green-700 dark:text-green-400 mt-0.5">{contact.note}</p>
                          )}
                        </div>
                      </div>
                      {contact.type === "phone" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                        >
                          <a href={`tel:${contact.value.replace(/\s/g, "")}`}>Call</a>
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                        >
                          <a href={`https://${contact.value}`} target="_blank" rel="noopener noreferrer">
                            Visit
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Separator />

            <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-red-800 dark:text-red-200">Report Corruption</p>
                  <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                    If any official or broker asks for unofficial payments, report immediately to the
                    Ethics and Anti-Corruption Commission (EACC).
                  </p>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="mt-2"
                    asChild
                  >
                    <a href="tel:0800720682">Call EACC: 0800-720-682 (Free)</a>
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
