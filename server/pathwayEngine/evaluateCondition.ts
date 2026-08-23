import type { ConditionContext } from "./types";

// Parses and evaluates a single "key=value" condition string against a
// ConditionContext. Intentionally simple -- not a general expression
// language. Supports the three fields pathway_bindings/pathway_stages
// conditions actually need today: isMinor, severity, and question answers
// (looked up by key in context.answers). Unknown keys or malformed
// conditions evaluate to false rather than throwing -- a misconfigured
// condition must never crash incident/dimension creation.
export function evaluateCondition(condition: string | null | undefined, context: ConditionContext): boolean {
  if (!condition || !condition.trim()) return true; // no condition -- always active
  const parts = condition.split("=");
  if (parts.length !== 2) return false;
  const key = parts[0].trim();
  const expected = parts[1].trim().toLowerCase();

  if (key === "isMinor") {
    return String(Boolean(context.isMinor)).toLowerCase() === expected;
  }
  if (key === "severity") {
    return (context.severity ?? "").toLowerCase() === expected;
  }
  const answer = context.answers?.[key];
  if (answer !== undefined) {
    return answer.trim().toLowerCase() === expected;
  }
  return false;
}
