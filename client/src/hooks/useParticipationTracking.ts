import { useCallback, useState } from "react";

export type ParticipationDomain = "consultations" | "polls" | "surveys" | "petitions";

type ParticipationRecord = Record<ParticipationDomain, string[]>;

const STORAGE_KEY = "haki:cipe:participated:v1";

const EMPTY_RECORD: ParticipationRecord = {
  consultations: [],
  polls: [],
  surveys: [],
  petitions: [],
};

function readRecord(): ParticipationRecord {
  if (typeof window === "undefined") return EMPTY_RECORD;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_RECORD;
    const parsed = JSON.parse(raw);
    return { ...EMPTY_RECORD, ...parsed };
  } catch {
    return EMPTY_RECORD;
  }
}

function writeRecord(record: ParticipationRecord) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // localStorage unavailable (private mode, quota) -- badge counts just
    // won't persist across reloads for this device, not worth surfacing.
  }
}

// Tracks, per browser/device, which open CIPE items (consultations, polls,
// surveys, petitions) this visitor has already participated in. This is
// deliberately a local, honest "have I personally acted on this from this
// device" signal -- not a fabricated platform-wide stat and not a claim
// about cross-device identity. Backs the "N new for you" segment badges on
// the Public Participation hub: real open item count minus real locally-
// recorded participation, nothing invented.
export function useParticipationTracking() {
  const [record, setRecord] = useState<ParticipationRecord>(() => readRecord());

  const hasParticipated = useCallback(
    (domain: ParticipationDomain, slug: string | null | undefined) => {
      if (!slug) return false;
      return record[domain].includes(slug);
    },
    [record]
  );

  const markParticipated = useCallback((domain: ParticipationDomain, slug: string | null | undefined) => {
    if (!slug) return;
    setRecord((prev) => {
      if (prev[domain].includes(slug)) return prev;
      const next = { ...prev, [domain]: [...prev[domain], slug] };
      writeRecord(next);
      return next;
    });
  }, []);

  // Of the given list of currently-open item slugs for a domain, how many
  // has this device not yet participated in.
  const countNew = useCallback(
    (domain: ParticipationDomain, openSlugs: Array<string | null | undefined>) => {
      const participated = record[domain];
      return openSlugs.filter((slug) => slug && !participated.includes(slug)).length;
    },
    [record]
  );

  return { hasParticipated, markParticipated, countNew };
}
