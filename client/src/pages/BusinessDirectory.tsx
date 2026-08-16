import { useState, useMemo } from "react";
import { Link, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Building2, ChevronRight, MapPin, Search, ShieldCheck } from "lucide-react";

export default function BusinessDirectory() {
  const [, setLocation] = useLocation();
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const records = trpc.businesses.searchBusinesses.useQuery({ category: activeCategory ?? undefined, page: 1, limit: 200 });

  const categories = useMemo<string[]>(() => Array.from(new Set<string>((records.data ?? []).map((record: any) => record.category).filter((category: unknown): category is string => typeof category === "string" && category.length > 0))).sort(), [records.data]);
  const featured = useMemo(() => (records.data ?? []).slice(0, 12), [records.data]);

  function search(event: React.FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (activeCategory) params.set("ecosystem", activeCategory);
    setLocation(`/directory/search${params.size ? `?${params.toString()}` : ""}`);
  }

  return <AppLayout><main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
    <header className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-sm dark:border-emerald-900/50 dark:from-emerald-950/30 dark:to-slate-950 sm:p-10">
      <div className="max-w-3xl space-y-4"><div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300"><Building2 className="h-4 w-4" /> Organization directory</div><h1 className="text-3xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">Find an organization from canonical records</h1><p className="text-slate-600 dark:text-slate-300">Explore organizations currently stored in HAKI Navigator’s directory. Categories and result details are derived from the database; unavailable records are not substituted.</p>
        <form onSubmit={search} className="flex flex-col gap-2 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><Input className="h-11 bg-white pl-9 dark:bg-slate-900" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search organization records" /></div><Button type="submit" className="h-11">Search directory</Button></form>
      </div>
    </header>

    {records.isLoading && <Card><CardContent className="p-8 text-sm text-slate-500">Loading directory categories and records…</CardContent></Card>}
    {records.isError && <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"><CardContent className="p-6 text-amber-900 dark:text-amber-100"><strong>The directory is temporarily unavailable.</strong><p className="mt-1 text-sm">No static organization catalogue is shown while the canonical database query is unavailable.</p></CardContent></Card>}
    {!records.isLoading && !records.isError && <>
      {categories.length > 0 && <section aria-labelledby="categories-heading" className="space-y-3"><div className="flex items-center justify-between gap-3"><h2 id="categories-heading" className="text-xl font-extrabold text-slate-950 dark:text-white">Available categories</h2>{activeCategory && <Button variant="ghost" size="sm" onClick={() => setActiveCategory(null)}>Clear category</Button>}</div><div className="flex flex-wrap gap-2"><Button variant={activeCategory === null ? "default" : "outline"} size="sm" onClick={() => setActiveCategory(null)}>All available</Button>{categories.map((category) => <Button key={category} variant={activeCategory === category ? "default" : "outline"} size="sm" onClick={() => setActiveCategory(category)}>{category}</Button>)}</div></section>}
      {featured.length === 0 ? <Card><CardContent className="p-8 text-center"><Building2 className="mx-auto mb-3 h-8 w-8 text-slate-400" /><h2 className="font-bold text-slate-950 dark:text-white">No directory records are available for this filter</h2><p className="mt-1 text-sm text-slate-500">Clear the category filter or return later after canonical records are published.</p></CardContent></Card> : <section aria-labelledby="records-heading" className="space-y-4"><h2 id="records-heading" className="text-xl font-extrabold text-slate-950 dark:text-white">Directory records</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{featured.map((record: any) => <Card key={record.id} className="border-slate-200 transition-shadow hover:shadow-md dark:border-slate-800"><CardContent className="flex h-full flex-col p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="truncate text-lg font-extrabold text-slate-950 dark:text-white">{record.tradingName || record.name}</h3><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{record.category || "Uncategorised"}</p></div>{record.verificationStatus === "verified" && <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />}</div>{record.description && <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{record.description}</p>}{(record.town || record.county) && <p className="mt-4 flex items-center gap-1.5 text-sm text-slate-500"><MapPin className="h-4 w-4" /> {[record.town, record.county].filter(Boolean).join(", ")}</p>}<div className="mt-auto flex items-center justify-between pt-5"><Badge variant="secondary" className="capitalize">{record.verificationStatus || "unverified"}</Badge><Link href={`/directory/${record.slug}`} className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-400">View profile <ChevronRight className="h-4 w-4" /></Link></div></CardContent></Card>)}</div><div><Link href="/directory/search" className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:underline dark:text-emerald-400">Open full directory search <ChevronRight className="h-4 w-4" /></Link></div></section>}
    </>}
  </main></AppLayout>;
}
