import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { 
  MapPin, 
  Store, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles,
  Star
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BusinessCardProps {
  business: any;
  viewMode?: "grid" | "list";
  onQuickView?: (business: any) => void;
}

export const BusinessCard = React.memo(function BusinessCard({ business, viewMode = "grid", onQuickView }: BusinessCardProps) {
  const intelScore = business.intelligenceScore && typeof business.intelligenceScore === "object"
    ? business.intelligenceScore
    : null;
  const overallScore = typeof business.intelligenceScore === "number"
    ? business.intelligenceScore
    : (typeof intelScore?.overallScore === "number" ? intelScore.overallScore : null);
  const rating = typeof business.rating === "number" ? business.rating : null;
  const reviewCount = typeof business.reviewsCount === "number" ? business.reviewsCount : null;
  const isVerified = business.verificationStatus === "verified" || business.claimStatus === "verified";

  if (viewMode === "list") {
    return (
      <Card className="surface-panel surface-panel-interactive p-5 rounded-3xl hover:border-indigo-400 transition-all space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-black text-base shrink-0 shadow-2xs overflow-hidden">
              {business.logoUrl ? (
                <img src={business.logoUrl} alt={business.name} className="w-full h-full object-cover" />
              ) : (
                business.initials || "ORG"
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 hover:text-indigo-600 transition-colors cursor-pointer truncate">
                  <Link href={`/directory/${business.slug}`}>
                    {business.tradingName || business.name}
                  </Link>
                </h3>
                {(business.verificationStatus === "verified" || business.claimStatus === "verified") && (
                  <CheckCircle2 className="w-4 h-4 text-blue-600 fill-blue-50 shrink-0" aria-label="Verified organization" />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-semibold">
                <span className="text-slate-700 font-bold">{business.subcategory || business.category}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {business.county || business.town || "Nairobi"}, Kenya
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant="secondary" className="bg-slate-100 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">
                  {business.category}
                </Badge>
                {isVerified && (
                  <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-indigo-100">
                    Verified
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
            <div className="text-left md:text-right">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-black text-xs">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{overallScore !== null ? `Intelligence Score ${overallScore}%` : "Intelligence score pending"}</span>
              </div>
              <div className="flex items-center md:justify-end gap-1 mt-1">
                <div className="flex items-center text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-black text-slate-900">{rating !== null ? rating.toFixed(1) : "No rating"}</span>
                  {reviewCount !== null && <span className="text-[10px] text-slate-400 font-semibold">({reviewCount})</span>}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onQuickView && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onQuickView(business)}
                  className="h-8 text-xs font-bold rounded-xl border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  Quick View
                </Button>
              )}
              <Button asChild size="sm" className="h-8 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl cursor-pointer">
                <Link href={`/directory/${business.slug}`}>
                  View Profile
                </Link>
              </Button>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-2 pt-1 border-t border-slate-100">
          {business.description}
        </p>
      </Card>
    );
  }

  return (
    <Card className="surface-panel surface-panel-interactive group overflow-hidden rounded-3xl flex flex-col">
      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              {business.logoUrl ? (
                <img src={business.logoUrl} alt={business.name} className="w-full h-full object-cover" />
              ) : (
                <Store className="w-7 h-7 text-slate-400" aria-hidden="true" />
              )}
            </div>
            
            <div className="flex flex-col items-end gap-1">
              {(business.verificationStatus === "verified" || business.claimStatus === "verified") ? (
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 py-1 text-[10px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Business
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] font-bold py-0.5 text-slate-400 border-slate-200">
                  Listed Enterprise
                </Badge>
              )}

              <div className="flex flex-col items-end gap-0.5 mt-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-900 font-extrabold text-[11px]">
                  <Sparkles className="w-3 h-3 text-indigo-600 shrink-0" aria-hidden="true" />
                  <span>{overallScore !== null ? `${overallScore}% 360° Score` : "360° score pending"}</span>
                </span>
                <span className="text-[10px] font-bold text-slate-500">{intelScore?.trustLabel || (isVerified ? "Verified Entity" : "Listed organization")}</span>
              </div>
            </div>
          </div>
          
          <div className="space-y-1">
            <Link href={`/directory/${business.slug}`}>
              <h3 className="text-lg font-black uppercase tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1 cursor-pointer">
                {business.tradingName || business.name}
              </h3>
            </Link>
            {business.tradingName && business.name !== business.tradingName && (
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider line-clamp-1">
                {business.name}
              </p>
            )}
            
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 pt-1">
              <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
              <span>{business.town ? `${business.town}, ${business.county}` : business.area || business.county}</span>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
            {business.description}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            <Badge variant="secondary" className="text-[9px] font-bold py-0.5 uppercase bg-slate-100 text-slate-700">
              {business.category}
            </Badge>
            {business.subcategory && (
              <Badge variant="outline" className="text-[9px] font-bold py-0.5 uppercase border-slate-200 text-slate-500">
                {business.subcategory}
              </Badge>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-black uppercase tracking-wider">
          <Link 
            href={`/directory/${business.slug}`}
            className="inline-flex items-center gap-2 text-indigo-600 group-hover:text-indigo-700 transition-colors"
          >
            View Full Profile & Services
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
});
