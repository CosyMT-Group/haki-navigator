import React from "react";
import { Link } from "wouter";
import { Bookmark, ArrowRight, MapPin, Clock } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface NoticeCardProps {
  notice: {
    id: number;
    slug: string;
    title: string;
    headline?: string;
    category: string;
    plainLanguageSummary?: string | null;
    publicationDate?: string | Date | null;
    verificationStatus?: string;
    isRead?: boolean;
    isSaved?: boolean;
    sourceName?: string;
    authorityType?: string;
    county?: string | null;
    locationName?: string | null;
    boardStatus?: "active" | "inactive" | "upcoming" | "archived";
  };
  onToggleSave?: (id: number) => void;
}

const getCategoryTheme = (category: string) => {
  const cat = (category || "").toLowerCase();
  if (cat.includes("identity") || cat.includes("id")) {
    return {
      badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40",
      button: "bg-blue-600 hover:bg-blue-700 text-white shadow-xs",
      dot: "bg-blue-600 dark:bg-blue-500",
      leftEdge: "border-l-4 border-l-blue-600 dark:border-l-blue-500",
    };
  }
  if (cat.includes("tax") || cat.includes("levy") || cat.includes("finance")) {
    return {
      badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-900/40",
      button: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs",
      dot: "bg-indigo-600 dark:bg-indigo-500",
      leftEdge: "border-l-4 border-l-indigo-600 dark:border-l-indigo-500",
    };
  }
  if (cat.includes("business") || cat.includes("trade")) {
    return {
      badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-900/40",
      button: "bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs",
      dot: "bg-emerald-700 dark:bg-emerald-500",
      leftEdge: "border-l-4 border-l-emerald-700 dark:border-l-emerald-500",
    };
  }
  if (cat.includes("health") || cat.includes("sha") || cat.includes("nhif")) {
    return {
      badge: "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200/60 dark:border-teal-900/40",
      button: "bg-teal-600 hover:bg-teal-700 text-white shadow-xs",
      dot: "bg-teal-600 dark:bg-teal-500",
      leftEdge: "border-l-4 border-l-teal-600 dark:border-l-teal-500",
    };
  }
  if (cat.includes("gazette") || cat.includes("regulation") || cat.includes("policy") || cat.includes("tender")) {
    return {
      badge: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200/60 dark:border-sky-900/40",
      button: "bg-sky-700 hover:bg-sky-800 text-white shadow-xs",
      dot: "bg-sky-700 dark:bg-sky-500",
      leftEdge: "border-l-4 border-l-sky-700 dark:border-l-sky-500",
    };
  }
  if (cat.includes("land") || cat.includes("county")) {
    return {
      badge: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40",
      button: "bg-amber-700 hover:bg-amber-800 text-white shadow-xs",
      dot: "bg-amber-700 dark:bg-amber-500",
      leftEdge: "border-l-4 border-l-amber-700 dark:border-l-amber-500",
    };
  }
  return {
    badge: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700",
    button: "bg-blue-600 hover:bg-blue-700 text-white shadow-xs",
    dot: "bg-blue-600 dark:bg-blue-500",
    leftEdge: "border-l-4 border-l-blue-600 dark:border-l-blue-500",
  };
};

export function NoticeCard({ notice, onToggleSave }: NoticeCardProps) {
  const theme = getCategoryTheme(notice.category);
  const formattedDate = notice.publicationDate
    ? format(new Date(notice.publicationDate), "d MMMM yyyy")
    : null;

  return (
    <div className={cn(
      "relative bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-3.5 shadow-2xs hover:shadow-md transition-all flex items-center justify-between gap-4 group overflow-hidden",
      theme.leftEdge
    )}>
      {/* Unread indicator dot */}
      {!notice.isRead && (
        <span className={cn("absolute top-3.5 right-3.5 w-2 h-2 rounded-full animate-pulse shadow-xs", theme.dot)} title="Unread Notice" />
      )}

      {/* Main content left */}
      <div className="flex-1 min-w-0 space-y-2">
        {/* Category Pill */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className={cn("text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md inline-block", theme.badge)}>
            {notice.category}
          </span>
          {notice.boardStatus === "archived" && (
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-md inline-block bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
              Archived
            </span>
          )}
          {notice.sourceName && (
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              • {notice.sourceName}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
          {notice.title}
        </h3>

        {/* Headline snippet if available */}
        {notice.headline && (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
            {notice.headline}
          </p>
        )}

        {/* Footer Date */}
        <div className="flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500 font-medium">
          {formattedDate && (
            <span>{formattedDate}</span>
          )}
          {(notice.county || notice.locationName) && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-emerald-600" />
              {notice.county || notice.locationName}
            </span>
          )}
        </div>
      </div>

      {/* Action Right */}
      <div className="flex items-center gap-2 shrink-0">
        {onToggleSave && (
          <button
            onClick={() => onToggleSave(notice.id)}
            className={cn(
              "p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-blue-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer",
              notice.isSaved && "text-blue-600 border-blue-200 bg-blue-50/50 dark:bg-blue-950/40"
            )}
            title={notice.isSaved ? "Saved to bookmarks" : "Save notice"}
          >
            <Bookmark className={cn("w-4 h-4", notice.isSaved && "fill-current")} />
          </button>
        )}

        <Link href={`/notices/${notice.slug}`}>
          <Button
            variant="ghost"
            size="sm"
            className={cn("h-auto rounded-xl px-4 py-2 gap-1 text-xs font-bold whitespace-nowrap", theme.button)}
          >
            <span>View</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

