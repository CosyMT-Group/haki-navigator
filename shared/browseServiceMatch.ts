/**
 * Bridges the Browse taxonomy (life-situation categories, ~175 leaves) to the
 * real CKM services (~29 today). Most categories don't have a real workflow
 * behind them yet -- that's fine, they fall back to Ask Haki guidance. But
 * where a real service DOES exist, a category page used to send users into
 * open-ended chat anyway (the chat "guidance" CTA was unconditional), which
 * is exactly the dead-end this fixes: real listed services must lead
 * straight to their real workflow, not a conversation about it.
 *
 * Matching is deliberately conservative (whole-word containment, no fuzzy/
 * stemmed matching) so a category only claims a service when it's genuinely
 * confident -- a wrong link is worse than falling back to chat.
 */

const STOPWORDS = new Set([
  "a", "an", "the", "of", "for", "to", "in", "and", "or", "on", "with",
  "your", "i", "my", "need", "how", "do", "am", "is",
]);

function normalizeWords(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/licence/g, "license")
    .replace(/organisation/g, "organization")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

export type MatchableService = {
  slug: string;
  name: string;
};

/**
 * Returns real services confidently matching a Browse category's label:
 * every significant word in the category label must appear as a whole word
 * in the service name. A lone one-word label only counts if that word is
 * specific enough (6+ letters) to avoid generic false positives like "Land"
 * matching everything land-related.
 */
export function findMatchingServices<T extends MatchableService>(
  categoryLabel: string,
  services: readonly T[]
): T[] {
  const catWords = normalizeWords(categoryLabel);
  if (catWords.length === 0) return [];
  if (catWords.length === 1 && catWords[0].length < 6) return [];

  return services.filter((svc) => {
    const svcWords = new Set(normalizeWords(svc.name));
    return catWords.every((w) => svcWords.has(w));
  });
}
