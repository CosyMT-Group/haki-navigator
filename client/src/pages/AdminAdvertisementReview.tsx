import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Megaphone, Loader2, ExternalLink, CreditCard } from "lucide-react";

function formatDate(d: string | Date | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString();
}

function statusBadgeClass(status: string) {
  if (status === "completed") return "bg-emerald-100 text-emerald-700 border-emerald-200";
  if (status === "failed") return "bg-rose-100 text-rose-700 border-rose-200";
  return "bg-amber-100 text-amber-700 border-amber-200";
}

function PaymentHistory({ advertisementId }: { advertisementId: number }) {
  const { data: payments, isLoading } = trpc.advertisements.listPayments.useQuery({ advertisementId });
  if (isLoading) return <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />;
  if (!payments || payments.length === 0) return <p className="text-xs text-muted-foreground">No payments recorded for this slot.</p>;
  return (
    <div className="space-y-2">
      {payments.map((p: any) => (
        <div key={p.id} className="flex items-center justify-between text-xs border border-border rounded-md px-3 py-2">
          <div className="flex items-center gap-2">
            <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="font-medium">KES {p.amountKes}</span>
            <span className="text-muted-foreground uppercase">{p.provider}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{formatDate(p.createdAt)}</span>
            <Badge variant="outline" className={statusBadgeClass(p.status)}>{p.status}</Badge>
          </div>
        </div>
      ))}
    </div>
  );
}

function AdRow({ ad }: { ad: any }) {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [expanded, setExpanded] = useState(false);
  const [videoUrl, setVideoUrl] = useState(ad.videoUrl ?? "");

  const setCreative = trpc.advertisements.setCreative.useMutation({
    onSuccess: () => {
      toast({ title: "Creative updated" });
      utils.advertisements.listAll.invalidate();
    },
    onError: (err) => toast({ title: "Could not update creative", description: err.message, variant: "destructive" }),
  });

  const isSponsored = ad.planTier === "sponsored" && ad.sponsoredUntil && new Date(ad.sponsoredUntil).getTime() > Date.now();

  return (
    <Card className="border-border shadow-none">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm">{ad.name}</h3>
              {isSponsored && <Badge className="bg-primary/10 text-primary border-primary/20">Sponsored</Badge>}
              {!ad.isActive && <Badge variant="outline" className="text-muted-foreground">Inactive</Badge>}
              {ad.isDemo && <Badge variant="outline" className="text-muted-foreground">Demo</Badge>}
            </div>
            <p className="text-xs text-muted-foreground">{ad.description || "No description on file."}</p>
            <a href={ad.href} target="_blank" rel="noopener noreferrer" className="text-xs text-primary flex items-center gap-1 hover:underline">
              {ad.href} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="text-right text-xs text-muted-foreground shrink-0">
            <div>Plan: <span className="font-semibold text-foreground">{ad.planTier}</span></div>
            {ad.sponsoredUntil && <div>Until {formatDate(ad.sponsoredUntil)}</div>}
            <div>{ad.clickCount} clicks</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Input
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://... creative video URL"
            className="h-9 text-xs"
          />
          <Button
            size="sm"
            variant="outline"
            disabled={setCreative.isPending || !videoUrl.trim()}
            onClick={() => setCreative.mutate({ advertisementId: ad.id, videoUrl: videoUrl.trim() })}
          >
            {setCreative.isPending ? "Saving…" : "Set creative"}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setExpanded((v) => !v)}>
            {expanded ? "Hide payments" : "View payments"}
          </Button>
        </div>

        {expanded && <PaymentHistory advertisementId={ad.id} />}
      </CardContent>
    </Card>
  );
}

export default function AdminAdvertisementReview() {
  const { data: ads, isLoading } = trpc.advertisements.listAll.useQuery();

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-primary" />
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Advertisement Review</h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Every ad slot on file — active or not, paid or demo. Set a custom creative and review each slot's real payment history.
        </p>
      </header>

      {isLoading && <Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />}
      {!isLoading && (ads ?? []).length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-12">No advertisement slots on file yet.</p>
      )}
      <div className="space-y-4">
        {(ads ?? []).map((ad: any) => (
          <AdRow key={ad.id} ad={ad} />
        ))}
      </div>
    </div>
  );
}
