import React, { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ShieldCheck, 
  Building2, 
  ExternalLink, 
  Clock, 
  Calendar, 
  FileText, 
  Download, 
  Mail, 
  Phone, 
  MapPin, 
  Share2, 
  CheckCircle2, 
  Eye, 
  BarChart2, 
  Sparkles,
  ArrowRight
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AnnouncementDetailsModalProps {
  announcementId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AnnouncementDetailsModal({ announcementId, isOpen, onClose }: AnnouncementDetailsModalProps) {
  const [readCompleted, setReadCompleted] = useState(false);
  const startTimeRef = useRef<number>(Date.now());
  const contentRef = useRef<HTMLDivElement>(null);

  const { data: announcement, isLoading } = trpc.notifications.getAnnouncementDetails.useQuery(
    { id: announcementId ?? 201 },
    { enabled: !!announcementId && isOpen }
  );

  const trackMutation = trpc.notifications.trackAnnouncementEvent.useMutation();

  // Track View & Time Spent
  useEffect(() => {
    if (isOpen && announcementId) {
      startTimeRef.current = Date.now();
      setReadCompleted(false);

      // Track View Event
      trackMutation.mutate({
        announcementId,
        eventType: "view",
      });

      return () => {
        const durationSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);
        if (durationSeconds > 2) {
          trackMutation.mutate({
            announcementId,
            eventType: "time_spent",
            durationSeconds,
          });
        }
      };
    }
  }, [isOpen, announcementId]);

  // Handle scroll to track read completion
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (readCompleted || !announcementId) return;
    const target = e.currentTarget;
    const isAtBottom = target.scrollHeight - target.scrollTop <= target.clientHeight + 60;
    if (isAtBottom) {
      setReadCompleted(true);
      trackMutation.mutate({
        announcementId,
        eventType: "read_completion",
      });
      toast.success("Read completion recorded", { duration: 1500 });
    }
  };

  const handleVisitWebsite = () => {
    if (announcementId) {
      trackMutation.mutate({
        announcementId,
        eventType: "click_through",
      });
    }

    if (announcement?.websiteUrl) {
      window.open(announcement.websiteUrl, "_blank", "noopener,noreferrer");
      toast.info(`Redirecting to ${announcement.businessName} official portal...`);
    } else {
      toast.error("Official website URL not specified for this business.");
    }
  };

  const handleShare = () => {
    if (navigator.clipboard && announcement) {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Announcement link copied to clipboard!");
    }
  };

  const primaryColor = announcement?.primaryColor || "#0f172a";
  const secondaryColor = announcement?.secondaryColor || "#1e293b";
  const accentColor = announcement?.accentColor || "#f59e0b";

  return (
    <Dialog open={isOpen} onOpenChange={(val) => !val && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] p-0 overflow-hidden flex flex-col rounded-3xl border shadow-2xl">
        {isLoading || !announcement ? (
          <div className="p-12 text-center space-y-4">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-semibold text-muted-foreground">Loading official business announcement...</p>
          </div>
        ) : (
          <>
            {/* Dynamic Company Branded Header Banner */}
            <div 
              className="p-6 text-white relative transition-colors duration-300 overflow-hidden"
              style={{
                background: `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`
              }}
            >
              {/* Top Bar with Badge & Quick Actions */}
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className="bg-white/20 text-white font-extrabold uppercase text-[10px] tracking-wider px-2.5 py-0.5 backdrop-blur-md border border-white/20">
                    {announcement.industry || "Business"}
                  </Badge>
                  <a
                    href={`/directory?search=${encodeURIComponent(announcement.businessName)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold text-white/90 hover:text-white hover:underline flex items-center gap-1 transition-opacity bg-black/20 px-2.5 py-0.5 rounded-full"
                  >
                    <span>View Business Profile</span>
                    <ArrowRight className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="text-white/90 hover:text-white hover:bg-white/20 rounded-full"
                    onClick={handleShare}
                    title="Share Announcement"
                    aria-label="Share announcement"
                  >
                    <Share2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Company Logo, Name & Status */}
              <div className="flex items-start gap-4">
                <div className="relative">
                  <img
                    src={announcement.businessLogoUrl}
                    alt={announcement.businessName}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-white/30 shadow-xl bg-white flex-shrink-0"
                  />
                  {announcement.isVerified && (
                    <span 
                      className="absolute -bottom-1 -right-1 p-1 rounded-full bg-emerald-500 text-white shadow-md"
                      title="Verified Business"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>

                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-black text-white truncate tracking-tight">
                      {announcement.businessName}
                    </h3>

                    {announcement.isVerified && (
                      <Badge className="bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 gap-1 text-[11px] font-bold py-0.5 px-2 backdrop-blur-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                        Verified Partner
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs text-white/80 flex items-center gap-2 flex-wrap">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-white/70" />
                      {announcement.physicalAddress || `${announcement.county}, Kenya`}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-white/70" />
                      {new Date(announcement.publishedAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Scrollable Content */}
            <div 
              className="p-6 overflow-y-auto flex-1 space-y-6"
              onScroll={handleScroll}
              ref={contentRef}
            >
              {/* Title & Category Badge */}
              <div className="space-y-2 pb-4 border-b">
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className="text-xs font-bold px-2.5 py-0.5"
                    style={{
                      borderColor: primaryColor,
                      color: primaryColor,
                      backgroundColor: `${primaryColor}10`
                    }}
                  >
                    {announcement.category}
                  </Badge>
                </div>
                <h2 className="text-xl font-black text-foreground tracking-tight leading-snug">
                  {announcement.title}
                </h2>
                <p className="text-sm font-medium text-muted-foreground leading-relaxed bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-2xl border border-slate-200/60 dark:border-slate-800">
                  {announcement.summary}
                </p>
              </div>

              {/* Cover Image if present */}
              {announcement.imageUrl && (
                <div className="rounded-2xl overflow-hidden border shadow-xs max-h-72">
                  <img
                    src={announcement.imageUrl}
                    alt={announcement.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Main Body Content */}
              <div className="prose dark:prose-invert max-w-none text-sm text-foreground/90 leading-relaxed space-y-4 whitespace-pre-line">
                {announcement.content}
              </div>

              {/* Attachments Section */}
              {announcement.attachments && announcement.attachments.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    Official Attachments & Documentation
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {announcement.attachments.map((file, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-background border flex items-center justify-between gap-2 shadow-2xs hover:border-primary/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold truncate text-foreground">{file.name}</p>
                          <span className="text-[10px] text-muted-foreground">{file.size}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-primary hover:bg-primary/10 cursor-pointer"
                          onClick={() => toast.info(`Downloading ${file.name}...`)}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Business Contact Box */}
              <div 
                className="p-4 rounded-2xl border space-y-2 transition-all"
                style={{
                  backgroundColor: `${primaryColor}0a`,
                  borderColor: `${primaryColor}30`
                }}
              >
                <h4 
                  className="text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                  style={{ color: primaryColor }}
                >
                  <Building2 className="w-4 h-4" />
                  Verified Business Contact Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {announcement.contactEmail && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="w-3.5 h-3.5 flex-shrink-0" style={{ color: primaryColor }} />
                      <span className="truncate">{announcement.contactEmail}</span>
                    </div>
                  )}
                  {announcement.contactPhone && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="w-3.5 h-3.5 flex-shrink-0" style={{ color: primaryColor }} />
                      <span>{announcement.contactPhone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Company Website Link & CTA Section */}
              <div 
                className="p-6 rounded-2xl text-white space-y-4 text-center transition-all shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${secondaryColor} 0%, ${primaryColor} 100%)`
                }}
              >
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center mx-auto text-amber-300">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">Need more information from {announcement.businessName}?</h4>
                  <p className="text-xs text-white/80 mt-1 max-w-md mx-auto">
                    Visit the official web portal for live updates, formal documentation, and service inquiries.
                  </p>
                </div>

                <Button
                  onClick={handleVisitWebsite}
                  style={{
                    backgroundColor: accentColor,
                    color: "#090d16"
                  }}
                  className="font-black text-xs uppercase tracking-wider px-6 py-5 rounded-xl gap-2 shadow-xl cursor-pointer hover:opacity-95 transition-all"
                >
                  <span>Visit {announcement.businessName} Website</span>
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Footer Status Bar */}
            <div className="px-6 py-3 border-t bg-slate-50 dark:bg-slate-900 flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                {readCompleted ? (
                  <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Read Completion Recorded
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-slate-500">
                    <Clock className="w-3.5 h-3.5" />
                    Scroll to bottom to mark completed
                  </span>
                )}
              </div>

              <Button variant="outline" size="sm" onClick={onClose} className="h-8 text-xs font-semibold">
                Close
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
