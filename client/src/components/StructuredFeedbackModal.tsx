import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, MessageSquare, ShieldCheck, Sparkles, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useToast } from "@/hooks/use-toast";

interface StructuredFeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessProfileId: number;
  businessName: string;
  onSuccess?: () => void;
}

export default function StructuredFeedbackModal({
  open,
  onOpenChange,
  businessProfileId,
  businessName,
  onSuccess
}: StructuredFeedbackModalProps) {
  const { toast } = useToast();
  const [authorName, setAuthorName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [serviceDelivered, setServiceDelivered] = useState<"yes" | "in_progress" | "no">("yes");
  const [communicationQuality, setCommunicationQuality] = useState<"excellent" | "good" | "needs_improvement">("excellent");
  const [professionalism, setProfessionalism] = useState<"yes" | "neutral" | "no">("yes");
  const [solvedNeed, setSolvedNeed] = useState<"completely" | "partially" | "no">("completely");
  const [feedbackText, setFeedbackText] = useState("");

  const feedbackMutation = trpc.businesses.submitFeedback.useMutation({
    onSuccess: () => {
      toast({
        title: "Feedback Submitted to 360° Intelligence System",
        description: "Thank you! Your verified experience has been recorded into the Business Intelligence Profile."
      });
      onOpenChange(false);
      setFeedbackText("");
      if (onSuccess) onSuccess();
    },
    onError: (err) => {
      toast({
        title: "Submission Error",
        description: err.message || "Failed to submit customer experience feedback.",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Map structured answers into experience type & numeric quality score for backward compatibility
    let experienceType: "positive" | "neutral" | "negative" | "question" = "positive";
    let ratingScore = 5;

    if (serviceDelivered === "no" || solvedNeed === "no") {
      experienceType = "negative";
      ratingScore = 2;
    } else if (communicationQuality === "needs_improvement" || solvedNeed === "partially") {
      experienceType = "neutral";
      ratingScore = 4;
    }

    const structuredNarrative = `[Structured Customer Interaction]
- Was Service Delivered: ${serviceDelivered.toUpperCase()}
- Communication Speed & Clarity: ${communicationQuality.toUpperCase()}
- Professionalism & Transparency: ${professionalism.toUpperCase()}
- Solved Customer Need: ${solvedNeed.toUpperCase()}

Customer Feedback: ${feedbackText}`;

    feedbackMutation.mutate({
      businessProfileId,
      authorName: isAnonymous ? "Anonymous Customer" : authorName,
      rating: ratingScore,
      experienceType,
      feedbackText: structuredNarrative,
      isAnonymous
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] uppercase font-extrabold gap-1 py-0.5">
              <Sparkles className="w-3 h-3 text-indigo-600" />
              Structured 360° Intelligence Feedback
            </Badge>
          </div>
          <DialogTitle className="text-xl font-black uppercase tracking-tight text-slate-900 pt-1">
            Submit Interaction Intelligence
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Evaluating <span className="font-bold text-slate-800">{businessName}</span>. Instead of a single 5-star rating, provide verified interaction details.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 py-2">
          {/* Question 1: Service Delivery */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">
              1. Was the service or product delivered? *
            </Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setServiceDelivered("yes")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  serviceDelivered === "yes"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                ✓ Yes, Delivered
              </button>
              <button
                type="button"
                onClick={() => setServiceDelivered("in_progress")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  serviceDelivered === "in_progress"
                    ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                In Progress
              </button>
              <button
                type="button"
                onClick={() => setServiceDelivered("no")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  serviceDelivered === "no"
                    ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                ✗ Not Delivered
              </button>
            </div>
          </div>

          {/* Question 2: Communication Quality */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">
              2. How was communication speed & clarity? *
            </Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setCommunicationQuality("excellent")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  communicationQuality === "excellent"
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Prompt & Clear
              </button>
              <button
                type="button"
                onClick={() => setCommunicationQuality("good")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  communicationQuality === "good"
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Satisfactory
              </button>
              <button
                type="button"
                onClick={() => setCommunicationQuality("needs_improvement")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  communicationQuality === "needs_improvement"
                    ? "bg-slate-700 text-white border-slate-700 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Slow / Unclear
              </button>
            </div>
          </div>

          {/* Question 3: Professionalism */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">
              3. Was the business professional & transparent? *
            </Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setProfessionalism("yes")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  professionalism === "yes"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Highly Professional
              </button>
              <button
                type="button"
                onClick={() => setProfessionalism("neutral")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  professionalism === "neutral"
                    ? "bg-slate-600 text-white border-slate-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Average
              </button>
              <button
                type="button"
                onClick={() => setProfessionalism("no")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  professionalism === "no"
                    ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Unprofessional
              </button>
            </div>
          </div>

          {/* Question 4: Problem Solved */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">
              4. Did they solve your customer need? *
            </Label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSolvedNeed("completely")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  solvedNeed === "completely"
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Completely
              </button>
              <button
                type="button"
                onClick={() => setSolvedNeed("partially")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  solvedNeed === "partially"
                    ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Partially
              </button>
              <button
                type="button"
                onClick={() => setSolvedNeed("no")}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                  solvedNeed === "no"
                    ? "bg-rose-600 text-white border-rose-600 shadow-sm"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                No
              </button>
            </div>
          </div>

          {/* Question 5: Written Narrative */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-slate-800">
              5. Customer Experience Narrative & Feedback *
            </Label>
            <Textarea
              placeholder="Describe your overall experience, quality of service, turnaround times, and any suggestions for this business..."
              required
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              className="text-xs min-h-[90px] bg-slate-50"
            />
          </div>

          {/* Author Name / Anonymous option */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-slate-700">Your Display Name</Label>
              <label className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                />
                Submit Anonymously
              </label>
            </div>

            {!isAnonymous && (
              <Input
                placeholder="e.g. Samuel K. Mutua"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            )}
          </div>

          <Button
            type="submit"
            disabled={!feedbackText.trim() || feedbackMutation.isPending}
            className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 font-bold uppercase tracking-wider text-xs gap-2"
          >
            <MessageSquare className="w-4 h-4" />
            {feedbackMutation.isPending ? "Submitting Intelligence..." : "Submit 360° Customer Feedback"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
