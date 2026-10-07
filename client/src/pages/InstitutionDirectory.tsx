/**
 * InstitutionDirectory — Public list of "institutions" (organizations that
 * self-report a service-delivery scorecard: service catalogue + metrics).
 *
 * A live audit (2026-08-27) found this table previously had zero public
 * reachability at all -- every procedure was self-service-only for the
 * org's own logged-in admin. Most rows turned out to be unreconciled
 * duplicates of an existing Business Directory organization (now merged);
 * this page exists for the small remaining set of genuinely unique
 * institutions with real self-reported data and nowhere for a citizen to
 * see it.
 */
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { keepPreviousData } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, Search, ShieldCheck, ChevronRight, X, AlertTriangle, RefreshCw } from "lucide-react";

export default function InstitutionDirectory() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: institutions, isLoading, isError, refetch } = trpc.institutions.listPublic.useQuery(
    debouncedSearch ? { search: debouncedSearch } : undefined,
    { placeholderData: keepPreviousData }
  );

  return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Institutions</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Organizations that self-report their service delivery — response times, service catalogues, and
            other metrics they choose to disclose. Figures here are self-reported by the institution unless
            otherwise noted; they are not independently audited by HAKI Navigator.
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search institutions…"
            className="pl-9 pr-9"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="text-center py-16 border border-dashed rounded-xl space-y-3">
            <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
            <div>
              <p className="text-sm font-medium text-foreground">Couldn't load institutions.</p>
              <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's nothing here.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </Button>
          </div>
        ) : !institutions || institutions.length === 0 ? (
          <div className="text-center py-16 border border-dashed rounded-xl">
            <Building2 className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium text-foreground">
              {search ? "No institutions match that search." : "No institutions listed yet."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {institutions.map(inst => (
              <Link key={inst.id} href={`/institutions/${inst.slug}`}>
                <Card className="hover:border-primary/40 hover:bg-accent/40 transition-smooth cursor-pointer">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0 overflow-hidden">
                      {inst.logoUrl ? (
                        <img src={inst.logoUrl} alt="" className="h-full w-full object-contain" loading="lazy" />
                      ) : (
                        <Building2 className="h-5 w-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2">
                        <p className="font-semibold text-sm text-foreground break-words">{inst.name}</p>
                        {inst.isVerified && (
                          <Badge variant="secondary" className="gap-1 text-[10px] shrink-0">
                            <ShieldCheck className="w-3 h-3" /> Verified
                          </Badge>
                        )}
                      </div>
                      {inst.description && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{inst.description}</p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
  );
}
