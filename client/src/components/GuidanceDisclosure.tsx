import { buildGuidanceDisclosure, type GuidanceAvailability, type GuidanceVerification } from "@shared/humanNavigation";
import { BadgeCheck, CircleUserRound, Wifi } from "lucide-react";

type GuidanceDisclosureProps = {
  verification?: GuidanceVerification;
  availability?: GuidanceAvailability;
  personalized?: boolean;
  assisted?: boolean;
  compact?: boolean;
};

export function GuidanceDisclosure({
  verification = "needs_confirmation",
  availability = "online",
  personalized = false,
  assisted = false,
  compact = false,
}: GuidanceDisclosureProps) {
  const disclosure = buildGuidanceDisclosure({ verification, availability, personalized, assisted });

  if (compact) {
    return (
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {disclosure.choiceDescription}
      </p>
    );
  }

  return (
    <aside className="mt-3 rounded-xl border border-border/70 bg-muted/35 p-3 text-xs text-muted-foreground" aria-label="Guidance trust and choice information">
      <div className="flex gap-2.5">
        <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p><span className="font-medium text-foreground">{disclosure.trustLabel}.</span> {disclosure.trustDescription}</p>
      </div>
      <div className="mt-2 flex gap-2.5">
        <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p><span className="font-medium text-foreground">{disclosure.availabilityLabel}.</span> {disclosure.availabilityDescription}</p>
      </div>
      <div className="mt-2 flex gap-2.5">
        <CircleUserRound className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>{disclosure.choiceDescription}</p>
      </div>
    </aside>
  );
}
