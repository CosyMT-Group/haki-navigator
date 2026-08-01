import React from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Store, 
  ShieldCheck, 
  MessageSquare, 
  UserCheck,
  CheckCircle2,
  XCircle,
  MoreVertical,
  ExternalLink
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminBusinesses() {
  const { toast } = useToast();
  const utils = trpc.useContext() as any;

  const { data: businesses, isLoading: loadingBusinesses } = trpc.businesses.adminListBusinesses.useQuery();
  const { data: claims, isLoading: loadingClaims } = trpc.businesses.adminListClaims.useQuery();
  const { data: feedback, isLoading: loadingFeedback } = trpc.businesses.adminListFeedback.useQuery();

  const verifyMutation = trpc.businesses.adminVerifyBusiness.useMutation({
    onSuccess: () => {
      toast({ title: "Business verified" });
      utils.businesses.adminListBusinesses.invalidate();
    }
  });

  const approveClaimMutation = trpc.businesses.adminApproveClaim.useMutation({
    onSuccess: () => {
      toast({ title: "Claim approved" });
      utils.businesses.adminListClaims.invalidate();
      utils.businesses.adminListBusinesses.invalidate();
    }
  });

  const moderateMutation = trpc.businesses.adminModerateFeedback.useMutation({
    onSuccess: () => {
      toast({ title: "Feedback moderated" });
      utils.businesses.adminListFeedback.invalidate();
    }
  });

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-2">
          <h1 className="text-4xl font-black uppercase tracking-tight">Business Directory Admin</h1>
          <p className="text-slate-500 font-bold uppercase text-xs tracking-widest">Manage claims, verification, and feedback moderation</p>
        </header>

        <Tabs defaultValue="businesses" className="space-y-6">
          <TabsList className="bg-slate-100 p-1 rounded-xl">
            <TabsTrigger value="businesses" className="font-black uppercase tracking-widest text-[10px] px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">
              All Businesses
            </TabsTrigger>
            <TabsTrigger value="claims" className="font-black uppercase tracking-widest text-[10px] px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">
              Claim Requests
            </TabsTrigger>
            <TabsTrigger value="feedback" className="font-black uppercase tracking-widest text-[10px] px-6 data-[state=active]:bg-white data-[state=active]:shadow-sm">
              Feedback Moderation
            </TabsTrigger>
          </TabsList>

          <TabsContent value="businesses" className="space-y-4">
            {loadingBusinesses ? <div className="p-8 text-center">Loading businesses...</div> : (
              <div className="grid grid-cols-1 gap-4">
                {businesses?.map((b) => (
                  <Card key={b.id} className="border-slate-200 shadow-none">
                    <CardContent className="p-6 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center">
                          <Store className="w-6 h-6 text-slate-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-black uppercase tracking-tight">{b.name}</h3>
                            {b.claimStatus === 'verified' && <ShieldCheck className="w-4 h-4 text-blue-600" />}
                          </div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{b.category} • {b.area}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="font-black uppercase text-[10px]">{b.claimStatus}</Badge>
                        {b.claimStatus !== 'verified' && (
                          <Button 
                            size="sm" 
                            className="bg-blue-600 font-black uppercase tracking-widest text-[10px] h-8 px-4"
                            onClick={() => verifyMutation.mutate({ id: b.id })}
                            disabled={verifyMutation.isPending}
                          >
                            Verify
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="w-4 h-4" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="claims" className="space-y-4">
            {loadingClaims ? <div className="p-8 text-center">Loading claims...</div> : (
              <div className="grid grid-cols-1 gap-4">
                {claims?.length === 0 ? (
                  <div className="p-12 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-slate-400 font-bold uppercase text-xs">
                    No pending claim requests
                  </div>
                ) : (
                  claims?.map((c) => (
                    <Card key={c.id} className="border-slate-200 shadow-none">
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <UserCheck className="w-5 h-5 text-slate-400" />
                            <div className="text-xs font-black uppercase tracking-tight">Claim for ID: {c.businessProfileId}</div>
                          </div>
                          <Badge className={c.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}>
                            {c.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-600 font-medium bg-slate-50 p-4 rounded-xl border border-slate-100">
                          {c.claimDescription}
                        </p>
                        {c.status === 'pending' && (
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              className="bg-emerald-600 font-black uppercase tracking-widest text-[10px] h-9 px-6"
                              onClick={() => approveClaimMutation.mutate({ claimId: c.id })}
                              disabled={approveClaimMutation.isPending}
                            >
                              Approve Claim
                            </Button>
                            <Button variant="outline" size="sm" className="font-black uppercase tracking-widest text-[10px] h-9 px-6">
                              Reject
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="feedback" className="space-y-4">
            {loadingFeedback ? <div className="p-8 text-center">Loading feedback...</div> : (
              <div className="grid grid-cols-1 gap-4">
                {feedback?.map((f) => (
                  <Card key={f.id} className="border-slate-200 shadow-none">
                    <CardContent className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-slate-400" />
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Feedback for Business #{f.businessProfileId} • {f.submittedAt ? new Date(f.submittedAt).toLocaleDateString() : 'N/A'}
                          </span>
                        </div>
                        <Badge variant="outline" className="font-black uppercase text-[10px]">{f.moderationStatus}</Badge>
                      </div>
                      <p className="text-sm font-medium">{f.feedbackText}</p>
                      {f.moderationStatus === 'pending' && (
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-black uppercase tracking-widest text-[10px] h-8"
                            onClick={() => moderateMutation.mutate({ id: f.id, action: 'approved' })}
                            disabled={moderateMutation.isPending}
                          >
                            <CheckCircle2 className="w-3 h-3 mr-2" /> Approve
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="border-rose-200 text-rose-700 hover:bg-rose-50 font-black uppercase tracking-widest text-[10px] h-8"
                            onClick={() => moderateMutation.mutate({ id: f.id, action: 'rejected' })}
                            disabled={moderateMutation.isPending}
                          >
                            <XCircle className="w-3 h-3 mr-2" /> Reject
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
