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
import { Link, useParams } from "wouter";
import { trpc } from "../lib/trpc";
import { TrustIntelligenceDashboard } from "../components/TrustIntelligenceDashboard";

export function TrustIntelligenceDashboardPage() {
  const { slug } = useParams<{ slug: string }>();

  // Organisation identity is stable data -- a short default staleTime just
  // meant an extra refetch on every remount/refocus for no real benefit.
  const { data: org, isLoading, isError, refetch } = trpc.ckm.getOrganisation.useQuery(
    { slug: slug ?? "" },
    { enabled: !!slug, staleTime: 5 * 60 * 1000 }
  );

  if (isLoading) {
    return (

        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">Loading trust intelligence…</p>
          </div>
        </div>

    );
  }

  if (isError || !org) {
    return (

        <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center max-w-sm mx-auto px-4">
          <div className="text-5xl mb-4">⚠</div>
          <h2 className="text-lg font-semibold text-foreground mb-2">
            {isError ? "Couldn't load this organisation" : "Organisation Not Found"}
          </h2>
          <p className="text-muted-foreground text-sm mb-4">
            {isError
              ? "This may be a connection problem rather than a sign the organisation doesn't exist."
              : "The organisation you are looking for could not be found."}
          </p>
          <div className="flex items-center justify-center gap-2">
            {isError && (
              <button
                onClick={() => refetch()}
                className="inline-block bg-muted text-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-muted/70 border border-border"
              >
                Try again
              </button>
            )}
            <Link
              href="/knowledge/organisations"
              className="inline-block bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90"
            >
              Browse Organisations
            </Link>
          </div>
        </div>
      </div>

    );
  }

  return (
    <>
      {/* Breadcrumb */}
      <div className="bg-card border-b border-border px-4 py-3">
        <nav className="max-w-4xl mx-auto flex items-center gap-2 text-sm text-muted-foreground" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-primary">Home</Link>
          <span>›</span>
          <Link href="/knowledge/organisations" className="hover:text-primary">Organisations</Link>
          <span>›</span>
          <Link href={`/knowledge/organisations/${slug}`} className="hover:text-primary">{org.name}</Link>
          <span>›</span>
          <Link href={`/knowledge/organisations/${slug}?tab=trust`} className="hover:text-primary">Trust Profile</Link>
          <span>›</span>
          <span className="text-foreground font-medium">Trust Intelligence</span>
        </nav>
      </div>

      {/* Page content */}
      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* Page header */}
        <div className="mb-5">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h1 className="text-xl font-bold text-foreground">{org.name}</h1>
              <p className="text-muted-foreground text-sm mt-0.5">Trust Intelligence Dashboard</p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <Link
                href={`/knowledge/organisations/${slug}`}
                className="text-sm text-primary hover:underline border border-primary/30 px-3 py-1.5 rounded-lg"
              >
                Organisation Profile
              </Link>
              <Link
                href={`/knowledge/organisations/${slug}?tab=trust`}
                className="text-sm text-primary hover:underline border border-primary/30 px-3 py-1.5 rounded-lg"
              >
                Trust Profile
              </Link>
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
        <div className="mt-6 text-center text-xs text-muted-foreground">
          <p>
            Trust intelligence is derived from verified operational signals, citizen experiences, and service performance data.
            All scores are evidence-based and explainable.
          </p>
        </div>
      </div>
    </>
  );
}

export default TrustIntelligenceDashboardPage;
