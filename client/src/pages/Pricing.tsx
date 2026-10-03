/**
 * Public pricing page -- the five-tier commercial staircase (Starter →
 * Professional → Organization Intelligence → Enterprise → HAKI Intelligence)
 * per HAKI's commercial packages document, 2026-10-02.
 *
 * Plan data (price, copy, features) is read from organizations.getPlans,
 * a real admin-editable table (organization_plans) -- never hardcoded here,
 * since prices are a business decision, not a deploy.
 *
 * Honest about what actually has a working flow today: Starter registers
 * for real; Professional and Organization Intelligence both request through
 * the same real "pending -> admin activates" flow (server/routers/
 * businesses.ts: requestPaidSubscription/startFreeTrial) -- no payment
 * gateway is integrated, so neither ever fabricates a successful charge.
 * Enterprise/HAKI Intelligence are sales-led per the commercial packages
 * document and still route to Support rather than pretending a self-serve
 * checkout exists, consistent with the Honest Data Principle used
 * throughout HAKI.
 */
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Sparkles, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

function ctaHref(ctaType: string): string {
  switch (ctaType) {
    case "register": return "/organizations/register";
    case "oic": return "/business/intelligence/executive-command-center";
    case "support": return "/support";
    default: return "/support";
  }
}

export default function Pricing() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { data: plans, isLoading, isError } = trpc.organizations.getPlans.useQuery();

  // HAKI commercial packages Phase 2: Professional requests through the
  // same real "pending -> admin activates" flow the OIC paywall already
  // used -- no payment gateway, never a fabricated successful charge.
  const subscribeMutation = trpc.businesses.requestPaidSubscription.useMutation({
    onSuccess: () => {
      toast({
        title: "Request received",
        description: "Your Professional subscription request is pending manual payment confirmation. HAKI will activate it once payment is received.",
      });
    },
    onError: (err) => {
      toast({
        title: "Couldn't submit your request",
        description: err.message || "Please try again, or contact support.",
        variant: "destructive",
      });
    },
  });

  const handleCta = (plan: any) => {
    if (plan.ctaType === "subscribe") {
      if (!isAuthenticated) { navigate("/login"); return; }
      subscribeMutation.mutate({ planSlug: plan.slug, plan: "monthly" });
      return;
    }
    navigate(ctaHref(plan.ctaType));
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
      </div>
    );
  }

  if (isError || !plans || plans.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center space-y-2">
        <p className="text-sm font-medium text-foreground">Couldn't load pricing right now.</p>
        <p className="text-xs text-muted-foreground">This is a connection problem, not a sign plans don't exist.</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-widest">
          Organization Packages
        </Badge>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
          Give your organization a trusted digital identity — then understand the world around it.
        </h1>
        <p className="text-sm text-muted-foreground">
          Every organization starts free. Paid tiers add verified presence, analytics and
          progressively deeper organization, market and ecosystem intelligence — never a
          shortcut past genuine relevance in search.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-stretch">
        {plans.map((plan: any, idx: number) => {
          const previous = plans[idx - 1];
          return (
            <Card
              key={plan.slug}
              className={cn(
                "p-5 rounded-2xl border flex flex-col gap-4",
                plan.isPopular ? "border-primary shadow-md relative" : "border-border"
              )}
            >
              {plan.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-wider gap-1 px-2.5 py-1">
                    <Sparkles className="w-3 h-3" /> Most Valuable
                  </Badge>
                </div>
              )}

              <div className="space-y-1">
                <h2 className="text-base font-black text-foreground">{plan.name}</h2>
                <p className="text-[11px] text-muted-foreground leading-snug min-h-[32px]">{plan.tagline}</p>
              </div>

              <div className="text-xl font-black text-foreground">{plan.priceLabel}</div>

              <Button
                className="w-full h-auto min-h-9 py-2 whitespace-normal font-bold text-[11px] uppercase tracking-wide leading-tight"
                variant={plan.isPopular ? "default" : "outline"}
                disabled={plan.ctaType === "subscribe" && subscribeMutation.isPending}
                onClick={() => handleCta(plan)}
              >
                {plan.ctaType === "subscribe" && subscribeMutation.isPending ? "Submitting…" : plan.ctaLabel}
              </Button>

              <div className="space-y-2 pt-2 border-t border-border flex-1">
                {previous && (
                  <p className="text-[11px] font-bold text-foreground">Everything in {previous.name}, plus:</p>
                )}
                <ul className="space-y-1.5">
                  {(plan.features as string[]).map((f) => (
                    <li key={f} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="max-w-3xl mx-auto text-center space-y-2 pt-4 border-t border-border">
        <p className="text-xs text-muted-foreground">
          Paid placement is always labeled <span className="font-bold">Sponsored</span> or{" "}
          <span className="font-bold">Promoted</span>. Organic search results are never for sale —
          ranking is based on service relevance, location, completeness, freshness and verification.
        </p>
        <p className="text-xs text-muted-foreground">
          Verification is never purchased. Paid tiers unlock a faster review workflow, not a
          guaranteed "Verified" badge — see each organization's profile for what HAKI has actually
          confirmed, and against which source.
        </p>
        {!isAuthenticated && (
          <p className="text-xs text-muted-foreground">
            Already manage an organization on HAKI?{" "}
            <Link href="/login" className="font-bold text-primary hover:underline">Sign in</Link> to upgrade.
          </p>
        )}
      </div>
    </div>
  );
}
