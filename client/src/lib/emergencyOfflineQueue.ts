// Emergency Architecture, phase 6: offline-first submission queue for
// emergency reports (Section 19). Before this, "Report to HAKI" was a
// single synchronous network call with no local-first write path -- a
// report typed on poor connectivity could simply vanish with no record
// it was ever attempted.
//
// Deliberately localStorage, not IndexedDB: a handful of small JSON
// report payloads per device, synchronous reads/writes, no schema
// migration story to build -- the same store this file already uses for
// "haki_emergency_report_refs". IndexedDB would be the right call for a
// larger or more complex offline dataset; this isn't one.
//
// The core honesty rule this whole module exists to enforce (Section 19's
// own words): "Do NOT show 'sent' merely because an event was stored
// locally." A report's state here is always one of QueuedReportState,
// never collapsed into a single "done" the moment it's written to disk.
export type QueuedReportState = "queued" | "submitting" | "submitted" | "failed";

export interface QueuedReportPayload {
  scenarioId: number;
  description?: string;
  locationDescription?: string;
  latitude?: number;
  longitude?: number;
  county?: string;
  subCounty?: string;
  ward?: string;
  estate?: string;
  landmark?: string;
  road?: string;
  building?: string;
  floorRoom?: string;
  accessNotes?: string;
  locationConfidence?: "exact" | "approximate" | "described";
  locationSource?: "gps" | "manual" | "responder_confirmed";
}

export interface QueuedReport {
  localId: string;
  idempotencyKey: string;
  payload: QueuedReportPayload;
  state: QueuedReportState;
  attemptCount: number;
  createdAt: string;
  lastAttemptAt?: string;
  incidentId?: number;
  errorMessage?: string;
}

const STORAGE_KEY = "haki_emergency_offline_queue_v1";
const MAX_AUTO_RETRIES = 8;

function safeParse(raw: string | null): QueuedReport[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadQueue(): QueuedReport[] {
  if (typeof window === "undefined") return [];
  try {
    return safeParse(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    // localStorage unavailable (private browsing, quota, etc.) -- the
    // queue simply doesn't persist across reloads; the in-memory
    // submission for this session still works normally.
    return [];
  }
}

function saveQueue(queue: QueuedReport[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // Same fallback as loadQueue -- nothing more to do locally.
  }
}

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// Saves the report locally FIRST, before any network attempt -- this is
// what "offline-first" means here. Returns the queued entry so the caller
// can immediately show "Saved locally" and then attempt submission.
export function enqueueReport(payload: QueuedReportPayload): QueuedReport {
  const entry: QueuedReport = {
    localId: makeId(),
    idempotencyKey: makeId(),
    payload,
    state: "queued",
    attemptCount: 0,
    createdAt: new Date().toISOString(),
  };
  const queue = loadQueue();
  queue.push(entry);
  saveQueue(queue);
  return entry;
}

export function markSubmitting(localId: string) {
  const queue = loadQueue();
  const entry = queue.find((q) => q.localId === localId);
  if (!entry) return;
  entry.state = "submitting";
  entry.attemptCount += 1;
  entry.lastAttemptAt = new Date().toISOString();
  saveQueue(queue);
}

export function markSubmitted(localId: string, incidentId: number) {
  const queue = loadQueue();
  const entry = queue.find((q) => q.localId === localId);
  if (!entry) return;
  entry.state = "submitted";
  entry.incidentId = incidentId;
  saveQueue(queue);
}

export function markFailed(localId: string, errorMessage: string) {
  const queue = loadQueue();
  const entry = queue.find((q) => q.localId === localId);
  if (!entry) return;
  // Still retryable automatically unless it's exhausted its attempts --
  // "failed" here means "this attempt failed," not "give up."
  entry.state = "failed";
  entry.errorMessage = errorMessage;
  saveQueue(queue);
}

export function removeFromQueue(localId: string) {
  saveQueue(loadQueue().filter((q) => q.localId !== localId));
}

// Reports worth an automatic retry right now: queued (never attempted) or
// failed with attempts remaining. "submitting" is excluded deliberately --
// a concurrent retry pass must never double-submit an in-flight one.
export function getRetryableReports(): QueuedReport[] {
  return loadQueue().filter((q) => (q.state === "queued" || q.state === "failed") && q.attemptCount < MAX_AUTO_RETRIES);
}
