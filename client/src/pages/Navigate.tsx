import { useState, useRef, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import AppLayout from "@/components/AppLayout";
import { ProvenanceChip } from "@/components/ProvenanceChip";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";
import { DomainBadge, type Domain } from "@/components/DomainBadge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  ArrowRight,
  Send,
  Compass,
  Clock,
  GitBranch,
  AlertTriangle,
  ChevronRight,
  RotateCcw,
  Search,
  Loader2,
  CheckCircle2,
  HelpCircle,
  BookOpen,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { nanoid } from "nanoid";

interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
  turnType?: string;
  matchedTemplates?: any[];
  isEmergency?: boolean;
  needsDisambiguation?: boolean;
  disambiguationQuestion?: string | null;
}

// QUICK_SITUATIONS is now loaded from the taxonomy API — see quickSituations below

export default function Navigate() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const initialQuery = params.get("q") ?? "";
  const initialDomain = params.get("domain") ?? "";

  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [input, setInput] = useState(initialQuery);
  const [sessionId] = useState(() => nanoid());
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const humanNavigation = useHumanNavigationContract({ role: user?.role, sessionHash: sessionId });
  useHumanNavigationDisclosureTelemetry({
    surface: "navigate",
    sessionHash: sessionId,
    enabled: humanNavigation.enabled && hasStarted,
  });

  // Taxonomy-driven quick situations (replaces hardcoded QUICK_SITUATIONS)
  const { data: taxonomyCategories = [] } = trpc.taxonomy.list.useQuery(
    { jurisdiction: "KE", parentSlug: null, includeChildren: false },
    { staleTime: 5 * 60 * 1000 }
  );
  const { data: humanIntents = [] } = trpc.humanIntent.list.useQuery(
    { jurisdiction: "KE", limit: 6 },
    { staleTime: 5 * 60 * 1000 }
  );
  const quickSituations: string[] = taxonomyCategories.length > 0
    ? taxonomyCategories
        .filter((c: any) => c.exampleQuery)
        .slice(0, 8)
        .map((c: any) => c.exampleQuery as string)
    : [
        "My child was just born",
        "I was fired from my job",
        "I want to start a business",
        "My landlord wants to evict me",
        "I need a Kenyan passport",
        "I was arrested",
        "I need to register a death",
        "I want to apply for HELB",
      ];
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const matchMutation = trpc.situation.matchSituation.useMutation();
  const startJourneyMutation = trpc.journey.startJourney.useMutation();

  useEffect(() => {
    if (initialQuery && !hasStarted) {
      handleSend(initialQuery);
    } else if (initialDomain && !hasStarted) {
      handleSend(`I need help with ${initialDomain} matters in Kenya`);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation]);

  const handleSend = async (text?: string) => {
    const message = (text ?? input).trim();
    if (!message || isLoading) return;

    setHasStarted(true);
    setInput("");
    setIsLoading(true);

    const userTurn: ConversationTurn = { role: "user", content: message };
    setConversation((prev) => [...prev, userTurn]);

    try {
      const history = conversation.map((c) => ({ role: c.role, content: c.content }));
      const result = await matchMutation.mutateAsync({
        situationText: message,
        sessionId,
        conversationHistory: history,
        userId: user?.id,
      });

      const assistantTurn: ConversationTurn = {
        role: "assistant",
        content: result.message,
        turnType: result.turnType,
        matchedTemplates: result.matchedTemplates,
        isEmergency: result.isEmergency,
        needsDisambiguation: result.needsDisambiguation,
        disambiguationQuestion: result.disambiguationQuestion,
      };
      setConversation((prev) => [...prev, assistantTurn]);
    } catch (e) {
      setConversation((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I'm having trouble connecting right now. Please try again in a moment.",
          turnType: "error",
        },
      ]);
    } finally {
      setIsLoading(false);
      setTimeout(() => textareaRef.current?.focus(), 100);
    }
  };

  const handleStartJourney = async (templateId: number) => {
    if (!isAuthenticated) {
      toast.info("Sign in to save your journey progress and resume it later.");
      navigate(`/journey/${templateId}`);
      return;
    }
    try {
      const result = await startJourneyMutation.mutateAsync({
        templateId,
        situationText: conversation.find((c) => c.role === "user")?.content,
      });
      toast.success(`Journey started! Your resume code is: ${result.resumeCode}`);
      navigate(`/journey/${result.id}`);
    } catch (e) {
      navigate(`/journey/${templateId}`);
    }
  };

  const handleReset = () => {
    setConversation([]);
    setHasStarted(false);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-semibold text-foreground">
              Navigate Your Situation
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Describe what's happening — we'll find the right path forward.
            </p>
          </div>
          {hasStarted && (
            <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1.5 text-muted-foreground">
              <RotateCcw className="h-3.5 w-3.5" />
              Start over
            </Button>
          )}
        </div>

        {/* Empty state — quick situations */}
        {!hasStarted && (
          <div className="space-y-6 animate-fade-in">
            {humanIntents.length > 0 && (
              <section aria-labelledby="intent-directory-heading" className="rounded-2xl border border-primary/15 bg-primary/[0.03] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-primary"><Sparkles className="h-4 w-4" /><h2 id="intent-directory-heading" className="text-sm font-semibold">Start with your goal</h2></div>
                    <p className="mt-1 text-xs text-muted-foreground">Choose a human intent to see verified pathways and explicit coverage gaps.</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => navigate("/intents")}>View all</Button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {humanIntents.map((intent: any) => <Button key={intent.slug} variant="outline" size="sm" className="h-auto whitespace-normal text-left" onClick={() => navigate(`/intents/${intent.slug}`)}>{intent.label}</Button>)}
                </div>
              </section>
            )}
            <div className="grid grid-cols-2 gap-2">
              {quickSituations.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSend(s)}
                  className="flex items-center gap-2.5 p-3.5 rounded-xl bg-card border border-border text-left hover:border-primary/30 hover:shadow-sm transition-smooth text-sm text-foreground group"
                >
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-smooth shrink-0" />
                  {s}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <Separator className="flex-1" />
              <span>or describe your situation below</span>
              <Separator className="flex-1" />
            </div>
          </div>
        )}

        {/* Conversation */}
        {hasStarted && (
          <div className="space-y-4 mb-6">
            {conversation.map((turn, i) => (
              <div
                key={i}
                className={cn(
                  "animate-fade-in",
                  turn.role === "user" ? "flex justify-end" : "flex justify-start"
                )}
                style={{ animationDelay: `${i * 30}ms` }}
              >
                {turn.role === "user" ? (
                  <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-primary text-primary-foreground px-4 py-3 text-sm leading-relaxed">
                    {turn.content}
                  </div>
                ) : (
                  <div className="max-w-[90%] space-y-3">
                    {/* Emergency banner */}
                    {turn.isEmergency && (
                      <div className="flex items-center gap-2 rounded-xl bg-destructive/8 border border-destructive/20 px-4 py-2.5 text-sm text-destructive font-medium">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        This sounds urgent. Please call 999 or 112 if you are in immediate danger.
                      </div>
                    )}

                    {/* AI message bubble */}
                    <div className="rounded-2xl rounded-tl-sm bg-card border border-border px-4 py-3 text-sm leading-relaxed text-foreground shadow-sm">
                      {turn.content}
                    </div>

                    {/* Disambiguation question */}
                    {turn.needsDisambiguation && turn.disambiguationQuestion && (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
                        <div className="flex items-center gap-1.5 font-medium mb-1">
                          <HelpCircle className="h-3.5 w-3.5" />
                          One quick question:
                        </div>
                        {turn.disambiguationQuestion}
                      </div>
                    )}

                    {/* Matched journey templates */}
                    {turn.matchedTemplates && turn.matchedTemplates.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground px-1">
                          {turn.matchedTemplates.length === 1
                            ? "Matched journey:"
                            : `${turn.matchedTemplates.length} relevant journeys:`}
                        </p>
                        {turn.matchedTemplates.map((template: any) => (
                          <JourneyTemplateCard
                            key={template.id}
                            template={template}
                            onStart={() => handleStartJourney(template.id)}
                            onView={() => navigate(`/journey/template/${template.id}`)}
                          />
                        ))}
                      </div>
                    )}

                    {/* No coverage state */}
                    {turn.turnType === "honest_gap" && (
                      <div className="rounded-xl bg-muted/60 border px-4 py-3 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground mb-1">What you can do:</p>
                        <ul className="space-y-1 list-disc list-inside">
                          <li>Try rephrasing your situation with more detail</li>
                          <li>Browse our domain categories for related journeys</li>
                          <li>Contact the National Legal Aid Service: 0800 720 434 (free)</li>
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {/* Loading indicator */}
            {isLoading && (
              <div className="flex justify-start animate-fade-in">
                <div className="rounded-2xl rounded-tl-sm bg-card border border-border px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span className="text-sm">Analysing your situation…</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Input area */}
        <div className="sticky bottom-6">
          <div className="rounded-2xl bg-card border border-border shadow-lg p-1.5">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                hasStarted
                  ? "Reply or ask a follow-up question…"
                  : "Describe your situation in plain language…"
              }
              className="border-0 bg-transparent shadow-none focus-visible:ring-0 resize-none text-sm min-h-[52px] max-h-32 px-3 py-3"
              rows={2}
              disabled={isLoading}
            />
            <div className="flex items-center justify-between px-2 pb-1">
              <p className="text-xs text-muted-foreground">
                Press Enter to send · Shift+Enter for new line
              </p>
              <Button
                onClick={() => handleSend()}
                disabled={!input.trim() || isLoading}
                size="sm"
                className="gap-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Send
              </Button>
            </div>
          </div>
          {humanNavigation.enabled && (
            <GuidanceDisclosure assisted verification="needs_confirmation" availability="online" />
          )}
        </div>
      </div>
    </AppLayout>
  );
}

function JourneyTemplateCard({
  template,
  onStart,
  onView,
}: {
  template: any;
  onStart: () => void;
  onView: () => void;
}) {
  return (
    <Card className="border-border hover:border-primary/30 hover:shadow-md transition-smooth">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <DomainBadge domain={template.domain as Domain} size="sm" />
              {template.complexity && (
                <Badge variant="outline" className="text-xs capitalize">
                  {template.complexity}
                </Badge>
              )}
            </div>
            <h3 className="font-semibold text-sm text-foreground leading-tight">{template.title}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {template.description}
            </p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              {template.estimatedDays && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  ~{template.estimatedDays} days
                </span>
              )}
              <ProvenanceChip
                tier="verified"
                sourceName="Haki Navigator"
                lastVerifiedAt={template.lastVerifiedAt}
                compact
              />
            </div>
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <Button
            size="sm"
            className="flex-1 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg text-xs"
            onClick={onStart}
          >
            <GitBranch className="h-3 w-3" />
            Start journey
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 rounded-lg text-xs"
            onClick={onView}
          >
            <BookOpen className="h-3 w-3" />
            Preview
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
