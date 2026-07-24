import React, { useState } from "react";
import { useRoute, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  ShieldCheck, 
  MessageSquare, 
  Info, 
  CheckCircle2, 
  AlertCircle,
  ArrowRight,
  ClipboardCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function PulseDetail() {
  const [, params] = useRoute("/pulse/:slug");
  const [, navigate] = useLocation();
  const slug = params?.slug;

  const { data, isLoading } = trpc.participation.getPulse.useQuery(
    { slug: slug || "" },
    { enabled: !!slug }
  );

  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [consent, setConsent] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [submitted, setSubmitted] = useState<{ id: number; receiptCode: string } | null>(null);

  const submitMutation = trpc.participation.submitResponse.useMutation({
    onSuccess: (res) => {
      setSubmitted(res as any);
    }
  });

  if (isLoading) return <AppLayout><div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-slate-200 rounded"></div><div className="h-64 bg-slate-100 rounded"></div></div></AppLayout>;
  if (!data) return <AppLayout><div className="p-8 text-center">Pulse not found</div></AppLayout>;

  const { consultation: pulse, questions } = data;

  const handleSubmit = () => {
    if (!consent) return alert("Please provide consent to submit your response.");
    
    const formattedAnswers = Object.entries(answers).map(([id, val]) => ({
      questionId: parseInt(id),
      answerText: typeof val === "string" ? val : undefined,
      answerChoicesJson: typeof val !== "string" ? val : undefined
    }));

    submitMutation.mutate({
      consultationId: pulse.id,
      isAnonymous,
      consentGiven: true,
      answers: formattedAnswers
    });
  };

  if (submitted) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto px-4 py-12 text-center space-y-8">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h1 className="text-3xl font-black uppercase tracking-tight">Response Submitted</h1>
            <p className="text-slate-500 font-medium">
              Thank you for participating in this community pulse. Your feedback has been recorded.
            </p>
          </div>

          <Card className="border-emerald-200 bg-emerald-50/50 shadow-none overflow-hidden">
            <CardHeader className="p-4 bg-emerald-100/50 border-b border-emerald-100">
              <h2 className="text-xs font-black uppercase tracking-widest text-emerald-800">Participation Receipt</h2>
            </CardHeader>
            <CardContent className="p-8 space-y-4">
              <div className="space-y-1">
                <p className="text-[10px] text-emerald-700 uppercase font-bold">Receipt Code</p>
                <p className="text-2xl font-mono font-black tracking-wider text-emerald-900">
                  {submitted.receiptCode}
                </p>
              </div>
              <p className="text-xs text-emerald-700 max-w-sm mx-auto">
                Keep this code for your records. It proves your participation while maintaining your chosen privacy settings.
              </p>
            </CardContent>
          </Card>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button 
              className="font-black uppercase text-xs h-11 px-8"
              onClick={() => navigate("/pulse")}
            >
              Back to Inbox
            </Button>
            <Button 
              variant="outline"
              className="font-black uppercase text-xs h-11 px-8"
              onClick={() => navigate("/")}
            >
              Return Home
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-8">
        <div className="flex items-center justify-between">
          <ContextualBackButton fallbackHref="/pulse" />
          <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-wider text-primary border-primary/20 bg-primary/5">
            Informal Pulse
          </Badge>
        </div>

        <div className="space-y-4">
          <h1 className="text-3xl font-black leading-none uppercase tracking-tighter">
            {pulse.title}
          </h1>
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm leading-relaxed text-slate-700">
            {pulse.description}
          </div>
        </div>

        <div className="space-y-8">
          {questions.map((q: any, idx: number) => (
            <Card key={q.id} className="border-slate-200 shadow-none overflow-hidden">
              <CardHeader className="p-4 bg-slate-50 border-b border-slate-100">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <h3 className="font-bold text-slate-900 leading-snug">
                    {q.questionText}
                    {q.isRequired && <span className="text-red-500 ml-1">*</span>}
                  </h3>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {q.questionType === "text" && (
                  <Textarea 
                    placeholder="Type your response here..."
                    className="min-h-[100px] bg-slate-50/50"
                    value={answers[q.id] || ""}
                    onChange={(e) => setAnswers({...answers, [q.id]: e.target.value})}
                  />
                )}
                {(q.questionType === "single_choice" || q.questionType === "yes_no") && (
                  <RadioGroup 
                    value={answers[q.id]} 
                    onValueChange={(val) => setAnswers({...answers, [q.id]: val})}
                    className="space-y-3"
                  >
                    {(q.optionsJson as string[] || (q.questionType === "yes_no" ? ["Yes", "No"] : [])).map((opt) => (
                      <div key={opt} className="flex items-center space-x-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                        <RadioGroupItem value={opt} id={`q-${q.id}-${opt}`} />
                        <Label htmlFor={`q-${q.id}-${opt}`} className="flex-1 cursor-pointer font-medium">{opt}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}
                {q.questionType === "multiple_choice" && (
                  <div className="space-y-3">
                    {(q.optionsJson as string[] || []).map((opt) => {
                      const current = answers[q.id] || [];
                      const isChecked = current.includes(opt);
                      return (
                        <div key={opt} className="flex items-center space-x-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                          <Checkbox 
                            id={`q-${q.id}-${opt}`} 
                            checked={isChecked}
                            onCheckedChange={(checked) => {
                              const next = checked 
                                ? [...current, opt]
                                : current.filter((c: string) => c !== opt);
                              setAnswers({...answers, [q.id]: next});
                            }}
                          />
                          <Label htmlFor={`q-${q.id}-${opt}`} className="flex-1 cursor-pointer font-medium">{opt}</Label>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Participation Options */}
        <div className="space-y-6 pt-6 border-t border-slate-100">
          <div className="space-y-4">
            <h3 className="font-black uppercase text-xs tracking-widest text-slate-400">Privacy & Consent</h3>
            
            <div className="flex items-start space-x-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <Checkbox 
                id="anonymous" 
                checked={isAnonymous}
                onCheckedChange={(checked) => setIsAnonymous(!!checked)}
                disabled={!pulse.isAnonymousAllowed}
                className="mt-1"
              />
              <div className="space-y-1">
                <Label htmlFor="anonymous" className="font-black text-sm uppercase tracking-tight cursor-pointer">
                  Submit Anonymously
                </Label>
                <p className="text-xs text-slate-500 font-medium">
                  {pulse.isAnonymousAllowed 
                    ? "Your name and profile will not be linked to this response." 
                    : "Anonymous responses are not permitted for this pulse."}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-4 bg-blue-50/50 rounded-2xl border border-blue-100">
              <Checkbox 
                id="consent" 
                checked={consent}
                onCheckedChange={(checked) => setConsent(!!checked)}
                className="mt-1 border-blue-300"
              />
              <div className="space-y-1">
                <Label htmlFor="consent" className="font-black text-sm uppercase tracking-tight cursor-pointer text-blue-900">
                  I Consent to Data Processing
                </Label>
                <p className="text-xs text-blue-700 font-medium leading-relaxed">
                  {pulse.privacyNoticeText || "I agree to have my responses aggregated for community feedback purposes. I understand this is an informal pulse and not an official government consultation."}
                </p>
              </div>
            </div>
          </div>

          <Button 
            className="w-full h-14 font-black uppercase tracking-widest gap-3 shadow-xl shadow-primary/20"
            disabled={!consent || submitMutation.isPending}
            onClick={handleSubmit}
          >
            {submitMutation.isPending ? "Submitting..." : "Submit My Response"}
            <ClipboardCheck className="w-5 h-5" />
          </Button>

          <div className="flex items-center gap-2 justify-center py-4">
            <AlertCircle className="w-4 h-4 text-slate-400" />
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              This is an informal community feedback tool
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
