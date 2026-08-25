import React, { useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Bookmark, Clock3, Search, ShieldCheck, SlidersHorizontal, Trash2 } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { useUserPlatform, type SavedItem } from "@/contexts/UserPlatformContext";
import { toast } from "sonner";

export type SavedItemSort = "recent" | "oldest" | "title";
export type SavedItemFilter = "all" | SavedItem["type"];

export function filterAndSortSavedItems(items: SavedItem[], query: string, typeFilter: SavedItemFilter, sort: SavedItemSort) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = items.filter((item) => (
    (typeFilter === "all" || item.type === typeFilter)
    && (!normalizedQuery || `${item.title} ${item.type}`.toLocaleLowerCase().includes(normalizedQuery))
  ));
  return [...filtered].sort((first, second) => {
    if (sort === "title") return first.title.localeCompare(second.title);
    const timeDifference = new Date(first.savedAt).getTime() - new Date(second.savedAt).getTime();
    return sort === "oldest" ? timeDifference : -timeDifference;
  });
}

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
  const { savedItems, searchHistory, clearSearchHistory, toggleSaveItem, isItemSaved } = useUserPlatform();
  const [resourceQuery, setResourceQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<SavedItemFilter>("all");
  const [sort, setSort] = useState<SavedItemSort>("recent");
  const visibleSavedItems = useMemo(
    () => filterAndSortSavedItems(savedItems, resourceQuery, typeFilter, sort),
    [savedItems, resourceQuery, typeFilter, sort],
  );

  const saveSearch = (query: string) => {
    const normalizedQuery = query.trim();
    const id = `search:${normalizedQuery.toLocaleLowerCase()}`;
    const isAlreadySaved = isItemSaved(id);
    toggleSaveItem({ id, title: normalizedQuery, url: `/search?q=${encodeURIComponent(normalizedQuery)}`, type: "search" });
    toast.success(isAlreadySaved ? "Saved search removed." : "Search saved to your resources.");
  };

  const removeSavedItem = (item: SavedItem) => {
    toggleSaveItem({ id: item.id, title: item.title, url: item.url, type: item.type });
    toast.success("Removed from saved resources.");
  };

  const clearRecentSearches = () => {
    clearSearchHistory();
    toast.success("Recent searches cleared.");
  };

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
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-foreground">Saved Searches</h1>
            <p className="text-muted-foreground text-sm">Sign in to review the searches and saved resources available on this device.</p>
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
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-foreground">Saved Searches</h1>
          <p className="text-muted-foreground text-sm">Keep track of your recent searches and saved HAKI resources. These items are stored locally on this device.</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="recent-searches-heading" className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="recent-searches-heading" className="flex items-center gap-2 font-semibold text-foreground"><Search className="h-4 w-4 text-primary" /> Recent searches</h2>
                <p className="mt-1 text-sm text-muted-foreground">Reopen a previous query in the HAKI search experience.</p>
              </div>
              {searchHistory.length > 0 && <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={clearRecentSearches}>Clear</Button>}
            </div>
            {searchHistory.length === 0 ? (
              <div className="mt-6 rounded-xl bg-muted/60 p-5 text-sm text-muted-foreground">
                Your searches will appear here after you use the HAKI search experience.
              </div>
            ) : (
              <ul className="mt-5 space-y-2">
                {searchHistory.map((query) => (
                  <li key={query}>
                    <div className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground transition-smooth hover:border-primary/35 hover:bg-primary/5">
                      <Link href={`/search?q=${encodeURIComponent(query)}`} className="group flex min-w-0 flex-1 items-center justify-between py-1">
                        <span className="truncate">{query}</span><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                      </Link>
                      <Button variant="ghost" size="sm" className="shrink-0 text-primary hover:bg-primary/10" onClick={() => saveSearch(query)}>
                        <Bookmark className="mr-1 h-3.5 w-3.5" /> {isItemSaved(`search:${query.toLocaleLowerCase()}`) ? "Saved" : "Save"}
                      </Button>
                    </div>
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
              <div className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="sm:col-span-3">
                    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Search className="h-3.5 w-3.5" /> Find a saved resource</span>
                    <Input value={resourceQuery} onChange={(event) => setResourceQuery(event.target.value)} placeholder="Search titles or resource types" type="search" />
                  </label>
                  <label>
                    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><SlidersHorizontal className="h-3.5 w-3.5" /> Resource type</span>
                    <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as SavedItemFilter)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <option value="all">All types</option>
                      <option value="search">Saved searches</option>
                      <option value="workflow">Workflows</option>
                      <option value="organisation">Organisations</option>
                      <option value="law">Laws</option>
                      <option value="article">Articles</option>
                      <option value="opportunity">Opportunities</option>
                    </select>
                  </label>
                  <label>
                    <span className="mb-1.5 text-xs font-semibold text-muted-foreground">Sort by</span>
                    <select value={sort} onChange={(event) => setSort(event.target.value as SavedItemSort)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <option value="recent">Most recently saved</option>
                      <option value="oldest">Oldest saved</option>
                      <option value="title">Title A–Z</option>
                    </select>
                  </label>
                  <p className="flex items-end text-xs text-muted-foreground" aria-live="polite">{visibleSavedItems.length} of {savedItems.length} resource{savedItems.length === 1 ? "" : "s"}</p>
                </div>
                {visibleSavedItems.length === 0 ? (
                  <div className="rounded-xl bg-muted/60 p-5 text-sm text-muted-foreground">No saved resources match those filters. <Button variant="link" className="h-auto p-0 text-primary" onClick={() => { setResourceQuery(""); setTypeFilter("all"); setSort("recent"); }}>Reset filters</Button></div>
                ) : visibleSavedItems.map((item) => <SavedItemCard key={item.id} item={item} onRemove={() => removeSavedItem(item)} />)}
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
