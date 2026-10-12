import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ClipboardCheck, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import ParticipationReceipt from "@/components/engagement/ParticipationReceipt";

interface SurveyEngineProps {
  surveySlug: string;
  onSubmitted?: () => void;
}

type AnswerValue = { answerText?: string; answerChoicesJson?: string[] };

/**
 * SURVEY domain engine (CIPE Six-Domain Architecture). A multi-question,
 * single-submission instrument -- genuinely distinct from PollEngine's
 * single-question shape: every question here is answered together and
 * submitted as one civic_survey_responses row (server/routers/surveys.ts).
 */
export default function SurveyEngine({ surveySlug, onSubmitted }: SurveyEngineProps) {
  const { isAuthenticated } = useAuth();
  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({});
  const [receiptCode, setReceiptCode] = useState<string | null>(null);

  const { data, isLoading, error } = trpc.surveys.getSurveyBySlug.useQuery({ slug: surveySlug });

  const submitMutation = trpc.surveys.submitSurveyResponse.useMutation({
    onSuccess: (res) => {
      setReceiptCode(res.receiptCode);
      toast.success("Survey submitted -- thank you for your response.");
      onSubmitted?.();
    },
    onError: (err) => toast.error(err.message || "Failed to submit survey."),
  });

  if (isLoading) return <div className="p-8 text-center text-sm text-muted-foreground">Loading survey…</div>;
  if (error || !data) return <div className="p-8 text-center text-sm text-destructive">Couldn't load this survey.</div>;

  const { survey, questions } = data;

  if (survey.status !== "open") {
    return (
      <Card className="border-dashed border-2 py-12 text-center">
        <CardContent className="space-y-2">
          <ClipboardCheck className="w-10 h-10 text-muted-foreground mx-auto" />
          <h3 className="text-base font-bold text-foreground">This survey isn't open for responses right now</h3>
          <p className="text-xs text-muted-foreground">Status: {survey.status}</p>
        </CardContent>
      </Card>
    );
  }

  if (receiptCode) {
    const answeredCount = questions.filter((q: any) => answers[q.id]?.answerText || answers[q.id]?.answerChoicesJson?.length).length;
    return (
      <ParticipationReceipt
        domainType="survey"
        title={survey.title}
        referenceCode={receiptCode}
        submittedAt={new Date()}
        status={survey.status}
        yourContribution={<p>Answered {answeredCount} of {questions.length} questions.</p>}
        nextSteps={
          <p>
            {survey.organizationId ? "The organization running this survey" : "HAKI"} will aggregate all
            responses once the survey closes{survey.researchProjectId ? " as part of its published research project" : ""}.
            Results are computed only from real submitted responses -- never estimated or invented.
          </p>
        }
      />
    );
  }

  const requiredMissing = questions.some((q: any) => q.isRequired && !answers[q.id]?.answerText && !answers[q.id]?.answerChoicesJson?.length);

  const setChoice = (questionId: number, optionId: string, multi: boolean) => {
    setAnswers((prev) => {
      const current = prev[questionId]?.answerChoicesJson ?? [];
      if (multi) {
        const next = current.includes(optionId) ? current.filter((c) => c !== optionId) : [...current, optionId];
        return { ...prev, [questionId]: { answerChoicesJson: next } };
      }
      return { ...prev, [questionId]: { answerChoicesJson: [optionId] } };
    });
  };

  const setText = (questionId: number, text: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: { answerText: text } }));
  };

  const handleSubmit = () => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl(window.location.pathname);
      return;
    }
    submitMutation.mutate({
      surveyId: survey.id,
      consentGiven: true,
      answers: questions.map((q: any) => ({ questionId: q.id, ...answers[q.id] })).filter((a: any) => a.answerText || a.answerChoicesJson?.length),
    });
  };

  return (
    <Card className="border-slate-200 dark:border-slate-800 shadow-md">
      <CardHeader className="space-y-2">
        <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 font-bold text-xs w-fit">
          Survey &middot; {questions.length} question{questions.length !== 1 ? "s" : ""}
        </Badge>
        <CardTitle className="text-xl font-black">{survey.title}</CardTitle>
        {survey.whyItMatters && <p className="text-xs text-muted-foreground">{survey.whyItMatters}</p>}
      </CardHeader>
      <CardContent className="space-y-6">
        {questions.map((q: any, idx: number) => (
          <div key={q.id} className="space-y-2.5">
            <p className="text-sm font-bold text-foreground">{idx + 1}. {q.questionText}{q.isRequired && <span className="text-destructive"> *</span>}</p>
            {q.questionType === "text" && (
              <Textarea value={answers[q.id]?.answerText ?? ""} onChange={(e) => setText(q.id, e.target.value)} placeholder="Type your answer…" className="text-sm" />
            )}
            {(q.questionType === "single_choice" || q.questionType === "yes_no") && (
              <div className="space-y-2">
                {(q.questionType === "yes_no" ? [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] : (q.optionsJson ?? [])).map((opt: any) => {
                  const selected = answers[q.id]?.answerChoicesJson?.includes(opt.id);
                  return (
                    <button key={opt.id} type="button" onClick={() => setChoice(q.id, opt.id, false)}
                      className={`w-full text-left p-3 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${selected ? "border-purple-600 bg-purple-50 dark:bg-purple-950 text-purple-900 dark:text-purple-200" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"}`}>
                      <span>{opt.label}</span>
                      {selected && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}
              </div>
            )}
            {q.questionType === "multiple_choice" && (
              <div className="space-y-2">
                {(q.optionsJson ?? []).map((opt: any) => {
                  const selected = answers[q.id]?.answerChoicesJson?.includes(opt.id);
                  return (
                    <button key={opt.id} type="button" onClick={() => setChoice(q.id, opt.id, true)}
                      className={`w-full text-left p-3 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${selected ? "border-purple-600 bg-purple-50 dark:bg-purple-950 text-purple-900 dark:text-purple-200" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300"}`}>
                      <span>{opt.label}</span>
                      {selected && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}
              </div>
            )}
            {q.questionType === "rating_1_5" && (
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => {
                  const selected = answers[q.id]?.answerChoicesJson?.includes(String(n));
                  return (
                    <button key={n} type="button" onClick={() => setChoice(q.id, String(n), false)}
                      className={`w-11 h-11 rounded-xl border font-black text-sm transition-colors ${selected ? "border-purple-600 bg-purple-600 text-white" : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"}`}>
                      {n}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
        <Button disabled={requiredMissing || submitMutation.isPending} onClick={handleSubmit} className="w-full h-11 font-bold uppercase text-xs tracking-wider gap-2 bg-purple-600 hover:bg-purple-700">
          {submitMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          {isAuthenticated ? "Submit Survey" : "Sign In to Submit"}
        </Button>
      </CardContent>
    </Card>
  );
}
