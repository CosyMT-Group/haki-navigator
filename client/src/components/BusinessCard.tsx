import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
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
  // business.intelligenceScore is a real computed number, or null when no
  // score is available yet — never fabricated with a fallback percentage or
  // an unearned "Verified" label.
  const overallScore: number | null = typeof business.intelligenceScore === "number" ? business.intelligenceScore : null;
  const trustLabel = typeof business.intelligenceScore === "object" && business.intelligenceScore?.trustLabel
    ? business.intelligenceScore.trustLabel
    : null;
  // hasProfile === false: a real canonical organization (drizzle/schema.ts
  // `organizations`) with no business_profiles extension yet -- shown
  // honestly, not hidden, but with no slug to route a profile page to.
  // Never fabricate one; render as informational and non-clickable instead.
  const hasProfile = business.hasProfile !== false;
  // Government/CKM organizations (organizations.browseBySector) have their
  // own profile route, not the business directory's -- everything else
  // keeps the existing /directory/:slug behavior unchanged.
  const profileHref = business.profileHrefOverride ?? (hasProfile ? `/directory/${business.slug}` : undefined);
  const [, navigate] = useLocation();

  // Real bug found live: only the title text and the explicit "View
  // Profile" button were ever clickable -- every other inch of the card
  // (description, badges, avatar, whitespace) looked interactive (hover
  // border/shadow) but did nothing when clicked. Making the whole card a
  // click target is the fix; Quick View stops propagation so it still opens
  // the modal instead of also navigating.
  const goToProfile = hasProfile ? () => navigate(profileHref!) : undefined;
  const cardActivationProps = goToProfile
    ? {
        onClick: goToProfile,
        role: "link" as const,
        tabIndex: 0,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goToProfile(); }
        },
      }
    : {};

  if (viewMode === "list") {
    return (
      <Card
        className={cn(
          "p-5 rounded-3xl border-slate-200/80 bg-white hover:border-indigo-400 hover:shadow-md transition-all space-y-4",
          hasProfile && "cursor-pointer"
        )}
        {...cardActivationProps}
      >

        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-black text-base shrink-0 shadow-2xs overflow-hidden">
              {business.logoUrl ? (
                <img src={business.logoUrl} alt={business.name} className="w-full h-full object-cover" loading="lazy" />
              ) : (
                business.initials || "ORG"
              )}
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-start gap-2">
                <h3 className={cn("text-base sm:text-lg font-black text-slate-900 break-words", hasProfile && "hover:text-indigo-600 transition-colors cursor-pointer")}>
                  {hasProfile ? <Link href={profileHref!} onClick={(e) => e.stopPropagation()}>{business.tradingName || business.name}</Link> : business.name}
                </h3>
                {(business.verificationStatus === "verified" || business.claimStatus === "verified") && (
                  <CheckCircle2 className="w-4 h-4 mt-0.5 text-blue-600 fill-blue-50 shrink-0" />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-semibold">
                <span className="text-slate-700 font-bold">{business.subcategory || business.category}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {business.county || business.town ? `${business.county || business.town}, Kenya` : "Location not specified"}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {business.category && (
                  <Badge variant="secondary" className="bg-slate-100 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase">
                    {business.category}
                  </Badge>
                )}
                {(business.verificationStatus === "verified" || business.claimStatus === "verified") && (
                  <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-indigo-100">
                    Verified
                  </Badge>
                )}
                {business.dataStatus === "illustrative" && (
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-amber-200" title="This is a general reference entry, not yet a claimed or verified directory record.">
                    Illustrative — Not Yet Verified
                  </Badge>
                )}
                {!hasProfile && (
                  <Badge variant="outline" className="bg-slate-50 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-md border border-slate-200" title="This organization is in HAKI's directory but has not yet published a full profile.">
                    Profile Not Yet Published
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
            <div className="text-left md:text-right">
              {overallScore != null ? (
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-black text-xs">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Intelligence Score {overallScore}%</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-50 text-slate-500 border border-slate-200 font-bold text-xs">
                  <span>Not yet scored</span>
                </div>
              )}
              {/* The rating column defaults to 0 in the DB for every org with
                  no reviews (real("rating").default(0)), so "is it a number"
                  isn't enough to tell a measured 0.0 apart from "nobody has
                  rated this yet" -- gate on a real review count instead.
                  Also fixed a field-name mismatch: the backend sends
                  reviewCount (no "s"), so this always read undefined ?? 0. */}
              {typeof business.rating === "number" && (business.reviewCount ?? 0) > 0 ? (
                <div className="flex items-center md:justify-end gap-1 mt-1">
                  <div className="flex items-center text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                  </div>
                  <span className="text-xs font-black text-slate-900">{business.rating.toFixed(1)}</span>
                  <span className="text-[10px] text-slate-400 font-semibold">({business.reviewCount})</span>
                </div>
              ) : (
                <span className="text-[10px] text-slate-400 font-semibold mt-1">No ratings yet</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {onQuickView && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => { e.stopPropagation(); onQuickView(business); }}
                  className="h-8 text-xs font-bold rounded-xl border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  Quick View
                </Button>
              )}
              {hasProfile ? (
                <Button asChild size="sm" className="h-8 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl cursor-pointer">
                  <Link href={profileHref!} onClick={(e) => e.stopPropagation()}>
                    View Profile
                  </Link>
                </Button>
              ) : (
                <Button size="sm" disabled className="h-8 text-xs font-extrabold rounded-xl">
                  No Profile Yet
                </Button>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-2 pt-1 border-t border-slate-100">
          {business.description || "No description provided."}
        </p>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "group hover:border-indigo-300 transition-all shadow-sm hover:shadow-md border-slate-200 overflow-hidden rounded-3xl bg-white flex flex-col",
        hasProfile && "cursor-pointer"
      )}
      {...cardActivationProps}
    >
      <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              {business.logoUrl ? (
                <img src={business.logoUrl} alt={business.name} className="w-full h-full object-cover" loading="lazy" />
              ) : (
                <Store className="w-7 h-7 text-slate-400" />
              )}
            </div>
            
            <div className="flex flex-col items-end gap-1">
              {!hasProfile ? (
                <Badge variant="outline" className="bg-slate-50 text-slate-500 border-slate-200 text-[10px] font-bold py-0.5" title="This organization is in HAKI's directory but has not yet published a full profile.">
                  Profile Not Yet Published
                </Badge>
              ) : business.dataStatus === "illustrative" ? (
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-bold py-0.5" title="This is a general reference entry, not yet a claimed or verified directory record.">
                  Illustrative — Not Yet Verified
                </Badge>
              ) : (business.verificationStatus === "verified" || business.claimStatus === "verified") ? (
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 py-1 text-[10px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Business
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] font-bold py-0.5 text-slate-400 border-slate-200">
                  Listed Enterprise
                </Badge>
              )}

              {overallScore != null && (
                <div className="flex flex-col items-end gap-0.5 mt-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-900 font-extrabold text-[11px]">
                    <Sparkles className="w-3 h-3 text-indigo-600 shrink-0" />
                    <span>{overallScore}% 360° Score</span>
                  </span>
                  {trustLabel && <span className="text-[10px] font-bold text-slate-500">{trustLabel}</span>}
                </div>
              )}
            </div>
          </div>
          
          <div className="space-y-1">
            {hasProfile ? (
              <Link href={profileHref!} onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-black uppercase tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1 cursor-pointer">
                  {business.tradingName || business.name}
                </h3>
              </Link>
            ) : (
              <h3 className="text-lg font-black uppercase tracking-tight text-slate-900 line-clamp-1">
                {business.name}
              </h3>
            )}
            {business.tradingName && business.name !== business.tradingName && (
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider line-clamp-1">
                {business.name}
              </p>
            )}
            
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 pt-1">
              <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>{[business.town, business.county].filter(Boolean).join(", ") || business.area || "Location not specified"}</span>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
            {business.description || "No description provided."}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {business.category && (
              <Badge variant="secondary" className="text-[9px] font-bold py-0.5 uppercase bg-slate-100 text-slate-700">
                {business.category}
              </Badge>
            )}
            {business.subcategory && (
              <Badge variant="outline" className="text-[9px] font-bold py-0.5 uppercase border-slate-200 text-slate-500">
                {business.subcategory}
              </Badge>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-black uppercase tracking-wider">
          {hasProfile ? (
            <Link
              href={profileHref!}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 text-indigo-600 group-hover:text-indigo-700 transition-colors"
            >
              View Full Profile & Services
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-2 text-slate-400">
              Profile not yet published
            </span>
          )}
        </div>
      </div>
    </Card>
  );
});
