/**
 * OrganizationsHub — the coherent "Organizations" entry point, route: /organizations
 *
 * Added 2026-08-27 per the frontend blueprint's P1 recommendation: users
 * previously had to already know "Business Directory" and "Government
 * Directory" were two unrelated top-level nav items to find an organization
 * at all. This does NOT merge the underlying directories or their data --
 * Business, Government, and Institutions remain distinct, type-appropriate
 * browsing experiences (a citizen directory vs. a workflow-tied office
 * finder are genuinely different jobs). What changes is the entry point:
 * one destination that explains what each type is and fans out to the
 * existing, unmodified directory pages with real counts.
 */
import { Link } from "wouter";
import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Store, Landmark, Building2, Search, ArrowRight, Compass } from "lucide-react";

export default function OrganizationsHub() {
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();

  const businessCountQuery = trpc.businesses.countBusinesses.useQuery({});
  const govOrgsQuery = trpc.ckm.listOrganisations.useQuery({ limit: 100 });
  const institutionsQuery = trpc.institutions.listPublic.useQuery(undefined);
  const { data: businessCount, isLoading: loadingBusiness, isError: errorBusiness } = businessCountQuery;
  const { data: govOrgs, isLoading: loadingGov, isError: errorGov } = govOrgsQuery;
  const { data: institutionRows, isLoading: loadingInstitutions, isError: errorInstitutions } = institutionsQuery;

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search");
  };

  const entryPoints = [
    {
      href: "/directory",
      icon: Store,
      title: "Businesses",
      description: "Companies and service providers — from banks to hospitals to local shops.",
      count: businessCount?.total,
      loading: loadingBusiness,
      error: errorBusiness,
      accent: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
    },
    {
      href: "/knowledge/organisations",
      icon: Landmark,
      title: "Government & Regulatory",
      description: "Ministries, agencies, and regulators — tied to the official processes they run.",
      count: govOrgs?.length,
      loading: loadingGov,
      error: errorGov,
      accent: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    },
    {
      href: "/institutions",
      icon: Building2,
      title: "Institutions",
      description: "Organizations that publish their own service-delivery scorecard.",
      count: institutionRows?.length,
      loading: loadingInstitutions,
      error: errorInstitutions,
      accent: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    },
  ];

  return (
      <div className="max-w-4xl mx-auto px-4 py-12 sm:py-16 space-y-10">
        <div className="space-y-3 text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Organization Intelligence
          </div>
          <h1 className="font-display font-semibold text-3xl sm:text-4xl text-foreground text-balance">
            Find any organization on HAKI
          </h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-base leading-relaxed">
            Businesses, government offices, and institutions all live here — in the view that fits how
            you'd actually look for them.
          </p>
        </div>

        <form onSubmit={submitSearch} className="max-w-xl mx-auto flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search for an organization by name…"
              className="h-11 pl-10 text-sm"
            />
          </div>
          <Button type="submit" className="h-11 px-6">Search</Button>
        </form>

        <div className="grid gap-4 sm:grid-cols-3">
          {entryPoints.map(entry => (
            <Link key={entry.href} href={entry.href} className="group">
              <Card className="h-full border-border/80 hover:border-primary/40 hover:shadow-sm transition-smooth cursor-pointer">
                <CardContent className="p-6 flex flex-col h-full">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl mb-4 ${entry.accent}`}>
                    <entry.icon className="h-5 w-5" />
                  </div>
                  <h2 className="font-display font-semibold text-foreground text-lg leading-snug">{entry.title}</h2>
                  <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed flex-1">{entry.description}</p>

                  <div className="flex items-end justify-between mt-5 pt-4 border-t border-border/60">
                    <div>
                      {entry.loading ? (
                        <Skeleton className="h-7 w-14 rounded" />
                      ) : (
                        <p
                          className="text-2xl font-display font-semibold text-foreground tabular-nums leading-none"
                          title={entry.error ? "Couldn't load this count right now" : undefined}
                        >
                          {entry.error ? "—" : entry.count != null ? entry.count.toLocaleString() : "—"}
                        </p>
                      )}
                      <p className="text-[11px] text-muted-foreground mt-1 uppercase tracking-wide">Listed</p>
                    </div>
                    <span className="flex items-center gap-1 text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-smooth">
                      Explore <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
  );
}
