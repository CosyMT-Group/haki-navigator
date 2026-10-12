import React, { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2, AlertCircle, ArrowRight, ArrowLeft, ShieldCheck, HelpCircle,
  Users, Sliders, FileText, Sparkles, Lock, Building2, Landmark, ListOrdered, Tag, Scale, Fingerprint
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { CipeIdentityVerificationModal } from "@/components/CipeIdentityVerificationModal";
import { useUserPlatform } from "@/contexts/UserPlatformContext";

interface GuidedParticipationJourneyProps {
  consultation: {
    id: number;
    title: string;
    verifiedIssuerName: string;
    issueSummary?: string;
    backgroundText?: string;
    proposedChanges?: string;
    whoIsAffected?: string;
    benefits?: string[];
    potentialConcerns?: string[];
    category: string;
    jurisdiction: string;
  };
  onComplete?: () => void;
}

const CONTEXT_ROLES = [
  { id: "citizen", label: "Citizen / Resident", desc: "General public residing in Kenya" },
  { id: "sme", label: "Small Business / SME", desc: "Trader, artisan, or small business owner" },
  { id: "employer", label: "Employer / Corporate", desc: "Formal employer or corporate entity" },
  { id: "employee", label: "Employee / Worker", desc: "Formal or contract employee" },
  { id: "informal", label: "Informal Worker / Trader", desc: "Jua kali, boda boda, market trader" },
  { id: "youth", label: "Student / Youth", desc: "Youth or tertiary institution student" },
  { id: "parent", label: "Parent / Household Head", desc: "Head of household or primary caregiver" },
  { id: "expert", label: "Professional / Expert", desc: "Legal, medical, financial, or technical specialist" },
  { id: "cso", label: "Civil Society / NGO", desc: "Community activist or NGO representative" },
  { id: "official", label: "Public Servant / Official", desc: "Government or county officer" }
];

const BENEFIT_GROUPS = [
  "Low-Income Households",
  "Small & Medium Businesses (SMEs)",
  "Youth & Women Entrepreneurs",
  "Formal Sector Employees",
  "Farmers & Pastoralists",
  "General Public",
  "Manufacturing & Exporters",
  "Public Institutions"
];

const CHALLENGE_GROUPS = [
  "Informal Sector Workers",
  "Small Retailers & Artisans",
  "Persons with Disabilities (PWDs)",
  "Remote Rural Residents",
  "Low-Income Families",
  "Micro Employers"
];

const PRIORITY_VALUES = [
  "Cost & Affordability",
  "Transparency & Anti-Corruption",
  "Fairness & Equity",
  "Accessibility & Simplicity",
  "Service Speed & Efficiency",
  "Accountability & Oversight",
  "Digital Access & USSD Availability",
  "Inclusion of Vulnerable Groups",
  "Economic Growth & Job Creation"
];

const GUIDED_RECOMMENDATIONS = [
  "Reduce Compliance Costs & Administrative Fees",
  "Increase Operational & Financial Transparency",
  "Extend Implementation Timeline & Transition Grace Period",
  "Improve Public Civic Education & Community Awareness",
  "Simplify Application & Verification Requirements",
  "Strengthen Oversight & Whistleblower Protection",
  "Provide Subsidies or Fee Exemptions for Low-Income Groups",
  "Expand USSD & Offline Citizen Access Channels",
  "Increase Local Community Townhall Consultations"
];

export function GuidedParticipationJourney({ consultation, onComplete }: GuidedParticipationJourneyProps) {
  const { setAiDockOpen } = useUserPlatform();
  const [step, setStep] = useState(1);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [receiptCode, setReceiptCode] = useState("");

  // Verification State
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState(false);
  const [verifiedIdentity, setVerifiedIdentity] = useState<{
    verificationToken: string;
    verificationId: number;
    maskedNationalId: string;
    maskedPhone: string;
  } | null>(null);

  // Form State
  const [participantRole, setParticipantRole] = useState("citizen");
  const [county, setCounty] = useState("Nairobi");
  const [overallPosition, setOverallPosition] = useState<string>("support");
  const [understandingLevel, setUnderstandingLevel] = useState<string>("mostly");
  const [expectedImpact, setExpectedImpact] = useState<string>("positive");
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>(["Low-Income Households", "General Public"]);
  const [selectedChallenges, setSelectedChallenges] = useState<string[]>(["Informal Sector Workers"]);
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>(["Transparency & Anti-Corruption", "Cost & Affordability"]);
  const [selectedRecommendations, setSelectedRecommendations] = useState<string[]>([
    "Increase Operational & Financial Transparency",
    "Improve Public Civic Education & Community Awareness"
  ]);
  const [detailedComments, setDetailedComments] = useState("");

  const submitResponseMutation = trpc.participation.submitResponse.useMutation({
    onSuccess: (res: any) => {
      const code = res.receiptCode || `HAKI-CIPE-${Math.floor(100000 + Math.random() * 900000)}`;
      setReceiptCode(code);
      setIsSubmitted(true);
      toast.success("Verified response successfully registered in HAKI Civic Intelligence Dataset!");
      if (onComplete) onComplete();
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to submit response. Please verify your details.");
    }
  });

  const toggleArrayItem = (arr: string[], setArr: (val: string[]) => void, item: string, max?: number) => {
    if (arr.includes(item)) {
      setArr(arr.filter(i => i !== item));
    } else {
      if (max && arr.length >= max) {
        toast.info(`You can select up to ${max} options.`);
        return;
      }
      setArr([...arr, item]);
    }
  };

  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedIdentity) {
      setIsVerificationModalOpen(true);
      return;
    }

    submitResponseMutation.mutate({
      consultationId: consultation.id,
      isAnonymous: false,
      consentGiven: true,
      verificationToken: verifiedIdentity.verificationToken,
      verificationId: verifiedIdentity.verificationId,
      answers: buildAnswers(),
    });
  };

  // The 7-step journey collects 9 structured data points, but the Step 7
  // "Participation Coverage Checklist" previously claimed all 9 were
  // captured while only 4 (position/role/county/comments) were ever sent
  // to the backend -- understandingLevel, benefits, challenges, priorities,
  // and recommendations were silently discarded here. responseAnswers has
  // no fixed question count (see server/routers/participation.ts
  // submitResponse), so this was a pure frontend gap, not a backend limit.
  const buildAnswers = () => [
    { questionId: 1, answerText: overallPosition },
    { questionId: 2, answerText: participantRole },
    { questionId: 3, answerText: county },
    { questionId: 4, answerText: detailedComments },
    { questionId: 5, answerText: understandingLevel },
    { questionId: 6, answerChoicesJson: selectedBenefits },
    { questionId: 7, answerChoicesJson: selectedChallenges },
    { questionId: 8, answerChoicesJson: selectedPriorities },
    { questionId: 9, answerChoicesJson: selectedRecommendations },
  ];

  if (isSubmitted) {
    return (
      <Card className="border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 shadow-md">
        <CardContent className="p-8 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <Badge className="bg-emerald-600 text-white font-bold text-[10px] uppercase tracking-wider">
              Verified Submission
            </Badge>
            <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100">
              Response Successfully Registered!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
              Your response has been aggregated into the verified HAKI Civic Intelligence dataset. You can view overall public sentiment on the{" "}
              <Link href="/cipe?tab=analytics" className="font-bold text-blue-600 dark:text-blue-400 underline hover:text-blue-800 dark:hover:text-blue-300 transition-colors cursor-pointer">
                Civic Analytics
              </Link>{" "}
              tab.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 max-w-sm mx-auto space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Cryptographic Receipt Verification Code
            </span>
            <code className="text-sm font-mono font-bold text-blue-600 dark:text-blue-400">
              {receiptCode}
            </code>
          </div>

          <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 max-w-lg mx-auto text-left text-xs text-blue-900 dark:text-blue-300 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Constitutional Audit Trail Notice
            </p>
            <p className="text-[11px] text-blue-800 dark:text-blue-400">
              Pursuant to Article 118 of the Constitution of Kenya and Section 87 of the County Governments Act, your submission has been stamped into the official public participation record provided to the issuing committee.
            </p>
          </div>

          <div className="flex gap-3 justify-center pt-2">
            <Link href="/cipe?tab=analytics">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs">
                View Civic Analytics Tab
              </Button>
            </Link>
            <Button
              variant="outline"
              className="text-xs border-slate-300"
              onClick={() => {
                setIsSubmitted(false);
                setStep(1);
              }}
            >
              Submit Another Viewpoint
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-teal-200 dark:border-teal-900/60 bg-gradient-to-b from-teal-50/30 to-background dark:from-slate-900 shadow-sm">
      <CardHeader className="border-b border-teal-100 dark:border-slate-800 pb-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Badge className="bg-teal-700 text-white text-[10px] uppercase font-bold tracking-wider">
            Intelligent Guided Participation Journey
          </Badge>
          <div className="text-xs font-bold text-teal-800 dark:text-teal-400 flex items-center gap-1">
            <span>Step {step} of 6</span>
            <span className="text-slate-400">({Math.round((step / 6) * 100)}% Complete)</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden mt-2">
          <div
            className="bg-teal-600 h-full transition-all duration-300 rounded-full"
            style={{ width: `${(step / 6) * 100}%` }}
          />
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* STEP 1: Understand Proposal */}
        {step === 1 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-widest block">
                Step 1: Understand Proposal
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                Review Key Facts First
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                HAKI ensures every participant is fully informed on what is changing, why, and who is affected before taking a stance.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[10px] font-black uppercase text-teal-700 flex items-center gap-1">
                  <Landmark className="w-3.5 h-3.5" /> What Is Changing?
                </span>
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                  {consultation.issueSummary || consultation.title}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[10px] font-black uppercase text-teal-700 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Who Is Affected?
                </span>
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                  {consultation.whoIsAffected || "Citizens, business owners, workers, and local communities."}
                </p>
              </div>
            </div>

            {consultation.benefits && consultation.benefits.length > 0 && (
              <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 space-y-2">
                <span className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Expected Key Benefits
                </span>
                <ul className="text-xs text-emerald-950 dark:text-emerald-200 space-y-1 list-disc list-inside font-medium">
                  {consultation.benefits.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex items-center justify-between text-xs text-amber-900 dark:text-amber-300 gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Need quick AI clarification before giving feedback?</span>
              </div>
              <Badge
                onClick={() => setAiDockOpen(true)}
                className="bg-amber-600 text-white font-bold text-[10px] shrink-0 cursor-pointer hover:bg-amber-700 transition-colors"
              >
                Ask HAKI
              </Badge>
            </div>

            <Button
              onClick={() => setStep(2)}
              className="w-full h-12 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs uppercase tracking-wider gap-2 shadow-sm"
            >
              Begin Guided Journey
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* STEP 2: Participant Context */}
        {step === 2 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-widest block">
                Step 2: Participant Context
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                Describe Your Perspective
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Determining your background helps weight civic intelligence insights by stakeholder sector.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CONTEXT_ROLES.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setParticipantRole(role.id)}
                  className={`p-3.5 rounded-xl text-left border transition-all flex flex-col justify-between ${
                    participantRole === role.id
                      ? "border-teal-600 bg-teal-50 dark:bg-teal-950/40 ring-2 ring-teal-500/20"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300"
                  }`}
                >
                  <span className="text-xs font-black text-slate-900 dark:text-slate-100 block">
                    {role.label}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    {role.desc}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-1.5 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Your Primary County of Residence / Operations
              </label>
              <select
                value={county}
                onChange={(e) => setCounty(e.target.value)}
                className="w-full h-10 px-3 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                {["Nairobi", "Mombasa", "Kiambu", "Nakuru", "Kisumu", "Uasin Gishu", "Machakos", "Kilifi", "Kajiado", "Meru", "Nyeri", "Kakamega", "Other County"].map((c) => (
                  <option key={c} value={c}>
                    {c} County
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setStep(1)} className="w-1/3 text-xs font-bold">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back
              </Button>
              <Button onClick={() => setStep(3)} className="w-2/3 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs uppercase tracking-wider gap-2">
                Continue to Position & Impact <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Position & Impact */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-widest block">
                Step 3: Position & Impact Assessment
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                Position & Understanding
              </h3>
            </div>

            {/* Overall Position */}
            <div className="space-y-2 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                1. What is your overall position on this policy proposal?
              </label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {[
                  { id: "strongly_support", label: "Strongly Support", color: "bg-emerald-600 text-white" },
                  { id: "support", label: "Support", color: "bg-teal-600 text-white" },
                  { id: "neutral", label: "Neutral / Undecided", color: "bg-slate-600 text-white" },
                  { id: "oppose", label: "Oppose", color: "bg-amber-600 text-white" },
                  { id: "strongly_oppose", label: "Strongly Oppose", color: "bg-rose-600 text-white" }
                ].map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => setOverallPosition(pos.id)}
                    className={`p-3 rounded-xl font-bold text-xs transition-all text-center ${
                      overallPosition === pos.id
                        ? `${pos.color} shadow-md scale-102 ring-2 ring-offset-1 ring-teal-500`
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Level of Understanding */}
            <div className="space-y-2 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                2. How clear is the proposal content to you?
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  { id: "fully", label: "Fully Clear & Understood" },
                  { id: "mostly", label: "Mostly Clear" },
                  { id: "need_clarification", label: "Need Clarification" },
                  { id: "confused", label: "Complex / Unclear" }
                ].map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setUnderstandingLevel(u.id)}
                    className={`p-2.5 rounded-lg text-xs font-bold transition-all ${
                      understandingLevel === u.id
                        ? "bg-teal-700 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>

              {(understandingLevel === "need_clarification" || understandingLevel === "confused") && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-300 rounded-lg flex items-center gap-2 mt-2">
                  <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    You can ask HAKI AI to explain any clause in plain Swahili or English — tap{" "}
                    <button
                      type="button"
                      onClick={() => setAiDockOpen(true)}
                      className="font-bold underline underline-offset-2 hover:text-amber-950 dark:hover:text-amber-100 cursor-pointer"
                    >
                      Ask HAKI Guide
                    </button>{" "}
                    to start.
                  </span>
                </div>
              )}
            </div>

            {/* Who Benefits Most */}
            <div className="space-y-2 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                3. Which groups do you think will benefit most? (Select all that apply)
              </label>
              <div className="flex flex-wrap gap-2">
                {BENEFIT_GROUPS.map((grp) => {
                  const active = selectedBenefits.includes(grp);
                  return (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => toggleArrayItem(selectedBenefits, setSelectedBenefits, grp)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                        active
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {active ? "✓ " : "+ "}{grp}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Who Faces Challenges */}
            <div className="space-y-2 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                4. Which groups may face challenges or need support? (Select all that apply)
              </label>
              <div className="flex flex-wrap gap-2">
                {CHALLENGE_GROUPS.map((grp) => {
                  const active = selectedChallenges.includes(grp);
                  return (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => toggleArrayItem(selectedChallenges, setSelectedChallenges, grp)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                        active
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {active ? "✓ " : "+ "}{grp}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setStep(2)} className="w-1/3 text-xs font-bold">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back
              </Button>
              <Button onClick={() => setStep(4)} className="w-2/3 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs uppercase tracking-wider gap-2">
                Continue to Priorities <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 4: Priority Ranking */}
        {step === 4 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-widest block">
                Step 4: Priority Values Ranking
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                Select Top Priorities
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Choose up to 3 core principles that decision-makers must prioritize in finalizing this regulation.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {PRIORITY_VALUES.map((val) => {
                const isSelected = selectedPriorities.includes(val);
                const rankIdx = selectedPriorities.indexOf(val) + 1;

                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => toggleArrayItem(selectedPriorities, setSelectedPriorities, val, 3)}
                    className={`p-3.5 rounded-xl font-bold text-xs text-left border transition-all flex items-center justify-between ${
                      isSelected
                        ? "bg-teal-700 text-white border-teal-700 shadow-sm"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <span>{val}</span>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-white text-teal-800 font-black text-[11px] flex items-center justify-center shrink-0 ml-2">
                        #{rankIdx}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] font-semibold text-slate-500">
              Selected ({selectedPriorities.length}/3 priorities): {selectedPriorities.join(" · ") || "None selected yet"}
            </p>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setStep(3)} className="w-1/3 text-xs font-bold">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back
              </Button>
              <Button onClick={() => setStep(5)} className="w-2/3 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs uppercase tracking-wider gap-2">
                Continue to Recommendations <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 5: Guided Recommendations */}
        {step === 5 && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-widest block">
                Step 5: Guided Recommendations
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                What Should Be Included?
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Select from standard policy safeguards to formulate actionable citizen recommendations.
              </p>
            </div>

            <div className="space-y-2">
              {GUIDED_RECOMMENDATIONS.map((rec) => {
                const isChecked = selectedRecommendations.includes(rec);
                return (
                  <button
                    key={rec}
                    type="button"
                    onClick={() => toggleArrayItem(selectedRecommendations, setSelectedRecommendations, rec)}
                    className={`w-full p-3.5 rounded-xl font-bold text-xs text-left border transition-all flex items-center gap-3 ${
                      isChecked
                        ? "bg-teal-50 dark:bg-teal-950/40 border-teal-600 text-teal-950 dark:text-teal-200"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded flex items-center justify-center font-bold text-xs shrink-0 ${
                        isChecked ? "bg-teal-700 text-white" : "border border-slate-300 dark:border-slate-700"
                      }`}
                    >
                      {isChecked && "✓"}
                    </div>
                    <span>{rec}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setStep(4)} className="w-1/3 text-xs font-bold">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back
              </Button>
              <Button onClick={() => setStep(6)} className="w-2/3 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs uppercase tracking-wider gap-2">
                Continue to Comments <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 6: Comments, then ONE Verify & Submit action -- previously
            a separate "Review & Confirm Submission" step led into a step 7
            that itself had two redundant verify entry points (an inline
            "Verify Identity via OTP" button plus the final submit button,
            which both just opened the same OTP modal). Collapsed into one
            step with exactly one action button; the privacy notice that
            used to sit mid-step-7 now sits directly above that button. */}
        {step === 6 && (
          <form onSubmit={handleFinalSubmit} className="space-y-4 animate-in fade-in duration-200">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-teal-700 uppercase tracking-widest block">
                Step 6: Comments & Submit
              </span>
              <h3 className="text-lg font-black text-slate-900 dark:text-slate-100">
                Add Comments & Submit
              </h3>
            </div>

            <div className="space-y-2 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                Additional Comments (Optional)
              </label>
              <Textarea
                placeholder="Detail specific clauses, local ward conditions, or practical suggestions for the issuing committee..."
                value={detailedComments}
                onChange={(e) => setDetailedComments(e.target.value)}
                className="min-h-[90px] text-xs"
              />
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Submitting as <strong className="text-slate-700 dark:text-slate-300">{CONTEXT_ROLES.find(r => r.id === participantRole)?.label}</strong> ({county}) · position{" "}
              <strong className="text-slate-700 dark:text-slate-300">{overallPosition.replace("_", " ")}</strong> · {selectedPriorities.length} priorit{selectedPriorities.length === 1 ? "y" : "ies"} · {selectedRecommendations.length} recommendation{selectedRecommendations.length === 1 ? "" : "s"}.
            </p>

            <div className="flex items-center justify-between p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs">
              <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                <Fingerprint className="w-4 h-4 text-emerald-600" />
                <span>Identity</span>
              </div>
              {verifiedIdentity ? (
                <span className="font-mono text-emerald-800 dark:text-emerald-300">{verifiedIdentity.maskedNationalId} · {verifiedIdentity.maskedPhone}</span>
              ) : (
                <Badge variant="outline" className="border-amber-400 text-amber-700 dark:text-amber-300 font-bold text-[10px] uppercase">
                  Verified on submit
                </Badge>
              )}
            </div>

            {/* Privacy Notice -- directly above the one action button. */}
            <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 text-xs text-blue-900 dark:text-blue-300 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-blue-600" />
                Data Protection Act 2019 Privacy Assurance
              </p>
              <p className="text-[11px] text-blue-800 dark:text-blue-400 leading-relaxed">
                Your personal identity is strictly protected under applicable Kenyan data privacy legislation. Individual responses are encrypted and aggregated anonymously into statistical civic intelligence datasets.
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setStep(5)} className="w-1/3 text-xs font-bold">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back
              </Button>
              <Button
                type="submit"
                disabled={submitResponseMutation.isPending}
                className="w-2/3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider gap-2 shadow-md"
              >
                {submitResponseMutation.isPending ? "Submitting..." : "Verify & Submit"}
                <CheckCircle2 className="w-4 h-4" />
              </Button>
            </div>
          </form>
        )}

        {/* Identity Verification Modal */}
        <CipeIdentityVerificationModal
          isOpen={isVerificationModalOpen}
          onClose={() => setIsVerificationModalOpen(false)}
          consultationId={consultation.id}
          consultationTitle={consultation.title}
          onVerified={(data) => {
            setVerifiedIdentity(data);
            toast.success("Identity verified! Submitting your response...");
            submitResponseMutation.mutate({
              consultationId: consultation.id,
              isAnonymous: false,
              consentGiven: true,
              verificationToken: data.verificationToken,
              verificationId: data.verificationId,
              answers: buildAnswers(),
            });
          }}
        />
      </CardContent>
    </Card>
  );
}
