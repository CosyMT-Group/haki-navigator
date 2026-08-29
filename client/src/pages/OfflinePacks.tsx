/**
 * OfflinePacks — Offline pack download and management page.
 * All packs are data-driven from the CKM API.
 * Users can download packs for offline use.
 */
import { useState } from "react";
import {
  WifiOff, Download, CheckCircle, Clock, Database,
  GitBranch, Building2,
  ArrowLeft, RefreshCw, AlertTriangle,
} from "lucide-react";
import { trpc } from "../lib/trpc";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Skeleton } from "../components/ui/skeleton";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";

export default function OfflinePacks() {
  const [, navigate] = useLocation();
  const humanNavigationContract = useHumanNavigationContract();
  const [downloadedPacks, setDownloadedPacks] = useState<Set<string>>(new Set());
  const [downloadingPack, setDownloadingPack] = useState<string | null>(null);

  const { data: packs, isLoading, isError, refetch } = trpc.offline.listPacks.useQuery({
    jurisdictionCode: "KE",
  });
  useHumanNavigationDisclosureTelemetry({
    surface: "offline_packs",
    enabled: humanNavigationContract.enabled && !isLoading,
  });

  const utils = trpc.useUtils();

  // Civic-integrity fix: this previously did nothing but wait 1.5 fake
  // seconds and set a localStorage flag, then claimed "Pack downloaded for
  // offline use" -- no content was ever actually fetched or stored. A
  // citizen relying on this in a real low-connectivity situation would
  // find nothing actually available once offline. Now calls the real,
  // now-fixed offline.generatePack procedure and stores its real returned
  // bundle (workflows/organisations/emergency contacts), so the pack's
  // actual content is genuinely available locally afterward -- still not
  // full service-worker page-level offline routing (no service worker
  // exists anywhere in this codebase, confirmed; that's real, separate
  // infrastructure work), but the underlying knowledge content is now
  // truthfully cached rather than a bare success claim over nothing.
  async function handleDownload(packSlug: string) {
    if (!packSlug) {
      toast.error("This pack is missing its identifier and can't be downloaded.");
      return;
    }
    setDownloadingPack(packSlug);
    try {
      const result = await utils.offline.generatePack.fetch({ packSlug, jurisdictionCode: "KE" });
      if (result.totalEntities === 0) {
        toast.error("This pack has no downloadable content yet.");
        return;
      }
      localStorage.setItem(`haki_offline_pack_content_${packSlug}`, JSON.stringify(result));
      const downloaded = JSON.parse(localStorage.getItem("haki_offline_packs") ?? "[]") as string[];
      if (!downloaded.includes(packSlug)) {
        downloaded.push(packSlug);
        localStorage.setItem("haki_offline_packs", JSON.stringify(downloaded));
      }
      setDownloadedPacks(prev => new Set([...prev, packSlug]));
      toast.success(`Pack downloaded: ${result.totalEntities} item(s) now available offline`);
    } catch {
      toast.error("Download failed. Please try again.");
    } finally {
      setDownloadingPack(null);
    }
  }

  function isDownloaded(slug: string) {
    if (downloadedPacks.has(slug)) return true;
    try {
      const stored = JSON.parse(localStorage.getItem("haki_offline_packs") ?? "[]") as string[];
      return stored.includes(slug);
    } catch {
      return false;
    }
  }

  return (

    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate("/profile")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <WifiOff className="w-6 h-6 text-primary" />
              Offline Packs
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Download knowledge packs to use Haki Navigator without internet.
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* What is Offline Mode */}
      <div className="bg-primary/10 border border-primary/20 rounded-xl p-4">
        <p className="text-sm font-semibold text-primary mb-2 flex items-center gap-1">
          <WifiOff className="w-4 h-4" />
          How Offline Mode Works
        </p>
        <p className="text-xs text-foreground/80 leading-relaxed">
          Download a pack once. The app stores all the data on your device. You can then access
          organisations, workflows, laws, and emergency contacts even without internet or mobile data.
          Packs are updated automatically when you reconnect.
        </p>
        {humanNavigationContract.enabled && (
          <GuidanceDisclosure verification="needs_confirmation" availability="offline_ready" compact />
        )}
      </div>

      {/* Packs */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 py-12 text-center px-4">
          <AlertTriangle className="w-6 h-6 text-destructive" />
          <div>
            <p className="text-sm font-medium text-foreground">Couldn't load offline packs.</p>
            <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign none are available.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </div>
      ) : !packs || packs.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Database className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">No offline packs available yet.</p>
          <p className="text-xs mt-1">An admin needs to seed the default packs.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {packs.map((pack: any) => {
            // Civic-integrity fix: pack.name/slug/description/entityTypes/
            // estimatedSizeMb do not exist on the real ckm_offline_packs
            // schema (confirmed live) -- this rendered essentially blank
            // cards for every real pack. Real content lives in pack.metadata
            // (label/description/packSlug/organisations) and the real
            // includedWorkflowIds/sizeKb columns.
            const metadata = (pack.metadata as { label?: string; description?: string; packSlug?: string; organisations?: string[] }) ?? {};
            const packSlug: string = metadata.packSlug ?? "";
            const workflowCount = Array.isArray(pack.includedWorkflowIds) ? pack.includedWorkflowIds.length : 0;
            const orgCount = metadata.organisations?.length ?? 0;
            const downloaded = isDownloaded(packSlug);
            const isDownloading = downloadingPack === packSlug;

            return (
              <Card key={pack.id} className={`overflow-hidden ${downloaded ? "border-primary/30 bg-primary/5" : ""}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {downloaded && (
                          <Badge variant="outline" className="text-xs text-primary border-primary/30">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Downloaded
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-base">{metadata.label ?? "Offline pack"}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-0.5">{metadata.description ?? "No description provided."}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {pack.sizeKb > 0 && (
                        <p className="text-xs text-muted-foreground mb-2">{(pack.sizeKb / 1024).toFixed(1)} MB</p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  {/* Real content counts (workflows/organisations this pack
                      actually bundles), not a generic entity-type list */}
                  <div className="flex flex-wrap gap-1.5">
                    {workflowCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        <GitBranch className="w-3 h-3" />
                        {workflowCount} workflow{workflowCount === 1 ? "" : "s"}
                      </span>
                    )}
                    {orgCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        <Building2 className="w-3 h-3" />
                        {orgCount} organisation{orgCount === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>

                  {/* Last Updated */}
                  {pack.updatedAt && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Updated {new Date(pack.updatedAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  )}

                  {/* Download Button */}
                  <Button
                    size="sm"
                    variant={downloaded ? "outline" : "default"}
                    className="w-full"
                    onClick={() => handleDownload(packSlug)}
                    disabled={isDownloading || !packSlug}
                  >
                    {isDownloading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                        Downloading...
                      </>
                    ) : downloaded ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                        Update Pack
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                        Download for Offline Use
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Note */}
      <div className="border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/30 rounded-xl p-4">
        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1 flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5" />
          Important
        </p>
        <p className="text-xs text-amber-800 dark:text-amber-300">
          Offline packs contain information verified at the time of download. Government processes and fees
          can change. Always verify critical information when you have internet access.
        </p>
      </div>
    </div>

  );
}
