/**
 * OIC — Growth, Competition & Opportunity (Section 4, per the product/UX
 * reference mock).
 *
 * HAKI has no competitor-performance data (no revenue, no market share, no
 * customer-acquisition figures for anyone) -- inventing any of that would be
 * exactly the fabrication this platform refuses to do. What IS real: the
 * directory itself. Who else operates in the same category and county is
 * genuine, observed, on-file directory composition, and is presented as
 * exactly that -- never relabeled as "competitors" or "market share".
 *
 * 7-layer redesign pass: recomposed onto the same dense panel-grid language
 * as Layer 1 (shared OicPanel.tsx primitives) instead of this layer's older,
 * sparser single-column card stack. No query, no data shape, and no
 * honest-empty/error/loading branch changed -- only composition did.
 */
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Building2, MapPin, ShieldCheck, AlertTriangle, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { Metric } from "./Metric";
import { Panel, EvidenceTile, SectionRule, OicMasthead } from "./OicPanel";

const STABLE_DIRECTORY_QUERY = { staleTime: 60_000 };

function PanelError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 py-4 text-center">
      <AlertTriangle className="h-4 w-4 text-red-700" />
      <p className="text-xs text-[var(--oic-text-muted)]">Couldn't load {label} right now — this is a connection problem, not a sign there are none.</p>
      <Button variant="outline" size="sm" className="gap-1.5" onClick={onRetry}>
        <RefreshCw className="w-3 h-3" />
        Try again
      </Button>
    </div>
  );
}

