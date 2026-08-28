/**
 * StartABusiness — entry point for the Business Formation Reference Journey, route: /start-a-business.
 *
 * First screen of HAKI's universal-navigation reference journey ("I want to start a
 * business in Kenya"). HAKI is strictly a navigator here: it explains, compares, and
 * routes citizens to the real official service (BRS/eCitizen/KRA) -- it never submits
 * an application, issues a certificate, or acts as the system of record. That boundary
 * is stated explicitly on this page, not left implicit.
 */
import { useLocation } from "wouter";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Compass, ArrowRight, Building2, ListChecks, MapPin, LogOut } from "lucide-react";

export default function StartABusiness() {
  const [, navigate] = useLocation();

  return (
    <AppLayout>
      <div className="container max-w-3xl mx-auto py-10 space-y-8">
        <div className="space-y-3">
          <p className="text-xs font-display uppercase tracking-wide text-primary">
            Business Formation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            Start a Business in Kenya
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
            HAKI will help you understand your options, choose the right business structure,
            and map out the complete official route — including what you need, what it costs,
            and who handles each step.
          </p>
        </div>

        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-5 flex items-start gap-3">
            <LogOut className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-foreground leading-relaxed">
              <span className="font-semibold">HAKI is your navigator, not the registrar.</span>{" "}
              HAKI explains the journey and hands you off to the real official service — the
              Business Registration Service (BRS) via eCitizen, and Kenya Revenue Authority (KRA)
              for tax registration. HAKI does not submit applications or issue certificates on
              your behalf.
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { icon: Building2, label: "Compare business structures" },
            { icon: ListChecks, label: "See the complete route before you start" },
            { icon: MapPin, label: "Know exactly where to go" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="rounded-xl border border-border bg-card p-4 flex items-start gap-2.5">
              <Icon className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-foreground leading-snug">{label}</p>
            </div>
          ))}
        </div>

        <Button
          size="lg"
          className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={() => navigate("/start-a-business/choose")}
        >
          <Compass className="h-4 w-4" />
          Find the right business structure
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </AppLayout>
  );
}
