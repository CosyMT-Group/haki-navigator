import { cn } from "@/lib/utils";
import { CheckCircle2, Circle, Clock, AlertCircle, XCircle, Zap, HelpCircle, MessageSquare } from "lucide-react";

export type JourneyState =
  | "S0_ENTRY"
  | "S1_INTAKE"
  | "S1A_DISAMBIGUATION"
  | "S1B_NO_COVERAGE"
  | "S2_JOURNEY_PRESENTED"
  | "S2A_DECISION_POINT"
  | "S3_ACTION_IN_PROGRESS"
  | "S3A_BLOCKED"
  | "S4_ACTION_COMPLETE"
  | "S5_JOURNEY_COMPLETE"
  | "S6_EMERGENCY"
  | "S7_HUMAN_HANDOFF"
  | "S8_FEEDBACK";

interface StateConfig {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  className: string;
}

const STATE_CONFIG: Record<JourneyState, StateConfig> = {
  S0_ENTRY: { label: "Starting", icon: Circle, className: "bg-muted text-muted-foreground" },
  S1_INTAKE: { label: "Intake", icon: Circle, className: "bg-muted text-muted-foreground" },
  S1A_DISAMBIGUATION: { label: "Clarifying", icon: HelpCircle, className: "bg-amber-50 text-amber-700" },
  S1B_NO_COVERAGE: { label: "No Coverage", icon: XCircle, className: "bg-muted text-muted-foreground" },
  S2_JOURNEY_PRESENTED: { label: "Journey Ready", icon: Clock, className: "bg-brand-50 text-brand-700" },
  S2A_DECISION_POINT: { label: "Decision Needed", icon: HelpCircle, className: "bg-amber-50 text-amber-700" },
  S3_ACTION_IN_PROGRESS: { label: "In Progress", icon: Clock, className: "bg-blue-50 text-blue-700" },
  S3A_BLOCKED: { label: "Blocked", icon: AlertCircle, className: "bg-red-50 text-red-700" },
  S4_ACTION_COMPLETE: { label: "Step Done", icon: CheckCircle2, className: "bg-emerald-50 text-emerald-700" },
  S5_JOURNEY_COMPLETE: { label: "Complete", icon: CheckCircle2, className: "bg-emerald-50 text-emerald-700" },
  S6_EMERGENCY: { label: "Emergency", icon: Zap, className: "bg-red-50 text-red-700" },
  S7_HUMAN_HANDOFF: { label: "Referred", icon: MessageSquare, className: "bg-purple-50 text-purple-700" },
  S8_FEEDBACK: { label: "Feedback", icon: MessageSquare, className: "bg-muted text-muted-foreground" },
};

interface JourneyStateChipProps {
  state: JourneyState | string;
  className?: string;
}

export function JourneyStateChip({ state, className }: JourneyStateChipProps) {
  const config = STATE_CONFIG[state as JourneyState] ?? {
    label: state,
    icon: Circle,
    className: "bg-muted text-muted-foreground",
  };
  const { icon: Icon } = config;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        config.className,
        className
      )}
    >
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
}
