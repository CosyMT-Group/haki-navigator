import React from "react";
import { Card, CardContent, CardFooter, CardHeader } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Link } from "wouter";
import { Bookmark, Eye, Clock, CheckCircle, AlertCircle, Info } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface NoticeCardProps {
  notice: {
    id: number;
    slug: string;
    title: string;
    headline: string;
    category: string;
    plainLanguageSummary?: string | null;
    publicationDate?: string | Date | null;
    verificationStatus: string;
    isRead?: boolean;
    isSaved?: boolean;
    sourceName?: string;
    authorityType?: string;
  };
  onToggleSave?: (id: number) => void;
}

const authorityTypeColors: Record<string, string> = {
  government: "border-l-blue-600",
  regulatory: "border-l-amber-600",
  judicial: "border-l-purple-600",
  county: "border-l-emerald-600",
  other: "border-l-slate-400",
};

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  unverified: { label: "Unverified", color: "bg-amber-100 text-amber-800", icon: <AlertCircle className="w-3 h-3" /> },
  editor_reviewed: { label: "Editor reviewed", color: "bg-green-100 text-green-800", icon: <CheckCircle className="w-3 h-3" /> },
  source_confirmed: { label: "Source confirmed", color: "bg-blue-100 text-blue-800", icon: <Info className="w-3 h-3" /> },
  superseded: { label: "Superseded", color: "bg-slate-100 text-slate-800", icon: <Clock className="w-3 h-3" /> },
  retracted: { label: "Retracted", color: "bg-red-100 text-red-800", icon: <AlertCircle className="w-3 h-3" /> },
};

export function NoticeCard({ notice, onToggleSave }: NoticeCardProps) {
  const status = statusConfig[notice.verificationStatus] || statusConfig.unverified;
  const borderColor = authorityTypeColors[notice.authorityType || "other"];

  return (
    <Card className={cn("relative border-l-4 overflow-hidden hover:shadow-md transition-shadow", borderColor)}>
      {!notice.isRead && (
        <div className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" title="Unread" />
      )}
      <CardHeader className="p-4 pb-0">
        <div className="flex justify-between items-start mb-2">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {notice.sourceName || "Official Notice"}
          </span>
          <Badge variant="outline" className={cn("text-[10px] py-0 px-1.5 flex items-center gap-1", status.color)}>
            {status.icon}
            {status.label}
          </Badge>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <Badge variant="secondary" className="text-[10px] py-0 px-1.5 uppercase">
            {notice.category}
          </Badge>
          {notice.publicationDate && (
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {format(new Date(notice.publicationDate), "MMM d, yyyy")}
            </span>
          )}
        </div>
        <h3 className="text-sm font-bold leading-tight line-clamp-2 mt-1">
          {notice.title}
        </h3>
      </CardHeader>
      <CardContent className="p-4 pt-2">
        <p className="text-xs text-slate-600 font-medium line-clamp-1 mb-2">
          {notice.headline}
        </p>
        {notice.plainLanguageSummary && (
          <p className="text-[11px] text-slate-500 line-clamp-2 italic">
            "{notice.plainLanguageSummary}"
          </p>
        )}
      </CardContent>
      <CardFooter className="p-4 pt-0 flex justify-between items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className={cn("h-8 px-2 text-slate-500", notice.isSaved && "text-blue-600")}
          onClick={() => onToggleSave?.(notice.id)}
        >
          <Bookmark className={cn("w-4 h-4", notice.isSaved && "fill-current")} />
        </Button>
        <Link href={`/notices/${notice.slug}`}>
          <Button size="sm" className="h-8 gap-1.5 text-xs">
            <Eye className="w-3.5 h-3.5" />
            View Detail
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
