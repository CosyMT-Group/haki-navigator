import React, { useState } from "react";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Megaphone,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  Tag,
  Smartphone,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Advertisement = {
  id: number;
  name: string;
  description: string | null;
  href: string;
  isExternal: boolean;
  videoUrl: string | null;
  planTier: string;
  sponsoredUntil: string | Date | null;
  isDemo: boolean;
};

function isCurrentlySponsored(ad: Advertisement) {
  return ad.planTier === "sponsored" && ad.sponsoredUntil && new Date(ad.sponsoredUntil).getTime() > Date.now();
}

function UpgradeDialog({ ad, onClose }: { ad: Advertisement; onClose: () => void }) {
  const utils = trpc.useUtils();
  const { data: plans } = trpc.advertisements.listPlans.useQuery();
  const plan = plans?.[0];

  const [provider, setProvider] = useState<"mpesa" | "stripe">("mpesa");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [step, setStep] = useState<"form" | "pending" | "done">("form");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<number | null>(null);

  const { data: couponCheck } = trpc.advertisements.checkCoupon.useQuery(
    { code: couponCode },
    { enabled: couponCode.trim().length > 0 }
  );

  const initiate = trpc.advertisements.initiatePayment.useMutation({
    onSuccess: (result) => {
      if (result.status === "completed") {
        toast.success("Payment complete — this slot is now sponsored.");
        utils.advertisements.listActive.invalidate();
        setStep("done");
        return;
      }
      setPaymentId(result.paymentId);
      if ("checkoutUrl" in result && result.checkoutUrl) {
        window.open(result.checkoutUrl, "_blank", "noopener,noreferrer");
        setStatusMessage("Complete payment in the new tab, then come back here.");
      } else if ("message" in result && result.message) {
        setStatusMessage(result.message);
      }
      setStep("pending");
    },
    onError: (err) => toast.error(err.message),
  });

  const statusQuery = trpc.advertisements.getPaymentStatus.useQuery(
    { paymentId: paymentId ?? 0 },
    { enabled: step === "pending" && paymentId !== null, refetchInterval: 3000 }
  );

  React.useEffect(() => {
    if (statusQuery.data?.status === "completed") {
      toast.success("Payment complete — this slot is now sponsored.");
      utils.advertisements.listActive.invalidate();
      setStep("done");
    } else if (statusQuery.data?.status === "failed") {
      toast.error(statusQuery.data.failureReason || "Payment failed.");
      setStep("form");
    }
  }, [statusQuery.data, utils]);

  if (!plan) return null;

  const discount = couponCheck?.discountPercent ?? 0;
  const finalPrice = Math.max(0, Math.round(plan.priceKes * (1 - discount / 100)));

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Upgrade "{ad.name}" to Sponsored</DialogTitle>
          <DialogDescription>{plan.name} — priority rotation, a Sponsored badge, and a custom clip.</DialogDescription>
        </DialogHeader>

        {step === "done" ? (
          <div className="py-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <p className="text-sm font-semibold text-foreground">Sponsored for {plan.durationDays} days.</p>
            <Button size="sm" onClick={onClose}>Done</Button>
          </div>
        ) : step === "pending" ? (
          <div className="py-6 text-center space-y-3">
            <Clock className="w-8 h-8 text-primary mx-auto animate-pulse" />
            <p className="text-sm text-muted-foreground">{statusMessage}</p>
            <Button variant="outline" size="sm" onClick={() => setStep("form")}>Cancel</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-3">
              <span className="text-sm text-muted-foreground">Price</span>
              <span className="text-lg font-bold text-foreground">
                {discount > 0 && (
                  <span className="text-xs text-muted-foreground line-through mr-1.5">KES {plan.priceKes.toLocaleString()}</span>
                )}
                KES {finalPrice.toLocaleString()}
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" /> Coupon code (optional)
              </label>
              <Input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="e.g. HAKI01" />
              {couponCode.trim() && !couponCheck && (
                <p className="text-xs text-destructive mt-1">Not a valid or active coupon.</p>
              )}
              {couponCheck && (
                <p className="text-xs text-emerald-600 mt-1">{couponCheck.discountPercent}% off applied.</p>
              )}
            </div>

            {finalPrice > 0 && (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={provider === "mpesa" ? "default" : "outline"}
                  size="sm"
                  className="flex-1 gap-1.5"
                  onClick={() => setProvider("mpesa")}
                >
                  <Smartphone className="w-3.5 h-3.5" /> M-Pesa
                </Button>
                <Button
                  type="button"
                  variant={provider === "stripe" ? "default" : "outline"}
                  size="sm"
                  className="flex-1 gap-1.5"
                  onClick={() => setProvider("stripe")}
                >
                  <CreditCard className="w-3.5 h-3.5" /> Card
                </Button>
              </div>
            )}

            {finalPrice > 0 && provider === "mpesa" && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">M-Pesa phone number</label>
                <Input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="07XX XXX XXX" />
              </div>
            )}

            <Button
              className="w-full"
              disabled={initiate.isPending || (finalPrice > 0 && provider === "mpesa" && !phoneNumber.trim())}
              onClick={() => initiate.mutate({
                advertisementId: ad.id,
                planId: plan.id,
                provider,
                couponCode: couponCode.trim() || undefined,
                phoneNumber: provider === "mpesa" ? phoneNumber.trim() : undefined,
              })}
            >
              {initiate.isPending ? "Starting…" : finalPrice === 0 ? "Activate for free" : `Pay KES ${finalPrice.toLocaleString()}`}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function AdminAdvertisements() {
  const { data: ads, isLoading, isError, refetch } = trpc.advertisements.listActive.useQuery();
  const [upgrading, setUpgrading] = useState<Advertisement | null>(null);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      <header className="space-y-4">
        <ContextualBackButton fallbackHref="/admin" />
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary uppercase tracking-wider">
          <Megaphone className="w-3 h-3" />
          Admin Panel
        </div>
        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Advertiser Board</h1>
          <p className="text-muted-foreground text-lg">Manage sponsored placements on the advertiser board.</p>
        </div>
      </header>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl skeleton" />)}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
          <AlertTriangle className="w-6 h-6 text-destructive" />
          <p className="text-sm font-bold text-foreground">Couldn't load advertisers.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" /> Try again
          </Button>
        </div>
      ) : !ads || ads.length === 0 ? (
        <p className="text-sm text-muted-foreground py-12 text-center">No advertiser slots yet.</p>
      ) : (
        <div className="space-y-3">
          {ads.map((ad: Advertisement) => {
            const sponsored = isCurrentlySponsored(ad);
            return (
              <Card key={ad.id} className="border-border">
                <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-foreground truncate">{ad.name}</p>
                      {sponsored ? (
                        <Badge className="bg-primary text-primary-foreground text-[10px]">Sponsored</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] text-muted-foreground">Free</Badge>
                      )}
                    </div>
                    {ad.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{ad.description}</p>}
                    <a href={ad.href} target={ad.isExternal ? "_blank" : undefined} rel="noopener noreferrer" className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-1">
                      {ad.href} {ad.isExternal && <ExternalLink className="w-3 h-3" />}
                    </a>
                    {sponsored && ad.sponsoredUntil && (
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Sponsored until {new Date(ad.sponsoredUntil).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <Button size="sm" variant={sponsored ? "outline" : "default"} onClick={() => setUpgrading(ad)}>
                    {sponsored ? "Extend" : "Upgrade to Sponsored"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {upgrading && <UpgradeDialog ad={upgrading} onClose={() => setUpgrading(null)} />}
    </div>
  );
}
