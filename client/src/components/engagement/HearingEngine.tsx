import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Gavel, Loader2, MapPin, Calendar, Clock, FileText } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import ParticipationReceipt from "@/components/engagement/ParticipationReceipt";

interface HearingEngineProps {
  hearingSlug: string;
}

/**
 * HEARING domain engine (CIPE Six-Domain Architecture). Not a vote/
 * response form -- a scheduling and record-of-proceedings problem.
 * Registration assigns a limited oral-submission slot (or waitlists once
 * full), and a closed hearing shows its published minutes/transcript,
 * never a percentage.
 */
export default function HearingEngine({ hearingSlug }: HearingEngineProps) {
  const { isAuthenticated, user } = useAuth();
  const [registrantName, setRegistrantName] = useState(user?.name ?? "");
  const [submissionTopic, setSubmissionTopic] = useState("");
  const [registered, setRegistered] = useState<{ id: number; status: string; slotNumber: number | null } | null>(null);
  const utils = trpc.useUtils();

  const { data, isLoading, error } = trpc.hearings.getHearingBySlug.useQuery({ slug: hearingSlug });

  const registerMutation = trpc.hearings.registerForHearing.useMutation({
    onSuccess: (res) => {
      setRegistered({ id: res.id, status: res.status, slotNumber: res.slotNumber });
      toast.success(res.status === "confirmed" ? "Your oral-submission slot is confirmed." : "All slots are full -- you've been added to the waitlist.");
      utils.hearings.getHearingBySlug.invalidate({ slug: hearingSlug });
    },
    onError: (err) => toast.error(err.message || "Failed to register."),
  });

  if (isLoading) return <div className="p-8 text-center text-sm text-muted-foreground">Loading hearing…</div>;
  if (error || !data) return <div className="p-8 text-center text-sm text-destructive">Couldn't load this hearing.</div>;

  const { hearing, minutes } = data;

  const handleRegister = () => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl(window.location.pathname);
      return;
    }
    if (!registrantName.trim()) { toast.error("Please enter your name."); return; }
    registerMutation.mutate({ hearingId: hearing.id, registrantName: registrantName.trim(), submissionTopic: submissionTopic.trim() || undefined });
  };

  return (
    <Card className="border-teal-200 dark:border-teal-900 shadow-md">
      <CardHeader className="space-y-2">
        <Badge className="bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 font-bold text-xs w-fit">
          Public Hearing &middot; {hearing.status.replace(/_/g, " ")}
        </Badge>
        <CardTitle className="text-xl font-black">{hearing.title}</CardTitle>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {new Date(hearing.scheduledStart).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</span>
          <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {new Date(hearing.scheduledStart).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
          {hearing.isVirtual ? (
            <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Virtual</span>
          ) : hearing.venueName ? (
            <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {hearing.venueName}</span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {hearing.agendaText && <p className="text-sm text-foreground">{hearing.agendaText}</p>}

        {hearing.status === "minutes_published" && minutes ? (
          <div className="rounded-2xl border border-teal-200 dark:border-teal-900 bg-teal-50/50 dark:bg-teal-950/20 p-4 space-y-2">
            <p className="text-xs font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Published Minutes</p>
            {minutes.attendanceCount != null && <p className="text-xs text-muted-foreground">Attendance: {minutes.attendanceCount}</p>}
            {Array.isArray(minutes.keyIssuesRaisedJson) && minutes.keyIssuesRaisedJson.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {(minutes.keyIssuesRaisedJson as string[]).map((issue, i) => (
                  <Badge key={i} variant="outline" className="text-[10px]">{issue}</Badge>
                ))}
              </div>
            )}
            {minutes.transcriptText && <p className="text-xs text-foreground whitespace-pre-wrap">{minutes.transcriptText}</p>}
            {minutes.minutesDocumentUrl && (
              <a href={minutes.minutesDocumentUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-teal-700 hover:text-teal-800 dark:text-teal-400 inline-flex items-center gap-1">
                View full minutes document →
              </a>
            )}
          </div>
        ) : hearing.status !== "registration_open" ? (
          <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
            Registration is not currently open for this hearing (status: {hearing.status.replace(/_/g, " ")}).
          </div>
        ) : registered ? (
          <ParticipationReceipt
            domainType="hearing"
            title={hearing.title}
            referenceCode={`HRG-REG-${registered.id}`}
            submittedAt={new Date()}
            status={registered.status}
            yourContribution={
              submissionTopic
                ? <p>Registered to speak on: <span className="italic">{submissionTopic}</span></p>
                : <p>Registered to attend and speak (no topic specified).</p>
            }
            nextSteps={
              registered.status === "confirmed"
                ? <p>You have <strong>slot #{registered.slotNumber}</strong> — you'll be called in slot order on the day. Arrive before {new Date(hearing.scheduledStart).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.</p>
                : <p>All oral-submission slots are full. You're on the waitlist and will be promoted automatically if a confirmed registrant cancels.</p>
            }
          />
        ) : (
          <div className="space-y-3">
            <Input value={registrantName} onChange={(e) => setRegistrantName(e.target.value)} placeholder="Your full name" className="text-sm" />
            <Textarea value={submissionTopic} onChange={(e) => setSubmissionTopic(e.target.value)} placeholder="Optional: what will you speak about?" className="text-sm" maxLength={500} />
            <Button disabled={registerMutation.isPending} onClick={handleRegister} className="w-full h-11 font-bold uppercase text-xs tracking-wider gap-2 bg-teal-600 hover:bg-teal-700">
              {registerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gavel className="w-4 h-4" />}
              {isAuthenticated ? "Register to Speak" : "Sign In to Register"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
