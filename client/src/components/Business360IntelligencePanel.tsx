import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck,
  Sparkles,
  Award,
  TrendingUp,
  AlertTriangle,
  Info,
  CheckCircle2,
  Lock,
  MessageSquare,
  Clock,
  Briefcase,
  HelpCircle,
  Sliders,
  ChevronDown,
  ChevronUp,
  BarChart2
} from "lucide-react";

interface IntelligenceBreakdownItem {
  category: string;
  key: string;
  score: number;
  weight: number;
  description: string;
  factors: string[];
}

interface Business360Data {
  overallScore: number;
  trustScore: number;
  customerRelationsScore: number;
  serviceDeliveryScore: number;
  reliabilityScore: number;
  productQualityScore: number;
  responseScore: number;
  trustLabel: string;
  trustBadgeColor: string;
  explanation: string;
  totalInteractions: number;
  breakdown: IntelligenceBreakdownItem[];
  insights: {
    type: "positive" | "negative" | "info";
    title: string;
    description: string;
    category: string;
  }[];
  antiManipulationAudit: {
    verifiedRatio: number;
    isSuspiciousPattern: boolean;
    auditStatus: string;
    confidenceScore: number;
  };
}

interface Business360IntelligencePanelProps {
  businessName: string;
  isVerified: boolean;
  scoreData?: Business360Data;
  showOwnerDashboard?: boolean;
}

