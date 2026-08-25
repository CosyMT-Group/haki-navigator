import React, { useState } from "react";
import AppLayout from "../components/AppLayout";
import { trpc } from "../lib/trpc";
import {
  ShieldAlert,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Clock,
  Sparkles,
  BookOpen,
  Building,
  Home,
  Briefcase,
  Activity,
  GraduationCap,
  Users,
  Plane,
  CreditCard,
  MapPin,
  Wheat,
  Lock,
  Shield,
  ArrowRight,
  Info,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type DomainCategory } from "../../../shared/preventive";

const ICON_MAP: Record<string, React.ReactNode> = {
  Home: <Home className="w-5 h-5 text-indigo-600" />,
  Briefcase: <Briefcase className="w-5 h-5 text-blue-600" />,
  Building: <Building className="w-5 h-5 text-amber-600" />,
  Activity: <Activity className="w-5 h-5 text-rose-600" />,
  GraduationCap: <GraduationCap className="w-5 h-5 text-emerald-600" />,
  Users: <Users className="w-5 h-5 text-purple-600" />,
  Plane: <Plane className="w-5 h-5 text-sky-600" />,
  CreditCard: <CreditCard className="w-5 h-5 text-emerald-600" />,
  MapPin: <MapPin className="w-5 h-5 text-red-600" />,
  Wheat: <Wheat className="w-5 h-5 text-lime-600" />,
  Lock: <Lock className="w-5 h-5 text-cyan-600" />,
  Shield: <Shield className="w-5 h-5 text-teal-600" />,
};

