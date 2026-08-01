import React from "react";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, Scale, ChevronRight, Bookmark, BookmarkCheck } from "lucide-react";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { cn } from "@/lib/utils";

export interface UnifiedKnowledgeCardProps {
  id: string | number;
  slug: string;
  title: string;
  summary: string;
  type?: "article" | "law" | "guide";
  citation?: string;
  className?: string;
}

export default function UnifiedKnowledgeCard({
  id,
  slug,
  title,
  summary,
  type = "article",
  citation,
  className,
}: UnifiedKnowledgeCardProps) {
  const { isItemSaved, toggleSaveItem } = useUserPlatform();
  const itemId = `knowledge-${id || slug}`;
  const saved = isItemSaved(itemId);

  const targetUrl = type === "law" ? `/knowledge/laws/${slug}` : `/knowledge/articles/${slug}`;

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSaveItem({
      id: itemId,
      title,
      url: targetUrl,
      type: type === "law" ? "law" : "article",
    });
  };

  return (
    <Card className={cn("flex flex-col justify-between hover:shadow-md transition-all border-border/80 min-h-[190px]", className)}>
      <CardHeader className="pb-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="outline" className="bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-amber-200 text-xs gap-1">
            {type === "law" ? <Scale className="h-3 w-3" /> : <BookOpen className="h-3 w-3" />}
            {type === "law" ? "Legal Act" : "Knowledge Article"}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={handleBookmark}
            aria-label={saved ? "Remove knowledge bookmark" : "Save knowledge bookmark"}
          >
            {saved ? <BookmarkCheck className="h-4 w-4 text-primary fill-primary/20" /> : <Bookmark className="h-4 w-4" />}
          </Button>
        </div>
        <CardTitle className="text-base font-bold text-foreground line-clamp-2 font-display">{title}</CardTitle>
        <CardDescription className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{summary}</CardDescription>
      </CardHeader>

      <CardContent className="py-1 text-xs">
        {citation && (
          <p className="text-[11px] font-mono text-muted-foreground truncate">Citation: {citation}</p>
        )}
      </CardContent>

      <CardFooter className="pt-2">
        <Button asChild variant="outline" className="w-full h-10 min-h-[44px] text-xs font-semibold">
          <Link href={targetUrl}>
            Read Article <ChevronRight className="h-4 w-4 ml-1" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
