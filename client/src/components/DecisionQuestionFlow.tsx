import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface DecisionQuestionFlowProps {
  onResult: (result: { recommendedKeys: string[] }) => void;
  className?: string;
}

export function DecisionQuestionFlow({ onResult, className }: DecisionQuestionFlowProps) {
  const questionsQuery = trpc.businessFormation.getDecisionQuestions.useQuery();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const evaluateQuery = trpc.businessFormation.evaluateDecision.useQuery(
    { answers },
    { enabled: false }
  );

  const questions = questionsQuery.data ?? [];
  const allAnswered = questions.length > 0 && questions.every((q) => Boolean(answers[q.id]));

  return (
    <Card className={className}>
      <CardContent className="p-5 space-y-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="font-display font-semibold text-foreground text-sm">
            Answer a few questions to get a recommendation
          </h3>
        </div>

        {questionsQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-lg skeleton" />
            ))}
          </div>
        ) : questions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            A verified recommendation model is not available yet. You can still compare the verified structures below.
          </p>
        ) : (
          <div className="space-y-5">
            {questions.map((q) => (
              <div key={q.id} className="space-y-2">
                <p className="text-sm font-medium text-foreground">{q.question}</p>
                <div className="flex flex-wrap gap-2">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.value }))}
                        className={cn(
                          "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-smooth",
                          selected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-foreground border-border hover:border-primary/40"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <Button
              className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={!allAnswered || evaluateQuery.isFetching}
              onClick={async () => {
                const { data } = await evaluateQuery.refetch();
                if (data) onResult({ recommendedKeys: data.recommendedKeys });
              }}
            >
              {evaluateQuery.isFetching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              See my recommended options
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
