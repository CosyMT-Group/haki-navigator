import React, { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { 
  Accessibility, 
  Languages, 
  Eye, 
  Ear, 
  MessageSquare, 
  Info,
  Settings,
  CheckCircle2,
  FileText,
  Video,
  Sparkles
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

export default function AccessibilityHub() {
  const { toast } = useToast();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const humanNavigationContract = useHumanNavigationContract();
  const { accessibilitySettings, updateAccessibilitySettings } = useUserPlatform();
  const { data: profile, isError: isProfileError, refetch } = trpc.accessibility.getInclusionProfile.useQuery();
  const updateProfile = trpc.accessibility.updateInclusionProfile.useMutation({
    onSuccess: () => {
      toast({ title: "Inclusion profile updated" });
      refetch();
    },
    // Previously silent on failure -- the language/reading-level buttons
    // just stayed on their old (stale-cache) selection with zero indication
    // the change didn't actually save.
    onError: (error) => {
      toast({ title: "Couldn't save your preference", description: error.message, variant: "destructive" });
    }
  });
  const [isReportFormOpen, setIsReportFormOpen] = useState(false);
  const [report, setReport] = useState({
    targetType: "digital_service" as "physical_location" | "digital_service" | "journey_step" | "other",
    targetReference: "",
    accessibilityType: "mobility" as "mobility" | "visual" | "hearing" | "cognitive" | "other",
    issueDescription: "",
    suggestedImprovement: "",
  });
  const submitReport = trpc.accessibility.submitReport.useMutation({
    onSuccess: () => {
      setReport({
        targetType: "digital_service",
        targetReference: "",
        accessibilityType: "mobility",
        issueDescription: "",
        suggestedImprovement: "",
      });
      setIsReportFormOpen(false);
      toast({ title: "Barrier report received", description: "Thank you. Your report is recorded for review." });
    },
    onError: (error) => {
      toast({ title: "Barrier report could not be submitted", description: error.message, variant: "destructive" });
    },
  });
  useHumanNavigationDisclosureTelemetry({
    surface: "accessibility_hub",
    enabled: humanNavigationContract.enabled,
  });

  return (

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-10">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary uppercase tracking-wider">
            <Accessibility className="w-3 h-3" />
            Universal Access
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Accessibility & Inclusion</h1>
            <p className="text-muted-foreground text-lg">Customizing Haki Navigator to meet your specific navigation needs.</p>
            {humanNavigationContract.enabled && (
              <GuidanceDisclosure verification="needs_confirmation" availability="online" personalized />
            )}
          </div>
        </header>

        {/* Profile Settings */}
        <section className="space-y-6">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary" />
            Inclusion Profile & WCAG Controls
          </h2>
          <Card className="border-border shadow-none overflow-hidden">
            <CardContent className="p-6 space-y-8">
              {isProfileError && (
                // Without this, a fetch failure silently looked identical to
                // "you have no saved preferences yet" -- the language/level
                // buttons just showed their unselected default state with no
                // indication your real saved choice failed to load.
                <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs">
                  <span className="text-foreground">Couldn't load your saved preferences. What's shown below may not reflect your real settings.</span>
                  <Button variant="outline" size="sm" onClick={() => refetch()} className="shrink-0">Try again</Button>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Languages className="w-4 h-4 text-muted-foreground" />
                    <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Preferred Language</label>
                  </div>
                  <div className="flex gap-2">
                    {['en', 'sw'].map((lang) => (
                      <Button
                        key={lang}
                        variant={profile?.preferredLanguage === lang ? "default" : "outline"}
                        className="flex-1 h-12 font-bold uppercase tracking-wider"
                        onClick={() => updateProfile.mutate({ preferredLanguage: lang })}
                      >
                        {lang === 'en' ? 'English' : 'Kiswahili'}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Content Complexity</label>
                  </div>
                  <div className="flex gap-2">
                    {['basic', 'intermediate'].map((level) => (
                      <Button
                        key={level}
                        variant={profile?.readingLevel === level ? "default" : "outline"}
                        className="flex-1 h-12 font-bold uppercase tracking-wider"
                        onClick={() => updateProfile.mutate({ readingLevel: level as any })}
                      >
                        {level}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Display & Accessibility Switches */}
              <div className="pt-6 border-t border-border space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">WCAG 2.2 AA Client Adjustments</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted">
                    <div>
                      <p className="font-bold text-xs">High Contrast Mode</p>
                      <p className="text-[11px] text-muted-foreground">Increases contrast ratios for low vision</p>
                    </div>
                    <Switch
                      checked={accessibilitySettings.highContrast}
                      onCheckedChange={(checked) => updateAccessibilitySettings({ highContrast: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted">
                    <div>
                      <p className="font-bold text-xs">Large Text Mode</p>
                      <p className="text-[11px] text-muted-foreground">Scales font sizes across all screens</p>
                    </div>
                    <Switch
                      checked={accessibilitySettings.largeText}
                      onCheckedChange={(checked) => updateAccessibilitySettings({ largeText: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted">
                    <div>
                      <p className="font-bold text-xs">Reduce Motion</p>
                      <p className="text-[11px] text-muted-foreground">Disables animations and transitions</p>
                    </div>
                    <Switch
                      checked={accessibilitySettings.reducedMotion}
                      onCheckedChange={(checked) => updateAccessibilitySettings({ reducedMotion: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-muted">
                    <div>
                      <p className="font-bold text-xs">Screen Reader Optimizations</p>
                      <p className="text-[11px] text-muted-foreground">Enhanced ARIA landmarks and live regions</p>
                    </div>
                    <Switch
                      checked={accessibilitySettings.screenReaderOptimized}
                      onCheckedChange={(checked) => updateAccessibilitySettings({ screenReaderOptimized: checked })}
                    />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-primary/10 border border-primary/20 rounded-2xl flex items-start gap-3">
                <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-foreground leading-relaxed">
                  <span className="font-black uppercase tracking-wider mr-2">Personalization:</span>
                  Your profile settings help us prioritize simplified text, audio variants, and specific language content across all journeys and resources.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Support Features */}
        <section className="space-y-6">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Available Assistive Formats
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-border shadow-none hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                  <Eye className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black uppercase tracking-tight text-sm">Visual Support</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">High contrast modes, screen-reader optimized journeys, and braille-ready document exports.</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-none hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                  <Ear className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black uppercase tracking-tight text-sm">Hearing Support</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">Sign language video variants for key institutional procedures and detailed audio transcripts.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Existing canonical capability register — linked from the accessibility surface. */}
        <section className="space-y-4">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <Accessibility className="w-5 h-5 text-primary" />
            Navigation Needs Directory
          </h2>
          <Card className="border-primary/20 bg-primary/5 shadow-none">
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-black uppercase tracking-tight text-sm">User Archetype Directory</h3>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                  Explore the existing public reference for the navigation needs, capabilities, and accessibility considerations Haki Navigator is designed to support. This directory does not classify or label you.
                </p>
              </div>
              <Button asChild variant="outline" className="shrink-0 border-primary/30 bg-background text-primary hover:bg-primary/10 font-bold">
                <Link href="/archetypes">Explore directory</Link>
              </Button>
            </CardContent>
          </Card>
        </section>

        {/* Report an Issue */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-rose-600" />
              Report Accessibility Barriers
            </h2>
          </div>
          <Card className="bg-foreground border-none overflow-hidden rounded-3xl">
            <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2 text-center md:text-left">
                <h3 className="text-xl font-black uppercase tracking-tight text-background">Encountered a barrier?</h3>
                <p className="text-background/70 text-sm max-w-md">Let us know if you face difficulties accessing physical offices or digital services. We advocate for improvements.</p>
              </div>
              {!authLoading && !isAuthenticated ? (
                <Button className="h-14 px-8 bg-background text-foreground hover:bg-background/90 font-black uppercase tracking-wider" onClick={() => window.location.assign(getLoginUrl())}>
                  Sign in to report
                </Button>
              ) : (
                <Button className="h-14 px-8 bg-background text-foreground hover:bg-background/90 font-black uppercase tracking-wider" onClick={() => setIsReportFormOpen((open) => !open)} aria-expanded={isReportFormOpen} aria-controls="accessibility-barrier-report-form">
                  {isReportFormOpen ? "Close report form" : "File Barrier Report"}
                </Button>
              )}
            </CardContent>
          </Card>
          {isReportFormOpen && isAuthenticated && (
            <Card id="accessibility-barrier-report-form" className="border-rose-100 shadow-none">
              <CardContent className="p-6">
                <form className="space-y-5" onSubmit={(event) => {
                  event.preventDefault();
                  submitReport.mutate({
                    targetType: report.targetType,
                    targetReference: report.targetReference.trim(),
                    accessibilityType: report.accessibilityType,
                    issueDescription: report.issueDescription.trim(),
                    suggestedImprovement: report.suggestedImprovement.trim() || undefined,
                  });
                }}>
                  <div className="space-y-1">
                    <h3 className="font-black uppercase tracking-tight text-sm">Tell us what made access difficult</h3>
                    <p className="text-xs text-muted-foreground">Describe a page, journey step, office, or service. Do not include passwords, ID numbers, or other sensitive personal information.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="space-y-2 text-sm font-bold text-foreground" htmlFor="barrier-target-type">Where was the barrier?
                      <select id="barrier-target-type" className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" value={report.targetType} onChange={(event) => setReport((current) => ({ ...current, targetType: event.target.value as typeof current.targetType }))}>
                        <option value="digital_service">Digital service or page</option>
                        <option value="physical_location">Physical location or office</option>
                        <option value="journey_step">Journey step</option>
                        <option value="other">Other</option>
                      </select>
                    </label>
                    <label className="space-y-2 text-sm font-bold text-foreground" htmlFor="barrier-type">Type of accessibility barrier
                      <select id="barrier-type" className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" value={report.accessibilityType} onChange={(event) => setReport((current) => ({ ...current, accessibilityType: event.target.value as typeof current.accessibilityType }))}>
                        <option value="mobility">Mobility or physical access</option>
                        <option value="visual">Visual access</option>
                        <option value="hearing">Hearing access</option>
                        <option value="cognitive">Cognitive or language access</option>
                        <option value="other">Other</option>
                      </select>
                    </label>
                  </div>
                  <label className="block space-y-2 text-sm font-bold text-foreground" htmlFor="barrier-reference">Page, service, office, or location
                    <input id="barrier-reference" required minLength={2} maxLength={500} className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" placeholder="For example: service page URL or office name and county" value={report.targetReference} onChange={(event) => setReport((current) => ({ ...current, targetReference: event.target.value }))} />
                  </label>
                  <label className="block space-y-2 text-sm font-bold text-foreground" htmlFor="barrier-description">What happened?
                    <textarea id="barrier-description" required minLength={10} maxLength={4000} rows={5} className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" placeholder="Describe the barrier and its impact on your ability to access the service." value={report.issueDescription} onChange={(event) => setReport((current) => ({ ...current, issueDescription: event.target.value }))} />
                  </label>
                  <label className="block space-y-2 text-sm font-bold text-foreground" htmlFor="barrier-improvement">Suggested improvement <span className="font-normal text-muted-foreground">(optional)</span>
                    <textarea id="barrier-improvement" maxLength={2000} rows={3} className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" placeholder="What would make this easier to use?" value={report.suggestedImprovement} onChange={(event) => setReport((current) => ({ ...current, suggestedImprovement: event.target.value }))} />
                  </label>
                  <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                    <p className="text-xs text-muted-foreground" role="status" aria-live="polite">{submitReport.isPending ? "Submitting your report…" : "Your report is linked to your signed-in account for follow-up."}</p>
                    <Button type="submit" disabled={submitReport.isPending} className="bg-rose-600 hover:bg-rose-700 font-bold">{submitReport.isPending ? "Submitting…" : "Submit barrier report"}</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
        </section>
      </div>

  );
}