export default function PreventiveGuidance() {
  const [selectedDomainKey, setSelectedDomainKey] = useState<string>("property");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [aiQuery, setAiQuery] = useState<string>("");

  const { data: domains, isLoading } = trpc.situation.listPreventiveDomains.useQuery();
  const { data: selectedDomain } = trpc.situation.getPreventiveGuidanceByDomain.useQuery(
    { domain: selectedDomainKey },
    { enabled: Boolean(selectedDomainKey) }
  );

  const proactiveAiMutation = trpc.situation.getProactivePreventiveAI.useMutation();

  const handleProactiveAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    proactiveAiMutation.mutate({
      queryText: aiQuery,
      domain: selectedDomainKey,
    });
  };

  const filteredDomains = domains?.filter(
    (d) =>
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.beforeYouBegin.governingLaws.some((l) => l.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Banner */}
        <div className="bg-gradient-to-r from-teal-900 via-emerald-800 to-teal-950 text-white rounded-2xl p-6 md:p-10 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <ShieldAlert className="w-64 h-64" />
          </div>
          <div className="relative z-10 max-w-3xl space-y-4">
            <Badge className="bg-teal-500/20 text-teal-300 border-teal-400/30 px-3 py-1 text-xs uppercase tracking-wider">
              Phase 5 — Human Navigation Infrastructure
            </Badge>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Preventive Guidance & Risk Intelligence
            </h1>
            <p className="text-teal-100/90 text-sm sm:text-base leading-relaxed">
              Before you sign a contract, pay a deposit, or begin a major life journey in Kenya, verify legal requirements, identify potential risks, and follow step-by-step statutory preparation checklists.
            </p>
          </div>
        </div>

        {/* AI Proactive Risk Consultation Bar */}
        <Card className="border-teal-200 bg-teal-50/50 dark:bg-teal-950/20 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2 text-teal-900 dark:text-teal-100">
              <Sparkles className="w-5 h-5 text-teal-600" />
              Proactive AI Assistant — "What should I know before I do this?"
            </CardTitle>
            <CardDescription>
              Ask HAKI AI about any upcoming lease, job offer, land purchase, business registration, or loan application to get instant grounded risk intelligence.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProactiveAsk} className="flex gap-2">
              <Input
                placeholder="e.g. What should I check before paying a deposit for land in Naivasha?"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                className="bg-white dark:bg-gray-900 border-teal-200 focus:ring-teal-500"
              />
              <Button type="submit" disabled={proactiveAiMutation.isPending} className="bg-teal-700 hover:bg-teal-800 text-white gap-2">
                {proactiveAiMutation.isPending ? "Analyzing..." : "Analyze Risks"}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </form>

            {proactiveAiMutation.data && (
              <div className="mt-4 p-4 bg-white dark:bg-gray-900 rounded-lg border border-teal-200 space-y-3">
                <div className="flex items-center gap-2 text-teal-800 dark:text-teal-300 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-teal-600" />
                  Grounded Proactive Advice ({proactiveAiMutation.data.domain?.title}):
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line leading-relaxed">
                  {proactiveAiMutation.data.aiAdvice}
                </p>
                {proactiveAiMutation.data.matchingRisks.length > 0 && (
                  <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      Key Statutory Risks Identified:
                    </span>
                    <ul className="mt-1 space-y-1 text-xs text-gray-600 dark:text-gray-400">
                      {proactiveAiMutation.data.matchingRisks.slice(0, 3).map((r, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                          <span>
                            <strong>{r.title}</strong>: {r.preventiveMitigation} ({r.statutoryGrounding})
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Domain Selector Grid */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                Major Life Journeys & Risk Libraries
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Explore structured preventive intelligence across 12 canonical life domains in Kenya.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
              <Input
                placeholder="Filter domains..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filteredDomains?.map((domain) => {
              const isSelected = domain.domainKey === selectedDomainKey;
              return (
                <button
                  key={domain.domainKey}
                  onClick={() => setSelectedDomainKey(domain.domainKey)}
                  className={`p-3.5 rounded-xl border text-left transition-all flex flex-col items-start justify-between gap-2 h-28 ${
                    isSelected
                      ? "bg-teal-700 text-white border-teal-700 shadow-md ring-2 ring-teal-500/30"
                      : "bg-white dark:bg-gray-900 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-800 hover:border-teal-400 dark:hover:border-teal-600"
                  }`}
                >
                  <div className={`p-2 rounded-lg ${isSelected ? "bg-white/20 text-white" : "bg-teal-50 dark:bg-teal-950/50"}`}>
                    {ICON_MAP[domain.iconName] || <BookOpen className="w-5 h-5" />}
                  </div>
                  <div>
                    <span className="font-semibold text-xs leading-snug line-clamp-2">{domain.title}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Domain Detailed Workspace */}
        {selectedDomain && (
          <div className="space-y-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-teal-100 dark:bg-teal-950 rounded-xl">
                  {ICON_MAP[selectedDomain.iconName] || <BookOpen className="w-6 h-6 text-teal-600" />}
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                    {selectedDomain.title}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {selectedDomain.description}
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="border-teal-500 text-teal-700 dark:text-teal-400 self-start md:self-auto">
                {selectedDomain.riskIntelligence.legalRisks.length} Verified Legal Risks
              </Badge>
            </div>

            <Tabs defaultValue="before" className="w-full space-y-6">
              <TabsList className="bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                <TabsTrigger value="before" className="gap-2">
                  <Info className="w-4 h-4" />
                  Before You Begin
                </TabsTrigger>
                <TabsTrigger value="risks" className="gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Risk Intelligence
                </TabsTrigger>
                <TabsTrigger value="checklists" className="gap-2">
                  <FileCheck className="w-4 h-4 text-teal-500" />
                  Preventive Checklists
                </TabsTrigger>
                <TabsTrigger value="early_warning" className="gap-2">
                  <Clock className="w-4 h-4 text-blue-500" />
                  Early Warning Intelligence
                </TabsTrigger>
              </TabsList>

              {/* Tab 1: Before You Begin */}
              <TabsContent value="before" className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="border-teal-100 dark:border-teal-900">
                    <CardHeader>
                      <CardTitle className="text-base text-teal-900 dark:text-teal-200">
                        Essential Golden Rules
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2.5">
                        {selectedDomain.beforeYouBegin.essentialRules.map((rule, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                            <CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                            <span>{rule}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card className="border-blue-100 dark:border-blue-900">
                    <CardHeader>
                      <CardTitle className="text-base text-blue-900 dark:text-blue-200">
                        Constitutional Basis & Governing Laws
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-lg text-xs text-blue-900 dark:text-blue-200 font-medium leading-relaxed">
                        {selectedDomain.beforeYouBegin.constitutionalBasis}
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
                          Key Acts & Statutes:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedDomain.beforeYouBegin.governingLaws.map((law, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs bg-gray-100 dark:bg-gray-800">
                              {law}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Overlooked Rights & Common Mistakes */}
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="border-emerald-100 dark:border-emerald-900 bg-emerald-50/20">
                    <CardHeader>
                      <CardTitle className="text-base text-emerald-900 dark:text-emerald-200">
                        Frequently Overlooked Rights
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {selectedDomain.riskIntelligence.overlookedRights.map((right, idx) => (
                          <li key={idx} className="text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                            <span>{right}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card className="border-rose-100 dark:border-rose-900 bg-rose-50/20">
                    <CardHeader>
                      <CardTitle className="text-base text-rose-900 dark:text-rose-200">
                        Common Citizen Mistakes to Avoid
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2">
                        {selectedDomain.riskIntelligence.commonMistakes.map((mistake, idx) => (
                          <li key={idx} className="text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                            <span>{mistake}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Tab 2: Risk Intelligence */}
              <TabsContent value="risks" className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  {[
                    ...selectedDomain.riskIntelligence.legalRisks,
                    ...selectedDomain.riskIntelligence.administrativeRisks,
                    ...selectedDomain.riskIntelligence.financialRisks,
                    ...selectedDomain.riskIntelligence.fraudRisks,
                    ...selectedDomain.riskIntelligence.complianceRisks,
                  ].map((risk) => (
                    <Card key={risk.riskId} className="border-gray-200 dark:border-gray-800 hover:border-amber-300 transition-colors">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            className={
                              risk.severity === "critical"
                                ? "bg-red-600 text-white"
                                : risk.severity === "high"
                                ? "bg-amber-600 text-white"
                                : "bg-blue-600 text-white"
                            }
                          >
                            {risk.category.toUpperCase()} • {risk.severity.toUpperCase()}
                          </Badge>
                          <span className="text-xs text-gray-400">{risk.riskId}</span>
                        </div>
                        <CardTitle className="text-base text-gray-900 dark:text-gray-100 mt-2">
                          {risk.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 text-xs">
                        <p className="text-gray-600 dark:text-gray-400 leading-relaxed">{risk.description}</p>
                        <div className="p-2.5 bg-gray-50 dark:bg-gray-800/60 rounded-lg space-y-1">
                          <div className="text-gray-500 font-medium">Statutory Grounding:</div>
                          <div className="text-gray-800 dark:text-gray-200 font-semibold">{risk.statutoryGrounding}</div>
                        </div>
                        <div className="p-2.5 bg-teal-50 dark:bg-teal-950/40 rounded-lg border border-teal-100 dark:border-teal-900/40 space-y-1">
                          <div className="text-teal-700 dark:text-teal-400 font-medium">Preventive Mitigation:</div>
                          <div className="text-teal-900 dark:text-teal-200">{risk.preventiveMitigation}</div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              {/* Tab 3: Preventive Checklists */}
              <TabsContent value="checklists" className="space-y-6">
                {selectedDomain.preventiveChecklists.map((chk) => (
                  <Card key={chk.checklistId} className="border-teal-200 dark:border-teal-900">
                    <CardHeader className="bg-teal-50/50 dark:bg-teal-950/30 rounded-t-xl">
                      <CardTitle className="text-lg text-teal-950 dark:text-teal-100">
                        {chk.title}
                      </CardTitle>
                      <CardDescription className="text-teal-800 dark:text-teal-300">
                        {chk.purpose}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-6">
                      <div className="grid md:grid-cols-2 gap-6">
                        {/* Documents */}
                        <div>
                          <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                            <FileCheck className="w-4 h-4 text-teal-600" />
                            Required Documents:
                          </h4>
                          <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300">
                            {chk.requiredDocuments.map((doc, i) => (
                              <li key={i} className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                                <span>{doc}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Statutory Fees & Timelines */}
                        <div>
                          <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-emerald-600" />
                            Statutory Fees & Timelines:
                          </h4>
                          <div className="space-y-2 text-xs">
                            {chk.feesAndCharges.map((fee, i) => (
                              <div key={i} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded">
                                <span>{fee.item}</span>
                                <Badge variant="secondary" className="font-mono">{fee.amount}</Badge>
                              </div>
                            ))}
                            <div className="p-2 bg-blue-50 dark:bg-blue-950/40 rounded text-blue-900 dark:text-blue-200">
                              <strong>Expected Timeline:</strong> {chk.timelines}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Step by Step Preparation */}
                      <div>
                        <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-3">
                          Step-by-Step Preparation Protocol:
                        </h4>
                        <div className="space-y-3">
                          {chk.preparationSteps.map((st) => (
                            <div key={st.stepNumber} className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-100 dark:border-gray-800">
                              <span className="w-6 h-6 rounded-full bg-teal-700 text-white flex items-center justify-center text-xs font-bold shrink-0">
                                {st.stepNumber}
                              </span>
                              <div className="space-y-1 text-xs">
                                <p className="font-semibold text-gray-900 dark:text-gray-100">{st.action}</p>
                                <p className="text-gray-500 dark:text-gray-400">Pro Tip: {st.tip}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Tab 4: Early Warning Intelligence */}
              <TabsContent value="early_warning" className="space-y-4">
                {selectedDomain.earlyWarningIntelligence.map((warn) => (
                  <Card key={warn.alertId} className="border-amber-200 bg-amber-50/30 dark:bg-amber-950/20">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <Badge className="bg-amber-600 text-white">
                          EARLY WARNING • {warn.alertType.toUpperCase()}
                        </Badge>
                        <span className="text-xs text-amber-800 dark:text-amber-300 font-mono">
                          Window: {warn.timeframeWindow}
                        </span>
                      </div>
                      <CardTitle className="text-base text-gray-900 dark:text-gray-100 mt-2 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-amber-600" />
                        Trigger: {warn.triggerCondition}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs">
                      <div className="p-3 bg-white dark:bg-gray-900 rounded-lg border border-amber-200 dark:border-amber-900/50 text-gray-800 dark:text-gray-200">
                        <strong>Warning Alert:</strong> {warn.warningMessage}
                      </div>
                      <div className="grid md:grid-cols-2 gap-3">
                        <div className="p-3 bg-teal-50 dark:bg-teal-950/40 rounded-lg text-teal-900 dark:text-teal-200">
                          <strong>Recommended Action:</strong> {warn.recommendedAction}
                        </div>
                        <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-lg text-rose-900 dark:text-rose-200">
                          <strong>Consequence of Delay:</strong> {warn.consequenceOfDelay}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
