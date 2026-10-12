import { useCallback, useState } from "react";

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor() {
  const browser = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export type VoiceDictationStatus = "idle" | "listening" | "unsupported" | "error";

/**
 * Browser speech-to-text dictation into a search/text field -- same
 * SpeechRecognition detection pattern as useVoiceNavigation.ts, but hands
 * the raw transcript back to the caller instead of routing to a fixed
 * destination. On-device/session-only: no transcript is persisted, logged,
 * or transmitted by this hook.
 */
export function useVoiceDictation(onResult: (transcript: string) => void) {
  const [status, setStatus] = useState<VoiceDictationStatus>("idle");
  const [message, setMessage] = useState("");

  const start = useCallback(() => {
    const Recognition = getSpeechRecognitionConstructor();
    if (!Recognition) {
      setStatus("unsupported");
      setMessage("Voice search is not available in this browser. Type your search instead.");
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-KE";
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ").trim();
      if (transcript) onResult(transcript);
      setStatus("idle");
    };
    recognition.onerror = (event) => {
      setStatus("error");
      setMessage(event.error === "not-allowed" ? "Microphone access was not granted. You can type your search instead." : "Voice search could not start. You can type your search instead.");
    };
    recognition.onend = () => setStatus((current) => (current === "listening" ? "idle" : current));
    setStatus("listening");
    setMessage("Listening… speak your search.");
    recognition.start();
  }, [onResult]);

  return { start, status, message };
}
