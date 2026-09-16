import { ShieldCheck, ShieldAlert, Users, HelpCircle, ExternalLink, Calendar } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type VerificationTier = "official" | "verified" | "community" | "unverified";

interface ProvenanceChipProps {
  tier: VerificationTier;
  sourceName?: string;
  sourceUrl?: string;
  lastVerifiedAt?: Date | string;
  className?: string;
  compact?: boolean;
  /** "chip" (default) is the small inline pill. "banner" is a full-width card for
   *  the one or two moments per page where provenance should be unmissable, not
   *  just discoverable on hover. */
  variant?: "chip" | "banner";
}

const TIER_CONFIG: Record<VerificationTier, {
  label: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
  className: string;
}> = {
  official: {
    label: "Official",
    description: "Sourced directly from a government or regulatory body. Highest confidence.",
    Icon: ShieldCheck,
    className: "tier-official",
  },
  verified: {
    label: "Verified",
    description: "Cross-checked against official sources by the Haki Navigator team.",
    Icon: ShieldCheck,
    className: "tier-verified",
  },
  community: {
    label: "Community",
    description: "Contributed and reviewed by community members. Use with care.",
    Icon: Users,
    className: "tier-community",
  },
  unverified: {
    label: "Unverified",
    description: "Not yet independently verified. Treat as a starting point only.",
    Icon: HelpCircle,
    className: "tier-unverified",
  },
};

function formatDate(date: Date | string | undefined): string {
  if (!date) return "Unknown";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "Unknown";
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 30) return `${diffDays} days ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} year${Math.floor(diffDays / 365) > 1 ? "s" : ""} ago`;
}

function getFreshnessColor(date: Date | string | undefined): string {
  if (!date) return "text-muted-foreground";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "text-muted-foreground";
  const diffDays = Math.floor((new Date().getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 90) return "text-emerald-600";
  if (diffDays < 365) return "text-amber-600";
  return "text-red-500";
}

export function ProvenanceChip({
  tier,
  sourceName,
  sourceUrl,
  lastVerifiedAt,
  className,
  compact = false,
  variant = "chip",
}: ProvenanceChipProps) {
  const config = TIER_CONFIG[tier];
  const { Icon } = config;

  if (variant === "banner") {
    return (
      <div className={cn("rounded-xl border p-3.5 flex items-start gap-3", config.className, className)}>
        <Icon className="h-4 w-4 shrink-0 mt-0.5" />
        <div className="space-y-0.5 min-w-0">
          <p className="text-sm font-display font-semibold">{config.label} Information</p>
          <p className="text-xs opacity-90 leading-relaxed">
            {sourceName ? (
              <>
                Source:{" "}
                {sourceUrl ? (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium hover:underline"
                  >
                    {sourceName}
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                ) : (
                  <span className="font-medium">{sourceName}</span>
                )}
              </>
            ) : (
              config.description
            )}
            {lastVerifiedAt && <> · Last verified: {formatDate(lastVerifiedAt)}</>}
          </p>
        </div>
      </div>
    );
  }

  const chipContent = (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-smooth cursor-help",
        config.className,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{config.label}</span>
      {!compact && lastVerifiedAt && (
        <>
          <span className="opacity-40">·</span>
          <span className={cn("flex items-center gap-1", getFreshnessColor(lastVerifiedAt))}>
            <Calendar className="h-2.5 w-2.5" />
            {formatDate(lastVerifiedAt)}
          </span>
        </>
      )}
    </div>
  );

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="inline-flex items-center gap-1.5">
          {chipContent}
          {!compact && sourceName && (
            <span className="text-xs text-muted-foreground">
              {sourceUrl ? (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 hover:text-foreground transition-smooth animated-underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {sourceName}
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              ) : (
                sourceName
              )}
            </span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-xs">
        <div className="space-y-1.5">
          <p className="font-semibold text-sm">{config.label} Source</p>
          <p className="text-xs text-muted-foreground">{config.description}</p>
          {sourceName && (
            <p className="text-xs">
              <span className="font-medium">Source:</span> {sourceName}
            </p>
          )}
          {lastVerifiedAt && (
            <p className={cn("text-xs", getFreshnessColor(lastVerifiedAt))}>
              <span className="font-medium">Last verified:</span> {formatDate(lastVerifiedAt)}
            </p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
