import React, { useState } from "react";
import { useRoute } from "wouter";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { 
  Store, 
  MapPin, 
  ShieldCheck, 
  ExternalLink, 
  Clock, 
  Phone, 
  Mail, 
  Info,
  CheckCircle2,
  MessageSquare,
  AlertCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function BusinessProfile() {
  const [, params] = useRoute("/directory/:slug");
  const slug = params?.slug;
  const { toast } = useToast();

  const { data, isLoading } = trpc.businesses.getBusinessProfile.useQuery(
    { slug: slug || "" },
    { enabled: !!slug }
  );

  const feedbackMutation = trpc.businesses.submitFeedback.useMutation({
    onSuccess: () => {
      toast({ title: "Feedback submitted privately" });
      setFeedbackText("");
    }
  });

  const [feedbackText, setFeedbackText] = useState("");

  if (isLoading) return <AppLayout><div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-slate-200 rounded"></div></div></AppLayout>;
  if (!data) return <AppLayout><div className="p-8 text-center">Business not found</div></AppLayout>;

  const { profile, offerings } = data;

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    feedbackMutation.mutate({
      businessProfileId: profile.id,
      experienceType: "neutral",
      feedbackText
    });
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">
        <div className="flex items-center justify-between">
          <ContextualBackButton fallbackHref="/directory" />
          {profile.claimStatus === "unclaimed" && (
            <Button variant="outline" size="sm" className="font-bold uppercase tracking-wider gap-2">
              Claim Profile
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            <header className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-20 h-20 bg-slate-900 rounded-3xl flex items-center justify-center text-white">
                  <Store className="w-10 h-10" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="uppercase text-[10px] font-bold py-0">
                      {profile.category}
                    </Badge>
                    {profile.claimStatus === "verified" && (
                      <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none gap-1 py-0.5 text-[10px] font-bold">
                        <ShieldCheck className="w-3.5 h-3.5 fill-emerald-500" />
                        Verified Business
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-3xl font-black uppercase tracking-tight leading-none">{profile.tradingName || profile.name}</h1>
                  {profile.tradingName && <p className="text-slate-400 font-bold uppercase text-xs">Registered as: {profile.name}</p>}
                </div>
              </div>
              <p className="text-slate-500 text-lg leading-relaxed">{profile.description}</p>
            </header>

            {/* Service Offerings */}
            <section className="space-y-4">
              <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-indigo-600" />
                Services & Offerings
              </h2>
              <div className="grid grid-cols-1 gap-4">
                {offerings.length === 0 ? (
                  <p className="text-slate-400 italic">No specific offerings listed.</p>
                ) : (
                  offerings.map((offering) => (
                    <Card key={offering.id} className="border-slate-200 shadow-none">
                      <CardContent className="p-4 flex justify-between items-center">
                        <div className="space-y-1">
                          <h3 className="font-bold text-slate-900">{offering.offeringName}</h3>
                          <p className="text-xs text-slate-500">{offering.description}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-black text-indigo-600">{offering.priceRangeLabel}</div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </section>

            {/* Feedback Form */}
            <section className="space-y-4">
              <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-rose-600" />
                Private Feedback
              </h2>
              <Card className="border-slate-200 shadow-none bg-slate-50">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start gap-3 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                    <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                    <p className="text-xs font-medium text-slate-600 leading-relaxed">
                      <span className="font-black uppercase tracking-wider mr-2">Private Policy:</span>
                      Feedback submitted here is sent directly to the business owner. It is not visible to the public and does not affect public ratings.
                    </p>
                  </div>
                  <form onSubmit={handleSubmitFeedback} className="space-y-4">
                    <Textarea 
                      placeholder="Share your experience or ask a question..." 
                      className="bg-white min-h-[120px]"
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                    />
                    <Button 
                      type="submit" 
                      disabled={!feedbackText.trim() || feedbackMutation.isPending}
                      className="w-full h-12 bg-rose-600 hover:bg-rose-700 font-bold uppercase tracking-wider"
                    >
                      {feedbackMutation.isPending ? "Submitting..." : "Send Private Feedback"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <Card className="border-slate-200 shadow-none">
              <CardContent className="p-5 space-y-6">
                <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Business Details</h3>
                
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-slate-400 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-xs font-black uppercase text-slate-400 tracking-wider">Location</p>
                      <p className="text-sm font-bold text-slate-900">{profile.area}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="w-5 h-5 text-slate-400 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-xs font-black uppercase text-slate-400 tracking-wider">Operating Hours</p>
                      <p className="text-sm font-bold text-slate-900">{profile.operatingHours || "Not stated"}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 text-slate-400 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-xs font-black uppercase text-slate-400 tracking-wider">Phone</p>
                      <p className="text-sm font-bold text-slate-900">{profile.contactPhone || "Not stated"}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-slate-400 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-xs font-black uppercase text-slate-400 tracking-wider">Email</p>
                      <p className="text-sm font-bold text-slate-900">{profile.contactEmail || "Not stated"}</p>
                    </div>
                  </div>
                </div>

                {profile.websiteUrl && (
                  <Button variant="outline" className="w-full h-12 font-bold uppercase tracking-wider gap-2" asChild>
                    <a href={profile.websiteUrl} target="_blank" rel="noopener noreferrer">
                      Visit Website
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>

            {profile.accessibilityInfo && (
              <Card className="bg-slate-50 border-none">
                <CardContent className="p-5 space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Accessibility</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{profile.accessibilityInfo}</p>
                </CardContent>
              </Card>
            )}

            <div className="p-5 border-2 border-dashed border-slate-100 rounded-3xl space-y-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <h4 className="text-[10px] font-black uppercase text-amber-900 tracking-wider">Verification Note</h4>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed font-medium">
                Information is provided by the business. Haki Navigator verifies the existence of the entity but does not guarantee the quality of service.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