export function GrowthCompetitionOpportunityPanel({ organizationSlug }: { organizationSlug: string }) {
  const profileQuery = trpc.businesses.getBusinessProfile.useQuery({ slug: organizationSlug }, STABLE_DIRECTORY_QUERY);
  const category = profileQuery.data?.profile?.category ?? undefined;
  const county = profileQuery.data?.profile?.county ?? undefined;

  const sameCategoryCounty = trpc.businesses.searchBusinesses.useQuery(
    { category, county, limit: 50 },
    { enabled: !!category && !!county, ...STABLE_DIRECTORY_QUERY }
  );
  const sameCategoryKenya = trpc.businesses.searchBusinesses.useQuery(
    { category, limit: 100 },
    { enabled: !!category, ...STABLE_DIRECTORY_QUERY }
  );

  if (profileQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-[var(--oic-text-muted)]" />
      </div>
    );
  }

  if (profileQuery.isError) {
    return (
      <Panel>
        <PanelError label="this organization's profile" onRetry={() => profileQuery.refetch()} />
      </Panel>
    );
  }

  if (!profileQuery.data?.profile) {
    return (
      <Panel>
        <p className="text-sm text-[var(--oic-text-muted)]">Directory composition isn't available right now — this organization couldn't be resolved.</p>
      </Panel>
    );
  }

  const profile = profileQuery.data.profile;

  if (!category) {
    return (
      <Panel className="space-y-2">
        <Badge className="bg-[var(--oic-border)] text-[var(--oic-text-muted)] border border-[var(--oic-border)] text-[10px] font-bold uppercase tracking-wider">Not yet connected</Badge>
        <p className="text-sm text-[var(--oic-text-muted)]">This organization has no category on file yet, so no directory comparison can be computed.</p>
      </Panel>
    );
  }

  const peersLocal = (sameCategoryCounty.data ?? []).filter((o: any) => o.slug !== organizationSlug);
  const peersNational = (sameCategoryKenya.data ?? []).filter((o: any) => o.slug !== organizationSlug);
  const verifiedLocal = peersLocal.filter((o: any) => o.verificationStatus === "verified").length;
  // Both peer queries can still be loading (or can fail) even after the
  // organization's own profile has resolved -- without checking these,
  // "0 other organizations share this category" would flash briefly on
  // every load (before real data arrives) or show permanently on a network
  // error, both indistinguishable from a genuine zero.
  const localPending = sameCategoryCounty.isLoading;
  const nationalPending = sameCategoryKenya.isLoading;

  return (
    <div className="space-y-5">
      {/* Hero: a real stated headline -- "what the directory actually
          shows," never a market-share framing. */}
      <OicMasthead
        eyebrow="Growth, Competition & Opportunity"
        title={localPending
          ? "Checking directory composition…"
          : sameCategoryCounty.isError
            ? "Couldn't check directory overlap right now."
            : `${peersLocal.length} other organization${peersLocal.length === 1 ? "" : "s"} share ${category} in ${county ?? "an unset county"}.`}
        subtitle="This is what HAKI's directory contains, not a market-share or performance comparison — HAKI does not have competitor revenue, traffic, or performance data for any organization."
      />

      {/* 3 tiles -- a 4th "this org's own category" tile would duplicate
          what the top bar's org identity already shows, and a long
          category string broke Metric's numeric-value styling (designed
          for short numbers, not a wrapping sentence). */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <EvidenceTile><Metric label="Peers in county" value={localPending || sameCategoryCounty.isError ? "—" : peersLocal.length} sub={county ?? "county not on file"} /></EvidenceTile>
        <EvidenceTile><Metric label="Verified locally" value={localPending || sameCategoryCounty.isError ? "—" : verifiedLocal} sub="of the peers above" /></EvidenceTile>
        <EvidenceTile><Metric label="On file nationally" value={nationalPending || sameCategoryKenya.isError ? "—" : peersNational.length} sub={category} /></EvidenceTile>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Panel>
          <SectionRule icon={MapPin}>Same category &amp; county ({county ?? "—"})</SectionRule>
          {localPending ? (
            <div className="flex items-center justify-center py-6"><Loader2 className="w-4 h-4 animate-spin text-[var(--oic-text-muted)]" /></div>
          ) : sameCategoryCounty.isError ? (
            <PanelError label="nearby peers" onRetry={() => sameCategoryCounty.refetch()} />
          ) : peersLocal.length === 0 ? (
            <p className="text-xs text-[var(--oic-text-muted)]">No other organizations share this exact category and county on file.</p>
          ) : (
            <div className="space-y-1.5 max-h-64 overflow-y-auto overflow-x-hidden">
              {peersLocal.map((o: any) => (
                <Link key={o.id} href={`/directory/${o.slug}`} className="flex items-center justify-between gap-2 min-w-0 text-xs border-b border-[var(--oic-border)] pb-1.5 hover:bg-[var(--oic-surface)] rounded px-1 -mx-1">
                  <span className="truncate min-w-0 text-[var(--oic-text)]">{o.name}</span>
                  {o.verificationStatus === "verified" && <ShieldCheck className="h-3 w-3 text-emerald-700 shrink-0" />}
                </Link>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <SectionRule icon={Building2}>Same category nationally ({category})</SectionRule>
          {nationalPending ? (
            <div className="flex items-center justify-center py-6"><Loader2 className="w-4 h-4 animate-spin text-[var(--oic-text-muted)]" /></div>
          ) : sameCategoryKenya.isError ? (
            <PanelError label="national directory figures" onRetry={() => sameCategoryKenya.refetch()} />
          ) : peersNational.length === 0 ? (
            <p className="text-xs text-[var(--oic-text-muted)]">No other organizations share this category on file nationally.</p>
          ) : (
            <>
              <div className="space-y-1.5 max-h-56 overflow-y-auto overflow-x-hidden">
                {peersNational.map((o: any) => (
                  <Link key={o.id} href={`/directory/${o.slug}`} className="flex items-center justify-between gap-2 min-w-0 text-xs border-b border-[var(--oic-border)] pb-1.5 hover:bg-[var(--oic-surface)] rounded px-1 -mx-1">
                    <span className="truncate min-w-0 text-[var(--oic-text)]">{o.name}</span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {o.county && <span className="text-[var(--oic-text-muted)]">{o.county}</span>}
                      {o.verificationStatus === "verified" && <ShieldCheck className="h-3 w-3 text-emerald-700" />}
                    </span>
                  </Link>
                ))}
              </div>
              <p className="text-[10px] text-[var(--oic-text-muted)] opacity-80 pt-1.5 border-t border-[var(--oic-border)]">
                Caps at HAKI's current directory size for this category and may not reflect every real organization in Kenya — this reflects what's on file, not the true market.
              </p>
            </>
          )}
        </Panel>
      </div>

      <p className="text-[11px] text-[var(--oic-text-muted)] text-center">
        Directory composition is real and observed. HAKI does not fabricate market share, growth rate, or competitor performance for any organization.
      </p>
    </div>
  );
}
