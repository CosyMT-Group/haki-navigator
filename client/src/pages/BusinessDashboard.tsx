import React from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Store, 
  MessageSquare, 
  Star, 
  CheckCircle2, 
  AlertCircle,
  Settings,
  Plus
} from "lucide-react";
import { Link } from "wouter";

export default function BusinessDashboard() {
  const { data, isLoading } = trpc.businesses.getMyBusinessDashboard.useQuery();

  if (isLoading) return <AppLayout><div className="p-8 text-center">Loading dashboard...</div></AppLayout>;

  if (!data) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
            <Store className="w-10 h-10 text-slate-400" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-black uppercase tracking-tight">Claim Your Business</h1>
            <p className="text-slate-500">You don't have a claimed business profile yet. Verified businesses can manage their profile and respond to feedback.</p>
          </div>
          <Link href="/directory">
            <Button className="h-12 px-8 font-black uppercase tracking-wider bg-blue-600">
              Browse Directory to Claim
            </Button>
          </Link>
        </div>
      </AppLayout>
    );
  }

  const { profile, offerings, feedback } = data;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-600 text-white font-black uppercase tracking-wider">
                {profile.claimStatus}
              </Badge>
              {profile.claimStatus === 'verified' && (
                <Badge className="bg-blue-600 text-white font-black uppercase tracking-wider">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
                </Badge>
              )}
            </div>
            <h1 className="text-4xl font-black uppercase tracking-tight leading-none">{profile.name}</h1>
            <p className="text-slate-500 font-bold uppercase text-xs tracking-widest flex items-center gap-2">
              <Store className="w-4 h-4" /> {profile.category} • {profile.area}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="font-black uppercase tracking-wider">
              <Settings className="w-4 h-4 mr-2" /> Edit Profile
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Total Feedback</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">{feedback.length}</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Services</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">{offerings.length}</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200 shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-400">Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl font-black uppercase text-emerald-600">Active</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black uppercase tracking-tight">Recent Feedback</h2>
                <Badge variant="outline" className="font-black uppercase">Private</Badge>
              </div>
              <div className="space-y-4">
                {feedback.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-slate-400 font-bold uppercase text-xs">
                    No feedback received yet
                  </div>
                ) : (
                  feedback.map((f) => (
                    <Card key={f.id} className="border-slate-200 shadow-none overflow-hidden">
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge className={
                              f.experienceType === 'positive' ? 'bg-emerald-100 text-emerald-700' :
                              f.experienceType === 'negative' ? 'bg-rose-100 text-rose-700' :
                              'bg-slate-100 text-slate-700'
                            }>
                              {f.experienceType}
                            </Badge>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                              {f.submittedAt ? new Date(f.submittedAt).toLocaleDateString() : 'N/A'}
                            </span>
                          </div>
                          {f.isAnonymous && <Badge variant="secondary" className="text-[10px] uppercase">Anonymous</Badge>}
                        </div>
                        <p className="text-slate-700 font-medium">{f.feedbackText}</p>
                        <div className="pt-4 border-t border-slate-100">
                          <Button variant="ghost" size="sm" className="font-black uppercase text-[10px] tracking-widest">
                            <MessageSquare className="w-3 h-3 mr-2" /> Respond
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-8">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black uppercase tracking-tight">Your Services</h2>
                <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full bg-slate-100">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="space-y-2">
                {offerings.map((o) => (
                  <div key={o.id} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between">
                    <span className="text-xs font-bold">{o.offeringName}</span>
                    <Badge variant="outline" className="text-[10px] uppercase">{o.priceRangeLabel ? `KSh ${o.priceRangeLabel}` : 'Quote'}</Badge>
                  </div>
                ))}
              </div>
            </section>

            <section className="p-6 bg-blue-50 border border-blue-100 rounded-3xl space-y-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="space-y-1">
                  <h3 className="text-xs font-black uppercase tracking-tight text-blue-900">Verification Status</h3>
                  <p className="text-[10px] text-blue-800 leading-relaxed font-medium">
                    Your profile is currently {profile.claimStatus === 'verified' ? 'verified' : 'pending verification'}. Verified profiles appear higher in search results.
                  </p>
                </div>
              </div>
              {profile.claimStatus !== 'verified' && (
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-[10px] h-10">
                  Complete Verification
                </Button>
              )}
            </section>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
