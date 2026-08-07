import { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface EmptyStateCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyStateCard({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateCardProps) {
  return (
    <Card
      className={cn(
        "flex flex-col items-center justify-center py-12 px-6 text-center border-dashed",
        className
      )}
    >
      <div className="mb-4 p-3 bg-muted rounded-lg">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground mb-4 max-w-xs">
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
        >
          {action.label}
        </button>
      )}
    </Card>
  );
}

// Predefined empty states for civic panels
export const emptyStates = {
  noPolls: {
    title: "No polls yet",
    description:
      "Check back soon for new public polls and surveys from government institutions.",
  },
  noNotices: {
    title: "No notices available",
    description:
      "There are no public notices in this category at the moment.",
  },
  noResults: {
    title: "No results found",
    description:
      "Try adjusting your search or filter to find what you're looking for.",
  },
  noConsultations: {
    title: "No consultations",
    description:
      "There are no active public consultations in this category right now.",
  },
  noHearings: {
    title: "No hearings scheduled",
    description: "Check back later for upcoming public hearings.",
  },
  noPetitions: {
    title: "No petitions",
    description:
      "There are no active petitions in this category at the moment.",
  },
  noResearch: {
    title: "No research available",
    description:
      "There is no research data available in this category right now.",
  },
};
