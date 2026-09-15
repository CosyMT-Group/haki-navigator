/**
 * ServiceAskHakiDialog — Ask Haki as a SUPPORT layer within a government
 * service journey, not the default destination. Opens in place (a dialog
 * over the current service page), pre-seeded with the real service's own
 * context so a question like "what if I don't have my ID?" gets a
 * grounded answer without navigating away from the steps/fees/office
 * panel the citizen was just reading. Reuses the same real conversational
 * engine (situation.matchSituation) Navigate.tsx itself uses -- not a
 * separate, weaker canned-response widget.
 */
import { useState } from "react";
import { nanoid } from "nanoid";
import { Sparkles } from "lucide-react";
import { AIChatBox, type Message } from "@/components/AIChatBox";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";

export function ServiceAskHakiDialog({ serviceName, organisationName }: { serviceName: string; organisationName?: string | null }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => nanoid());
  const matchMutation = trpc.situation.matchSituation.useMutation();

  const context = organisationName ? `${serviceName} (${organisationName})` : serviceName;

  async function askHaki(question: string) {
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;
    const nextMessages: Message[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setIsLoading(true);
    try {
      const result = await matchMutation.mutateAsync({
        situationText: `Regarding the government service "${context}": ${trimmed}`,
        sessionId,
        conversationHistory: nextMessages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
      });
      const reply = (result as any)?.message ?? "I couldn't find a verified answer to that. Try the official contact number or office listed on this page.";
      setMessages((cur) => [...cur, { role: "assistant", content: reply }]);
    } catch {
      setMessages((cur) => [...cur, { role: "assistant", content: "I couldn't reach HAKI guidance right now. The contact and office details on this page are still your fastest verified path." }]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm" className="gap-1.5 border-primary/30 text-primary hover:bg-primary/5" onClick={() => setOpen(true)}>
        <Sparkles className="h-3.5 w-3.5" /> Ask HAKI about this service
      </Button>
      <DialogContent className="max-w-2xl p-0 sm:max-w-2xl" showCloseButton>
        <DialogHeader className="px-6 pt-6 pr-12">
          <DialogTitle className="flex items-center gap-2 font-display">
            <Sparkles className="h-5 w-5 text-primary" /> Ask about {serviceName}
          </DialogTitle>
          <DialogDescription>
            Support for this specific service — eligibility, documents, what happens if something goes wrong. Confirm anything critical with the office or contact listed on this page.
          </DialogDescription>
        </DialogHeader>
        <AIChatBox
          className="mx-6 mb-6"
          height="min(58vh, 440px)"
          messages={messages}
          onSendMessage={askHaki}
          isLoading={isLoading}
          placeholder={`Ask about ${serviceName}...`}
          emptyStateMessage={`Ask HAKI a question about ${serviceName}.`}
          suggestedPrompts={[
            "What happens if my application is rejected?",
            "What if I'm missing one of the required documents?",
            "Can someone else submit this on my behalf?",
          ]}
        />
      </DialogContent>
    </Dialog>
  );
}
