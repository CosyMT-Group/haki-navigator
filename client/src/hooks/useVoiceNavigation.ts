import { resolveVoiceNavigationCommand, type VoiceNavigationStatus } from "@shared/voiceNavigation";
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

/**
 * Progressive browser voice routing. It intentionally keeps speech on-device/session-only:
 * no transcript is persisted, logged, or transmitted by this hook.
 */
export function useVoiceNavigation(navigate: (href: string) => void) {
  const [status, setStatus] = useState<VoiceNavigationStatus>("idle");
  const [message, setMessage] = useState("");

  const start = useCallback(() => {
    const Recognition = getSpeechRecognitionConstructor();
    if (!Recognition) {
      setStatus("unsupported");
      setMessage("Voice navigation is not available in this browser. Use search or the menu instead.");
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-KE";
    recognition.onresult = event => {
      const transcript = Array.from(event.results).map(result => result[0]?.transcript ?? "").join(" ");
      const target = resolveVoiceNavigationCommand(transcript);
      if (!target) {
        setStatus("unrecognized");
        setMessage("I did not recognize a navigation destination. Try “navigate”, “search”, “emergency”, or “my journeys”.");
        return;
      }
      setStatus("idle");
      setMessage(`Opening ${target.label}.`);
      navigate(target.href);
    };
    recognition.onerror = event => {
      setStatus("error");
      setMessage(event.error === "not-allowed" ? "Microphone access was not granted. You can use search or the menu instead." : "Voice navigation could not start. You can use search or the menu instead.");
    };
    recognition.onend = () => setStatus(current => current === "listening" ? "idle" : current);
    setStatus("listening");
    setMessage("Listening for a navigation command. Your speech is not saved.");
    recognition.start();
  }, [navigate]);

  return { start, status, message };
}
