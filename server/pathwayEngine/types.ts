// Pathway / Protocol / Checklist / Question layer -- shared types.
// See EMERGENCY_ARCHITECTURE_DESIGN_GATE.md and migration 0055's own
// header comment for the full reasoning behind this module's shape.

export type PathwayInstanceStatus = "active" | "blocked" | "completed" | "skipped" | "failed" | "closed";
export type StageInstanceStatus = "pending" | "active" | "blocked" | "completed" | "skipped" | "failed" | "waiting_external";
export type PathwayBindingActivationType = "required" | "optional" | "conditional";

// The context evaluateCondition() checks a branchCondition/activationCondition
// against. Deliberately small and explicit -- not a general expression
// language, matching the eligibility matrix's own config-driven-not-a-
// rule-DSL precedent (server/institutionalReporting/eligibility.ts).
export interface ConditionContext {
  isMinor?: boolean;
  severity?: string | null;
  answers?: Record<string, string>;
}

export interface ProtocolStep {
  order: number;
  instruction: string;
  warning: boolean;
}
