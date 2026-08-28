/**
 * HAKI Navigator — Business Formation Reference Journey
 * A plain, deterministic decision function mapping a citizen's answers about their situation
 * to candidate business entity types. Deliberately NOT built on the UDRE rule engine — UDRE is
 * schema-complete but has zero seeded rules anywhere in this codebase today; using it here would
 * make this feature its first real runtime consumer, an unnecessary risk for a first version.
 * This function is pure and unit-testable; a future UDRE migration could reuse the same
 * `answers -> recommendation` contract without changing the caller.
 */

import type { BusinessEntityTypeKey } from "./businessEntityTypes";

export interface DecisionQuestion {
  id: string;
  question: string;
  options: { label: string; value: string }[];
}

export const BUSINESS_FORMATION_QUESTIONS: DecisionQuestion[] = [
  {
    id: "owners",
    question: "How many people will own this business?",
    options: [
      { label: "Just me", value: "solo" },
      { label: "Me and one or more co-owners", value: "multiple" },
      { label: "Not sure yet", value: "unsure" },
    ],
  },
  {
    id: "liability",
    question: "If the business ran into debt it couldn't pay, would you want your personal assets (like your home or savings) protected?",
    options: [
      { label: "Yes, I want that protection", value: "protect" },
      { label: "It doesn't matter to me", value: "no_preference" },
      { label: "Not sure", value: "unsure" },
    ],
  },
  {
    id: "purpose",
    question: "Is this business for profit, or for a charitable/non-profit/membership purpose?",
    options: [
      { label: "For profit", value: "for_profit" },
      { label: "Charitable, non-profit, or membership purpose", value: "nonprofit" },
    ],
  },
  {
    id: "investors",
    question: "Do you expect to bring in outside investors or sell shares in the future?",
    options: [
      { label: "Yes", value: "yes" },
      { label: "No", value: "no" },
      { label: "Not sure yet", value: "unsure" },
    ],
  },
  {
    id: "foreignEntity",
    question: "Are you establishing this as a branch of a company that already exists outside Kenya?",
    options: [
      { label: "Yes, it's a foreign company's branch", value: "yes" },
      { label: "No, this is a new Kenyan business", value: "no" },
    ],
  },
];

export function recommendEntityTypes(answers: Record<string, string>): BusinessEntityTypeKey[] {
  // A foreign company establishing a branch is a distinct, decisive path.
  if (answers.foreignEntity === "yes") {
    return ["foreign-company-branch"];
  }

  // Non-profit/charitable purpose points to a Company Limited by Guarantee or a Trust,
  // regardless of owner count or liability preference.
  if (answers.purpose === "nonprofit") {
    return ["company-limited-by-guarantee", "trust"];
  }

  const isSolo = answers.owners === "solo";
  const isMultiple = answers.owners === "multiple";
  const wantsLiabilityProtection = answers.liability === "protect";
  const expectsInvestors = answers.investors === "yes";

  // Wanting to raise outside investment strongly favors a limited company structure.
  if (expectsInvestors) {
    return isSolo || isMultiple
      ? ["private-limited-company", "public-limited-company"]
      : ["private-limited-company"];
  }

  if (wantsLiabilityProtection) {
    if (isSolo) return ["private-limited-company"];
    if (isMultiple) return ["private-limited-company", "llp"];
    // Owner count unclear but liability protection wanted — company is the safer default to explore.
    return ["private-limited-company"];
  }

  // No stated need for liability protection or investment.
  if (isSolo) return ["sole-trader", "private-limited-company"];
  if (isMultiple) return ["business-name-partnership", "llp", "private-limited-company"];

  // Owner count and liability preference both unclear — surface the two entity types
  // with real, working journeys first, since those are the ones HAKI can fully guide today.
  return ["sole-trader", "private-limited-company"];
}
