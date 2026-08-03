/**
 * OrganisationTrustProfilePage — Trust Infrastructure: Sprint 01
 *
 * Route: /trust/organisations/:slug
 *
 * Fetches the CKM organisation by slug to resolve entityId and entityName,
 * then renders the OrganisationTrustProfile component with full OPS intelligence.
 *
 * ARCHITECTURE COMPLIANCE:
 * - CKM provides identity (name, id) — never mutated
 * - OPS provides intelligence — read-only via tRPC
 * - No hardcoded institution logic
 * - No direct database access
 */

import { useParams, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ArrowLeft, AlertTriangle, ShieldCheck } from "lucide-react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/button";
import { Skeleton } from "../components/ui/skeleton";
import { CKMBreadcrumb } from "../components/CKMBreadcrumb";
import { OrganisationTrustProfile } from "../components/OrganisationTrustProfile";

export default function OrganisationTrustProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();

  // Resolve organisation identity from CKM (read-only)
  const { data: org, isLoading, error } = trpc.ckm.getOrganisation.useQuery(
    { slug: slug! },
    { enabled: !!slug }
  );

  if (isLoading) {
    return (
      <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-5 w-48 rounded" />
        <div className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-20 rounded" />
            <Skeleton className="h-5 w-56 rounded" />
          </div>
        </div>
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
      </AppLayout>
    );
  }

  if (error || !org) {
    return (
      <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <AlertTriangle className="w-10 h-10 text-orange-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Organisation Not Found</h2>
        <p className="text-sm text-gray-500 mb-6">
          This organisation may not exist in the knowledge base.
        </p>
        <Button variant="outline" onClick={() => navigate("/knowledge/organisations")}>
          <ArrowLeft className="w-4 h-4 mr-1" />
          Back to Organisations
        </Button>
      </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Breadcrumb */}
      <CKMBreadcrumb items={[
        { label: "Knowledge Base",   href: "/knowledge" },
        { label: "Organisations",    href: "/knowledge/organisations" },
        { label: org.name,           href: `/knowledge/organisations/${slug}` },
        { label: "Trust Profile" },
      ]} />

      {/* Page Header */}
      <div className="flex items-start gap-3">
        <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
          <ShieldCheck className="w-5 h-5 text-blue-700" />
        </div>
        <div>
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Trust Profile</p>
          <h1 className="text-xl font-bold text-gray-900">{org.name}</h1>
          {org.acronym && (
            <p className="text-sm text-gray-500">{org.acronym}</p>
          )}
        </div>
      </div>

      {/* Back to Organisation Profile */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(`/knowledge/organisations/${slug}`)}
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          View Organisation Profile
        </Button>
      </div>

      {/* Trust Profile — reads from OPS via tRPC */}
      <OrganisationTrustProfile
        entityType="organisation"
        entityId={org.id}
        entityName={org.name}
        jurisdictionCode={org.jurisdictionCode ?? "KE"}
        slug={slug}
      />
    </div>
    </AppLayout>
  );
}
