import { ExternalLink, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface OfficialServiceHandoffCardProps {
  serviceName: string;
  serviceUrl: string;
  whatYouWillDoThere: string;
  className?: string;
}

/**
 * The one moment in a journey where HAKI hands off to a real government service.
 * Deliberately a full, unmissable card -- not a chip like ProvenanceChip -- so a
 * citizen can never mistake HAKI for the official system performing the transaction.
 */
export function OfficialServiceHandoffCard({
  serviceName,
  serviceUrl,
  whatYouWillDoThere,
  className,
}: OfficialServiceHandoffCardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border-2 border-primary/30 bg-primary/5 p-5 space-y-3",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <LogOut className="h-4.5 w-4.5 text-primary" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-display font-semibold text-primary">
            You are now leaving HAKI Navigator
          </p>
          <p className="text-xs text-foreground leading-relaxed">
            This step happens on {serviceName}'s own official service, not on HAKI. HAKI does not
            submit this on your behalf.
          </p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed pl-12">{whatYouWillDoThere}</p>

      <div className="pl-12">
        <Button asChild className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 w-full sm:w-auto">
          <a href={serviceUrl} target="_blank" rel="noopener noreferrer">
            Continue to {serviceName}
            <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
      </div>
    </div>
  );
}
