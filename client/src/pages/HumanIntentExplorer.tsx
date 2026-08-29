import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { keepPreviousData } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, ArrowRight, Compass, RefreshCw, Search, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";

// Mirrors UniversalSearch.tsx's local debounce hook -- without it, every
// keystroke fired a fresh humanIntent.list network request instead of
// waiting for the user to pause typing.
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function HumanIntentExplorer() {
  const params = useParams<{ slug?: string }>();
  const [, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 300);
  const detail = trpc.humanIntent.getBySlug.useQuery({ slug: params.slug ?? "" }, { enabled: Boolean(params.slug) });
  const resolution = trpc.humanIntent.resolve.useQuery({ slug: params.slug ?? "", jurisdiction: "KE" }, { enabled: Boolean(params.slug) });
  const list = trpc.humanIntent.list.useQuery(
    { jurisdiction: "KE", query: debouncedQuery || undefined, limit: 60 },
    { enabled: !params.slug, placeholderData: keepPreviousData }
  );

  return (
      <main className="container max-w-5xl py-8">
        {params.slug ? (
          <IntentDetail detail={detail.data} loading={detail.isLoading || resolution.isLoading} isError={detail.isError || resolution.isError} onRetry={() => { detail.refetch(); resolution.refetch(); }} targets={resolution.data?.targets ?? []} onBack={() => navigate("/intents")} />
        ) : (
          <>
            <header className="max-w-3xl">
              <div className="flex items-center gap-2 text-primary"><Compass className="h-5 w-5" /><span className="text-sm font-medium">Human Intent Directory</span></div>
              <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">Start with what matters to you</h1>
              <p className="mt-3 text-muted-foreground">Browse a clear, reusable intent vocabulary. Each intent connects to journeys, organisations, knowledge, documents, locations, services, and regulations when verified canonical records are available.</p>
            </header>
            <div className="relative mt-7 max-w-xl"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={event => setQuery(event.target.value)} className="pl-9" placeholder="Search intents, such as housing or rights" aria-label="Search human intents" /></div>
            {/* Reciprocal cross-link: Navigate already links here ("View all"
                on its own intent preview); this closes the loop so a user
                who'd rather describe their own situation in plain words,
                instead of browsing this fixed list, isn't stuck here. */}
            <div className="mt-4 max-w-xl flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Not sure which one fits?</span>
              <Link href="/navigate" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                Describe your situation instead <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {list.isError ? (
              <div className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 py-10 text-center px-4">
                <AlertTriangle className="w-6 h-6 text-destructive" />
                <div>
                  <p className="text-sm font-medium text-foreground">Couldn't load intents right now.</p>
                  <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's nothing here.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => list.refetch()} className="gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Try again
                </Button>
              </div>
            ) : list.isLoading ? (
              <section className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Human intents">
                {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="h-32" />)}
              </section>
            ) : list.data && list.data.length === 0 ? (
              <div className="mt-8 text-center py-10 space-y-2">
                <p className="text-sm font-medium text-foreground">No intents match "{debouncedQuery}"</p>
                <p className="text-xs text-muted-foreground">Try different words, or describe your situation instead.</p>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => setQuery("")}>Clear search</Button>
              </div>
            ) : (
              <section className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Human intents">
                {list.data?.map((intent: any) => (
                  <Link key={intent.slug} href={`/intents/${intent.slug}`} className="group rounded-xl border border-border bg-card p-5 transition-smooth hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <div className="flex items-start justify-between gap-3"><Badge variant="outline" className="capitalize">{intent.category.replaceAll("_", " ")}</Badge><ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" /></div>
                    <h2 className="mt-4 font-semibold text-foreground">{intent.label}</h2>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{intent.description}</p>
                  </Link>
                ))}
              </section>
            )}
          </>
        )}
      </main>
  );
}

function IntentDetail({ detail, loading, isError, onRetry, targets, onBack }: { detail: any; loading: boolean; isError?: boolean; onRetry: () => void; targets: any[]; onBack: () => void }) {
  if (loading) return <div className="space-y-4"><Skeleton className="h-8 w-32" /><Skeleton className="h-52" /><Skeleton className="h-80" /></div>;
  // A real fetch failure previously looked identical to "this intent doesn't
  // exist" -- both just showed "Intent not found", with no way to retry.
  if (isError) return <section className="max-w-xl rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center space-y-3"><AlertTriangle className="w-6 h-6 text-destructive mx-auto" /><h1 className="font-display text-xl font-semibold">Couldn't load this intent</h1><p className="text-sm text-muted-foreground">This is a connection problem, not a sign it doesn't exist.</p><div className="flex items-center justify-center gap-2 pt-1"><Button variant="outline" onClick={onBack}>Back to intents</Button><Button onClick={onRetry} className="gap-1.5"><RefreshCw className="w-3.5 h-3.5" />Try again</Button></div></section>;
  if (!detail) return <section className="max-w-xl rounded-xl border border-border bg-card p-8"><h1 className="font-display text-2xl font-semibold">Intent not found</h1><p className="mt-2 text-muted-foreground">This intent is not active or is unavailable in the current knowledge base.</p><Button className="mt-5" variant="outline" onClick={onBack}>Back to intents</Button></section>;
  return <>
    <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2 gap-1.5"><ArrowLeft className="h-4 w-4" />All intents</Button>
    <header className="mt-4 max-w-3xl"><Badge variant="outline" className="capitalize">{detail.intent.category.replaceAll("_", " ")}</Badge><h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">{detail.intent.label}</h1><p className="mt-3 text-muted-foreground">{detail.intent.description}</p><p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5 text-primary" />Results below are shown only when matching canonical records are available. Missing results are labelled rather than inferred.</p></header>
    <section className="mt-8 grid gap-4" aria-label="Intent mapping results">
      {targets.map(target => <Card key={target.mappingId}><CardHeader className="pb-3"><div className="flex items-center justify-between gap-3"><CardTitle className="capitalize text-base">{target.targetType}s</CardTitle><Badge variant={target.state === "resolved" ? "secondary" : "outline"}>{target.state === "resolved" ? `${target.results.length} verified result${target.results.length === 1 ? "" : "s"}` : "Coverage gap"}</Badge></div></CardHeader><CardContent>{target.state === "resolved" ? <div className="space-y-3">{target.results.map((result: any) => <Link key={`${target.targetType}-${result.id}`} href={result.href} className="block rounded-lg border border-border/70 p-3 transition-smooth hover:border-primary/40"><div className="flex items-center justify-between gap-3"><p className="font-medium text-foreground">{result.title}</p><ArrowRight className="h-4 w-4 text-muted-foreground" /></div>{result.summary && <p className="mt-1.5 text-sm text-muted-foreground">{result.summary}</p>}{result.verificationStatus && <p className="mt-2 text-xs text-primary">Verification: {result.verificationStatus}</p>}</Link>)}</div> : <div className="rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground"><p>{target.message}</p><p className="mt-2 text-xs">This is a recorded coverage gap, not an unavailable or fabricated recommendation.</p></div>}</CardContent></Card>)}</section>
  </>;
}
