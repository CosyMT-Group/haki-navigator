import React from "react";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Compass, Clock, ChevronRight, CheckCircle2, Bookmark, BookmarkCheck } from "lucide-react";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { cn } from "@/lib/utils";

export interface UnifiedJourneyCardProps {
  id: string | number;
  title: string;
  description: string;
  category?: string;
  jurisdiction?: string;
  estimatedHours?: number;
  completedSteps?: number;
  totalSteps?: number;
  isTemplate?: boolean;
  className?: string;
}

export default function UnifiedJourneyCard({
  id,
  title,
  description,
  category = "Public Service",
  jurisdiction = "KE",
  estimatedHours = 2,
  completedSteps,
  totalSteps = 5,
  isTemplate = false,
  className,
}: UnifiedJourneyCardProps) {
  const { isItemSaved, toggleSaveItem, setActiveJourney } = useUserPlatform();
  const itemId = `journey-${id}`;
  const saved = isItemSaved(itemId);

  const progressPct = completedSteps !== undefined ? Math.round((completedSteps / totalSteps) * 100) : 0;
  const targetUrl = isTemplate ? `/journey/template/${id}` : `/journey/${id}`;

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

  const handleStartOrResume = () => {
    setActiveJourney({
      id,
      title,
      currentStepIndex: completedSteps ?? 0,
      totalSteps,
      progressPercentage: progressPct,
    });
  };

  return (
    <Card className={cn("flex flex-col justify-between hover:shadow-md transition-all border-border/80 min-h-[220px]", className)}>
      <CardHeader className="pb-2 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-xs">
            {category}
          </Badge>
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary" className="text-[10px] font-mono">
              {jurisdiction}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={handleBookmark}
              aria-label={saved ? "Remove bookmark" : "Save bookmark"}
            >
              {saved ? <BookmarkCheck className="h-4 w-4 text-primary fill-primary/20" /> : <Bookmark className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <CardTitle className="text-base font-bold text-foreground line-clamp-2 font-display">{title}</CardTitle>
        <CardDescription className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{description}</CardDescription>
      </CardHeader>

      <CardContent className="py-2 space-y-2 text-xs">
        {completedSteps !== undefined ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-[11px]">
              <span>Progress ({completedSteps}/{totalSteps} steps)</span>
              <span className="font-mono font-semibold">{progressPct}%</span>
            </div>
            <Progress value={progressPct} className="h-1.5" />
          </div>
        ) : (
          <div className="flex items-center gap-4 text-muted-foreground text-[11px]">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              ~{estimatedHours} hrs avg
            </span>
            <span className="flex items-center gap-1">
              <Compass className="h-3.5 w-3.5" />
              {totalSteps} steps
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter className="pt-2">
        <Button asChild className="w-full h-10 min-h-[44px] text-xs font-semibold" onClick={handleStartOrResume}>
          <Link href={targetUrl}>
            {completedSteps !== undefined && completedSteps > 0 ? "Resume Journey" : "Start Navigation"}
            <ChevronRight className="h-4 w-4 ml-1" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
