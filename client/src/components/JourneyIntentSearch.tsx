import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Bookmark, BookmarkCheck } from "lucide-react";
import { useLocation } from "wouter";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { toast } from "sonner";
import { InteractiveRow } from "@/components/InteractiveRow";

export function JourneyIntentSearch({ query, onSelect }: { query: string; onSelect?: () => void }) {
  const [, setLocation] = useLocation();
  const { toggleSaveItem, isItemSaved } = useUserPlatform();

  const { data, isLoading } = trpc.journey.resolveIntent.useQuery(
    { query },
    { enabled: query.trim().length > 1 }
  );

  if (query.trim().length <= 1) return null;

  return (
    <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-card text-card-foreground rounded-xl border border-primary/30 shadow-2xl overflow-hidden backdrop-blur-md animate-in fade-in-50 slide-in-from-top-2">
      <div className="bg-muted/60 px-3 py-2 border-b border-border/60 flex items-center justify-between text-xs font-semibold text-muted-foreground">
        <span className="flex items-center gap-1 text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          Ranked Institutional Intent Matches ({data?.matchedCount ?? 0})
        </span>
        {isLoading && <span className="text-[11px] animate-pulse text-primary">Matching situation...</span>}
      </div>

      <div className="p-2 space-y-1 max-h-72 overflow-y-auto">
        {data?.matches && data.matches.length > 0 ? (
          data.matches.map((match: any, index: number) => {
            const saveId = `journey:${match.template.slug}`;
            const saved = isItemSaved(saveId);
            return (
              <div
                key={match.template.id || index}
                className="group flex items-center justify-between p-2.5 rounded-lg border border-border/40 hover:border-primary/50 hover:bg-primary/5 transition-all"
              >
                <InteractiveRow
                  onActivate={() => {
                    onSelect?.();
                    setLocation(`/navigate?slug=${match.template.slug}`);
                  }}
                  className="space-y-0.5 min-w-0 pr-2 flex-1 cursor-pointer"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs sm:text-sm group-hover:text-primary transition-colors truncate">
                      {match.template.title}
                    </span>
                    <Badge variant="outline" className="text-[10px] text-primary bg-primary/10 border-primary/20 shrink-0">
                      {match.confidenceScore}% Confidence
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-1">
                    {match.template.description}
                  </p>
                </InteractiveRow>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveItem({
                        id: saveId,
                        title: match.template.title,
                        url: `/navigate?slug=${match.template.slug}`,
                        type: "workflow",
                      });
                      toast.success(saved ? "Removed from saved searches." : "Journey bookmarked to saved searches.");
                    }}
                    title={saved ? "Remove bookmark" : "Bookmark journey"}
                    aria-label={saved ? "Remove bookmark" : "Bookmark journey"}
                  >
                    {saved ? <BookmarkCheck className="h-4 w-4 text-primary" /> : <Bookmark className="h-4 w-4" />}
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                    onClick={() => {
                      onSelect?.();
                      setLocation(`/navigate?slug=${match.template.slug}`);
                    }}
                    aria-label={`Open journey: ${match.template.title}`}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-6 text-center text-xs text-muted-foreground">
            {isLoading ? "Analyzing institutional requirements..." : "No matching journey found for this query. Try a different phrase or situation."}
          </div>
        )}
      </div>
    </div>
  );
}
