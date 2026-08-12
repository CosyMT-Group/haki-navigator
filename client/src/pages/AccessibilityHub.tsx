import React, { useState } from "react";
import { Link } from "wouter";
import AppLayout from "@/components/AppLayout";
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

export default function AccessibilityHub() {
  const { toast } = useToast();
  const humanNavigationContract = useHumanNavigationContract();
  const { accessibilitySettings, updateAccessibilitySettings } = useUserPlatform();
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

        {/* Profile Settings */}
        <section className="space-y-6">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            Inclusion Profile & WCAG Controls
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
                    <FileText className="w-4 h-4 text-slate-400" />
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400">Content Complexity</label>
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
              <div className="pt-6 border-t border-slate-100 space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">WCAG 2.2 AA Client Adjustments</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <div>
                      <p className="font-bold text-xs">High Contrast Mode</p>
                      <p className="text-[11px] text-slate-500">Increases contrast ratios for low vision</p>
                    </div>
                    <Switch
                      checked={accessibilitySettings.highContrast}
                      onCheckedChange={(checked) => updateAccessibilitySettings({ highContrast: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <div>
                      <p className="font-bold text-xs">Large Text Mode</p>
                      <p className="text-[11px] text-slate-500">Scales font sizes across all screens</p>
                    </div>
                    <Switch
                      checked={accessibilitySettings.largeText}
                      onCheckedChange={(checked) => updateAccessibilitySettings({ largeText: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <div>
                      <p className="font-bold text-xs">Reduce Motion</p>
                      <p className="text-[11px] text-slate-500">Disables animations and transitions</p>
                    </div>
                    <Switch
                      checked={accessibilitySettings.reducedMotion}
                      onCheckedChange={(checked) => updateAccessibilitySettings({ reducedMotion: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <div>
                      <p className="font-bold text-xs">Screen Reader Optimizations</p>
                      <p className="text-[11px] text-slate-500">Enhanced ARIA landmarks and live regions</p>
                    </div>
                    <Switch
                      checked={accessibilitySettings.screenReaderOptimized}
                      onCheckedChange={(checked) => updateAccessibilitySettings({ screenReaderOptimized: checked })}
                    />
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

        {/* Support Features */}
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

        {/* Existing canonical capability register — linked from the accessibility surface. */}
        <section className="space-y-4">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            <Accessibility className="w-5 h-5 text-indigo-600" />
            Navigation Needs Directory
          </h2>
          <Card className="border-indigo-100 bg-indigo-50/40 shadow-none">
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-black uppercase tracking-tight text-sm">User Archetype Directory</h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                  Explore the existing public reference for the navigation needs, capabilities, and accessibility considerations Haki Navigator is designed to support. This directory does not classify or label you.
                </p>
              </div>
              <Button asChild variant="outline" className="shrink-0 border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-100 font-bold">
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
          <Card className="bg-slate-900 border-none overflow-hidden rounded-3xl">
            <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2 text-center md:text-left">
                <h3 className="text-xl font-black uppercase tracking-tight text-white">Encountered a barrier?</h3>
                <p className="text-slate-400 text-sm max-w-md">Let us know if you face difficulties accessing physical offices or digital services. We advocate for improvements.</p>
              </div>
              <Button className="h-14 px-8 bg-white text-slate-900 hover:bg-slate-100 font-black uppercase tracking-wider">
                File Barrier Report
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
