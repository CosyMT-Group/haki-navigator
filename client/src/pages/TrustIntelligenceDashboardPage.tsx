/**
 * Haki Navigator — Trust Intelligence Dashboard Page
 * Implementation Sprint 02
 *
 * Route: /trust/organisations/:slug/dashboard
 *
 * Resolves organisation identity via CKM (ckm.getOrganisation),
 * then renders the TrustIntelligenceDashboard component.
 *
 * ARCHITECTURAL COMPLIANCE:
 * - Organisation identity sourced from CKM (zero hardcoding)
 * - Stateless page — all intelligence fetched via tRPC
 * - Uses wouter for routing (project standard)
 */

import React from "react";
import AppLayout from "@/components/AppLayout";
import { useParams } from "wouter";
import { trpc } from "../lib/trpc";
import { TrustIntelligenceDashboard } from "../components/TrustIntelligenceDashboard";

export function TrustIntelligenceDashboardPage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: org, isLoading, isError } = trpc.ckm.getOrganisation.useQuery(
    { slug: slug ?? "" },
    { enabled: !!slug }
  );

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">Loading trust intelligence…</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (isError || !org) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center max-w-sm mx-auto px-4">
          <div className="text-5xl mb-4">⚠</div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Organisation Not Found</h2>
          <p className="text-gray-500 text-sm mb-4">
            The organisation you are looking for could not be found.
          </p>
          <a
            href="/knowledge/organisations"
            className="inline-block bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            Browse Organisations
          </a>
        </div>
      </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <nav className="max-w-4xl mx-auto flex items-center gap-2 text-sm text-gray-500" aria-label="Breadcrumb">
          <a href="/" className="hover:text-blue-700">Home</a>
          <span>›</span>
          <a href="/knowledge/organisations" className="hover:text-blue-700">Organisations</a>
          <span>›</span>
          <a href={`/knowledge/organisations/${slug}`} className="hover:text-blue-700">{org.name}</a>
          <span>›</span>
          <a href={`/knowledge/organisations/${slug}?tab=trust`} className="hover:text-blue-700">Trust Profile</a>
          <span>›</span>
          <span className="text-gray-900 font-medium">Trust Intelligence</span>
        </nav>
      </div>

      {/* Page content */}
      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* Page header */}
        <div className="mb-5">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{org.name}</h1>
              <p className="text-gray-500 text-sm mt-0.5">Trust Intelligence Dashboard</p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <a
                href={`/knowledge/organisations/${slug}`}
                className="text-sm text-blue-700 hover:underline border border-blue-200 px-3 py-1.5 rounded-lg"
              >
                Organisation Profile
              </a>
              <a
                href={`/knowledge/organisations/${slug}?tab=trust`}
                className="text-sm text-blue-700 hover:underline border border-blue-200 px-3 py-1.5 rounded-lg"
              >
                Trust Profile
              </a>
            </div>
          </div>
        </div>

        {/* Dashboard */}
        <TrustIntelligenceDashboard
          entityType="organisation"
          entityId={org.id}
          organisationName={org.name}
          jurisdictionCode="KE"
          stakeholderRole="citizen"
        />

        {/* Footer note */}
        <div className="mt-6 text-center text-xs text-gray-400">
          <p>
            Trust intelligence is derived from verified operational signals, citizen experiences, and service performance data.
            All scores are evidence-based and explainable.
          </p>
        </div>
      </div>
    </AppLayout>
  );
}

export default TrustIntelligenceDashboardPage;
