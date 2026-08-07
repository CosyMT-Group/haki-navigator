/**
 * OrganisationDetail — Full data-driven organisation profile page.
 * Renders any CKM organisation from the database.
 * No hardcoded institution logic.
 */
import { useParams, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { OrganisationProfile } from "../components/OrganisationProfile";
import { CKMBreadcrumb } from "../components/CKMBreadcrumb";

export default function OrganisationDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();

  const { data: org, isLoading, error } = trpc.ckm.getOrganisation.useQuery(
    { slug: slug! },
    { enabled: !!slug }
  );

  if (isLoading) {
    return (
      <AppLayout>
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6" role="status" aria-label="Loading organisation profile">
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
      </AppLayout>
    );
  }

  if (error || !org) {
    return (
      <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-16 text-center" role="alert" aria-labelledby="organisation-not-found-heading">
        <AlertTriangle className="w-10 h-10 text-orange-400 mx-auto mb-3" aria-hidden="true" />
        <h1 id="organisation-not-found-heading" className="text-lg font-semibold text-foreground mb-2">Organisation Not Found</h1>
        <p className="text-sm text-gray-500 mb-6">
          This organisation may not exist yet or may not have been loaded into the knowledge base.
        </p>
        <Button onClick={() => navigate("/knowledge")}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Knowledge Base
        </Button>
      </div>
    </AppLayout>
    );
  }

  return (
    <AppLayout>
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6" aria-labelledby="organisation-profile-heading">
      {/* Breadcrumb */}
      <CKMBreadcrumb items={[
        { label: "Knowledge Base", href: "/knowledge" },
        { label: "Organisations", href: "/knowledge/organisations" },
        { label: org.name },
      ]} />

      <OrganisationProfile
        org={org as any}
        onStartWorkflow={() =>
          navigate(`/navigate?situation=${encodeURIComponent(`I need help with ${org.name}`)}`)
        }
      />
    </div>
    </AppLayout>
  );
}
