/**
 * EntityCard — Universal data-driven renderer for any CKM entity type.
 *
 * Renders a canonical entity card without any hardcoded category logic.
 * The card shape adapts entirely from the entity's data.
 */
import {
  Building2, MapPin, Phone, Scale, GitBranch, Briefcase,
  CalendarHeart, AlertTriangle, Star, BookOpen, Globe,
  CheckCircle, Clock, AlertCircle, XCircle, ExternalLink,
  Share2, ChevronRight, Wifi, WifiOff, ShieldCheck,
} from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { toast } from "sonner";
import type { CKMEntityType } from "@shared/ckm";

// ─── Entity Icon Map ──────────────────────────────────────────────────────────
const ENTITY_ICONS: Record<CKMEntityType, React.ElementType> = {
  jurisdiction: Globe,
  organisation: Building2,
  location: MapPin,
  contact: Phone,
  law: Scale,
  workflow: GitBranch,
  service: Briefcase,
  life_event: CalendarHeart,
  emergency: AlertTriangle,
  opportunity: Star,
  knowledge_article: BookOpen,
  notification: AlertCircle,
  case: AlertCircle,
  offline_pack: WifiOff,
};

// ─── Verification Badge ───────────────────────────────────────────────────────
const VERIFICATION_CONFIG = {
  verified: { label: "Verified", icon: CheckCircle, className: "text-green-600 bg-green-50 border-green-200" },
  unverified: { label: "Unverified", icon: Clock, className: "text-yellow-600 bg-yellow-50 border-yellow-200" },
  stale: { label: "Needs Review", icon: AlertCircle, className: "text-orange-600 bg-orange-50 border-orange-200" },
  critical: { label: "Critical", icon: XCircle, className: "text-red-600 bg-red-50 border-red-200" },
};

function VerificationBadge({ status }: { status: keyof typeof VERIFICATION_CONFIG }) {
  const cfg = VERIFICATION_CONFIG[status] ?? VERIFICATION_CONFIG.unverified;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${cfg.className}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

// ─── Entity Type Badge ────────────────────────────────────────────────────────
const ENTITY_TYPE_COLORS: Record<CKMEntityType, string> = {
  jurisdiction: "bg-blue-100 text-blue-800",
  organisation: "bg-indigo-100 text-indigo-800",
  location: "bg-green-100 text-green-800",
  contact: "bg-teal-100 text-teal-800",
  law: "bg-purple-100 text-purple-800",
  workflow: "bg-orange-100 text-orange-800",
  service: "bg-cyan-100 text-cyan-800",
  life_event: "bg-pink-100 text-pink-800",
  emergency: "bg-red-100 text-red-800",
  opportunity: "bg-yellow-100 text-yellow-800",
  knowledge_article: "bg-slate-100 text-slate-800",
  notification: "bg-amber-100 text-amber-800",
  case: "bg-violet-100 text-violet-800",
  offline_pack: "bg-gray-100 text-gray-800",
};

const ENTITY_TYPE_LABELS: Record<CKMEntityType, string> = {
  jurisdiction: "Jurisdiction",
  organisation: "Organisation",
  location: "Location",
  contact: "Contact",
  law: "Law",
  workflow: "Workflow",
  service: "Service",
  life_event: "Life Event",
  emergency: "Emergency",
  opportunity: "Opportunity",
  knowledge_article: "Article",
  notification: "Notification",
  case: "Case",
  offline_pack: "Offline Pack",
};

// ─── Props ────────────────────────────────────────────────────────────────────
export interface EntityCardProps {
  entityType: CKMEntityType;
  id: number;
  slug?: string | null;
  title: string;
  subtitle?: string;
  description?: string | null;
  badge?: string;
  tags?: string[];
  verificationStatus?: "verified" | "unverified" | "stale" | "critical";
  lastVerifiedAt?: string | null;
  isOfflineAvailable?: boolean;
  website?: string | null;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export function EntityCard({
  entityType,
  id,
  slug,
  title,
  subtitle,
  description,
  badge,
  tags = [],
  verificationStatus,
  lastVerifiedAt,
  isOfflineAvailable,
  website,
  actionLabel,
  onAction,
  compact = false,
  className = "",
}: EntityCardProps) {
  const Icon = ENTITY_ICONS[entityType] ?? Globe;
  const typeColor = ENTITY_TYPE_COLORS[entityType] ?? "bg-gray-100 text-gray-800";
  const typeLabel = ENTITY_TYPE_LABELS[entityType] ?? entityType;

  function handleShare() {
    const text = [title, subtitle, description, website].filter(Boolean).join("\n");
    navigator.clipboard.writeText(text).then(() => toast.success("Copied to clipboard"));
  }

  if (compact) {
    return (
      <div className={`flex items-start gap-3 p-3 rounded-lg border bg-white hover:bg-gray-50 transition-colors ${className}`}>
        <div className={`p-1.5 rounded-md ${typeColor}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{title}</p>
          {subtitle && <p className="text-xs text-gray-500 truncate">{subtitle}</p>}
        </div>
        {onAction && (
          <button onClick={onAction} className="text-gray-400 hover:text-gray-600 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <Card className={`overflow-hidden ${className}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className={`p-2 rounded-lg flex-shrink-0 ${typeColor}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeColor}`}>
                  {typeLabel}
                </span>
                {badge && (
                  <Badge variant="outline" className="text-xs">{badge}</Badge>
                )}
                {verificationStatus && (
                  <VerificationBadge status={verificationStatus} />
                )}
                {isOfflineAvailable !== undefined && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${isOfflineAvailable ? "text-blue-600 bg-blue-50 border-blue-200" : "text-gray-400 bg-gray-50 border-gray-200"}`}>
                        {isOfflineAvailable ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                        {isOfflineAvailable ? "Offline" : "Online only"}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      {isOfflineAvailable ? "Available without internet" : "Requires internet connection"}
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
              <CardTitle className="text-base leading-snug">{title}</CardTitle>
              {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={handleShare}
            className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
            title="Share"
            aria-label="Share"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </CardHeader>

      {(description || tags.length > 0 || website || onAction) && (
        <CardContent className="pt-0 space-y-3">
          {description && (
            <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">{description}</p>
          )}

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map(tag => (
                <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
              ))}
            </div>
          )}

          {lastVerifiedAt && (
            <p className="text-xs text-gray-400 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              Verified {new Date(lastVerifiedAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
            </p>
          )}

          <div className="flex items-center gap-2 pt-1">
            {onAction && (
              <Button size="sm" onClick={onAction} className="flex-1">
                {actionLabel ?? "View Details"}
                <ChevronRight className="w-3 h-3 ml-1" />
              </Button>
            )}
            {website && (
              <Button size="sm" variant="outline" asChild>
                <a href={website} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Website
                </a>
              </Button>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ─── Entity List ──────────────────────────────────────────────────────────────
export function EntityList({
  items,
  emptyMessage = "No items found.",
  compact = false,
}: {
  items: EntityCardProps[];
  emptyMessage?: string;
  compact?: boolean;
}) {
  if (items.length === 0) {
    return (
      <div className="text-center py-10 text-gray-400">
        <Globe className="w-8 h-8 mx-auto mb-2 opacity-40" />
        <p className="text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={compact ? "space-y-2" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"}>
      {items.map(item => (
        <EntityCard key={`${item.entityType}-${item.id}`} {...item} compact={compact} />
      ))}
    </div>
  );
}
