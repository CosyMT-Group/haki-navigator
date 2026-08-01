/**
 * JourneyFrictionAlert.tsx — Pillar D: Predictive & Friction Intelligence
 * Dynamic warning & foresight banners highlighting delays, document rejection risks,
 * peak queue hours, and insider pro-tips before visiting an office or submitting an application.
 */
import React from "react";
import { AlertTriangle, Clock, FileWarning, Lightbulb, ShieldAlert } from "lucide-react";
import { trpc } from "../../lib/trpc";

interface JourneyFrictionAlertProps {
  serviceId?: number | string;
  serviceSlug?: string;
  title?: string;
}

export const JourneyFrictionAlert: React.FC<JourneyFrictionAlertProps> = ({
  serviceId,
  serviceSlug,
  title = "Citizens' Foresight & Friction Advisory",
}) => {
  const { data: friction, isLoading } = trpc.citizen.getServiceFriction.useQuery({
    serviceId,
    serviceSlug,
  });

  if (isLoading) {
    return (
      <div className="bg-amber-50/60 border border-amber-200 rounded-lg p-4 animate-pulse">
        <div className="h-4 bg-amber-200 rounded w-1/3 mb-2"></div>
        <div className="h-3 bg-amber-100 rounded w-2/3"></div>
      </div>
    );
  }

  if (!friction) return null;

  return (
    <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-lg p-4 shadow-sm my-4">
      <div className="flex items-center gap-2 mb-2 text-amber-900 font-semibold text-sm">
        <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
        <span>{title}</span>
      </div>

      <ul className="space-y-2 text-xs md:text-sm text-amber-900">
        <li className="flex items-start gap-2">
          <Clock className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Main Delay Cause:</strong> {friction.topDelayReason}
          </span>
        </li>

        <li className="flex items-start gap-2">
          <FileWarning className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Most Rejected Doc:</strong> {friction.mostRejectedDoc}{" "}
            <span className="inline-block bg-amber-200 text-amber-900 text-[10px] px-1.5 py-0.5 rounded font-bold ml-1">
              {friction.rejectionRate}% rejection rate
            </span>
          </span>
        </li>

        <li className="flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Queue Peak Hours:</strong> {friction.peakHours}
          </span>
        </li>

        <li className="flex items-start gap-2 bg-amber-100/80 p-2 rounded border border-amber-200 text-amber-950 mt-2">
          <Lightbulb className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
          <span>
            <strong>Pro Tip:</strong> {friction.insiderTip}
          </span>
        </li>
      </ul>
    </div>
  );
};
