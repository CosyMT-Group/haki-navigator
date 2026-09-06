import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Users2, Loader2, Share2, Scale } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

interface PetitionEngineProps {
  petitionSlug: string;
}

/**
 * PETITION domain engine (CIPE Six-Domain Architecture). The one domain
 * where the initiator is a citizen, not an organization -- and the
 * outcome is a signature count vs. a public threshold plus a formal
 * response-obligation record, never a percentage distribution. Signature-
 * collection UI is inherently campaign-shaped (live meter + share), unlike
 * any other CIPE domain's UI.
 */
export default function PetitionEngine({ petitionSlug }: PetitionEngineProps) {
  const { isAuthenticated } = useAuth();
  const [comment, setComment] = useState("");
  const [justSigned, setJustSigned] = useState(false);
  const utils = trpc.useUtils();

  const { data: petition, isLoading, error } = trpc.petitions.getPetitionBySlug.useQuery({ slug: petitionSlug });

  const signMutation = trpc.petitions.signPetition.useMutation({
    onSuccess: () => {
      setJustSigned(true);
      toast.success("Your signature has been recorded.");
      utils.petitions.getPetitionBySlug.invalidate({ slug: petitionSlug });
    },
    onError: (err) => toast.error(err.message || "Failed to sign petition."),
  });

  if (isLoading) return <div className="p-8 text-center text-sm text-muted-foreground">Loading petition…</div>;
  if (error || !petition) return <div className="p-8 text-center text-sm text-destructive">Couldn't load this petition.</div>;

  const percentage = Math.min(100, Math.round((petition.totalSignatures / petition.signatureThreshold) * 100));
  const canSign = petition.status === "collecting";

  const handleSign = () => {
    if (!isAuthenticated) {
      window.location.href = getLoginUrl(window.location.pathname);
      return;
    }
    signMutation.mutate({ petitionId: petition.id, comment: comment.trim() || undefined });
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: petition.title, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied -- share this petition to gather more signatures.");
    }
  };

  return (
    <Card className="border-rose-200 dark:border-rose-900 shadow-md">
      <CardHeader className="space-y-2">
        <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 font-bold text-xs w-fit">
          Citizen Petition &middot; {petition.legalBasis}
        </Badge>
        <CardTitle className="text-xl font-black">{petition.title}</CardTitle>
        <p className="text-xs text-muted-foreground">Addressed to: <span className="font-bold text-foreground">{petition.addressedToBody}</span></p>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm text-foreground">{petition.summaryOfIssue}</p>

        <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-rose-800 dark:text-rose-300">{petition.totalSignatures.toLocaleString()} signatures</span>
            <span className="text-muted-foreground">Goal: {petition.signatureThreshold.toLocaleString()}</span>
          </div>
          <Progress value={percentage} className="h-3 bg-rose-100 dark:bg-rose-950" />
          <p className="text-[11px] text-muted-foreground">{percentage}% of threshold reached</p>
        </div>

        {petition.status === "responded" && petition.responseSummary && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-3 space-y-1">
            <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5"><Scale className="w-3.5 h-3.5" /> Official Response Received</p>
            <p className="text-xs text-emerald-800 dark:text-emerald-300">{petition.responseSummary}</p>
          </div>
        )}

        {!canSign ? (
          <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
            This petition is not currently open for signatures (status: {petition.status}).
          </div>
        ) : justSigned ? (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">You've signed this petition</p>
            <Button variant="outline" size="sm" onClick={handleShare} className="gap-1.5 text-xs font-bold">
              <Share2 className="w-3.5 h-3.5" /> Share to gather more signatures
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Optional: why are you signing? (visible with your signature)" className="text-sm" maxLength={1000} />
            <Button disabled={signMutation.isPending} onClick={handleSign} className="w-full h-11 font-bold uppercase text-xs tracking-wider gap-2 bg-rose-600 hover:bg-rose-700">
              {signMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users2 className="w-4 h-4" />}
              {isAuthenticated ? "Sign This Petition" : "Sign In to Sign"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
