/**
 * OrganisationDetail — Full data-driven organisation profile page.
 * Renders any CKM organisation from the database.
 * No hardcoded institution logic.
 */
import { useParams, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { AlertTriangle } from "lucide-react";
import { trpc } from "../lib/trpc";
import { Skeleton } from "../components/ui/skeleton";
import { OrganisationProfile } from "../components/OrganisationProfile";
import { CKMBreadcrumb } from "../components/CKMBreadcrumb";
import { EmptyStateCard } from "../components/EmptyStateCard";

export default function OrganisationDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();

  const { data: org, isLoading, error } = trpc.ckm.getOrganisation.useQuery(
    { slug: slug! },
    { enabled: !!slug }
  );

  const requestedTab = new URLSearchParams(window.location.search).get("tab");
  const initialTab = requestedTab === "trust" || requestedTab === "locations" ? requestedTab : "contacts";

  if (isLoading) {
    return (
      <AppLayout>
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
      </AppLayout>
    );
  }

  if (error || !org) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto px-4 py-16">
          <EmptyStateCard
            icon={AlertTriangle}
            title="Organisation Not Found"
            description="This organisation may not exist yet or may not have been loaded into the knowledge base."
            action={{ label: "Back to Knowledge Base", onClick: () => navigate("/knowledge") }}
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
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
    </AppLayout>
  );
}
