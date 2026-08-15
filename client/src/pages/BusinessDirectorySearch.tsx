import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertCircle, Building2, MapPin, Search, ShieldCheck, SlidersHorizontal } from "lucide-react";

function useDirectoryQuery() {
  const [, setLocation] = useLocation();
  return useMemo(() => new URLSearchParams(window.location.search), [setLocation]);
}

export default function BusinessDirectorySearch() {
  const [, setLocation] = useLocation();
  const params = useDirectoryQuery();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("ecosystem") ?? "");
  const [subcategory, setSubcategory] = useState(params.get("subcategory") ?? "");
  const [county, setCounty] = useState(params.get("county") ?? "");
  const [submitted, setSubmitted] = useState(() => ({ query: params.get("q") ?? "", category: params.get("ecosystem") ?? "", subcategory: params.get("subcategory") ?? "", county: params.get("county") ?? "" }));

  const searchInput = useMemo(() => ({
    query: submitted.query || undefined,
    category: submitted.category || undefined,
    subcategory: submitted.subcategory || undefined,
    county: submitted.county || undefined,
    page: 1,
    limit: 50,
  }), [submitted]);
  const businesses = trpc.businesses.searchBusinesses.useQuery(searchInput);

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const next = { query: query.trim(), category: category.trim(), subcategory: subcategory.trim(), county: county.trim() };
    setSubmitted(next);
    const url = new URLSearchParams();
    if (next.query) url.set("q", next.query);
    if (next.category) url.set("ecosystem", next.category);
    if (next.subcategory) url.set("subcategory", next.subcategory);
    if (next.county) url.set("county", next.county);
    setLocation(`/directory/search${url.size ? `?${url.toString()}` : ""}`);
  }

  function clearFilters() {
    setQuery(""); setCategory(""); setSubcategory(""); setCounty("");
    setSubmitted({ query: "", category: "", subcategory: "", county: "" });
    setLocation("/directory/search");
  }

  return (
    <AppLayout>
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><Building2 className="h-4 w-4" /> Canonical organization directory</div>
          <h1 className="text-3xl font-black tracking-tight text-slate-950 dark:text-white">Find an organization</h1>
          <p className="max-w-3xl text-slate-600 dark:text-slate-300">Search the organizations currently available in HAKI Navigator’s verified database. Results are never replaced with static catalogue entries.</p>
        </header>

        <Card className="border-slate-200 shadow-sm dark:border-slate-800">
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={submitSearch} className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              <label className="xl:col-span-2">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Name, service, or description</span>
                <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Search verified organization records" /></div>
              </label>
              <label><span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Category</span><Input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Database category" /></label>
              <label><span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">Subcategory</span><Input value={subcategory} onChange={(event) => setSubcategory(event.target.value)} placeholder="Database subcategory" /></label>
              <label><span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">County</span><Input value={county} onChange={(event) => setCounty(event.target.value)} placeholder="County" /></label>
              <div className="flex items-end gap-2 xl:col-span-5"><Button type="submit" className="gap-2"><SlidersHorizontal className="h-4 w-4" /> Apply database filters</Button><Button type="button" variant="outline" onClick={clearFilters}>Clear</Button></div>
            </form>
          </CardContent>
        </Card>

        {businesses.isLoading && <Card><CardContent className="p-8 text-sm text-slate-500">Loading organization records…</CardContent></Card>}
        {businesses.isError && <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"><CardContent className="flex gap-3 p-6 text-amber-900 dark:text-amber-100"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /><div><strong>Directory temporarily unavailable.</strong><p className="mt-1 text-sm">No substitute organization information is shown. Please retry when the canonical database connection is available.</p></div></CardContent></Card>}
        {!businesses.isLoading && !businesses.isError && businesses.data?.length === 0 && <Card><CardContent className="p-8 text-center"><Building2 className="mx-auto mb-3 h-8 w-8 text-slate-400" /><h2 className="font-bold text-slate-900 dark:text-white">No matching organizations are available</h2><p className="mt-1 text-sm text-slate-500">Adjust or clear filters to search the records currently stored in the organization directory.</p></CardContent></Card>}

        {businesses.data && businesses.data.length > 0 && <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Organization search results">
          {businesses.data.map((business: any) => <Card key={business.id} className="group border-slate-200 transition-shadow hover:shadow-md dark:border-slate-800"><CardContent className="flex h-full flex-col p-5">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="truncate text-lg font-extrabold text-slate-950 dark:text-white">{business.tradingName || business.name}</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{business.category || "Uncategorised"}{business.subcategory ? ` · ${business.subcategory}` : ""}</p></div>{business.verificationStatus === "verified" && <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" aria-label="Verified organization" />}</div>
            {business.description && <p className="mt-4 line-clamp-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{business.description}</p>}
            {(business.county || business.town) && <p className="mt-4 flex items-center gap-1.5 text-sm text-slate-500"><MapPin className="h-4 w-4" /> {[business.town, business.county].filter(Boolean).join(", ")}</p>}
            <div className="mt-5 flex items-center justify-between gap-3"><Badge variant="secondary" className="capitalize">{business.verificationStatus || "unverified"}</Badge><Link href={`/directory/${business.slug}`} className="text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-400">View profile</Link></div>
          </CardContent></Card>)}
        </section>}
      </main>
    </AppLayout>
  );
}
