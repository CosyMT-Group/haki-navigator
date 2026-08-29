import React, { useState } from "react";
import { useRoute } from "wouter";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Globe,
  ShieldCheck,
  Star,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  MessageSquare,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

function WriteReviewDialog({ open, onOpenChange, partnerId }: { open: boolean; onOpenChange: (open: boolean) => void; partnerId: number }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const submitReview = trpc.partners.submitReview.useMutation({
    onSuccess: () => {
      toast.success("Review submitted — it'll appear once reviewed by HAKI.");
      setRating(0);
      setComment("");
      onOpenChange(false);
    },
    onError: (err) => toast.error("Couldn't submit your review", { description: err.message }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Write a review</DialogTitle>
          <DialogDescription>Reviews are checked by HAKI before they appear publicly.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={rating === i}
                aria-label={`${i} star${i > 1 ? "s" : ""}`}
                onClick={() => setRating(i)}
                className="p-0.5"
              >
                <Star className={cn("w-6 h-6", i <= rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground")} />
              </button>
            ))}
          </div>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience (optional)"
            className="min-h-24"
          />
        </div>
        <DialogFooter>
          <Button
            disabled={rating === 0 || submitReview.isPending}
            onClick={() => submitReview.mutate({ partnerId, rating, comment: comment.trim() || undefined })}
          >
            {submitReview.isPending ? "Submitting…" : "Submit review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function PartnerDetail() {
  const [, params] = useRoute("/partners/:slug");
  const slug = params?.slug;
  const { isAuthenticated } = useAuth();
  const [reviewOpen, setReviewOpen] = useState(false);

  const { data, isLoading, error, refetch } = trpc.partners.getPartnerDetail.useQuery(
    { slug: slug || "" },
    { enabled: !!slug, staleTime: 60 * 1000 }
  );

  if (isLoading) return <div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-muted rounded"></div></div>;

  // A genuine fetch failure looked identical to "doesn't exist" -- honest
  // distinction matters, since one is worth retrying and the other isn't.
  if (error) {
    return (
      <div className="p-8 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
        <p className="text-foreground font-medium">Couldn't load this partner</p>
        <p className="text-sm text-muted-foreground">This is a connection problem, not a sign it doesn't exist.</p>
        <Button variant="outline" onClick={() => refetch()} className="gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-foreground font-medium">Partner not found</p>
        <ContextualBackButton fallbackHref="/partners" label="Back to partners" />
      </div>
    );
  }

  const { partner, locations, services, reviews, linkedBusinessProfile, linkedCkmOrganisation } = data;
  const primaryLocation = locations.find(l => l.isPrimary) || locations[0];
  // Organization identity bridge — reuse the linked organization's real
  // currency instead of assuming KES for every partner regardless of where
  // it actually operates.
  const currency = linkedBusinessProfile?.currency ?? "KES";

  return (

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">
        <div className="flex items-center justify-between">
          <ContextualBackButton fallbackHref="/partners" />
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => {
              if (!isAuthenticated) {
                window.location.href = getLoginUrl(window.location.pathname);
                return;
              }
              setReviewOpen(true);
            }}
          >
            <MessageSquare className="w-4 h-4" />
            Write Review
          </Button>
        </div>

        <WriteReviewDialog open={reviewOpen} onOpenChange={setReviewOpen} partnerId={partner.id} />

        {/* Hero Section */}
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-3xl bg-card border border-border shadow-sm flex items-center justify-center overflow-hidden shrink-0">
            {partner.logoUrl ? (
              <img src={partner.logoUrl} alt={partner.name} className="w-full h-full object-cover" />
            ) : (
              <Building2 className="w-12 h-12 text-muted-foreground" />
            )}
          </div>
          <div className="space-y-4 flex-1">
            <div className="space-y-2">
              <div className="flex items-center gap-3 flex-wrap">
                <Badge variant="secondary" className="uppercase text-[10px] tracking-widest font-bold px-2">
                  {partner.partnerType.replace("_", " ")}
                </Badge>
                {partner.isVerified && (
                  <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none gap-1 py-0.5 text-[10px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified Partner
                  </Badge>
                )}
                {linkedBusinessProfile && (
                  <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-800 gap-1 py-0.5 text-[10px] font-bold">
                    <Building2 className="w-3.5 h-3.5" />
                    Also in HAKI's business directory
                  </Badge>
                )}
                {linkedCkmOrganisation && (
                  <Badge variant="outline" className="border-purple-200 bg-purple-50 text-purple-800 gap-1 py-0.5 text-[10px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Also in the government &amp; regulatory registry
                  </Badge>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight leading-tight">
                {partner.name}
              </h1>
            </div>
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed max-w-3xl">
              {partner.description}
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              {partner.websiteUrl && (
                <a href={partner.websiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
                  <Globe className="w-4 h-4" />
                  Official Website
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {primaryLocation?.phone && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                  <Phone className="w-4 h-4" />
                  {primaryLocation.phone}
                </div>
              )}
              {primaryLocation?.email && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                  <Mail className="w-4 h-4" />
                  {primaryLocation.email}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Services */}
            <section className="space-y-4">
              <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                Services & Costs
              </h2>
              <div className="grid grid-cols-1 gap-4">
                {services.map(service => (
                  <Card key={service.id} className="shadow-none border-border">
                    <CardContent className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="font-bold text-foreground">{service.serviceName}</h3>
                        <p className="text-sm text-muted-foreground">{service.serviceDescription}</p>
                        {service.timelineEstimate && (
                          <p className="text-xs font-bold text-primary pt-1">
                            {service.timelineEstimate}
                          </p>
                        )}
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <Badge variant="outline" className={cn(
                          "uppercase text-[10px] font-bold",
                          service.costType === "free" ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "text-muted-foreground"
                        )}>
                          {service.costType.replace("_", " ")}
                        </Badge>
                        {service.costAmount && (
                          <p className="text-lg font-black mt-1">{currency} {parseFloat(service.costAmount).toLocaleString()}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            {/* Reviews */}
            <section className="space-y-4">
              <div className="flex justify-between items-end">
                <h2 className="text-xl font-black uppercase tracking-tight">Citizen Reviews</h2>
                <div className="flex items-center gap-1 text-sm font-bold">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  {reviews.length > 0 ? (reviews.reduce((a, b) => a + b.rating, 0) / reviews.length).toFixed(1) : "0.0"}
                  <span className="text-muted-foreground font-medium">({reviews.length})</span>
                </div>
              </div>
              <div className="space-y-4">
                {reviews.map(review => (
                  <Card key={review.id} className="shadow-none border-border bg-muted/50">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(i => (
                            <Star key={i} className={cn("w-3 h-3", i <= review.rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground")} />
                          ))}
                        </div>
                        <span className="text-[10px] font-bold text-muted-foreground uppercase">
                          {format(new Date(review.createdAt!), "MMM yyyy")}
                        </span>
                      </div>
                      <p className="text-sm text-foreground leading-relaxed italic">
                        "{review.comment}"
                      </p>
                      {review.isVerifiedStay && (
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 uppercase">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified Service User
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
                {reviews.length === 0 && (
                  <div className="p-8 text-center border-2 border-dashed border-border rounded-2xl">
                    <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground font-medium">No reviews yet. Be the first to share your experience.</p>
                  </div>
                )}
              </div>
            </section>
          </div>

          <div className="space-y-6">
            {/* Locations */}
            <section className="space-y-4">
              <h2 className="text-sm font-black uppercase tracking-widest text-muted-foreground">Locations</h2>
              <div className="space-y-3">
                {locations.map(loc => (
                  <Card key={loc.id} className="shadow-none border-border overflow-hidden">
                    <div className="h-24 bg-muted flex items-center justify-center">
                      <MapPin className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <CardContent className="p-4 space-y-3">
                      <div>
                        <p className="text-xs font-black uppercase tracking-tight">{loc.name || "Branch"}</p>
                        <p className="text-xs text-muted-foreground mt-1">{loc.address}</p>
                        <p className="text-[10px] font-bold text-primary mt-1 uppercase">{loc.county}</p>
                      </div>
                      <div className="pt-3 border-t border-border space-y-2">
                        {loc.phone && (
                          <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground">
                            <Phone className="w-3 h-3" />
                            {loc.phone}
                          </div>
                        )}
                        {(loc.operatingHours && (
                          <div className="flex items-start gap-2 text-[10px] font-bold text-muted-foreground">
                            <Clock className="w-3 h-3 mt-0.5" />
                            <div className="flex-1">
                              {Object.entries(loc.operatingHours as Record<string, any>).slice(0, 1).map(([day, hours]) => (
                                <span key={day} className="capitalize">{day}: {hours as string}</span>
                              ))}
                            </div>
                          </div>
                        )) as any}
                      </div>
                      <Button variant="outline" size="sm" className="w-full h-8 text-[10px] font-bold uppercase tracking-wider">
                        Get Directions
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            {/* Verification Info */}
            <Card className="bg-emerald-50 border-emerald-100 shadow-none">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-xs font-black uppercase text-emerald-900">Verification Policy</h3>
                </div>
                <p className="text-[10px] text-emerald-800 leading-relaxed">
                  Haki Navigator verifies partners by checking their registration with relevant regulatory bodies (e.g. LSK, KMPDC). Verification is renewed annually.
                </p>
                {partner.verificationDate && (
                  <p className="text-[9px] font-bold text-emerald-600 uppercase">
                    Last verified: {format(new Date(partner.verificationDate), "MMM d, yyyy")}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

  );
}
