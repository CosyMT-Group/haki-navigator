import React, { useState } from "react";
import { useRoute, useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { 
  Users, 
  ShieldCheck, 
  CheckCircle2, 
  Info, 
  Lock,
  ArrowRight,
  ArrowLeft,
  Loader2,
  FileText
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ParticipationDetail() {
  const [, params] = useRoute("/participation/:slug");
  const [, navigate] = useLocation();
  const slug = params?.slug;
  const { toast } = useToast();

  const { data, isLoading } = trpc.participation.getPulse.useQuery(
    { slug: slug || "" },
    { enabled: !!slug }
  );

  const [step, setStep] = useState(0); // 0: Intro, 1+: Questions, Last: Consent/Submit
  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [consentGiven, setConsentGiven] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);

  const submitMutation = trpc.participation.submitResponse.useMutation({
    onSuccess: (data: any) => {
      setReceipt(data.receiptCode);
      toast({ title: "Response submitted successfully" });
    }
  });
  const isPending = (submitMutation as any).isPending || (submitMutation as any).isLoading;

  if (isLoading) return <AppLayout><div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-slate-200 rounded"></div></div></AppLayout>;
  if (!data) return <AppLayout><div className="p-8 text-center">Consultation not found</div></AppLayout>;

  const { consultation, questions } = data;
  const totalSteps = questions.length + 2; // Intro + Questions + Submit

  const handleNext = () => setStep(s => Math.min(s + 1, totalSteps - 1));
  const handleBack = () => setStep(s => Math.max(s - 1, 0));

  const updateAnswer = (questionId: number, value: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = () => {
    submitMutation.mutate({
      consultationId: consultation.id,
      isAnonymous,
      consentGiven,
      answers: Object.entries(answers).map(([id, val]) => ({
        questionId: parseInt(id),
        answerText: typeof val === "string" ? val : undefined,
        answerChoicesJson: typeof val !== "string" ? val : undefined
      }))
    });
  };

  if (receipt) {
    return (
      <AppLayout>
        <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10 text-emerald-600" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-black uppercase tracking-tight">Response Received</h1>
            <p className="text-slate-500">Thank you for contributing to the Community Pulse.</p>
          </div>
          <Card className="bg-slate-50 border-dashed border-2">
            <CardContent className="p-6 space-y-4">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Your Participation Receipt</p>
              <p className="text-2xl font-mono font-black text-blue-600 tracking-tighter">{receipt}</p>
              <p className="text-[10px] text-slate-400">
                Keep this code to verify your contribution later. Your individual response remains private.
              </p>
            </CardContent>
          </Card>
          <Button onClick={() => navigate("/participation")} variant="outline" className="w-full h-12 uppercase font-bold tracking-wider">
            Return to Hub
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <ContextualBackButton fallbackHref="/participation" />
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Step {step + 1} of {totalSteps}
            </span>
            <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-600 transition-all duration-300" 
                style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {step === 0 && (
          <Card className="border-none shadow-none bg-transparent">
            <CardHeader className="p-0 space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[10px] uppercase font-bold py-0">
                  {consultation.mode.replace("_", " ")}
                </Badge>
              </div>
              <h1 className="text-3xl font-black uppercase tracking-tight leading-tight">
                {consultation.title}
              </h1>
              <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl flex gap-3">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-blue-900 uppercase">Privacy First Participation</p>
                  <p className="text-xs text-blue-800 leading-relaxed">
                    Your response is encrypted. We aggregate data to show institutional trends without exposing individuals.
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 pt-6 space-y-6">
              <div className="prose prose-slate max-w-none">
                <p className="text-slate-600 leading-relaxed">
                  {consultation.description}
                </p>
              </div>
              <div className="space-y-3">
                <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                  <Info className="w-4 h-4 text-slate-400" />
                  What to expect
                </h3>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span>{questions.length} short questions about your experience.</span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span>Takes approximately 3-5 minutes to complete.</span>
                  </li>
                  <li className="flex items-start gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span>You'll receive a receipt code upon submission.</span>
                  </li>
                </ul>
              </div>
            </CardContent>
            <CardFooter className="p-0 pt-8">
              <Button onClick={handleNext} className="w-full h-12 uppercase font-bold tracking-wider gap-2">
                Begin Participation
                <ArrowRight className="w-4 h-4" />
              </Button>
            </CardFooter>
          </Card>
        )}

        {step > 0 && step <= questions.length && (
          <QuestionStep 
            question={questions[step - 1]} 
            value={answers[questions[step - 1].id]}
            onChange={(val: any) => updateAnswer(questions[step - 1].id, val)}
            onNext={handleNext}
            onBack={handleBack}
          />
        )}

        {step === totalSteps - 1 && (
          <Card className="border-slate-200 shadow-none">
            <CardHeader>
              <h2 className="text-xl font-black uppercase tracking-tight">Final Review & Consent</h2>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-3">
                    <Lock className="w-5 h-5 text-slate-400" />
                    <div>
                      <p className="text-sm font-bold">Participate Anonymously</p>
                      <p className="text-[10px] text-slate-500">Your name will not be linked to this response.</p>
                    </div>
                  </div>
                  <Checkbox 
                    checked={isAnonymous} 
                    onCheckedChange={(val) => setIsAnonymous(!!val)}
                    disabled={!consultation.isAnonymousAllowed}
                  />
                </div>

                <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl space-y-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-600" />
                    <p className="text-xs font-bold text-amber-900 uppercase">Consent Notice</p>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    {consultation.privacyNoticeText || "I consent to Haki Navigator using my anonymized data for service advocacy and aggregate reporting. I understand my individual data is protected."}
                  </p>
                  <div className="flex items-center gap-2">
                    <Checkbox id="consent" checked={consentGiven} onCheckedChange={(val) => setConsentGiven(!!val)} />
                    <Label htmlFor="consent" className="text-xs font-bold text-amber-900 cursor-pointer">
                      I agree and consent
                    </Label>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex gap-3">
              <Button variant="outline" onClick={handleBack} className="h-12 uppercase font-bold tracking-wider gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={!consentGiven || isPending}
                className="flex-1 h-12 uppercase font-bold tracking-wider gap-2"
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Response"}
                {!isPending && <CheckCircle2 className="w-4 h-4" />}
              </Button>
            </CardFooter>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}

function QuestionStep({ question, value, onChange, onNext, onBack }: any) {
  return (
    <Card className="border-slate-200 shadow-none">
      <CardHeader>
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="secondary" className="text-[10px] uppercase font-bold px-1.5 py-0">
            Q{question.questionNumber}
          </Badge>
          {question.isRequired && <span className="text-[10px] text-red-500 font-bold uppercase">Required</span>}
        </div>
        <h2 className="text-xl font-black leading-tight">{question.questionText}</h2>
      </CardHeader>
      <CardContent>
        {question.questionType === "text" && (
          <Textarea 
            placeholder="Type your response here..." 
            className="min-h-[120px]"
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
          />
        )}

        {question.questionType === "single_choice" && (
          <RadioGroup value={value} onValueChange={onChange} className="space-y-3">
            {(question.optionsJson as string[])?.map((opt: string) => (
              <div key={opt} className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
                <RadioGroupItem value={opt} id={opt} />
                <Label htmlFor={opt} className="flex-1 cursor-pointer font-medium">{opt}</Label>
              </div>
            ))}
          </RadioGroup>
        )}

        {question.questionType === "yes_no" && (
          <RadioGroup value={value} onValueChange={onChange} className="flex gap-4">
            <div className="flex-1 flex items-center space-x-2 p-4 border rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
              <RadioGroupItem value="Yes" id="yes" />
              <Label htmlFor="yes" className="flex-1 cursor-pointer font-bold">YES</Label>
            </div>
            <div className="flex-1 flex items-center space-x-2 p-4 border rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
              <RadioGroupItem value="No" id="no" />
              <Label htmlFor="no" className="flex-1 cursor-pointer font-bold">NO</Label>
            </div>
          </RadioGroup>
        )}

        {question.questionType === "rating_1_5" && (
          <div className="flex justify-between gap-2">
            {[1, 2, 3, 4, 5].map(num => (
              <button
                key={num}
                onClick={() => onChange(num.toString())}
                className={cn(
                  "flex-1 h-14 rounded-xl border-2 font-black text-lg transition-all",
                  value === num.toString() 
                    ? "border-blue-600 bg-blue-50 text-blue-600 shadow-sm" 
                    : "border-slate-100 hover:border-slate-200 text-slate-400"
                )}
              >
                {num}
              </button>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="h-12 uppercase font-bold tracking-wider gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <Button 
          onClick={onNext} 
          disabled={question.isRequired && !value}
          className="flex-1 h-12 uppercase font-bold tracking-wider gap-2"
        >
          Next
          <ArrowRight className="w-4 h-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
