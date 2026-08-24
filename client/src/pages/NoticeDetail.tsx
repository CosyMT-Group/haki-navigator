import React, { useEffect, useRef, useState } from "react";
import { useRoute, Link } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Bookmark, 
  Share2, 
  ExternalLink, 
  Calendar, 
  User, 
  ShieldCheck, 
  CheckCircle2,
  FileText,
  Users,
  Clock,
  HelpCircle,
  Info,
  Sparkles,
  TrendingUp,
  Building2,
  ChevronDown,
  ChevronUp,
  MapPin,
  Lock,
  ArrowUpRight
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const getCategoryTheme = (category: string) => {
  const cat = (category || "").toLowerCase();
  if (cat.includes("identity") || cat.includes("id")) {
    return {
      badge: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-900",
      accent: "text-blue-600 dark:text-blue-400",
      bgSubtle: "bg-blue-50/70 dark:bg-blue-950/30 border-blue-200/80 dark:border-blue-900/40",
      borderLeft: "border-l-4 border-l-blue-600 dark:border-l-blue-500",
      button: "bg-blue-600 hover:bg-blue-700 text-white shadow-xs",
      iconBg: "bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300",
    };
  }
  if (cat.includes("tax") || cat.includes("levy") || cat.includes("finance")) {
    return {
      badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900",
      accent: "text-indigo-600 dark:text-indigo-400",
      bgSubtle: "bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200/80 dark:border-indigo-900/40",
      borderLeft: "border-l-4 border-l-indigo-600 dark:border-l-indigo-500",
      button: "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs",
      iconBg: "bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300",
    };
  }
  if (cat.includes("business") || cat.includes("trade")) {
    return {
      badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
      accent: "text-emerald-600 dark:text-emerald-400",
      bgSubtle: "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/40",
      borderLeft: "border-l-4 border-l-emerald-600 dark:border-l-emerald-500",
      button: "bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs",
      iconBg: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300",
    };
  }
  if (cat.includes("health") || cat.includes("sha") || cat.includes("nhif")) {
    return {
      badge: "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-900",
      accent: "text-teal-600 dark:text-teal-400",
      bgSubtle: "bg-teal-50/70 dark:bg-teal-950/30 border-teal-200/80 dark:border-teal-900/40",
      borderLeft: "border-l-4 border-l-teal-600 dark:border-l-teal-500",
      button: "bg-teal-600 hover:bg-teal-700 text-white shadow-xs",
      iconBg: "bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300",
    };
  }
  if (cat.includes("gazette") || cat.includes("regulation") || cat.includes("policy") || cat.includes("tender")) {
    return {
      badge: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-900",
      accent: "text-sky-600 dark:text-sky-400",
      bgSubtle: "bg-sky-50/70 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-900/40",
      borderLeft: "border-l-4 border-l-sky-600 dark:border-l-sky-500",
      button: "bg-sky-700 hover:bg-sky-800 text-white shadow-xs",
      iconBg: "bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300",
    };
  }
  if (cat.includes("land") || cat.includes("county")) {
    return {
      badge: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-900",
      accent: "text-amber-700 dark:text-amber-400",
      bgSubtle: "bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-900/40",
      borderLeft: "border-l-4 border-l-amber-600 dark:border-l-amber-500",
      button: "bg-amber-700 hover:bg-amber-800 text-white shadow-xs",
      iconBg: "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300",
    };
  }
  return {
    badge: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    accent: "text-blue-600 dark:text-blue-400",
    bgSubtle: "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800",
    borderLeft: "border-l-4 border-l-blue-600 dark:border-l-blue-500",
    button: "bg-blue-600 hover:bg-blue-700 text-white shadow-xs",
    iconBg: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
  };
};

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

  // getNotice marks the notice read as a server-side side effect of the
  // query itself; nothing was telling the badge/list to refetch after that
  // happened, so the unread count only caught up on the next 8s poll
  // (visually "stuck" from the user's perspective). Invalidate immediately
  // once per notice so the count and the list's isRead flag update instantly.
  const invalidatedForRef = useRef<string | null>(null);
  useEffect(() => {
    if (!notice || invalidatedForRef.current === notice.slug) return;
    invalidatedForRef.current = notice.slug;
    utils.notices.getUnreadCount.invalidate();
    utils.notices.listNotices.invalidate();
  }, [notice, utils]);

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [showFullLegalText, setShowFullLegalText] = useState(false);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-6xl mx-auto px-4 py-8 animate-pulse space-y-6">
          <div className="h-8 w-44 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
          <div className="h-40 bg-slate-100 dark:bg-slate-800/60 rounded-2xl"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-64 bg-slate-100 dark:bg-slate-800/60 rounded-2xl"></div>
            <div className="lg:col-span-1 h-64 bg-slate-100 dark:bg-slate-800/60 rounded-2xl"></div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!notice) {
    return (
      <AppLayout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <Building2 className="w-12 h-12 text-slate-400 mx-auto" />
          <h2 className="text-xl font-bold">Public Communication Notice Not Found</h2>
          <p className="text-sm text-muted-foreground">The official notice you are searching for might have been archived or updated.</p>
          <Button asChild variant="outline">
            <Link href="/notices">Return to Notice Board</Link>
          </Button>
        </div>
      </AppLayout>
    );
  }

  const theme = getCategoryTheme(notice.category);
  const sourceName = (notice as any).sourceName || "Government of Kenya";

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Notice link copied to clipboard!");
    }
  };

  // The source-follow button, deadline-alert button, and community
  // feedback vote widget were removed here: none of them had a backing
  // subscription, reminder-delivery, or vote-persistence system anywhere
  // in this codebase — they were local component state only (not even
  // persisted across a page reload) behind toasts claiming a real official
  // notification/community count. The deadline-alert button specifically
  // promised delivery ahead of a real regulatory deadline. Real, working
  // bookmarking (DB-backed via notices.toggleSave) and link sharing
  // (clipboard) remain (MASTER/10: no simulated success on a claim of a
  // future official notification).

  // Derive affected groups array
  const affectedGroupsList = notice.affectedGroups 
    ? notice.affectedGroups.split(/[,;•]/).map(g => g.trim()).filter(Boolean)
    : ["General Public", "All Citizens", "Affected Stakeholders"];

  // FAQs contextual to notice category
  const faqs = [
    {
      q: "What is the primary requirement introduced by this notice?",
      a: notice.plainLanguageSummary || notice.headline || "This notice mandates compliance with newly updated operational procedures issued by the governing authority."
    },
    {
      q: "Can I still complete this process using the previous method?",
      a: notice.previousPosition 
        ? `The legacy process (${notice.previousPosition}) is being phased out in favor of the newly established guidelines.` 
        : "The previous process has been superseded by the current official guidelines."
    },
    {
      q: "What documents or credentials do I need to prepare?",
      a: "Ensure you have your valid National ID, eCitizen/portal credentials, and any supporting official receipts or certificates relevant to this institution."
    },
    {
      q: "Where can I get in-person assistance if I face issues?",
      a: "Assistance is available at any Huduma Centre nationwide or directly through the official service desks of the issuing authority."
    }
  ];

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-5 sm:py-6 space-y-5">
        
        {/* Top Control Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ContextualBackButton fallbackHref="/notices?tab=statutory" />

          {/* Quick Bar Action Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              className={cn("h-8 w-8 p-0", (notice as any).isSaved && "text-blue-600 border-blue-300 bg-blue-50 dark:bg-blue-950")}
              onClick={() => toggleSave.mutate({ noticeId: notice.id })}
              title={(notice as any).isSaved ? "Saved to your binder" : "Save notice"}
              aria-label={(notice as any).isSaved ? "Saved to your binder" : "Save notice"}
            >
              <Bookmark className={cn("w-3.5 h-3.5", (notice as any).isSaved && "fill-current")} />
            </Button>

            <Button variant="outline" size="sm" className="h-8 w-8 p-0" onClick={handleShare} title="Share link" aria-label="Share link">
              <Share2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {/* PANEL 1: COMMUNICATION IDENTITY COMPACT HEADER */}
        <div className={cn("bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border shadow-xs space-y-3", theme.borderLeft)}>
          {/* Institution & Verification Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs", theme.iconBg)}>
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight text-xs sm:text-sm truncate">
                    {sourceName}
                  </span>
                  {/* Stage 3 civic-integrity fix: this badge was previously
                      shown unconditionally regardless of the notice's real
                      verificationStatus -- while the page's own detail
                      section further down already correctly shows
                      "Unverified" for the same notice when that's true. Now
                      consistent: the header only claims verified when the
                      real column says so. */}
                  {(notice as any).verificationStatus === "verified" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900 shrink-0">
                      <ShieldCheck className="w-3 h-3" /> Verified Official
                    </span>
                  )}
                </div>
                {/* The "Ref GAZ-2026-XXXX" reference number here was pure
                    client-side arithmetic (notice.id * 104) with no
                    connection to Kenya's real Gazette numbering -- the
                    notices table has no such field, and nothing in the
                    schema tracks a real gazette reference. Removed rather
                    than invented; originalUrl (linked lower on this page)
                    is the real, citable source. */}
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                  {(notice as any).county || "Nationwide Notice"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Badge className={cn("text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md", theme.badge)}>
                {notice.category}
              </Badge>
              <Badge className="bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-900 font-bold text-[10px] uppercase py-0.5 px-2">
                High Priority
              </Badge>
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 hidden sm:inline-block">
                Published: {notice.publicationDate ? format(new Date(notice.publicationDate), "d MMM yyyy") : "Recent"}
              </span>
            </div>
          </div>

          {/* Title & Subheadline */}
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 leading-snug uppercase tracking-tight">
              {notice.title}
            </h1>
            {notice.headline && (
              <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 mt-1">
                {notice.headline}
              </p>
            )}
          </div>
        </div>

        {/* MAIN 2-COLUMN INTELLIGENCE LAYOUT (DESKTOP SPLIT / MOBILE STACK) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          
          {/* LEFT MAIN COLUMN: INTELLIGENCE SUMMARY & ACTIONABLE CITIZEN STEPS (col-span-2) */}
          <div className="lg:col-span-2 space-y-4">
            
            {/* PANEL 2 — INTELLIGENCE SUMMARY CARD */}
            <Card className={cn("border shadow-xs overflow-hidden", theme.bgSubtle)}>
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                    <Sparkles className={cn("w-4 h-4 shrink-0", theme.accent)} />
                    <CardTitle className="text-sm font-black uppercase tracking-wider">
                      Intelligence Summary: What Happened?
                    </CardTitle>
                  </div>
                  <Badge variant="outline" className="text-[10px] uppercase font-bold text-slate-500 border-slate-300 dark:border-slate-700">
                    Plain Language
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="p-4 pt-0 space-y-3">
                <div className="bg-white/90 dark:bg-slate-900/90 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-2xs">
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                    {notice.plainLanguageSummary || notice.headline || "This public announcement details official operational changes issued by the governing body."}
                  </p>
                </div>

                {/* Who is Affected Tags */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-extrabold uppercase text-slate-500 dark:text-slate-400">Who Is Affected?</p>
                  <div className="flex flex-wrap gap-1.5">
                    {affectedGroupsList.map((group, idx) => (
                      <span 
                        key={idx}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1 shadow-2xs"
                      >
                        <User className="w-3 h-3 text-purple-600" />
                        {group}
                      </span>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* WHAT CHANGED? (BEFORE vs NOW COMPARISON) */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-xs">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <CardTitle className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    What Changed? (Process Comparison)
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900/40 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase text-red-700 dark:text-red-400 block">Previous Process</span>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-normal">
                      {notice.previousPosition || "Manual paper filing and physical queueing at government service desks."}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/40 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase text-emerald-700 dark:text-emerald-400 block">New Process (Now)</span>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-normal">
                      {notice.whatChanged || "Streamlined digital intake via eCitizen portal and regional centres."}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* WHAT YOU NEED TO DO (ACTION STEPS)
                Stage 3 civic-integrity fix: step 1 here was previously a
                hardcoded, always-shown "Verify your eCitizen..." instruction
                regardless of the notice's real category (a court order or
                gazette notice has nothing to do with eCitizen accounts), and
                step 2 fell back to a specific-sounding but entirely invented
                "Submit your compliance application..." instruction whenever
                the real whatToDoNext field was empty. Now shows the real
                step only when it exists; the card still renders for the
                real "Access Official Portal" link below even when
                whatToDoNext itself is empty. */}
            {(notice.whatToDoNext || notice.originalUrl) && (
            <Card className="border-slate-200 dark:border-slate-800 shadow-xs">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <CardTitle className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    What You Need To Do
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-3">
                {notice.whatToDoNext && (
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-black text-[11px] flex items-center justify-center shrink-0">1</span>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {notice.whatToDoNext}
                    </p>
                  </div>
                </div>
                )}

                {notice.originalUrl && (
                  <Button asChild className={cn("w-full font-bold text-xs gap-1.5 h-9", theme.button)}>
                    <a href={notice.originalUrl} target="_blank" rel="noopener noreferrer">
                      <span>Access Official Portal</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>
            )}

            {/* CITIZEN QUESTIONS (FAQ ACCORDION) */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-xs">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <CardTitle className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    Questions Citizens May Ask (FAQ)
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2">
                {faqs.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div 
                      key={idx}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden"
                    >
                      <button
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="w-full text-left p-3 bg-slate-50/80 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2 font-bold text-xs text-slate-900 dark:text-slate-100 transition-colors cursor-pointer"
                      >
                        <span>{faq.q}</span>
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                      </button>
                      {isOpen && (
                        <div className="p-3 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* PROGRESSIVE DISCLOSURE: RAW LEGAL GAZETTE TEXT */}
            {notice.bodyHtml && (
              <Card className="border-slate-200 dark:border-slate-800 shadow-xs">
                <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                    <CardTitle className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-slate-100">
                      Official Gazette Record Text
                    </CardTitle>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 gap-1 p-0"
                    onClick={() => setShowFullLegalText(!showFullLegalText)}
                  >
                    <span>{showFullLegalText ? "Hide Text" : "View Full Text"}</span>
                    {showFullLegalText ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </Button>
                </CardHeader>
                {showFullLegalText && (
                  <CardContent className="p-4 pt-0 border-t border-slate-100 dark:border-slate-800 mt-2">
                    <div 
                      className="prose dark:prose-invert max-w-none text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-3"
                      dangerouslySetInnerHTML={{ __html: notice.bodyHtml }}
                    />
                  </CardContent>
                )}
              </Card>
            )}

          </div>

          {/* RIGHT SIDEBAR COLUMN: KEY FACTS, ACTIONS & TRUST (col-span-1) */}
          <div className="lg:col-span-1 space-y-4">
            
            {/* PANEL 3 — KEY INFORMATION GRID */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  Key Information & Dates
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2.5 text-xs">
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-slate-500 font-medium">Published</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">
                    {notice.publicationDate ? format(new Date(notice.publicationDate), "MMM d, yyyy") : "Recent"}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/50">
                  <span className="text-blue-800 dark:text-blue-300 font-medium">Effective Date</span>
                  <span className="font-bold text-blue-950 dark:text-blue-200">
                    {notice.effectiveDate ? format(new Date(notice.effectiveDate), "MMM d, yyyy") : "Immediate"}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-lg bg-red-50/80 dark:bg-red-950/40 border border-red-200/80 dark:border-red-900/50">
                  <span className="text-red-800 dark:text-red-300 font-medium">Deadline</span>
                  <span className="font-bold text-red-950 dark:text-red-200">
                    {notice.deadlineDate ? format(new Date(notice.deadlineDate), "MMM d, yyyy") : "Ongoing"}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* PANEL 4 — QUICK ACTIONS PANEL */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Citizen Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2">
                {notice.originalUrl && (
                  <Button asChild className={cn("w-full font-bold text-xs gap-1.5 h-9", theme.button)}>
                    <a href={notice.originalUrl} target="_blank" rel="noopener noreferrer">
                      <span>View Official Gazette Source</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </Button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs font-bold gap-1"
                    onClick={() => toggleSave.mutate({ noticeId: notice.id })}
                  >
                    <Bookmark className={cn("w-3.5 h-3.5", (notice as any).isSaved && "fill-current text-blue-600")} />
                    <span>{(notice as any).isSaved ? "Saved" : "Save"}</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs font-bold gap-1"
                    onClick={handleShare}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* PANEL 5 — TRUST & VERIFICATION. Reads the real per-notice
                notices.verificationStatus/reviewedAt columns instead of a
                single hardcoded verification badge and sync-time claim
                that applied identically to every notice regardless of its
                actual review state (MASTER/10: no fabricated metrics on
                official government content). */}
            <Card className="border-slate-200 dark:border-slate-800 shadow-xs bg-slate-50/50 dark:bg-slate-900/50">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Trust & Verification
                  </CardTitle>
                  {(notice as any).verificationStatus === "verified" ? (
                    <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-1.5 py-0.5 rounded">
                      Verified
                    </span>
                  ) : (
                    <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                      Not Yet Verified
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2 text-[11px]">
                <div className="flex items-center justify-between py-1 border-b border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-500 font-medium">Issuing Body</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{sourceName}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-500 font-medium">Verification Status</span>
                  <span className={cn("font-bold", (notice as any).verificationStatus === "verified" ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400")}>
                    {(notice as any).verificationStatus === "verified" ? "Verified" : "Unverified"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-500 font-medium">Last Reviewed</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {(notice as any).reviewedAt ? format(new Date((notice as any).reviewedAt), "MMM d, yyyy") : "Not yet reviewed"}
                  </span>
                </div>
              </CardContent>
            </Card>

          </div>
        </div>

        {/* SYSTEM FOOTER */}
        <div className="text-center py-3 border-t border-slate-200/60 dark:border-slate-800/60 space-y-0.5">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Haki Communication Intelligence System · Public Communication Platform
          </p>
          <p className="text-[10px] text-slate-400 dark:text-slate-500">
            Operates independently from commercial business directory announcements and company listings.
          </p>
        </div>

      </div>
    </AppLayout>
  );
}
