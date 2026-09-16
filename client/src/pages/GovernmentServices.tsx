/**
 * GovernmentServices — the real Government Services hub.
 *
 * Fixes the core reported problem: clicking into "Government services"
 * previously landed straight in open-ended chat (a dead ?domain=government
 * query param Navigate.tsx never read). This page shows every real
 * ministry/department/agency that has at least one real, published
 * service on record, with a live count -- never a hardcoded ministry
 * list -- so a citizen picks the real institution first, then sees its
 * real services, before landing on any one service's full A-Z journey.
 */
import { useState, useMemo, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Search, Building2, ChevronRight, ShieldCheck, AlertTriangle, RefreshCw } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ContextualBackButton } from "@/components/ContextualBackButton";

const ORG_TYPE_LABELS: Record<string, string> = {
  government: "Government",
  police: "Police",
  judicial: "Judiciary",
  huduma: "Huduma Centre",
  healthcare: "Healthcare",
};

export default function GovernmentServices() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const handle = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(handle);
  }, [search]);

  const { data: institutions, isLoading, isError, refetch } = trpc.ckm.listOrganisationsWithServiceCounts.useQuery(
    { jurisdictionCode: "KE", search: debouncedSearch || undefined },
    { staleTime: 60 * 1000 }
  );

  const totalServices = useMemo(
    () => (institutions ?? []).reduce((sum, i) => sum + i.serviceCount, 0),
    [institutions]
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <ContextualBackButton fallbackHref="/" label="Back" />

      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-black text-foreground tracking-tight">Government Services</h1>
          <Link
            href="/knowledge/locations"
            className="shrink-0 text-xs font-semibold text-primary hover:underline flex items-center gap-1 mt-1.5"
          >
            Browse offices directly
          </Link>
        </div>
        <p className="text-sm text-muted-foreground">
          Real ministries, departments and agencies, and the real services each one offers — requirements, fees, offices, and step-by-step guidance, not just a chat window.
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by ministry, department or agency (e.g. Lands, NTSA, Immigration)"
          className="pl-9 h-11"
        />
      </div>

      {!isLoading && institutions && (
        <p className="text-xs text-muted-foreground">
          {institutions.length} institution{institutions.length === 1 ? "" : "s"} with real services on record · {totalServices} service{totalServices === 1 ? "" : "s"} total
        </p>
      )}

      {isLoading && (
        <div className="grid sm:grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      )}

      {isError && (
        <div className="text-center py-12 space-y-3">
          <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
          <p className="text-sm font-medium text-foreground">Couldn't load Government Services</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Try again
          </Button>
        </div>
      )}

      {!isLoading && !isError && institutions?.length === 0 && (
        <div className="text-center py-12 space-y-2">
          <p className="text-sm font-medium text-foreground">No institutions match "{debouncedSearch}"</p>
          <p className="text-xs text-muted-foreground">Try a different ministry or agency name.</p>
        </div>
      )}

      {!isLoading && institutions && institutions.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-3">
          {institutions.map((org) => (
            <button
              key={org.id}
              onClick={() => navigate(`/knowledge/organisations/${org.slug}?tab=services`)}
              className="text-left p-4 rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-sm transition-all flex items-start gap-3"
            >
              <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-bold text-foreground truncate">{org.name}</span>
                  {org.acronym && <span className="text-[10px] font-bold text-muted-foreground shrink-0">({org.acronym})</span>}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{org.description}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">
                    {org.serviceCount} service{org.serviceCount === 1 ? "" : "s"}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{ORG_TYPE_LABELS[org.orgType] ?? org.orgType}</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
            </button>
          ))}
        </div>
      )}

      <div className="border-t pt-4 flex items-center justify-between text-xs text-muted-foreground">
        <span>Can't find what you need listed by institution?</span>
        <Link href="/navigate" className="text-primary hover:underline font-semibold">Describe your situation instead</Link>
      </div>
    </div>
  );
}
