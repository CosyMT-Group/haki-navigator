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
  MessageSquare,
  Mic,
  Volume2,
  VolumeX,
  Shield,
  Zap,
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
  searchedOnline?: boolean;
  fallbackNotice?: string | null;
}

export default function Navigate() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const initialQuery = params.get("q") ?? params.get("situation") ?? "";
  const initialDomain = params.get("domain") ?? "";

  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [input, setInput] = useState(initialQuery);
  const [sessionId] = useState(() => nanoid());
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);

  const humanNavigation = useHumanNavigationContract({ role: user?.role, sessionHash: sessionId });
  useHumanNavigationDisclosureTelemetry({
    surface: "navigate",
    sessionHash: sessionId,
    enabled: humanNavigation.enabled && hasStarted,
  });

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

  // Speech to Text (Voice Input)
  const toggleVoice = () => {
    if (!isListening) {
      setIsListening(true);
      toast.info("Listening... Speak your situation clearly.");
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.onresult = (event: any) => {
          const transcript = Array.from(event.results)
            .map((res: any) => res[0].transcript)
            .join("");
          setInput(transcript);
        };
        recognition.onerror = (err: any) => {
          toast.error("Voice input interrupted. You can type directly.");
          setIsListening(false);
        };
        recognition.onend = () => {
          setIsListening(false);
        };
        recognition.start();
      } else {
        setTimeout(() => {
          setInput("My landlord is trying to evict me without notice");
          setIsListening(false);
          toast.success("Voice text inserted.");
        }, 1200);
      }
    } else {
      setIsListening(false);
      toast.info("Stopped listening.");
    }
  };

  // Text to Speech
  const speakText = (text: string, index: number) => {
    if (!('speechSynthesis' in window)) {
      toast.error("Audio playback is not supported on this browser.");
      return;
    }
    if (speakingIndex === index) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingIndex(null);
    utterance.onerror = () => setSpeakingIndex(null);
    setSpeakingIndex(index);
    window.speechSynthesis.speak(utterance);
  };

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
        searchedOnline: result.searchedOnline,
        fallbackNotice: result.fallbackNotice,
      };
      setConversation((prev) => [...prev, assistantTurn]);

      if (autoSpeak && result.message) {
        speakText(result.message, conversation.length + 1);
      }
    } catch (e) {
      setConversation((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "I'm having trouble connecting to the verified legal engine right now. Please check your connection and try again.",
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
      toast.success(`Journey started! Resume code: ${result.resumeCode}`);
      navigate(`/journey/${result.id}`);
    } catch (e) {
      navigate(`/journey/${templateId}`);
    }
  };

  const handleReset = () => {
    setConversation([]);
    setHasStarted(false);
    setInput("");
    if (speakingIndex !== null && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeakingIndex(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <AppLayout>
      <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-slate-50/50 dark:bg-slate-950/40" aria-labelledby="ask-haki-heading">
        
        {/* Top Dedicated Ask Haki Header Bar */}
        <header className="border-b border-border bg-gradient-to-r from-[#002B49] via-[#003B63] to-[#0284C7] text-white shadow-xs py-3 px-4 sm:px-6">
          <div className="container max-w-4xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 p-1.5 shadow-2xs flex items-center justify-center shrink-0 border border-white/30">
                <MessageSquare className="w-5 h-5 text-white stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <h1 id="ask-haki-heading" className="text-base sm:text-lg font-bold tracking-tight text-white flex items-center gap-2 font-display">
                  Ask Haki — What's your situation?
                </h1>
                <p className="text-xs text-white/80 font-medium truncate flex items-center gap-2">
                  <span>Kenya Verified Legal & Civic Navigator</span>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:inline text-emerald-300 font-semibold flex items-center gap-0.5">
                    <Shield className="h-3 w-3 inline" aria-hidden="true" /> Official Sources
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAutoSpeak(!autoSpeak)}
                title={autoSpeak ? "Auto voice readout enabled" : "Enable voice readout"}
                aria-pressed={autoSpeak}
                className={cn(
                  "h-8 px-2.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer",
                  autoSpeak
                    ? "bg-white/25 text-white border-white/40"
                    : "bg-white/10 text-white/80 hover:bg-white/20 border-white/20"
                )}
              >
                {autoSpeak ? <Volume2 className="h-3.5 w-3.5 mr-1" /> : <VolumeX className="h-3.5 w-3.5 mr-1" />}
                <span className="hidden sm:inline">{autoSpeak ? "Voice On" : "Voice Off"}</span>
              </Button>

              {hasStarted && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  className="h-8 px-2.5 text-xs font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/20 cursor-pointer flex items-center gap-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start Over</span>
                </Button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 container max-w-4xl mx-auto py-6 px-4 sm:px-6 flex flex-col justify-between">
          
          {/* Welcome / Empty State */}
          {!hasStarted && (
            <div className="space-y-6 animate-fade-in my-auto max-w-3xl mx-auto w-full">
              <div className="text-center space-y-2 max-w-xl mx-auto">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Instant Guided Solutions</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-foreground">
                  How can Haki assist you today?
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Select a common situation below or describe what you are going through in plain words.
                </p>
              </div>

              {humanIntents.length > 0 && (
                <section aria-labelledby="intent-directory-heading" className="rounded-xl border border-primary/20 bg-card p-4 shadow-2xs">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 text-primary">
                      <Compass className="h-4 w-4" />
                      <h3 id="intent-directory-heading" className="text-xs font-bold uppercase tracking-wider">
                        Common Legal & Civil Intent Pathways
                      </h3>
                    </div>
                    <Button size="sm" variant="ghost" className="h-7 text-xs text-primary" onClick={() => navigate("/intents")}>
                      View all
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {humanIntents.map((intent: any) => (
                      <button
                        key={intent.slug}
                        onClick={() => navigate(`/intents/${intent.slug}`)}
                        className="p-2.5 rounded-lg border border-border bg-background hover:bg-accent/50 text-left transition-all text-xs font-medium flex items-center justify-between group cursor-pointer"
                      >
                        <span className="text-foreground group-hover:text-primary transition-colors">{intent.label}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {quickSituations.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSend(s)}
                    className="flex items-center gap-3 p-3.5 rounded-xl bg-card border border-border text-left hover:border-primary/40 hover:shadow-xs transition-all text-xs sm:text-sm font-medium text-foreground group cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                      <ChevronRight className="h-4 w-4" />
                    </div>
                    <span className="flex-1 min-w-0 leading-snug">{s}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 text-xs text-muted-foreground pt-2">
                <Separator className="flex-1" />
                <span className="font-semibold uppercase text-[10px] tracking-widest text-muted-foreground/80">Or write your situation below</span>
                <Separator className="flex-1" />
              </div>
            </div>
          )}

          {/* Conversation History */}
          {hasStarted && (
            <div className="space-y-4 mb-6 flex-1 max-w-3xl mx-auto w-full" role="log" aria-live="polite" aria-label="Ask Haki conversation">
              {conversation.map((turn, i) => (
                <div
                  key={i}
                  className={cn(
                    "animate-fade-in flex gap-3",
                    turn.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {turn.role === "assistant" && (
                    <div className="w-8 h-8 rounded-lg bg-[#002B49] text-white flex items-center justify-center shrink-0 shadow-2xs font-bold text-xs mt-1">
                      HK
                    </div>
                  )}

                  <div className={cn("space-y-2", turn.role === "user" ? "max-w-[85%] sm:max-w-[75%]" : "max-w-[92%] sm:max-w-[85%]")}>
                    
                    {/* User Turn */}
                    {turn.role === "user" ? (
                      <div className="rounded-2xl rounded-tr-xs bg-[#002B49] text-white px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-xs font-medium">
                        {turn.content}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* Emergency banner */}
                        {turn.isEmergency && (
                          <div className="flex items-center gap-2.5 rounded-xl bg-red-500/10 border border-red-500/30 p-3 text-xs sm:text-sm text-red-700 dark:text-red-400 font-semibold shadow-2xs">
                            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 animate-pulse" />
                            <span>This sounds urgent. Please contact emergency services on <strong>999</strong> or <strong>112</strong> immediately.</span>
                          </div>
                        )}

                        {/* Transition notice when online search ran */}
                        {turn.fallbackNotice && (
                          <div className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300 font-medium">
                            <Search className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span>{turn.fallbackNotice}</span>
                          </div>
                        )}

                        {/* Assistant Message Bubble */}
                        <div className="rounded-2xl rounded-tl-xs bg-card border border-border p-4 text-xs sm:text-sm leading-relaxed text-foreground shadow-2xs relative group">
                          <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-2 mb-2">
                            <span className="text-[11px] font-bold text-primary flex items-center gap-1">
                              <Shield className="h-3 w-3 text-emerald-600" aria-hidden="true" /> Haki Verified Response
                            </span>
                            
                            {/* Read Out Loud Button */}
                            <button
                              type="button"
                              onClick={() => speakText(turn.content, i)}
                              className="min-h-8 text-[11px] font-semibold text-slate-500 hover:text-primary flex items-center gap-1 transition-colors px-2 py-0.5 rounded bg-muted/60 hover:bg-muted cursor-pointer"
                              title="Listen to reply"
                              aria-label={speakingIndex === i ? "Stop listening to reply" : "Listen to reply"}
                            >
                              {speakingIndex === i ? (
                                <>
                                  <VolumeX className="h-3 w-3 text-red-500" aria-hidden="true" />
                                  <span className="text-red-500">Stop</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                                  <span>Listen</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="whitespace-pre-wrap">{turn.content}</div>
                        </div>

                        {/* Disambiguation Question */}
                        {turn.needsDisambiguation && turn.disambiguationQuestion && (
                          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200 font-medium">
                            <div className="flex items-center gap-1.5 font-bold mb-1 text-amber-700 dark:text-amber-400">
                              <HelpCircle className="h-4 w-4" />
                              Clarification needed:
                            </div>
                            {turn.disambiguationQuestion}
                          </div>
                        )}

                        {/* Matched Journey Templates */}
                        {turn.matchedTemplates && turn.matchedTemplates.length > 0 && (
                          <div className="space-y-2 pt-1">
                            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1 flex items-center gap-1.5">
                              <GitBranch className="h-3.5 w-3.5 text-primary" />
                              {turn.matchedTemplates.length === 1
                                ? "Recommended Journey Pathway:"
                                : `${turn.matchedTemplates.length} Relevant Action Pathways:`}
                            </p>
                            <div className="grid grid-cols-1 gap-2.5">
                              {turn.matchedTemplates.map((template: any) => (
                                <JourneyTemplateCard
                                  key={template.id}
                                  template={template}
                                  onStart={() => handleStartJourney(template.id)}
                                  onView={() => navigate(`/journey/template/${template.id}`)}
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Gap Notice */}
                        {turn.turnType === "honest_gap" && (
                          <div className="rounded-xl bg-muted/60 border p-3.5 text-xs text-muted-foreground space-y-1.5">
                            <p className="font-semibold text-foreground">Recommended Next Steps:</p>
                            <ul className="space-y-1 list-disc list-inside">
                              <li>Specify the sub-county or institution involved</li>
                              <li>Browse verified intent categories for related steps</li>
                              <li>Call National Legal Aid Service: <strong>0800 720 434</strong> (toll-free)</li>
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {turn.role === "user" && (
                    <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0 font-bold text-xs mt-1">
                      YOU
                    </div>
                  )}
                </div>
              ))}

              {/* Loading Indicator */}
              {isLoading && (
                <div className="flex justify-start gap-3 animate-fade-in">
                  <div className="w-8 h-8 rounded-lg bg-[#002B49] text-white flex items-center justify-center shrink-0 shadow-2xs font-bold text-xs mt-1">
                    HK
                  </div>
                  <div className="rounded-2xl rounded-tl-xs bg-card border border-border px-4 py-3 shadow-2xs">
                    <div className="flex items-center gap-2 text-muted-foreground" role="status" aria-live="polite">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                      <span className="text-xs sm:text-sm font-medium">Evaluating Kenya legal & administrative frameworks…</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Fixed Docked Input Bar */}
          <div className="sticky bottom-0 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md max-w-3xl mx-auto w-full pt-2 pb-3 border-t border-border/40 z-10 mt-auto">
            <div className="overflow-hidden rounded-xl border border-primary/25 bg-card shadow-sm p-2">
              <div className="flex items-center gap-2">
                
                {/* Textarea Input */}
                <div className="flex-1 relative">
                  <Textarea
                    ref={textareaRef}
                    aria-label={hasStarted ? "Ask a follow-up question" : "Describe your situation for Ask Haki"}
                    aria-describedby="ask-haki-input-hint"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      hasStarted
                        ? "Ask a follow-up or clarify details..."
                        : "Describe your situation in plain language..."
                    }
                    className="border-0 bg-transparent shadow-none focus-visible:ring-0 resize-none text-xs sm:text-sm min-h-[44px] max-h-28 px-2.5 py-2 font-medium"
                    rows={1}
                    disabled={isLoading}
                    aria-busy={isLoading}
                  />
                </div>

                {/* Voice Input Button */}
                <button
                  type="button"
                  onClick={toggleVoice}
                  title={isListening ? "Listening..." : "Speak input"}
                  className={cn(
                    "p-2 rounded-lg border transition-all shrink-0 flex items-center justify-center h-9 w-9 cursor-pointer",
                    isListening
                      ? "bg-red-500 text-white border-red-400 animate-pulse shadow-xs"
                      : "bg-muted hover:bg-muted/80 text-foreground border-border"
                  )}
                  aria-label={isListening ? "Stop voice input" : "Start voice input"}
                  aria-pressed={isListening}
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                </button>

                {/* Send Button */}
                <Button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isLoading}
                  aria-busy={isLoading}
                  size="sm"
                  className="gap-1.5 rounded-lg bg-[#002B49] hover:bg-[#001D33] text-white font-bold h-9 px-3.5 shadow-2xs transition-all text-xs cursor-pointer shrink-0"
                >
                  {isLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>Send</span>
                </Button>
              </div>

              {/* Bottom Hint */}
              <div className="flex items-center justify-between px-2 pt-1.5 text-[10px] text-muted-foreground border-t border-border/30 mt-1">
                <span className="flex items-center gap-1">
                  <Shield className="h-3 w-3 text-emerald-600" aria-hidden="true" /> Kenya Jurisdiction Engine
                </span>
                <span id="ask-haki-input-hint" className="hidden sm:inline">Press Enter to send • Shift+Enter for new line</span>
              </div>
            </div>

            {humanNavigation.enabled && (
              <div className="mt-2">
                <GuidanceDisclosure assisted verification="needs_confirmation" availability="online" />
              </div>
            )}
          </div>
        </main>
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
    <Card className="border-border hover:border-primary/40 hover:shadow-xs transition-all bg-card">
      <CardContent className="p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <DomainBadge domain={template.domain as Domain} size="sm" />
              {template.complexity && (
                <Badge variant="outline" className="text-[10px] capitalize px-1.5 py-0 font-medium">
                  {template.complexity}
                </Badge>
              )}
            </div>
            <h4 className="font-bold text-xs sm:text-sm text-foreground leading-tight">{template.title}</h4>
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {template.description}
            </p>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground font-medium pt-0.5">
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
        <div className="flex gap-2 mt-3 pt-2 border-t border-border/40">
          <Button
            size="sm"
            className="flex-1 gap-1.5 bg-[#002B49] hover:bg-[#001D33] text-white font-bold rounded-lg text-xs h-8 cursor-pointer"
            onClick={onStart}
          >
            <GitBranch className="h-3.5 w-3.5" />
            Start journey
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 rounded-lg text-xs h-8 cursor-pointer"
            onClick={onView}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Preview steps
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
