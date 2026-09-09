import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { CipeIdentityVerificationModal } from "@/components/CipeIdentityVerificationModal";
import { InteractiveRow } from "@/components/InteractiveRow";
import { KENYA_COUNTIES } from "@/lib/kenyaCounties";
import ParticipationReceipt from "@/components/engagement/ParticipationReceipt";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid } from "recharts";
import {
  Vote, ShieldCheck, Clock, Calendar, Users, Sparkles, CheckCircle2,
  ArrowRight, BookOpen, Scale, HelpCircle, FileText, Bell, Share2,
  MessageSquare, ChevronRight, BarChart3, Info, AlertTriangle, Check,
  ExternalLink, TrendingUp, MapPin, RefreshCw, Layers, Fingerprint, KeyRound
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";

interface IntelligentPollExperienceProps {
  pollSlug?: string;
  onCompleted?: () => void;
  standalone?: boolean;
}

export default function IntelligentPollExperience({ pollSlug = "finance-bill-2026-digital-tax", onCompleted, standalone = false }: IntelligentPollExperienceProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [showFullBackground, setShowFullBackground] = useState(false);
  const [showAskHaki, setShowAskHaki] = useState(false);
  const [hakiQuery, setHakiQuery] = useState("");
  const [hakiAnswer, setHakiAnswer] = useState<{ answer: string; sources?: string[] } | null>(null);

  // Poll state
  const [selectedVoteId, setSelectedVoteId] = useState<string>("");
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [commentText, setCommentText] = useState("");
  const [selectedCounty, setSelectedCounty] = useState("Nairobi");
  const [enableNotify, setEnableNotify] = useState(true);
  const [submissionReceipt, setSubmissionReceipt] = useState<string | null>(null);

  // Identity Verification State (Progressive Trust Level 2)
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [verifiedIdentity, setVerifiedIdentity] = useState<{
    verificationToken: string;
    verificationId: number;
    maskedNationalId: string;
    maskedPhone: string;
  } | null>(null);

  // Fetch poll data
  const { data: poll, isLoading: isPollLoading } = trpc.polls.getPollBySlug.useQuery({ slug: pollSlug });
  const { data: analytics, refetch: refetchAnalytics } = trpc.polls.getPollAnalytics.useQuery(
    { pollId: poll?.id || "poll-001" },
    { enabled: !!poll }
  );
  // Only fetched once the results step is actually reached -- this can
  // trigger a real LLM call server-side, so it shouldn't run on every
  // background poll analytics refresh.
  const { data: themeAnalysis } = trpc.polls.getPollThemeAnalysis.useQuery(
    { pollId: poll?.id || "poll-001" },
    { enabled: !!poll && currentStep === 5 }
  );

  // Submit mutation
  const submitMutation = trpc.polls.submitResponse.useMutation({
    onSuccess: (res) => {
      setSubmissionReceipt(res.receiptId);
      refetchAnalytics();
      setCurrentStep(5);
      toast.success("Poll response submitted! Your voice is registered.");
      if (onCompleted) onCompleted();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to submit response.");
    }
  });

  // Ask HAKI mutation
  const askHakiMutation = trpc.polls.askPollHaki.useMutation({
    onSuccess: (res: any) => {
      setHakiAnswer({
        answer: typeof res?.answer === "string" ? res.answer : JSON.stringify(res?.answer || ""),
        sources: Array.isArray(res?.sources) ? res.sources : [],
      });
    },
    onError: (err) => {
      toast.error("Could not fetch AI response: " + err.message);
    }
  });

  const executePollSubmission = (verData?: { verificationToken: string; verificationId: number }) => {
    if (!poll) return;
    submitMutation.mutate({
      pollId: poll.id,
      voteId: selectedVoteId,
      selectedReasons,
      comment: commentText,
      county: selectedCounty,
      enableNotifications: enableNotify,
      verificationToken: verData?.verificationToken || verifiedIdentity?.verificationToken,
      verificationId: verData?.verificationId || verifiedIdentity?.verificationId,
    });
  };

  if (isPollLoading || !poll) {
    return (
      <Card className="border-slate-200 dark:border-slate-800 animate-pulse p-8">
        <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-1/3 mb-4"></div>
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-2/3 mb-2"></div>
        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2"></div>
      </Card>
    );
  }

  const handleReasonToggle = (reason: string) => {
    if (selectedReasons.includes(reason)) {
      setSelectedReasons(selectedReasons.filter(r => r !== reason));
    } else {
      if (selectedReasons.length >= 3) {
        toast.info("You can select up to 3 main influencing drivers.");
        return;
      }
      setSelectedReasons([...selectedReasons, reason]);
    }
  };

  const handleSubmitVote = () => {
    if (!selectedVoteId) {
      toast.error("Please select a response option before submitting.");
      return;
    }
    if (!verifiedIdentity) {
      setIsVerificationModalOpen(true);
      return;
    }
    executePollSubmission();
  };

  const handleAskHakiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hakiQuery.trim()) return;
    askHakiMutation.mutate({ pollId: poll.id, question: hakiQuery });
  };

  return (
    <div className="space-y-6">
      {/* Top Flow Progress Tracker */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold mb-2">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <Vote className="w-4 h-4" />
            <span>Intelligent Poll Flow</span>
          </div>
          <span className="text-slate-500">
            Step {currentStep} of 5 — {
              currentStep === 1 ? "Background & Context" :
              currentStep === 2 ? "Your Opinion" :
              currentStep === 3 ? "Influencing Drivers" :
              currentStep === 4 ? "Brief Comment" :
              "Real-time Results & Next Steps"
            }
          </span>
        </div>
        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex gap-1">
          <div className={`h-full transition-all duration-300 rounded-full ${currentStep >= 1 ? "bg-blue-600 w-1/5" : "bg-slate-200 dark:bg-slate-700 w-1/5"}`}></div>
          <div className={`h-full transition-all duration-300 rounded-full ${currentStep >= 2 ? "bg-blue-600 w-1/5" : "bg-slate-200 dark:bg-slate-700 w-1/5"}`}></div>
          <div className={`h-full transition-all duration-300 rounded-full ${currentStep >= 3 ? "bg-blue-600 w-1/5" : "bg-slate-200 dark:bg-slate-700 w-1/5"}`}></div>
          <div className={`h-full transition-all duration-300 rounded-full ${currentStep >= 4 ? "bg-blue-600 w-1/5" : "bg-slate-200 dark:bg-slate-700 w-1/5"}`}></div>
          <div className={`h-full transition-all duration-300 rounded-full ${currentStep >= 5 ? "bg-emerald-500 w-1/5" : "bg-slate-200 dark:bg-slate-700 w-1/5"}`}></div>
        </div>
      </div>

      {/* STEP 1: POLL SUMMARY & CONTEXT */}
      {currentStep === 1 && (
        <Card className="border-slate-200 dark:border-slate-800 shadow-md">
          <CardHeader className="space-y-4 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 font-bold text-xs uppercase tracking-wider">
                  {poll.category}
                </Badge>
                {poll.organization.verified && (
                  <Badge variant="outline" className="border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Verified Issuing Authority
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                <span>Est. time: ~{poll.estimatedTimeSeconds} seconds</span>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {poll.title}
              </h2>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                <span className="font-bold text-slate-800 dark:text-slate-200">{poll.organization.name}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-blue-600" />
                  {poll.totalResponses.toLocaleString()} responses
                </span>
                {poll.closingDate && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Closes {new Date(poll.closingDate).toLocaleDateString()}
                    </span>
                  </>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Why This Poll Matters Box */}
            <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 space-y-2">
              <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider text-blue-900 dark:text-blue-300">
                <Sparkles className="w-4 h-4 text-blue-600" />
                <span>Why Your Voice Matters</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                {poll.whyItMatters}
              </p>
            </div>

            {/* Essential Context Toggle */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Verified Information Before Voting
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowFullBackground(!showFullBackground)}
                  className="text-xs text-blue-600 font-bold hover:underline p-0 h-auto"
                >
                  {showFullBackground ? "Hide Essential Background" : "Read Essential Background & Policy Compare ↓"}
                </Button>
              </div>

              {showFullBackground ? (
                <div className="space-y-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed space-y-3">
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider text-[11px]">
                      Legal & Policy Background
                    </h4>
                    <p className="text-slate-600 dark:text-slate-300">{poll.essentialBackground}</p>
                  </div>

                  {poll.policyComparison && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                      <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                        <span className="font-bold text-amber-700 dark:text-amber-400 uppercase text-[10px] block mb-1">
                          Current Framework
                        </span>
                        <p className="text-slate-700 dark:text-slate-300">{poll.policyComparison.currentPolicy}</p>
                      </div>
                      <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-blue-200 dark:border-blue-900">
                        <span className="font-bold text-blue-700 dark:text-blue-400 uppercase text-[10px] block mb-1">
                          Proposed Framework
                        </span>
                        <p className="text-slate-700 dark:text-slate-300">{poll.policyComparison.proposedPolicy}</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  Participants receive essential verified information so responses are based on understanding rather than assumption.
                </p>
              )}
            </div>

            {/* Ask HAKI AI Quick Helper Toggle */}
            <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-black text-xs">
                    🤖
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider">Have questions before voting?</h4>
                    <p className="text-[11px] text-slate-300">Ask HAKI AI for unbiased background & constitutional facts.</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAskHaki(!showAskHaki)}
                  className="bg-slate-800 hover:bg-slate-700 border-slate-700 text-xs font-bold text-slate-200"
                >
                  {showAskHaki ? "Close Ask HAKI" : "Ask HAKI Question"}
                </Button>
              </div>

              {showAskHaki && (
                <form onSubmit={handleAskHakiSubmit} className="space-y-3 pt-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g., How does this proposal affect small business owners?"
                      value={hakiQuery}
                      onChange={(e) => setHakiQuery(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <Button type="submit" disabled={askHakiMutation.isPending} className="bg-blue-600 text-xs font-bold">
                      {askHakiMutation.isPending ? "Asking..." : "Ask"}
                    </Button>
                  </div>

                  {hakiAnswer && (
                    <div className="p-3 bg-slate-800/90 rounded-xl border border-slate-700 text-xs space-y-2">
                      <p className="text-slate-200 leading-relaxed">{hakiAnswer.answer}</p>
                      {hakiAnswer.sources && (
                        <div className="text-[10px] text-slate-400 font-semibold flex items-center gap-2">
                          <span>Source verification:</span>
                          <span className="text-blue-400">{hakiAnswer.sources.join(", ")}</span>
                        </div>
                      )}
                    </div>
                  )}
                </form>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>100% Anonymous & Privacy Preserving</span>
            </div>
            <Button
              onClick={() => setCurrentStep(2)}
              className="gap-2 font-bold uppercase tracking-wider text-xs h-11 px-6 shadow-sm bg-blue-600 hover:bg-blue-700"
            >
              <span>Continue to Vote</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* STEP 2: ONE CLEAR QUESTION */}
      {currentStep === 2 && (
        <Card className="border-slate-200 dark:border-slate-800 shadow-md">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between">
              <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold text-xs">
                Step 2: One Clear Question
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentStep(1)}
                className="text-xs text-slate-500 font-medium hover:text-slate-800"
              >
                ← Back to Summary
              </Button>
            </div>
            <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
              {poll.question}
            </h3>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Poll Type Renderer */}

            {/* 1. Single Choice, Scale 5, Yes/No, or Multiple Choice -- all
                structurally the same "pick one from a list" interaction. */}
            {(poll.pollType === "single_choice" || poll.pollType === "scale_5" || poll.pollType === "yes_no" || poll.pollType === "multiple_choice") && (
              <div className="space-y-3">
                {poll.options.map((opt) => {
                  const isSelected = selectedVoteId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedVoteId(opt.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-start justify-between gap-4 ${
                        isSelected
                          ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 shadow-sm ring-2 ring-blue-500/20"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                            {opt.label}
                          </span>
                        </div>
                        {opt.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                            {opt.description}
                          </p>
                        )}
                      </div>

                      <div className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "border-slate-300 dark:border-slate-700"
                      }`}>
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 2. Scenario Comparison */}
            {poll.pollType === "scenario_comparison" && poll.scenarios && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {poll.scenarios.map((scen) => {
                    const isSelected = selectedVoteId === scen.id;
                    return (
                      <InteractiveRow
                        key={scen.id}
                        onActivate={() => setSelectedVoteId(scen.id)}
                        aria-pressed={isSelected}
                        className={`cursor-pointer p-5 rounded-2xl border transition-all duration-200 space-y-3 ${
                          isSelected
                            ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 ring-2 ring-blue-500/20 shadow-md"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">{scen.title}</h4>
                          <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs ${
                            isSelected ? "bg-blue-600 border-blue-600 text-white font-bold" : "border-slate-300"
                          }`}>
                            {isSelected && "✓"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{scen.description}</p>
                        
                        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">Pros</span>
                          {scen.pros.map((p, i) => (
                            <div key={i} className="text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                              <span>{p}</span>
                            </div>
                          ))}
                        </div>

                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">Trade-offs</span>
                          {scen.cons.map((c, i) => (
                            <div key={i} className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                              <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                              <span>{c}</span>
                            </div>
                          ))}
                        </div>
                      </InteractiveRow>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Budget Allocation */}
            {poll.pollType === "budget_allocation" && poll.budgetCategories && (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Select your primary allocation priority among public health expenditure tiers:
                </p>
                <div className="space-y-3">
                  {poll.budgetCategories.map((cat) => (
                    <div key={cat.id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span>{cat.label}</span>
                        <span className="text-blue-600">Current Share: {cat.currentAllocPct}%</span>
                      </div>
                      <Progress value={cat.currentAllocPct} className="h-2 bg-slate-200 dark:bg-slate-700" />
                    </div>
                  ))}
                </div>

                <div className="pt-2 space-y-2">
                  <span className="text-xs font-bold uppercase text-slate-500 block">Select Priority Directive:</span>
                  {poll.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedVoteId(opt.id)}
                      className={`w-full text-left p-3 rounded-xl border text-xs font-bold flex items-center justify-between ${
                        selectedVoteId === opt.id
                          ? "border-blue-600 bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-blue-200"
                          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selectedVoteId === opt.id && <Check className="w-4 h-4 text-blue-600" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Fallback: any pollType not handled above (currently
                priority_ranking -- declared in the schema but with no real
                backend submission support yet, since civic_poll_responses
                only ever records a single voteId, not an ordered list).
                Fails loud instead of silently rendering an empty step, per
                the Honest Data Principle -- never present an unsupported
                interaction as if it works. */}
            {!["single_choice", "scale_5", "yes_no", "multiple_choice", "scenario_comparison", "budget_allocation"].includes(poll.pollType) && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-5 text-center space-y-2">
                <AlertTriangle className="w-6 h-6 text-amber-600 mx-auto" />
                <p className="text-sm font-bold text-amber-900 dark:text-amber-200">This poll's voting interface ({poll.pollType}) isn't available yet.</p>
                <p className="text-xs text-amber-700 dark:text-amber-400">The research organization will be notified. Please check back soon or try a different poll.</p>
              </div>
            )}
          </CardContent>

          <CardFooter className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(1)}
              className="text-xs font-bold"
            >
              ← Back
            </Button>

            <Button
              disabled={!selectedVoteId}
              onClick={() => setCurrentStep(3)}
              className="gap-2 font-bold uppercase tracking-wider text-xs h-11 px-6 bg-blue-600 hover:bg-blue-700"
            >
              <span>Next: Select Influencing Drivers</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* STEP 3: OPTIONAL REASON (STRUCTURED DRIVERS) */}
      {currentStep === 3 && (
        <Card className="border-slate-200 dark:border-slate-800 shadow-md">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between">
              <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold text-xs">
                Step 3: What Influenced Your Choice?
              </Badge>
              <span className="text-xs font-bold text-slate-500">
                {selectedReasons.length} of 3 selected
              </span>
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Select up to 3 primary drivers behind your response
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Structured drivers enable decision-makers to understand the evidence-based rationale behind public sentiment.
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              {poll.influenceReasons.map((reason) => {
                const isChecked = selectedReasons.includes(reason);
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => handleReasonToggle(reason)}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all text-left flex flex-col justify-between h-20 ${
                      isChecked
                        ? "border-blue-600 bg-blue-60 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 shadow-sm ring-2 ring-blue-500/20"
                        : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-blue-300"
                    }`}
                  >
                    <span className="line-clamp-2">{reason}</span>
                    <div className="flex items-center justify-between w-full pt-1">
                      <span className="text-[10px] text-slate-400">Driver</span>
                      <span className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${
                        isChecked ? "bg-blue-600 border-blue-600 text-white font-bold" : "border-slate-300"
                      }`}>
                        {isChecked && "✓"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* County Selector */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                  Select Your County (For Regional Analytics)
                </label>
                <span className="text-[11px] text-slate-500">Responses are aggregated anonymously by county.</span>
              </div>
              <select
                value={selectedCounty}
                onChange={(e) => setSelectedCounty(e.target.value)}
                className="h-10 px-3 text-xs font-bold rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                {KENYA_COUNTIES.map(c => (
                  <option key={c} value={c}>{c} County</option>
                ))}
              </select>
            </div>
          </CardContent>

          <CardFooter className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(2)}
              className="text-xs font-bold"
            >
              ← Back
            </Button>

            <Button
              onClick={() => setCurrentStep(4)}
              className="gap-2 font-bold uppercase tracking-wider text-xs h-11 px-6 bg-blue-600 hover:bg-blue-700"
            >
              <span>Next: Optional Comment</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* STEP 4: OPTIONAL COMMENT */}
      {currentStep === 4 && (
        <Card className="border-slate-200 dark:border-slate-800 shadow-md">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between">
              <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold text-xs">
                Step 4: Optional Comment
              </Badge>
              <span className="text-xs text-slate-400 font-medium">Optional</span>
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Would you like to briefly explain your response?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Provide any additional context or specific recommendation regarding this proposal.
            </p>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="relative">
              <Textarea
                rows={4}
                maxLength={500}
                placeholder="e.g., I support the Eco-Levy provided the revenue is ring-fenced for e-waste recycling plants in major urban centers..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs p-3.5 focus:ring-blue-500"
              />
              <span className="absolute right-3 bottom-2.5 text-[10px] text-slate-400 font-medium">
                {commentText.length} / 500 characters
              </span>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                <span className="font-bold block text-slate-800 dark:text-slate-200">AI Civic Theme Analysis</span>
                <p>HAKI AI automatically categorizes free-text comments into recurring key themes for parliamentary and county executive summaries.</p>
              </div>
            </div>

            {/* Notification Checkbox */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Notify me when published results or official responses are available
                </span>
              </div>
              <input
                type="checkbox"
                checked={enableNotify}
                onChange={(e) => setEnableNotify(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
              />
            </div>
          </CardContent>

          <CardFooter className="flex justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(3)}
              className="text-xs font-bold"
            >
              ← Back
            </Button>

            <Button
              disabled={submitMutation.isPending}
              onClick={handleSubmitVote}
              className="gap-2 font-bold uppercase tracking-wider text-xs h-11 px-8 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitMutation.isPending ? "Submitting..." : "Submit Response"}</span>
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* STEP 5: POST-VOTE REAL-TIME RESULTS & NEXT STEPS */}
      {currentStep === 5 && (
        <div className="space-y-6">
          {submissionReceipt && poll && (
            <ParticipationReceipt
              domainType="poll"
              title={poll.title}
              referenceCode={submissionReceipt}
              submittedAt={new Date()}
              status={poll.status}
              closingDate={poll.closingDate ? new Date(poll.closingDate) : null}
              communitySignal={<p>{analytics?.totalResponses?.toLocaleString() ?? 0} people have responded so far.</p>}
              nextSteps={<p>{poll.organization?.name ?? "The research organization"} will use these responses to inform its published findings. Results below update in real time as more people vote.</p>}
            />
          )}

          {/* Real-Time Results Section */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-md">
            <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  <CardTitle className="text-lg font-black tracking-tight text-slate-900 dark:text-slate-100">
                    Real-Time Civic Opinion Breakdown
                  </CardTitle>
                </div>
                <Badge variant="outline" className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 text-blue-500" />
                  Live Updated Just Now
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Aggregated distribution across {analytics?.totalResponses.toLocaleString()} participants (Privacy-Preserved)
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6 pt-4">
              {/* Vote Distribution -- real Recharts bar chart fed by the
                  already-real distribution data (computed live from
                  civic_poll_responses), replacing the previous hand-rolled
                  CSS-width bars used across every CIPE results view. */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Response Split
                </h4>
                {analytics && analytics.distribution.length > 0 ? (
                  <div style={{ width: "100%", height: Math.max(160, analytics.distribution.length * 44) }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.distribution} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(148,163,184,0.25)" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                        <YAxis type="category" dataKey="label" width={140} tick={{ fontSize: 11 }} />
                        <RechartsTooltip formatter={(value: number, _name, props: any) => [`${value}% (${props.payload.count.toLocaleString()})`, "Share"]} />
                        <Bar dataKey="percentage" fill="#2563eb" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No responses recorded yet.</p>
                )}
              </div>

              {/* Drivers & Regional Breakdown Side-by-side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                {/* Top Driver Reasons */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                    Top Influencing Drivers
                  </h4>
                  <div className="space-y-2">
                    {analytics?.topDrivers.map((driver, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                        <span className="text-slate-700 dark:text-slate-300">{driver.reason}</span>
                        <Badge className="bg-emerald-100 text-emerald-800 border-none">
                          {driver.percentage}%
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Regional County Distribution */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    Regional Participation (Counties)
                  </h4>
                  <div className="space-y-2">
                    {analytics?.regionalBreakdown.map((reg, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                        <span className="text-slate-700 dark:text-slate-300">{reg.county}</span>
                        <span className="text-slate-500">{reg.percentage}% ({reg.count.toLocaleString()})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* AI Themes -- the first REAL implementation of this promise
                  (server/_core/participationThemes.ts). Previously this
                  section always rendered empty (aiThemes was always [] in
                  every live code path) while still carrying the "AI
                  automatically categorizes..." claim elsewhere in this
                  component. Now: real themes from real stored comments,
                  always labeled with exactly how many real responses were
                  analyzed, or an honest "not enough written comments yet"
                  state -- never a silent empty section. */}
              <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase text-blue-900 dark:text-blue-300">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>AI-Synthesized Themes from Written Comments</span>
                </div>
                {themeAnalysis?.available ? (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {themeAnalysis.themes.map((th, idx) => (
                        <div key={idx} className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-blue-100 dark:border-blue-900/60 text-xs space-y-1">
                          <span className="font-bold text-slate-900 dark:text-slate-100 block">{th.label}</span>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug italic">&ldquo;{th.representativeExcerpt}&rdquo;</p>
                          <Badge variant="outline" className="text-[9px] capitalize">{th.stance} &middot; {th.mentionCount} mention(s)</Badge>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-blue-700/70 dark:text-blue-400/70">AI-generated from {themeAnalysis.inputCount} real written comments -- never invented, never a substitute for reading actual responses.</p>
                  </>
                ) : (
                  <p className="text-xs text-blue-800/80 dark:text-blue-300/80">
                    {themeAnalysis && "realCommentCount" in themeAnalysis
                      ? `Not enough written comments yet to summarize themes (${themeAnalysis.realCommentCount} so far -- need at least 3).`
                      : "Theme analysis isn't available for this poll's results yet."}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* STEP 5 — LEARN MORE & NEXT STEPS INTO HAKI ECOSYSTEM */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-black uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                Deepen Your Civic Engagement
              </CardTitle>
              <CardDescription className="text-xs">
                Polls serve as an entry point into deeper participation. Explore related resources and official channels below:
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {poll.relatedConsultationSlug && (
                  <Link href={`/cipe/${poll.relatedConsultationSlug}`}>
                    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 bg-white dark:bg-slate-900 transition-all cursor-pointer space-y-1 group">
                      <div className="flex items-center justify-between text-blue-600">
                        <BookOpen className="w-5 h-5" />
                        <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <h5 className="font-bold text-xs text-slate-900 dark:text-slate-100">Read Full Consultation</h5>
                      <p className="text-[11px] text-slate-500">View complete 13-stage background & documents.</p>
                    </div>
                  </Link>
                )}

                {poll.relatedJourneySlug && (
                  <Link href={`/orchestrate/${poll.relatedJourneySlug}`}>
                    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-500 bg-white dark:bg-slate-900 transition-all cursor-pointer space-y-1 group">
                      <div className="flex items-center justify-between text-purple-600">
                        <FileText className="w-5 h-5" />
                        <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <h5 className="font-bold text-xs text-slate-900 dark:text-slate-100">Submit Formal Memorandum</h5>
                      <p className="text-[11px] text-slate-500">Draft and upload structured memorandum to Parliament.</p>
                    </div>
                  </Link>
                )}

                <Link href="/knowledge/laws">
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 bg-white dark:bg-slate-900 transition-all cursor-pointer space-y-1 group">
                    <div className="flex items-center justify-between text-emerald-600">
                      <Scale className="w-5 h-5" />
                      <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <h5 className="font-bold text-xs text-slate-900 dark:text-slate-100">Compare Current Laws</h5>
                    <p className="text-[11px] text-slate-500">Explore Constitution Art. 201 & Finance Laws.</p>
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Identity Verification Modal for Poll Submissions */}
      {poll && (
        <CipeIdentityVerificationModal
          isOpen={isVerificationModalOpen}
          onClose={() => setIsVerificationModalOpen(false)}
          consultationId={1}
          consultationTitle={poll.title}
          onVerified={(data) => {
            setVerifiedIdentity(data);
            toast.success("Identity verified via OTP! Submitting poll response...");
            executePollSubmission(data);
          }}
        />
      )}
    </div>
  );
}
