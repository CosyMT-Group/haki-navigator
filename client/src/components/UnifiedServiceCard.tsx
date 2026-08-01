import React from "react";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Compass, Clock, ChevronRight, Bookmark, BookmarkCheck, FileText } from "lucide-react";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { cn } from "@/lib/utils";

export interface UnifiedServiceCardProps {
  slug: string;
  title: string;
  description: string;
  category?: string;
  feesText?: string;
  durationText?: string;
  workflowSlug?: string;
  className?: string;
}

export default function UnifiedServiceCard({
  slug,
  title,
  description,
  category = "Public Service",
  feesText = "Official Fee Applies",
  durationText = "1 - 3 Days",
  workflowSlug,
  className,
}: UnifiedServiceCardProps) {
  const { isItemSaved, toggleSaveItem } = useUserPlatform();
  const itemId = `service-${slug}`;
  const saved = isItemSaved(itemId);

  const targetUrl = workflowSlug ? `/orchestrate/${workflowSlug}` : `/navigate?q=${encodeURIComponent(title)}`;

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSaveItem({
      id: itemId,
      title,
      url: targetUrl,
      type: "workflow",
    });
  };

  return (
    <Card className={cn("flex flex-col justify-between hover:shadow-md transition-all border-border/80 min-h-[200px]", className)}>
      <CardHeader className="pb-2 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-xs gap-1">
            <FileText className="h-3 w-3" />
            {category}
          </Badge>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={handleBookmark}
            aria-label={saved ? "Remove service bookmark" : "Save service bookmark"}
          >
            {saved ? <BookmarkCheck className="h-4 w-4 text-primary fill-primary/20" /> : <Bookmark className="h-4 w-4" />}
          </Button>
        </div>
        <CardTitle className="text-base font-bold text-foreground line-clamp-2 font-display">{title}</CardTitle>
        <CardDescription className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{description}</CardDescription>
      </CardHeader>

      <CardContent className="py-2 text-xs">
        <div className="flex items-center gap-4 text-muted-foreground text-[11px]">
          <span className="flex items-center gap-1 font-medium">
            <Clock className="h-3.5 w-3.5" />
            {durationText}
          </span>
          <span className="font-semibold text-foreground/80">{feesText}</span>
        </div>
      </CardContent>

      <CardFooter className="pt-2">
        <Button asChild className="w-full h-10 min-h-[44px] text-xs font-semibold">
          <Link href={targetUrl}>
            Launch Service Flow <ChevronRight className="h-4 w-4 ml-1" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
