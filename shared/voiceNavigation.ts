export type VoiceNavigationStatus = "idle" | "listening" | "unsupported" | "unrecognized" | "error";

export function hasVoiceNavigationFallback(status: VoiceNavigationStatus) {
  return status === "unsupported" || status === "unrecognized" || status === "error";
}

export type VoiceNavigationTarget = {
  href: string;
  label: string;
};

const COMMANDS: Array<{ terms: string[]; target: VoiceNavigationTarget }> = [
  { terms: ["emergency", "help now", "urgent"], target: { href: "/emergency", label: "Emergency" } },
  { terms: ["my journey", "my journeys", "journeys"], target: { href: "/my-journeys", label: "My journeys" } },
  { terms: ["resume", "continue later"], target: { href: "/resume", label: "Resume journey" } },
  { terms: ["offline", "offline packs"], target: { href: "/offline", label: "Offline packs" } },
  { terms: ["accessibility", "accessibility hub"], target: { href: "/accessibility", label: "Accessibility" } },
  { terms: ["knowledge", "knowledge base"], target: { href: "/knowledge", label: "Knowledge" } },
  { terms: ["opportunities", "grants", "jobs"], target: { href: "/opportunities", label: "Opportunities" } },
  { terms: ["navigate", "start journey", "find help"], target: { href: "/navigate", label: "Navigate" } },
  { terms: ["search", "find"], target: { href: "/search", label: "Search" } },
  { terms: ["home", "main page"], target: { href: "/", label: "Home" } },
];

/** Resolves a short spoken command locally. Transcripts are never stored or sent to the server. */
export function resolveVoiceNavigationCommand(transcript: string): VoiceNavigationTarget | null {
  const normalized = transcript.trim().toLowerCase();
  return COMMANDS.find(command => command.terms.some(term => normalized.includes(term)))?.target ?? null;
}
