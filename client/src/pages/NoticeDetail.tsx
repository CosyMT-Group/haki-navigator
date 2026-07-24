import React from "react";
import { useRoute } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { 
  Bookmark, 
  Share2, 
  ExternalLink, 
  Calendar, 
  User, 
  ShieldCheck, 
  AlertTriangle,
  FileText,
  Users,
  ArrowRightCircle,
  MessageSquare,
  Info
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function NoticeDetail() {
  const [, params] = useRoute("/notices/:slug");
  const slug = params?.slug;

  const { data: notice, isLoading } = trpc.notices.getNotice.useQuery(
    { slug: slug || "" },
    { enabled: !!slug }
  );

  const utils = trpc.useContext();
  const toggleSave = trpc.notices.toggleSave.useMutation({
    onSuccess: () => utils.notices.getNotice.invalidate()
  });

  if (isLoading) return <AppLayout><div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-slate-200 rounded"></div><div className="h-64 bg-slate-100 rounded"></div></div></AppLayout>;
  if (!notice) return <AppLayout><div className="p-8 text-center">Notice not found</div></AppLayout>;

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("URL copied to clipboard!");
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <ContextualBackButton fallbackHref="/notices" />
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              className={cn("h-9 w-9 p-0", (notice as any).isSaved && "text-blue-600")}
              onClick={() => toggleSave.mutate({ noticeId: notice.id })}
            >
              <Bookmark className={cn("w-4 h-4", (notice as any).isSaved && "fill-current")} />
            </Button>
            <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={handleShare}>
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="uppercase text-[10px] tracking-wider">
              {notice.category}
            </Badge>
            <span className="text-xs text-slate-400">
              Source: {(notice as any).sourceShortName || (notice as any).sourceName || "Official Notice"}
            </span>
          </div>
          <h1 className="text-2xl font-black leading-tight uppercase tracking-tight">
            {notice.title}
          </h1>
          <p className="text-lg font-bold text-slate-700 leading-snug">
            {notice.headline}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {/* 1. Reliability & Source */}
          <Panel title="Reliability & Source" icon={<ShieldCheck className="w-5 h-5 text-blue-600" />}>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-400 mb-1">Source URL</p>
                {notice.originalUrl ? (
                  <a href={notice.originalUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 font-bold flex items-center gap-1 hover:underline">
                    View Original <ExternalLink className="w-3 h-3" />
                  </a>
                ) : <p className="font-bold">Not provided</p>}
              </div>
              <div>
                <p className="text-slate-400 mb-1">Verification</p>
                <Badge variant="outline" className="text-[10px] uppercase font-bold py-0">
                  {notice.verificationStatus.replace("_", " ")}
                </Badge>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Publication Date</p>
                <p className="font-bold flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {notice.publicationDate ? format(new Date(notice.publicationDate), "MMM d, yyyy") : "N/A"}
                </p>
              </div>
              <div>
                <p className="text-slate-400 mb-1">Reviewer</p>
                <p className="font-bold flex items-center gap-1">
                  <User className="w-3 h-3" />
                  {notice.reviewedBy ? "Haki Editor" : "System Ingest"}
                </p>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-4 italic">
              Source: {notice.originalUrl || "N/A"} — not verified in real time
            </p>
          </Panel>

          {/* 2. What Changed */}
          <Panel title="What Changed" icon={<FileText className="w-5 h-5 text-amber-600" />}>
            <p className="text-sm leading-relaxed text-slate-700">
              {notice.whatChanged || "No detailed change log provided."}
            </p>
            <p className="text-[10px] font-bold text-slate-400 mt-2 uppercase">
              As stated by source
            </p>
          </Panel>

          {/* 3. Effective Date & Deadlines */}
          <Panel title="Effective Date & Deadlines" icon={<Calendar className="w-5 h-5 text-red-600" />}>
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <span className="text-xs text-slate-500">Effective From</span>
                <span className="text-sm font-black">
                  {notice.effectiveDate ? format(new Date(notice.effectiveDate), "MMM d, yyyy") : "Not stated by source"}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <span className="text-xs text-slate-500">Deadline/Expiry</span>
                <span className={cn("text-sm font-black", notice.deadlineDate && "text-red-600")}>
                  {notice.deadlineDate ? format(new Date(notice.deadlineDate), "MMM d, yyyy") : "Not stated by source"}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 italic">
                All dates follow East Africa Time (EAT) unless otherwise specified.
              </p>
            </div>
          </Panel>

          {/* 4. Who May Be Affected */}
          <Panel title="Who May Be Affected" icon={<Users className="w-5 h-5 text-purple-600" />}>
            <p className="text-sm leading-relaxed text-slate-700">
              {notice.affectedGroups || "General public / To be determined."}
            </p>
            <Badge variant="outline" className="mt-2 text-[10px] text-slate-400 border-slate-200">
              Inferred Impact — verify with counsel
            </Badge>
          </Panel>

          {/* 5. Previous Position */}
          <Panel title="Previous Position" icon={<AlertTriangle className="w-5 h-5 text-slate-500" />}>
            <p className="text-sm leading-relaxed text-slate-700">
              {notice.previousPosition || "No prior position recorded for this specific matter."}
            </p>
          </Panel>

          {/* 6. What To Do Next */}
          <Panel title="What To Do Next" icon={<ArrowRightCircle className="w-5 h-5 text-emerald-600" />}>
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
              <p className="text-sm font-medium text-emerald-900 leading-relaxed">
                {notice.whatToDoNext || "Monitor official channels for implementation guidelines."}
              </p>
            </div>
            {notice.originalUrl && (
              <Button variant="link" className="text-emerald-700 p-0 h-auto mt-2 text-xs font-bold" asChild>
                <a href={notice.originalUrl} target="_blank" rel="noopener noreferrer">
                  Visit official channel <ExternalLink className="w-3 h-3 ml-1" />
                </a>
              </Button>
            )}
          </Panel>

          {/* 7. Plain Language Summary */}
          <Panel title="Plain Language Summary" icon={<Info className="w-5 h-5 text-blue-500" />}>
            <div className="p-4 bg-slate-50 rounded-xl border-l-4 border-blue-500">
              <p className="text-base font-bold text-slate-800 leading-snug">
                {notice.plainLanguageSummary || "No summary available."}
              </p>
            </div>
          </Panel>

          <div className="pt-4 border-t flex flex-col items-center gap-4">
            <Button variant="ghost" size="sm" className="text-xs text-slate-500 gap-1.5">
              <MessageSquare className="w-4 h-4" />
              Report an issue with this notice
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function Panel({ title, icon, children }: { title: string, icon: React.ReactNode, children: React.ReactNode }) {
  return (
    <Card className="border-slate-200 shadow-none">
      <CardHeader className="p-4 pb-2 flex flex-row items-center gap-3 space-y-0">
        {icon}
        <h2 className="text-sm font-black uppercase tracking-wider">{title}</h2>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        {children}
      </CardContent>
    </Card>
  );
}
