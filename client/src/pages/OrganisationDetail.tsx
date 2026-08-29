/**
 * OrganisationDetail — Full data-driven organisation profile page.
 * Renders any CKM organisation from the database.
 * No hardcoded institution logic.
 */
import { useParams, useLocation } from "wouter";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { OrganisationProfile } from "../components/OrganisationProfile";
import { CKMBreadcrumb } from "../components/CKMBreadcrumb";
import { EmptyStateCard } from "../components/EmptyStateCard";

export default function OrganisationDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();

  const { data: org, isLoading, error, refetch } = trpc.ckm.getOrganisation.useQuery(
    { slug: slug! },
    { enabled: !!slug, staleTime: 2 * 60 * 1000 }
  );

  const requestedTab = new URLSearchParams(window.location.search).get("tab");
  const initialTab = requestedTab === "trust" || requestedTab === "locations" ? requestedTab : "contacts";

  if (isLoading) {
    return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-6 w-32 rounded" />
        <div className="flex gap-4">
          <Skeleton className="w-14 h-14 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-6 w-2/3 rounded" />
          </div>
        </div>
        <Skeleton className="h-4 w-full rounded" />
        <Skeleton className="h-4 w-3/4 rounded" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  // A genuine fetch failure looked identical to "doesn't exist" -- honest
  // distinction matters, since one is worth retrying and the other isn't.
  if (error) {
    return (
        <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
          <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
          <p className="text-foreground font-medium">Couldn't load this organisation</p>
          <p className="text-sm text-muted-foreground">This is a connection problem, not a sign it doesn't exist.</p>
          <Button variant="outline" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </div>
    );
  }

  if (!org) {
    return (
        <div className="max-w-2xl mx-auto px-4 py-16">
          <EmptyStateCard
            icon={AlertTriangle}
            title="Organisation Not Found"
            description="This organisation may not exist yet or may not have been loaded into the knowledge base."
            action={{ label: "Back to Knowledge Base", onClick: () => navigate("/knowledge") }}
          />
        </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Back navigation -- real browser-history-aware back, not just the
          breadcrumb's fixed parent links below. */}
      <ContextualBackButton fallbackHref="/knowledge/organisations" label="Back" />

      {/* Breadcrumb */}
      <CKMBreadcrumb items={[
        { label: "Knowledge Base", href: "/knowledge" },
        { label: "Organisations", href: "/knowledge/organisations" },
        { label: org.name },
      ]} />

      <OrganisationProfile
        org={org as any}
        initialTab={initialTab}
        onStartWorkflow={() =>
          navigate(`/navigate?situation=${encodeURIComponent(`I need help with ${org.name}`)}`)
        }
      />
    </div>
  );
}
