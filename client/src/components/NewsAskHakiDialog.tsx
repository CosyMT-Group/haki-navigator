import React, { useEffect, useState } from "react";
import { History, Sparkles, Trash2 } from "lucide-react";
import { AIChatBox, type Message } from "@/components/AIChatBox";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export const NEWS_ASK_HAKI_HISTORY_STORAGE_KEY = "haki_platform_news_ask_haki_history";
export const NEWS_ASK_HAKI_HISTORY_LIMIT = 30;

export const NEWS_ASK_HAKI_PROMPTS = [
  "How do I verify an official public notice?",
  "What should I do if a notice affects my business?",
  "Help me find the right HAKI journey for this notice.",
];

type HakiSuggestion = { label: string; category: string; description: string };

export function formatNewsAskHakiReply(suggestions: HakiSuggestion[] | undefined) {
  return suggestions?.[0]
    ? `A related HAKI journey is **${suggestions[0].label}** (${suggestions[0].category}). ${suggestions[0].description}`
    : "I could not identify a matching HAKI journey yet. Check the notice issuer, publication date, and any response deadline, then use HAKI search with the agency or service name.";
}

export function readNewsAskHakiHistory(serialized: string | null): Message[] {
  if (!serialized) return [];
  try {
    const parsed = JSON.parse(serialized);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Message => (
        item && (item.role === "user" || item.role === "assistant") && typeof item.content === "string"
      ))
      .slice(-NEWS_ASK_HAKI_HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function NewsAskHakiDialog() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => {
    if (typeof window === "undefined") return [];
    return readNewsAskHakiHistory(window.localStorage.getItem(NEWS_ASK_HAKI_HISTORY_STORAGE_KEY));
  });
  const [isLoading, setIsLoading] = useState(false);
  const utils = trpc.useUtils();
  const previousQuestionCount = Math.ceil(messages.length / 2);

  useEffect(() => {
    window.localStorage.setItem(
      NEWS_ASK_HAKI_HISTORY_STORAGE_KEY,
      JSON.stringify(messages.slice(-NEWS_ASK_HAKI_HISTORY_LIMIT)),
    );
  }, [messages]);

  const clearHistory = () => {
    setMessages([]);
    window.localStorage.removeItem(NEWS_ASK_HAKI_HISTORY_STORAGE_KEY);
    toast.success("Ask HAKI conversation history cleared.");
  };

  const askHaki = async (question: string) => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isLoading) return;

    setMessages((current) => [...current, { role: "user" as const, content: trimmedQuestion }].slice(-NEWS_ASK_HAKI_HISTORY_LIMIT));
    setIsLoading(true);

    try {
      const suggestions = await utils.humanIntent.suggestIntents.fetch({ query: trimmedQuestion });
      const response = formatNewsAskHakiReply(suggestions);
      setMessages((current) => [...current, { role: "assistant" as const, content: response }].slice(-NEWS_ASK_HAKI_HISTORY_LIMIT));
    } catch {
      setMessages((current) => [...current, { role: "assistant" as const, content: "I could not search HAKI guidance right now. You can still verify the notice directly with the named institution or search HAKI by its agency or topic." }].slice(-NEWS_ASK_HAKI_HISTORY_LIMIT));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm" className="shrink-0 gap-2 border-primary/30 text-primary hover:bg-primary/5" onClick={() => setOpen(true)}>
        <Sparkles className="h-3.5 w-3.5" /> Ask HAKI
      </Button>
      <DialogContent className="max-w-2xl p-0 sm:max-w-2xl" showCloseButton>
        <DialogHeader className="px-6 pt-6 pr-12">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <DialogTitle className="flex items-center gap-2 font-display"><Sparkles className="h-5 w-5 text-primary" /> Ask HAKI about public notices</DialogTitle>
              <DialogDescription>Find related HAKI journeys and next steps. Confirm official notices with the named institution and its published source.</DialogDescription>
            </div>
            {messages.length > 0 && (
              <Button variant="ghost" size="sm" className="shrink-0 gap-1.5 text-muted-foreground hover:text-destructive" onClick={clearHistory}>
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </Button>
            )}
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><History className="h-3.5 w-3.5" /> {messages.length > 0 ? `${previousQuestionCount} previous question${previousQuestionCount === 1 ? "" : "s"} stored on this device.` : "Questions and answers will be stored on this device for review."}</p>
        </DialogHeader>
        <AIChatBox
          className="mx-6 mb-6"
          height="min(58vh, 440px)"
          messages={messages}
          onSendMessage={askHaki}
          isLoading={isLoading}
          placeholder="Ask about a notice, deadline, agency, or next step..."
          emptyStateMessage="Ask HAKI how to interpret or act on a public notice."
          suggestedPrompts={NEWS_ASK_HAKI_PROMPTS}
        />
      </DialogContent>
    </Dialog>
  );
}
