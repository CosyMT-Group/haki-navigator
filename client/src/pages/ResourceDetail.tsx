import React from "react";
import { useRoute, useLocation } from "wouter";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { toast } from "sonner";
import {
  FileText,
  Download,
  Eye,
  Clock,
  Calendar,
  Share2,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Info,
  ShieldCheck,
  Star,
  ChevronRight,
  RefreshCw
} from "lucide-react";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";

export default function ResourceDetail() {
  const [, params] = useRoute("/resources/:slug");
  const [, navigate] = useLocation();
  const slug = params?.slug;
  const { toggleSaveItem, isItemSaved } = useUserPlatform();

  const { data: resource, isLoading, isError, refetch } = trpc.resources.getResource.useQuery(
    { slug: slug || "" },
    { enabled: !!slug }
  );

  const downloadMutation = trpc.resources.trackDownload.useMutation();

  if (isLoading) return <div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-muted rounded"></div></div>;
  if (isError) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <EmptyStateCard
          icon={Info}
          title="Couldn't load this resource"
          description="This is a connection problem, not a sign it doesn't exist."
          action={{ label: "Try again", onClick: () => refetch() }}
        />
      </div>
    );
  }
  if (!resource) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <EmptyStateCard
          icon={FileText}
          title="Resource not found"
          description="It may have been moved or removed."
          action={{ label: "Browse Resource Hub", onClick: () => navigate("/resources") }}
        />
      </div>
    );
  }

  const saveId = `resource-${resource.id}`;
  const saved = isItemSaved(saveId);
  const handleSave = () => {
    toggleSaveItem({ id: saveId, title: resource.title, url: `/resources/${resource.slug}`, type: "article" });
    toast.success(saved ? "Removed from saved searches." : "Saved — find it anytime in Saved Searches.");
  };
  const handleShare = () => {
    navigator.clipboard.writeText(`${resource.title}\n${window.location.origin}/resources/${resource.slug}\nvia Haki Navigator`);
    toast.success("Link copied to clipboard!");
  };

  const handleDownload = () => {
    if (resource.fileUrl) {
      downloadMutation.mutate({ id: resource.id });
      window.open(resource.fileUrl, "_blank");
    }
  };

  const fileSizeMB = resource.fileSize ? (resource.fileSize / (1024 * 1024)).toFixed(2) : null;

  return (

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">
        <div className="flex items-center justify-between">
          <ContextualBackButton fallbackHref="/resources" />
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={handleSave} aria-pressed={saved} aria-label={saved ? "Remove from saved" : "Save this resource"} title={saved ? "Remove from saved" : "Save this resource"}>
              {saved ? <BookmarkCheck className="w-4 h-4 text-primary" /> : <Bookmark className="w-4 h-4" />}
            </Button>
            <Button variant="outline" size="sm" className="h-9 w-9 p-0" onClick={handleShare} aria-label="Copy link to share" title="Copy link to share">
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <header className="space-y-4">
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="uppercase text-[10px] tracking-widest font-bold px-2">
                  {resource.resourceType.replace("_", " ")}
                </Badge>
                {resource.isFeatured && (
                  <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none gap-1 py-0.5 text-[10px] font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    Featured
                  </Badge>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-tight">
                {resource.title}
              </h1>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                {resource.description}
              </p>
            </header>

            <Card className="border-border shadow-none overflow-hidden">
              <CardContent className="p-8 prose dark:prose-invert max-w-none prose-headings:uppercase prose-headings:tracking-tight prose-headings:font-black">
                {resource.content ? (
                  <ReactMarkdown>{resource.content}</ReactMarkdown>
                ) : (
                  <div className="py-20 text-center space-y-4">
                    <Info className="w-12 h-12 text-muted-foreground/40 mx-auto" />
                    <p className="text-muted-foreground font-medium italic">
                      This resource is a downloadable file. Use the download button in the sidebar to access it.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            {/* Action Card -- intentionally a fixed dark surface (not theme-toggled) to read as a distinct "action" panel against the page body, same pattern as BusinessProfile's org header */}
            <Card className="bg-foreground text-background border-none shadow-xl shadow-foreground/10">
              <CardContent className="p-6 space-y-6">
                <div className="space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-widest text-background/60">Resource Access</h3>
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span>Format</span>
                    <span className="uppercase text-primary">{resource.fileFormat || "Web"}</span>
                  </div>
                  {fileSizeMB && (
                    <div className="flex items-center justify-between text-sm font-bold">
                      <span>Size</span>
                      <span className="text-background/60">{fileSizeMB} MB</span>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleDownload}
                  disabled={!resource.fileUrl}
                  className="w-full h-14 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-wider gap-3"
                >
                  {resource.fileUrl ? (
                    <>
                      <Download className="w-5 h-5" />
                      Download Now
                    </>
                  ) : (
                    "View Online Only"
                  )}
                </Button>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="bg-background/5 rounded-xl p-3 text-center">
                    <p className="text-[10px] font-bold text-background/60 uppercase tracking-widest mb-1">Views</p>
                    <p className="text-xl font-black">{resource.viewCount}</p>
                  </div>
                  <div className="bg-background/5 rounded-xl p-3 text-center">
                    <p className="text-[10px] font-bold text-background/60 uppercase tracking-widest mb-1">Downloads</p>
                    <p className="text-xl font-black">{resource.downloadCount}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Info Card */}
            <Card className="border-border shadow-none">
              <CardContent className="p-5 space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Metadata</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-xs font-bold text-foreground">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    Published: {format(new Date(resource.createdAt!), "MMM d, yyyy")}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold text-foreground">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    Updated: {format(new Date(resource.updatedAt!), "MMM d, yyyy")}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold text-foreground">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    Verified by Haki Team
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Disclaimer */}
            <div className="p-5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl space-y-2">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h4 className="text-[10px] font-black uppercase text-amber-900 dark:text-amber-200 tracking-wider">Legal Disclaimer</h4>
              </div>
              <p className="text-[10px] text-amber-800 dark:text-amber-300 leading-relaxed font-medium">
                Resources are provided for informational purposes only and do not constitute legal advice. Always consult with a qualified professional for specific legal or administrative matters.
              </p>
            </div>
          </aside>
        </div>
      </div>

  );
}
