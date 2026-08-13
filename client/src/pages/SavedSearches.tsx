import React from "react";
import { Link } from "wouter";
import { ArrowRight, Bookmark, Clock3, Search, ShieldCheck, Trash2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useUserPlatform, type SavedItem } from "@/contexts/UserPlatformContext";

function SavedItemCard({ item, onRemove }: { item: SavedItem; onRemove: () => void }) {
  return (
    <Card className="border-border">
      <CardContent className="flex items-start gap-3 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Bookmark className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{item.type.replace("_", " ")}</p>
          <Link href={item.url} className="mt-1 block font-semibold text-foreground hover:text-primary hover:underline">
            {item.title}
          </Link>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Clock3 className="h-3.5 w-3.5" /> Saved {new Date(item.savedAt).toLocaleDateString()}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive" onClick={onRemove} aria-label={`Remove ${item.title} from saved items`}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );
}

export default function SavedSearches() {
  const { isAuthenticated, loading } = useAuth();
  const { savedItems, searchHistory, clearSearchHistory, toggleSaveItem } = useUserPlatform();

  if (loading) {
    return (
      <AppLayout>
        <main className="container max-w-5xl py-10 space-y-5" aria-busy="true">
          <div className="skeleton h-10 w-64" />
          <div className="grid gap-4 md:grid-cols-2"><div className="skeleton h-64" /><div className="skeleton h-64" /></div>
        </main>
      </AppLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <AppLayout>
        <main className="container max-w-xl py-20 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Bookmark className="h-8 w-8" /></div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold text-foreground">Saved Searches</h1>
            <p className="text-muted-foreground">Sign in to review the searches and saved resources available on this device.</p>
          </div>
          <Button className="gap-2" onClick={() => { window.location.href = getLoginUrl(); }}>
            Sign in to continue <ArrowRight className="h-4 w-4" />
          </Button>
        </main>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <main className="container max-w-5xl py-10">
        <header className="mb-8 max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Your workspace</p>
          <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">Saved Searches</h1>
          <p className="text-muted-foreground">Keep track of your recent searches and saved HAKI resources. These items are stored locally on this device.</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="recent-searches-heading" className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="recent-searches-heading" className="flex items-center gap-2 font-semibold text-foreground"><Search className="h-4 w-4 text-primary" /> Recent searches</h2>
                <p className="mt-1 text-sm text-muted-foreground">Reopen a previous query in the HAKI search experience.</p>
              </div>
              {searchHistory.length > 0 && <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={clearSearchHistory}>Clear</Button>}
            </div>
            {searchHistory.length === 0 ? (
              <div className="mt-6 rounded-xl bg-muted/60 p-5 text-sm text-muted-foreground">
                Your searches will appear here after you use the HAKI search experience.
              </div>
            ) : (
              <ul className="mt-5 space-y-2">
                {searchHistory.map((query) => (
                  <li key={query}>
                    <Link href={`/search?q=${encodeURIComponent(query)}`} className="group flex items-center justify-between rounded-xl border border-border px-3 py-3 text-sm font-medium text-foreground transition-smooth hover:border-primary/35 hover:bg-primary/5">
                      <span className="truncate">{query}</span><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="saved-items-heading" className="rounded-2xl border border-border bg-card p-5">
            <div>
              <h2 id="saved-items-heading" className="flex items-center gap-2 font-semibold text-foreground"><Bookmark className="h-4 w-4 text-primary" /> Saved resources</h2>
              <p className="mt-1 text-sm text-muted-foreground">Resources you have bookmarked while browsing HAKI.</p>
            </div>
            {savedItems.length === 0 ? (
              <div className="mt-6 rounded-xl bg-muted/60 p-5 text-sm text-muted-foreground">
                Save a workflow, organisation, law, article, or opportunity to return to it here.
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {savedItems.map((item) => <SavedItemCard key={item.id} item={item} onRemove={() => toggleSaveItem({ id: item.id, title: item.title, url: item.url, type: item.type })} />)}
              </div>
            )}
          </section>
        </div>

        <div className="mt-8 flex items-start gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-4 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p><strong className="text-foreground">Device-only for now.</strong> Saved items and search history remain in this browser until a separately approved cross-device sync is available.</p>
        </div>
      </main>
    </AppLayout>
  );
}
