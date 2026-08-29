import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  ShieldCheck,
  Info,
  Clock,
  ExternalLink,
  FileCheck,
  CheckCircle2,
  ChevronLeft,
  AlertTriangle,
  RefreshCw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ContextualBackButton } from "@/components/ContextualBackButton";

export default function OfficialConsultationDetail() {
  const { slug } = useParams();
  const { toast } = useToast();
  const [consent, setConsent] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = trpc.participation.getPulse.useQuery({ slug: slug! });
  const submitMutation = trpc.participation.submitOfficialResponse.useMutation({
    onSuccess: (data) => {
      setSubmitted(data.receiptCode);
      toast({ title: "Response submitted successfully" });
    },
    // Previously silent on failure -- the submit button just went back to
    // enabled with zero indication anything went wrong, on a formal
    // submission with real consequences.
    onError: (err) => {
      toast({ title: "Couldn't submit your response", description: err.message || "Please try again.", variant: "destructive" });
    }
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (isError) {
    // A fetch failure was previously indistinguishable from "not found" --
    // both fell through to the same terse "Consultation not found" text.
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-destructive mx-auto" />
        <p className="text-sm font-medium text-foreground">Couldn't load this consultation right now.</p>
        <p className="text-xs text-muted-foreground">This is a connection problem, not a sign it doesn't exist.</p>
        <Button variant="outline" onClick={() => refetch()} className="gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      </div>
    );
  }

  if (!data) return <div className="p-8 text-center">Consultation not found.</div>;

  const { consultation, questions } = data;

  const handleSubmit = () => {
    if (!consent) {
      toast({ title: "Consent required", description: "Please accept the privacy notice to continue.", variant: "destructive" });
      return;
    }

    submitMutation.mutate({
      consultationId: consultation.id,
      consentGiven: true,
      answers: Object.entries(answers).map(([id, text]) => ({
        questionId: parseInt(id),
        answerText: text
      }))
    });
  };

  if (submitted) {
    return (

        <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-8">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Response Received</h1>
            <p className="text-muted-foreground">Your contribution has been securely recorded in the official consultation.</p>
          </div>
          <Card className="border-2 border-emerald-100 bg-emerald-50/30">
            <CardContent className="p-8 space-y-4">
              <div className="text-xs font-black uppercase tracking-widest text-emerald-600">Official Receipt Code</div>
              <div className="text-2xl font-mono font-bold tracking-tighter text-foreground">{submitted}</div>
              <p className="text-[10px] text-emerald-700 font-bold uppercase">Issued at {new Date().toLocaleString()}</p>
            </CardContent>
          </Card>
          <div className="pt-8">
            <Link href="/pulse">
              <Button variant="outline" className="h-12 px-8 font-black uppercase tracking-wider">
                Back to Participation Hub
              </Button>
            </Link>
          </div>
        </div>

    );
  }

  return (

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        <ContextualBackButton fallbackHref="/pulse" />

        <header className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Badge className="bg-blue-600 text-white border-none font-black uppercase tracking-wider px-3 py-1">
              <ShieldCheck className="w-3 h-3 mr-1.5" />
              Verified Official Consultation
            </Badge>
            <Badge variant="outline" className="font-black uppercase tracking-wider px-3 py-1">
              Status: {consultation.status}
            </Badge>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-none">{consultation.title}</h1>
            <div className="flex items-center gap-2 text-muted-foreground font-bold uppercase text-xs tracking-widest">
              Issued by <span className="text-foreground">{consultation.verifiedIssuerName}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-muted rounded-2xl border border-border flex items-center gap-3">
              <FileCheck className="w-5 h-5 text-blue-600" />
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Mandate Source</div>
                <div className="text-sm font-bold flex items-center gap-1">
                  {consultation.mandateSource}
                  <ExternalLink className="w-3 h-3" />
                </div>
              </div>
            </div>
            <div className="p-4 bg-muted rounded-2xl border border-border flex items-center gap-3">
              <Clock className="w-5 h-5 text-blue-600" />
              <div>
                <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Collection Window</div>
                <div className="text-sm font-bold">
                  Closes {consultation.collectionWindowEnd ? new Date(consultation.collectionWindowEnd).toLocaleDateString() : "TBD"}
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <section className="space-y-4">
              <h2 className="text-xl font-black uppercase tracking-tight">Overview</h2>
              <div className="prose dark:prose-invert max-w-none text-muted-foreground">
                {consultation.description}
              </div>
            </section>

            <section className="space-y-6">
              <h2 className="text-xl font-black uppercase tracking-tight">Consultation Questions</h2>
              {questions.map((q: any) => (
                <div key={q.id} className="space-y-3">
                  <label className="text-sm font-black uppercase tracking-tight text-foreground flex gap-2">
                    <span className="text-blue-600">Q{q.questionNumber}.</span>
                    {q.questionText}
                  </label>
                  <Textarea
                    className="min-h-[120px] rounded-2xl border-border focus:ring-blue-600"
                    placeholder="Enter your response..."
                    value={answers[q.id] || ""}
                    onChange={(e) => setAnswers({...answers, [q.id]: e.target.value})}
                  />
                </div>
              ))}
            </section>

            <section className="p-8 bg-blue-50 border border-blue-100 rounded-3xl space-y-6">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-6 h-6 text-blue-600 shrink-0" />
                <div className="space-y-2">
                  <h3 className="font-black uppercase tracking-tight text-blue-900">Privacy & Data Governance</h3>
                  <p className="text-xs text-blue-800 leading-relaxed font-medium">
                    {consultation.privacyNoticeText || "Your response will be handled according to the official data governance plan for this consultation. Responses are typically aggregated before publication."}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Checkbox 
                  id="consent" 
                  checked={consent}
                  onCheckedChange={(checked) => setConsent(checked as boolean)}
                  className="w-6 h-6 rounded-lg border-blue-200 data-[state=checked]:bg-blue-600"
                />
                <label htmlFor="consent" className="text-sm font-bold text-blue-900 cursor-pointer">
                  I consent to the collection and processing of my response as described.
                </label>
              </div>

              <Button 
                className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-lg shadow-lg shadow-blue-200"
                disabled={!consent || submitMutation.isPending}
                onClick={handleSubmit}
              >
                {submitMutation.isPending ? "Submitting..." : "Submit Official Response"}
              </Button>
            </section>
          </div>

          <aside className="space-y-6">
            <Card className="border-border shadow-none">
              <CardHeader className="p-6 pb-0">
                <h3 className="font-black uppercase tracking-tight text-sm">Governance Details</h3>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Approval Ref</div>
                  <div className="text-xs font-bold text-foreground">{consultation.governanceApprovalRef}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Timezone</div>
                  <div className="text-xs font-bold text-foreground">{consultation.officialDeadlineTimezone || "East Africa Time (UTC+3)"}</div>
                </div>
                {/* blue, not indigo: matches this page's own "official/verified" accent used everywhere else (header badge, buttons, focus rings) rather than an arbitrary second blue */}
                <div className="p-3 bg-blue-50 rounded-xl flex items-start gap-2">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-blue-900 font-medium leading-relaxed">
                    This consultation follows the Haki Navigator Official Consultation Protocol.
                  </p>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>

  );
}
