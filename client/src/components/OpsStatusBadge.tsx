/**
 * OpsStatusBadge — Reusable operational status indicator
 * Displays real-time operational status for any CKM entity.
 * ALWAYS shows confidence score and data freshness.
 * NEVER presents operational intelligence as official fact.
 */

import { useQuery } from "@tanstack/react-query";
import { trpc } from "../lib/trpc";
import {
  OPS_STATUS_LABELS,
  OPS_STATUS_COLORS,
  type OpsEntityStatus,
} from "../../../shared/ops";
import {
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Wifi,
  WifiOff,
  Users,
  Info,
  Shield,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./ui/tooltip";
import { Badge } from "./ui/badge";
import { cn } from "../lib/utils";

interface OpsStatusBadgeProps {
  entityType: string;
  entityId:   number;
  size?:      "sm" | "md" | "lg";
  showMeta?:  boolean;  // Show confidence + freshness
  className?: string;
}

const STATUS_ICONS: Record<OpsEntityStatus, React.ComponentType<{ className?: string }>> = {
  open:                 CheckCircle,
  closed:               XCircle,
  busy:                 Users,
  offline:              WifiOff,
  limited_service:      AlertTriangle,
  emergency_mode:       AlertTriangle,
  strike:               AlertTriangle,
  maintenance:          Clock,
  holiday_schedule:     Clock,
  appointment_only:     Clock,
  partial_outage:       WifiOff,
  system_unavailable:   WifiOff,
  power_interruption:   WifiOff,
  network_disruption:   Wifi,
};

function getFreshnessLabel(updatedAt: string | undefined): string {
  if (!updatedAt) return "Unknown freshness";
  const mins = Math.floor((Date.now() - new Date(updatedAt).getTime()) / 60000);
  if (mins < 5)   return "Just now";
  if (mins < 60)  return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)   return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function getConfidenceLabel(score: number): string {
  if (score >= 80) return "High confidence";
  if (score >= 60) return "Moderate confidence";
  if (score >= 40) return "Low confidence";
  return "Very low confidence";
}

export function OpsStatusBadge({
  entityType,
  entityId,
  size = "md",
  showMeta = false,
  className,
}: OpsStatusBadgeProps) {
  const { data: status, isLoading } = trpc.ops.getEntityStatus.useQuery(
    { entityType, entityId },
    { staleTime: 2 * 60 * 1000, refetchInterval: 5 * 60 * 1000 }
  );

  if (isLoading) {
    return (
      <span className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs bg-gray-50 text-gray-400 animate-pulse",
        className
      )}>
        <span className="w-2 h-2 rounded-full bg-gray-300" />
        Loading...
      </span>
    );
  }

  if (!status) return null;

  const opStatus = status.operationalStatus as OpsEntityStatus;
  const colorClass = OPS_STATUS_COLORS[opStatus] ?? "bg-gray-100 text-gray-700 border-gray-200";
  const label = OPS_STATUS_LABELS[opStatus] ?? opStatus;
  const Icon = STATUS_ICONS[opStatus] ?? Info;

  const sizeClasses = {
    sm: "text-xs px-1.5 py-0.5 gap-1",
    md: "text-xs px-2 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2",
  }[size];

  const badge = (
    <span className={cn(
      "inline-flex items-center rounded-full border font-medium",
      colorClass,
      sizeClasses,
      className
    )}>
      <Icon className={size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"} />
      {label}
    </span>
  );

  if (!showMeta) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{badge}</TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <div className="space-y-1 text-xs">
              <div className="flex items-center gap-1.5">
                <Shield className="w-3 h-3 text-blue-500" />
                <span className="font-medium">Operational Intelligence</span>
              </div>
              <p className="text-gray-500">
                This is a real-time operational status, not official information.
              </p>
              <div className="flex justify-between text-gray-400">
                <span>{getConfidenceLabel(status.operationalConfidence)}</span>
                <span>{getFreshnessLabel(status.updatedAt)}</span>
              </div>
              {status.signalCount > 0 && (
                <p className="text-gray-400">{status.signalCount} signal{status.signalCount !== 1 ? "s" : ""}</p>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="space-y-1">
      {badge}
      {showMeta && (
        <div className="flex items-center gap-3 text-xs text-gray-400">
          <span className="flex items-center gap-1">
            <Shield className="w-3 h-3" />
            {getConfidenceLabel(status.operationalConfidence)}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {getFreshnessLabel(status.updatedAt)}
          </span>
          {status.signalCount > 0 && (
            <span>{status.signalCount} signal{status.signalCount !== 1 ? "s" : ""}</span>
          )}
        </div>
      )}
      {status.statusMessage && (
        <p className="text-xs text-gray-600 mt-1">{status.statusMessage}</p>
      )}
      {status.estimatedWaitMinutes != null && (
        <p className="text-xs text-amber-700 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          Est. wait: {status.estimatedWaitMinutes < 60
            ? `${status.estimatedWaitMinutes} min`
            : `${Math.round(status.estimatedWaitMinutes / 60)}h`}
        </p>
      )}
    </div>
  );
}

// ─── Compact inline version for lists ────────────────────────────────────────

export function OpsStatusDot({
  entityType,
  entityId,
  className,
}: { entityType: string; entityId: number; className?: string }) {
  const { data: status } = trpc.ops.getEntityStatus.useQuery(
    { entityType, entityId },
    { staleTime: 2 * 60 * 1000 }
  );

  if (!status) return null;

  const opStatus = status.operationalStatus as OpsEntityStatus;
  const dotColors: Record<OpsEntityStatus, string> = {
    open:                 "bg-green-500",
    closed:               "bg-red-500",
    busy:                 "bg-amber-500",
    offline:              "bg-gray-400",
    limited_service:      "bg-yellow-500",
    emergency_mode:       "bg-red-600 animate-pulse",
    strike:               "bg-orange-500",
    maintenance:          "bg-blue-400",
    holiday_schedule:     "bg-purple-400",
    appointment_only:     "bg-indigo-400",
    partial_outage:       "bg-orange-400",
    system_unavailable:   "bg-red-400",
    power_interruption:   "bg-yellow-600",
    network_disruption:   "bg-blue-500",
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={cn(
            "inline-block w-2 h-2 rounded-full",
            dotColors[opStatus] ?? "bg-gray-400",
            className
          )} />
        </TooltipTrigger>
        <TooltipContent side="top">
          <span className="text-xs">{OPS_STATUS_LABELS[opStatus] ?? opStatus}</span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
