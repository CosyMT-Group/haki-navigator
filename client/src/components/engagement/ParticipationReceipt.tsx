import { CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ReactNode } from "react";

export type ParticipationReceiptProps = {
  domainType: "poll" | "survey" | "consultation" | "petition" | "hearing";
  title: string;
  referenceCode: string;
  submittedAt: Date;
  status: string;
  closingDate?: Date | null;
  /** "Your Contribution" -- what they actually submitted, domain-specific. */
  yourContribution?: ReactNode;
  /** "Community Signal" -- real aggregate context, never private/individual data. */
  communitySignal?: ReactNode;
  /** "Next Steps" -- what happens after the deadline, who reviews it, when to expect an outcome. Always required: every domain must explain this. */
  nextSteps: ReactNode;
};

const DOMAIN_LABEL: Record<ParticipationReceiptProps["domainType"], string> = {
  poll: "Poll",
  survey: "Survey",
  consultation: "Consultation",
  petition: "Petition",
  hearing: "Hearing",
};

const DOMAIN_ACCENT: Record<ParticipationReceiptProps["domainType"], string> = {
  poll: "border-blue-300 bg-blue-50 dark:bg-blue-950/30 text-blue-900 dark:text-blue-200",
  survey: "border-purple-300 bg-purple-50 dark:bg-purple-950/30 text-purple-900 dark:text-purple-200",
  consultation: "border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200",
  petition: "border-rose-300 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200",
  hearing: "border-teal-300 bg-teal-50 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200",
};

/**
 * Public Participation Engine redesign: the shared post-submission
 * experience shell (mandate: "Your Participation / Your Contribution /
 * Community Signal / Next Steps" -- never just "Thank you for
 * participating"). One implementation, adopted by every domain's engine,
 * with domain-specific content passed in as props -- this is the
 * "shared architecture, distinct content" split applied to the
 * confirmation surface. Replaces: SurveyEngine/PetitionEngine/
 * HearingEngine's previous inline ad-hoc success cards, the total
 * absence of a memorandum-submitted confirmation screen in
 * CipeConsultationDetail.tsx, and GuidedParticipationJourney.tsx's
 * fabricated-receipt-code fallback (this component only ever renders a
 * real server-issued code -- callers must not synthesize one).
 */
export default function ParticipationReceipt({ domainType, title, referenceCode, submittedAt, status, closingDate, yourContribution, communitySignal, nextSteps }: ParticipationReceiptProps) {
  return (
    <Card className={`shadow-md ${DOMAIN_ACCENT[domainType]}`}>
      <CardContent className="p-6 space-y-6">
        <div className="text-center space-y-2">
          <CheckCircle2 className="w-12 h-12 mx-auto opacity-90" />
          <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider">{DOMAIN_LABEL[domainType]} Recorded</Badge>
          <h3 className="text-lg font-black">{title}</h3>
        </div>

        <section className="space-y-1.5 border-t border-current/10 pt-4">
          <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-70">Your Participation</h4>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <dt className="opacity-70">Reference</dt>
            <dd className="font-mono font-bold">{referenceCode}</dd>
            <dt className="opacity-70">Submitted</dt>
            <dd>{submittedAt.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</dd>
            <dt className="opacity-70">Status</dt>
            <dd className="capitalize">{status.replace(/_/g, " ")}</dd>
            {closingDate && (<><dt className="opacity-70">Closes</dt><dd>{closingDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</dd></>)}
          </dl>
          <p className="text-[10px] opacity-70 pt-1">This record is permanent and cannot be altered by anyone, including HAKI administrators, once submitted.</p>
        </section>

        {yourContribution && (
          <section className="space-y-1.5 border-t border-current/10 pt-4">
            <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-70">Your Contribution</h4>
            {yourContribution}
          </section>
        )}

        {communitySignal && (
          <section className="space-y-1.5 border-t border-current/10 pt-4">
            <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-70">Community Signal</h4>
            {communitySignal}
          </section>
        )}

        <section className="space-y-1.5 border-t border-current/10 pt-4">
          <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-70">What Happens Next</h4>
          <div className="text-xs">{nextSteps}</div>
        </section>
      </CardContent>
    </Card>
  );
}
