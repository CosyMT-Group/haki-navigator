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
 * Executive Intelligence Architecture pass (Phase 4): this layer's real
 * data was always honest, just not yet composed like Layers 1-3. Opens on
 * the same real stated-headline hero, gains the same Metric-based evidence
 * strip. No query, no data shape, and no honest-empty/error/loading branch
 * changed -- only composition did.
 */
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Building2, MapPin, ShieldCheck, AlertTriangle, RefreshCw, Gauge } from "lucide-react";
import { Link } from "wouter";
import { Metric } from "./Metric";

const STABLE_DIRECTORY_QUERY = { staleTime: 60_000 };

function EvidenceStrip({ children }: { children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-5">
          <Gauge className="h-3.5 w-3.5 text-[var(--oic-text-muted)]" />
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-[var(--oic-text-muted)]">Evidence</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">{children}</div>
      </CardContent>
    </Card>
  );
}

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

function SectionCard({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4" style={{ color: "var(--oic-primary-fg)" }} />
          <h2 className="text-sm font-black uppercase tracking-wider text-[var(--oic-text)]">{title}</h2>
        </div>
        {children}
      </CardContent>
    </Card>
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
      <Card className="rounded-2xl border-red-500/30 bg-[var(--oic-card)]">
        <CardContent className="p-8">
          <PanelError label="this organization's profile" onRetry={() => profileQuery.refetch()} />
        </CardContent>
      </Card>
    );
  }

  if (!profileQuery.data?.profile) {
    return (
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-8">
          <p className="text-sm text-[var(--oic-text-muted)]">Directory composition isn't available right now — this organization couldn't be resolved.</p>
        </CardContent>
      </Card>
    );
  }

  if (!category) {
    return (
      <Card className="rounded-2xl border-[var(--oic-border)] bg-[var(--oic-card)]">
        <CardContent className="p-8 space-y-2">
          <Badge className="bg-[var(--oic-border)] text-[var(--oic-text-muted)] border border-[var(--oic-border)] text-[10px] font-bold uppercase tracking-wider">Not yet connected</Badge>
          <p className="text-sm text-[var(--oic-text-muted)]">This organization has no category on file yet, so no directory comparison can be computed.</p>
        </CardContent>
      </Card>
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
    <div className="space-y-8">
      {/* Hero: a real stated headline, matching Layers 1-3 -- "what the
          directory actually shows," never a market-share framing. */}
      <div className="space-y-1">
        <h1 className="font-display text-[22px] sm:text-[26px] font-bold leading-tight text-[var(--oic-text)]">
          {localPending
            ? "Checking directory composition…"
            : sameCategoryCounty.isError
              ? "Couldn't check directory overlap right now."
              : `${peersLocal.length} other organization${peersLocal.length === 1 ? "" : "s"} share ${category} in ${county ?? "an unset county"}.`}
        </h1>
        <p className="text-sm text-[var(--oic-text-muted)]">
          This is what HAKI's directory contains, not a market-share or performance comparison — HAKI does not have competitor revenue, traffic, or performance data for any organization.
        </p>
      </div>

      <EvidenceStrip>
        <Metric label="Peers in county" value={localPending || sameCategoryCounty.isError ? "—" : peersLocal.length} sub={county ?? "county not on file"} />
        <Metric label="Verified locally" value={localPending || sameCategoryCounty.isError ? "—" : verifiedLocal} sub="of the peers above" />
        <Metric label="On file nationally" value={nationalPending || sameCategoryKenya.isError ? "—" : peersNational.length} sub={category} />
        <Metric label="This organization" value={category} sub={county ?? "county not on file"} />
      </EvidenceStrip>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard icon={MapPin} title={`Same category & county (${county ?? "—"})`}>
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
        </SectionCard>

        <SectionCard icon={Building2} title={`Same category nationally (${category})`}>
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
        </SectionCard>
      </div>

      <p className="text-[11px] text-[var(--oic-text-muted)] text-center">
        Directory composition is real and observed. HAKI does not fabricate market share, growth rate, or competitor performance for any organization.
      </p>
    </div>
  );
}
