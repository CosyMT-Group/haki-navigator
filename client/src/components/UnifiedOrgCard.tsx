import React from "react";
import { Link } from "wouter";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShieldCheck, ChevronRight, ExternalLink, Bookmark, BookmarkCheck, Building2 } from "lucide-react";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { cn } from "@/lib/utils";

export interface UnifiedOrgCardProps {
  slug: string;
  name: string;
  orgType?: string;
  description?: string;
  trustScore?: number;
  verificationStatus?: string;
  website?: string;
  className?: string;
}

export default function UnifiedOrgCard({
  slug,
  name,
  orgType = "Public Authority",
  description,
  trustScore = 90,
  verificationStatus = "Verified",
  website,
  className,
}: UnifiedOrgCardProps) {
  const { isItemSaved, toggleSaveItem, addRecentOrganisation } = useUserPlatform();
  const itemId = `org-${slug}`;
  const saved = isItemSaved(itemId);

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleSaveItem({
      id: itemId,
      title: name,
      url: `/knowledge/organisations/${slug}`,
      type: "organisation",
    });
  };

  const handleVisit = () => {
    addRecentOrganisation({
      slug,
      name,
      orgType,
      trustScore,
    });
  };

  return (
    <Card className={cn("flex flex-col justify-between hover:shadow-md transition-all border-border/80 min-h-[200px]", className)}>
      <CardHeader className="pb-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 text-xs gap-1">
            <Building2 className="h-3 w-3" />
            {orgType}
          </Badge>
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary" className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border-blue-200 text-[10px] gap-1 font-semibold">
              <ShieldCheck className="h-3 w-3" />
              {trustScore}% Trust
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={handleSave}
              aria-label={saved ? "Remove organization bookmark" : "Save organization"}
            >
              {saved ? <BookmarkCheck className="h-4 w-4 text-primary fill-primary/20" /> : <Bookmark className="h-4 w-4" />}
            </Button>
          </div>
        </div>
        <CardTitle className="text-base font-bold text-foreground line-clamp-1 font-display">{name}</CardTitle>
        {description && (
          <CardDescription className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="py-2 text-xs">
        <div className="flex items-center gap-2 text-muted-foreground text-[11px]">
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">Status: {verificationStatus}</span>
        </div>
      </CardContent>

      <CardFooter className="pt-2 flex gap-2">
        <Button asChild className="flex-1 h-10 min-h-[44px] text-xs font-semibold" onClick={handleVisit}>
          <Link href={`/knowledge/organisations/${slug}`}>
            View Intelligence Profile <ChevronRight className="h-4 w-4 ml-1" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
