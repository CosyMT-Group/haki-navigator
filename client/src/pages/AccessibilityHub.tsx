import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  X
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { GuidanceDisclosure } from "@/components/GuidanceDisclosure";
import { useHumanNavigationContract } from "@/hooks/useHumanNavigationContract";
import { useHumanNavigationDisclosureTelemetry } from "@/hooks/useHumanNavigationDisclosureTelemetry";

export default function AccessibilityHub() {
  const { toast } = useToast();
  const humanNavigationContract = useHumanNavigationContract();

  const { data: profile, refetch } = trpc.accessibility.getInclusionProfile.useQuery();
  const updateProfile = trpc.accessibility.updateInclusionProfile.useMutation({
    onSuccess: () => {
      toast({ title: "Inclusion profile updated" });
      refetch();
    }
  });

  useHumanNavigationDisclosureTelemetry({
    surface: "accessibility_hub",
    enabled: humanNavigationContract.enabled,
  });

  // Barrier report form state
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportForm, setReportForm] = useState({
    targetType: "digital_service" as "physical_location" | "digital_service" | "journey_step" | "other",
    targetId: 1,
    accessibilityType: "mobility" as "mobility" | "visual" | "hearing" | "cognitive" | "other",
    issueDescription: "",
    suggestedImprovement: ""
  });

  const submitReport = trpc.accessibility.submitReport.useMutation({
    onSuccess: () => {
      toast({
        title: "Barrier report submitted",
        description: "Thank you. We will review your report and advocate for improvements."
      });
      setShowReportForm(false);
      setReportForm({
        targetType: "digital_service",
        targetId: 1,
        accessibilityType: "mobility",
        issueDescription: "",
        suggestedImprovement: ""
      });
    }
  });

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-10">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 uppercase tracking-wider">
            <Accessibility className="w-3 h-3" />
            Universal Access
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-black uppercase tracking-tight">Accessibility & Inclusion</h1>
            <p className="text-slate-500 text-lg">Customizing Haki Navigator to meet your specific navigation needs.</p>
            {humanNavigationContract.enabled && (
              <GuidanceDisclosure verification="needs_confirmation" availability="online" personalized />
            )}
          </div>
        </header>

        {/* Inclusion Profile */}
        <section className="space-y-6">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            Inclusion Profile
          </h2>
          <Card className="border-slate-200 shadow-none overflow-hidden">
            <CardContent className="p-6 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Languages className="w-4 h-4 text-slate-400" />
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Preferred Language</label>
                  </div>
                  <div className="flex gap-2">
                    {["en", "sw"].map((lang) => (
                      <Button
                        key={lang}
                        variant={profile?.preferredLanguage === lang ? "default" : "outline"}
                        className="flex-1 h-12 font-bold uppercase tracking-wider"
                        onClick={() => updateProfile.mutate({ preferredLanguage: lang })}
                      >
                        {lang === "en" ? "English" : "Kiswahili"}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-400" />
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Content Complexity</label>
                  </div>
                  <div className="flex gap-2">
                    {["basic", "intermediate"].map((level) => (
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

              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-start gap-3">
                <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-indigo-900 leading-relaxed">
                  <span className="font-black uppercase tracking-wider mr-2">Personalization:</span>
                  Your profile settings help us prioritize simplified text, audio variants, and specific language content across all journeys and resources.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Available Assistive Formats */}
        <section className="space-y-6">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Available Assistive Formats
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-slate-200 shadow-none hover:border-indigo-200 transition-colors">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                  <Eye className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black uppercase tracking-tight text-sm">Visual Support</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">High contrast modes, screen-reader optimized journeys, and braille-ready document exports.</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-none hover:border-indigo-200 transition-colors">
              <CardContent className="p-6 flex items-start gap-4">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                  <Ear className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black uppercase tracking-tight text-sm">Hearing Support</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">Sign language video variants for key institutional procedures and detailed audio transcripts.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* User Archetype Directory link */}
        <section className="space-y-4">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <Info className="w-5 h-5 text-indigo-600" />
            Who Does Haki Navigator Serve?
          </h2>
          <Card className="border-indigo-100 shadow-none hover:border-indigo-300 transition-colors">
            <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-black uppercase tracking-tight text-sm">User Archetype Directory</h3>
                <p className="text-xs text-slate-500 leading-relaxed max-w-md">
                  Explore the 30 canonical user archetypes that define Haki Navigator's service coverage — from children and farmers to legal professionals and emergency responders. This is a capability reference, not an identity classifier.
                </p>
              </div>
              <a href="/archetypes" className="shrink-0">
                <Button variant="outline" className="font-black uppercase tracking-wider border-indigo-200 text-indigo-700 hover:bg-indigo-50">
                  View Archetype Directory
                </Button>
              </a>
            </CardContent>
          </Card>
        </section>

        {/* Report Accessibility Barriers */}
        <section className="space-y-6">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-rose-600" />
            Report Accessibility Barriers
          </h2>

          {!showReportForm ? (
            <Card className="bg-slate-900 border-none overflow-hidden rounded-3xl">
              <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-2 text-center md:text-left">
                  <h3 className="text-xl font-black uppercase tracking-tight text-white">Encountered a barrier?</h3>
                  <p className="text-slate-400 text-sm max-w-md">Let us know if you face difficulties accessing physical offices or digital services. We advocate for improvements.</p>
                </div>
                <Button
                  onClick={() => setShowReportForm(true)}
                  className="h-14 px-8 bg-white text-slate-900 hover:bg-slate-100 font-black uppercase tracking-wider"
                >
                  File Barrier Report
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-rose-100 shadow-none">
              <CardContent className="p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-black uppercase tracking-tight text-sm">Barrier Report Form</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowReportForm(false)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Barrier Type</label>
                    <Select
                      value={reportForm.targetType}
                      onValueChange={(v) => setReportForm(f => ({ ...f, targetType: v as any }))}
                    >
                      <SelectTrigger className="h-11 font-bold text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="physical_location">Physical Location</SelectItem>
                        <SelectItem value="digital_service">Digital Service</SelectItem>
                        <SelectItem value="journey_step">Journey Step</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Accessibility Category</label>
                    <Select
                      value={reportForm.accessibilityType}
                      onValueChange={(v) => setReportForm(f => ({ ...f, accessibilityType: v as any }))}
                    >
                      <SelectTrigger className="h-11 font-bold text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mobility">Mobility</SelectItem>
                        <SelectItem value="visual">Visual</SelectItem>
                        <SelectItem value="hearing">Hearing</SelectItem>
                        <SelectItem value="cognitive">Cognitive</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Describe the barrier *</label>
                  <Textarea
                    placeholder="Describe the accessibility barrier you encountered..."
                    className="min-h-[100px] resize-none text-sm"
                    value={reportForm.issueDescription}
                    onChange={(e) => setReportForm(f => ({ ...f, issueDescription: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Suggested improvement (optional)</label>
                  <Textarea
                    placeholder="How could this be improved?"
                    className="min-h-[80px] resize-none text-sm"
                    value={reportForm.suggestedImprovement}
                    onChange={(e) => setReportForm(f => ({ ...f, suggestedImprovement: e.target.value }))}
                  />
                </div>

                <Button
                  onClick={() => submitReport.mutate(reportForm)}
                  disabled={reportForm.issueDescription.trim().length < 10 || submitReport.isPending}
                  className="w-full h-12 bg-rose-600 hover:bg-rose-700 font-black uppercase tracking-wider"
                >
                  {submitReport.isPending ? "Submitting..." : "Submit Report"}
                </Button>
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
