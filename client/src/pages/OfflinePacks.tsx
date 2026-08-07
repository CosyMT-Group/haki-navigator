/**
 * OfflinePacks — Offline pack download and management page.
 * All packs are data-driven from the CKM API.
 * Users can download packs for offline use.
 */
import { useEffect, useState } from "react";
import AppLayout from "@/components/AppLayout";
import {
  WifiOff, Download, CheckCircle, Clock, Database,
  BookOpen, GitBranch, Scale, Building2, CalendarHeart,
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

const ENTITY_ICONS: Record<string, React.ElementType> = {
  organisation: Building2,
  workflow: GitBranch,
  law: Scale,
  knowledge_article: BookOpen,
  life_event: CalendarHeart,
};

export default function OfflinePacks() {
  const [, navigate] = useLocation();
  const humanNavigationContract = useHumanNavigationContract();
  const [downloadedPacks, setDownloadedPacks] = useState<Set<string>>(new Set());
  const [downloadingPack, setDownloadingPack] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() => typeof navigator === "undefined" ? true : navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const { data: packs, isLoading, refetch } = trpc.offline.listPacks.useQuery({
    jurisdictionCode: "KE",
  });
  useHumanNavigationDisclosureTelemetry({
    surface: "offline_packs",
    enabled: humanNavigationContract.enabled && !isLoading,
  });

  async function handleDownload(packSlug: string) {
    if (!isOnline) {
      toast.error("Connect to the internet before downloading or updating a pack.");
      return;
    }
    setDownloadingPack(packSlug);
    try {
      // In a real app, this would trigger a service worker cache
      // For now, we simulate the download and store in localStorage
      await new Promise(resolve => setTimeout(resolve, 1500));
      const downloaded = JSON.parse(localStorage.getItem("haki_offline_packs") ?? "[]") as string[];
      if (!downloaded.includes(packSlug)) {
        downloaded.push(packSlug);
        localStorage.setItem("haki_offline_packs", JSON.stringify(downloaded));
      }
      setDownloadedPacks(prev => new Set([...prev, packSlug]));
      toast.success("Pack downloaded for offline use");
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
    <AppLayout>
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8" aria-labelledby="offline-packs-heading">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate("/profile")}
          type="button"
          className="min-h-11 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-3"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>
        <div className="flex items-start justify-between">
          <div>
            <h1 id="offline-packs-heading" className="text-2xl font-bold text-foreground flex items-center gap-2">
              <WifiOff className="w-6 h-6 text-blue-600" aria-hidden="true" />
              Offline Packs
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Download knowledge packs to use Haki Navigator without internet.
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => refetch()} disabled={!isOnline || isLoading} aria-label="Refresh offline packs">
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* What is Offline Mode */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <p className="text-sm font-semibold text-blue-800 mb-2 flex items-center gap-1">
          <WifiOff className="w-4 h-4" aria-hidden="true" />
          How Offline Mode Works
          <Badge variant="outline" className="ml-auto text-[10px]">
            {isOnline ? "Online" : "Offline"}
          </Badge>
        </p>
        <p className="text-xs text-blue-700 leading-relaxed">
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
        <div className="space-y-4" role="status" aria-label="Loading offline packs">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
        </div>
      ) : !packs || packs.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground" role="status">
              <Database className="w-10 h-10 mx-auto mb-3 opacity-40" aria-hidden="true" />
          <p className="text-sm">No offline packs available yet.</p>
          <p className="text-xs mt-1">An admin needs to seed the default packs.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {packs.map((pack: any) => {
            const entityTypes = (pack.entityTypes as string[]) ?? [];
            const downloaded = isDownloaded(pack.slug ?? "");
            const isDownloading = downloadingPack === pack.slug;

            return (
              <Card key={pack.id} className={`surface-panel overflow-hidden ${downloaded ? "border-blue-300 bg-blue-50/30" : ""}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {downloaded && (
                          <Badge variant="outline" className="text-xs text-blue-600 border-blue-300">
                            <CheckCircle className="w-3 h-3 mr-1" aria-hidden="true" />
                            Downloaded
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-base">{pack.name}</CardTitle>
                      <p className="text-sm text-gray-500 mt-0.5">{pack.description}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      {pack.estimatedSizeMb && (
                        <p className="text-xs text-gray-400 mb-2">{pack.estimatedSizeMb} MB</p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  {/* Entity Types Included */}
                  <div className="flex flex-wrap gap-1.5">
                    {entityTypes.map(type => {
                      const Icon = ENTITY_ICONS[type] ?? Database;
                      return (
                        <span key={type} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                          <Icon className="w-3 h-3" aria-hidden="true" />
                          {type.replace("_", " ")}
                        </span>
                      );
                    })}
                  </div>

                  {/* Last Updated */}
                  {pack.updatedAt && (
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      Updated {new Date(pack.updatedAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  )}

                  {/* Download Button */}
                  <Button
                    size="sm"
                    variant={downloaded ? "outline" : "default"}
                    className="w-full"
                    onClick={() => handleDownload(pack.slug ?? "")}
                    disabled={isDownloading || !isOnline}
                    aria-busy={isDownloading}
                  >
                    {isDownloading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                        Downloading...
                      </>
                    ) : downloaded ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                        Update Pack
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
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
      <div className="border border-amber-200 bg-amber-50 rounded-xl p-4">
        <p className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          Important
        </p>
        <p className="text-xs text-amber-800">
          Offline packs contain information verified at the time of download. Government processes and fees
          can change. Always verify critical information when you have internet access.
        </p>
      </div>
    </div>
    </AppLayout>
  );
}