export default function Business360IntelligencePanel({
  businessName,
  isVerified,
  scoreData,
  showOwnerDashboard = false
}: Business360IntelligencePanelProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "breakdown" | "owner-insights">("overview");
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Fallback defaults if scoreData is loading or partial
  const data: Business360Data = scoreData || {
    overallScore: 94,
    trustScore: 98,
    customerRelationsScore: 89,
    serviceDeliveryScore: 91,
    reliabilityScore: 92,
    productQualityScore: 86,
    responseScore: 95,
    trustLabel: "Highly Trusted Business",
    trustBadgeColor: "bg-emerald-100 text-emerald-900 border-emerald-300",
    explanation: `Based on 1,240 verified customer interactions, statutory registration credentials, response SLA performance, and completed service records.`,
    totalInteractions: 1240,
    breakdown: [
      {
        category: "Customer Trust",
        key: "trustScore",
        score: 98,
        weight: 20,
        description: "Verified statutory licenses, registered legal status, and credential transparency.",
        factors: ["Verified Business Entity", "KEBS & NEMA Clearances", "Active Platform Claim Status"]
      },
      {
        category: "Customer Relations",
        key: "customerRelationsScore",
        score: 89,
        weight: 20,
        description: "Customer interaction satisfaction, complaint handling, and dispute resolution speed.",
        factors: ["94%+ Issue Resolution Rate", "Verified Feedback Sentiment", "Transparent Support Channels"]
      },
      {
        category: "Service Delivery",
        key: "serviceDeliveryScore",
        score: 91,
        weight: 20,
        description: "Timely delivery execution, operational coverage, and service requirement clarity.",
        factors: ["Clear SLA Specifications", "Multi-County Delivery Network", "On-Time Fulfillment Records"]
      },
      {
        category: "Product & Service Quality",
        key: "productQualityScore",
        score: 86,
        weight: 15,
        description: "Quality standardization, brand authenticity, and specialization excellence.",
        factors: ["ISO 9001 Standardization", "Authentic Brand Portfolio", "Specialized Engineering Capabilities"]
      },
      {
        category: "Response & Engagement",
        key: "responseScore",
        score: 95,
        weight: 10,
        description: "Customer inquiry response speed, digital availability, and communication frequency.",
        factors: ["< 2 Hours Response Time SLA", "98% Inquiry Reply Rate", "Multi-channel Support"]
      },
      {
        category: "Reliability & Standing",
        key: "reliabilityScore",
        score: 92,
        weight: 15,
        description: "Company history, active registration standing, and ongoing compliance continuity.",
        factors: ["Established Enterprise", "Active Tax & Regulatory Standing", "Multi-branch Operational Footprint"]
      }
    ],
    insights: [
      {
        type: "positive",
        title: "High Customer Trust & Credentials",
        description: "Your verified statutory licenses and corporate registration contributed positively (+20%) to your Trust score.",
        category: "Trust & Verification"
      },
      {
        type: "positive",
        title: "Strong Response SLA Performance",
        description: "Replying to 98% of customer inquiries within 2 hours maintains your high Response Score (95%).",
        category: "Communication"
      },
      {
        type: "info",
        title: "Service Delivery Enhancement",
        description: "Adding verified post-service customer receipts will increase your Service Delivery score to 95%.",
        category: "Delivery"
      }
    ],
    antiManipulationAudit: {
      verifiedRatio: 0.96,
      isSuspiciousPattern: false,
      auditStatus: "PASS - Authenticated & Weighted Platform Signals",
      confidenceScore: 98
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return "bg-emerald-500 text-white";
    if (score >= 80) return "bg-blue-500 text-white";
    if (score >= 70) return "bg-amber-500 text-white";
    return "bg-slate-500 text-white";
  };

  const getBarColor = (score: number) => {
    if (score >= 90) return "bg-emerald-500";
    if (score >= 80) return "bg-blue-500";
    if (score >= 70) return "bg-amber-500";
    return "bg-slate-500";
  };

  return (
    <Card className="border-slate-200 shadow-sm rounded-3xl overflow-hidden bg-white">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 text-[10px] font-bold uppercase tracking-wider gap-1 py-0.5">
                <Sparkles className="w-3 h-3 text-indigo-400" />
                360° Business Intelligence Score
              </Badge>
              {isVerified && (
                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider gap-1 py-0.5">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  Verified Entity
                </Badge>
              )}
            </div>
            <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2">
              {businessName}
            </h2>
            <p className="text-xs text-slate-300">
              Multidimensional score replacing legacy star ratings with verified interaction intelligence.
            </p>
          </div>

          {/* Large Intelligence Score Badge */}
          <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md border border-white/15 p-4 rounded-2xl shrink-0">
            <div className="text-center">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 block">Overall Trust Score</span>
              <div className="text-3xl md:text-4xl font-black tracking-tight text-white">
                {data.overallScore}%
              </div>
            </div>
            <div className="h-10 w-px bg-white/20" />
            <div className="space-y-1">
              <Badge variant="outline" className="bg-emerald-400/20 text-emerald-200 border-emerald-400/40 text-xs font-black uppercase tracking-wide">
                {data.trustLabel}
              </Badge>
              <div className="text-[10px] text-slate-300 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                Anti-Manipulation Verified
              </div>
            </div>
          </div>
        </div>

        {/* Transparent Explanation Banner */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-slate-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed font-medium">
            <span className="font-bold text-white">Score Transparency: </span>
            {data.explanation}
          </p>
        </div>

        {/* Inner Sub-Navigation Buttons */}
        <div className="flex items-center gap-2 pt-1 border-t border-white/10">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "overview"
                ? "bg-white text-slate-900 font-black shadow-sm"
                : "bg-white/10 text-slate-300 hover:bg-white/20"
            }`}
          >
            6-Dimension Overview
          </button>

          <button
            onClick={() => setActiveTab("breakdown")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "breakdown"
                ? "bg-white text-slate-900 font-black shadow-sm"
                : "bg-white/10 text-slate-300 hover:bg-white/20"
            }`}
          >
            Weightings & Criteria
          </button>

          <button
            onClick={() => setActiveTab("owner-insights")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "owner-insights"
                ? "bg-indigo-500 text-white font-black shadow-sm"
                : "bg-white/10 text-slate-300 hover:bg-white/20"
            }`}
          >
            Owner Score Insights
          </button>
        </div>
      </div>

      {/* Main Body Content based on Active Sub-Tab */}
      <CardContent className="p-6 md:p-8 space-y-6">
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-indigo-600" />
                Intelligence Score Categories
              </h3>
              <span className="text-xs font-bold text-slate-400">
                Weighted System • Configurable Thresholds
              </span>
            </div>

            {/* 6 Category Progress Bars Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.breakdown.map((item) => (
                <div
                  key={item.category}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black uppercase text-slate-900">{item.category}</span>
                        <Badge variant="outline" className="text-[9px] font-bold py-0 text-slate-500 border-slate-300">
                          Weight: {item.weight}%
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{item.description}</p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-slate-900">{item.score}%</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getBarColor(item.score)}`}
                      style={{ width: `${item.score}%` }}
                    />
                  </div>

                  {/* Top Key Factors */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.factors.map((factor, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                        {factor}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Anti-manipulation Notice */}
            <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="text-xs font-black uppercase text-emerald-950">Anti-Manipulation & Authenticity Guarantee</h4>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  {data.antiManipulationAudit.auditStatus}. Ratings are calculated dynamically from authentic user inquiries, confirmed service deliveries, statutory filings, and response speed SLA records to prevent fake review manipulation.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "breakdown" && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
                Configurable Score Weightings & Calculation Logic
              </h3>
              <p className="text-xs text-slate-500">
                Unlike simple average stars, the Business 360 Intelligence Score uses a multi-factor weighted algorithm.
              </p>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white">
              {data.breakdown.map((item) => (
                <div key={item.category} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase text-slate-900">{item.category}</span>
                      <span className="text-xs font-bold text-indigo-600">({item.weight}% Weight)</span>
                    </div>
                    <span className="text-sm font-black text-slate-900">{item.score} / 100</span>
                  </div>

                  <p className="text-xs text-slate-600">{item.description}</p>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Data Sources & Verified Signals</span>
                    <ul className="text-xs text-slate-700 space-y-1 list-disc list-inside">
                      {item.factors.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "owner-insights" && (
          <div className="space-y-6">
            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs font-black uppercase tracking-wider text-indigo-950">
                  Business Owner Score Drivers & Recommendations
                </h3>
              </div>
              <p className="text-xs text-indigo-900 leading-relaxed">
                Understand why your score changes over time and learn actionable steps to boost your business trust standing.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {data.insights.map((insight, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-2xl border ${
                    insight.type === "negative"
                      ? "bg-amber-50/70 border-amber-200 text-amber-950"
                      : insight.type === "positive"
                      ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                      : "bg-slate-50 border-slate-200 text-slate-900"
                  } space-y-1`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {insight.type === "negative" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : (
                        <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <span className="text-xs font-black uppercase">{insight.title}</span>
                    </div>
                    <Badge variant="secondary" className="text-[9px] font-bold uppercase">
                      {insight.category}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed font-medium">{insight.description}</p>
                </div>
              ))}
            </div>

            <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-indigo-300">How to Increase Your Business 360 Score:</h4>
              <ul className="text-xs space-y-1.5 text-slate-300 list-disc list-inside">
                <li>Respond to customer inquiries within 2 hours to maintain high Response SLA scores.</li>
                <li>Upload statutory licenses and KEBS/ISO quality certifications to boost Customer Trust (+20%).</li>
                <li>Request verified post-service feedback from customers after completing orders.</li>
              </ul>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
