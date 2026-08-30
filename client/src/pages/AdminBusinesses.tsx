import React from "react";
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
  ExternalLink,
  Link2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// A load failure on any tab here previously fell straight through to that
// tab's own "no items" empty state -- for a moderation queue, an admin
// seeing a false "nothing pending" on a failed fetch is a real operational
// risk (real submissions silently invisible), not just a UX nicety.
function AdminLoadError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
      <AlertTriangle className="w-6 h-6 text-destructive" />
      <div>
        <p className="text-sm font-bold text-foreground">Couldn't load {label} right now.</p>
        <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's nothing here.</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5 font-black uppercase tracking-widest text-[10px]">
        <RotateCcw className="w-3.5 h-3.5" />
        Try again
      </Button>
    </div>
  );
}

export default function AdminBusinesses() {
  const { toast } = useToast();
  const utils = trpc.useContext() as any;

  const { data: businesses, isLoading: loadingBusinesses, isError: businessesError, refetch: refetchBusinesses } = trpc.businesses.adminListBusinesses.useQuery();
  const { data: claims, isLoading: loadingClaims, isError: claimsError, refetch: refetchClaims } = trpc.businesses.adminListClaims.useQuery();
  const { data: feedback, isLoading: loadingFeedback, isError: feedbackError, refetch: refetchFeedback } = trpc.businesses.adminListFeedback.useQuery();
  const { data: ckmOverlaps, isLoading: loadingOverlaps } = trpc.businesses.adminFindUnlinkedCkmOverlaps.useQuery();
  const { data: partnerOverlaps, isLoading: loadingPartnerOverlaps } = trpc.partners.adminFindUnlinkedPartnerOverlaps.useQuery();
  const { data: institutionOverlaps, isLoading: loadingInstitutionOverlaps } = trpc.institutions.adminFindUnlinkedInstitutionOverlaps.useQuery();
  const { data: ckmInternalDuplicates, isLoading: loadingCkmInternalDuplicates } = trpc.businesses.adminFindDuplicateCkmOrganisations.useQuery();
  const { data: businessInternalDuplicates, isLoading: loadingBusinessInternalDuplicates } = trpc.businesses.adminFindDuplicateBusinessProfiles.useQuery();
  const { data: institutionInternalDuplicates, isLoading: loadingInstitutionInternalDuplicates } = trpc.institutions.adminFindDuplicateInstitutions.useQuery();

  const autoLinkOverlapsMutation = trpc.businesses.adminAutoLinkUnambiguousCkmOverlaps.useMutation({
    onSuccess: (result) => {
      toast({ title: `Linked ${result.linked} organization${result.linked === 1 ? "" : "s"}`, description: "These are now resolved as one canonical identity." });
      utils.businesses.adminFindUnlinkedCkmOverlaps.invalidate();
    },
    onError: (err) => toast({ title: "Could not link organizations", description: err.message, variant: "destructive" }),
  });

  const autoLinkPartnerOverlapsMutation = trpc.partners.adminAutoLinkUnambiguousPartnerOverlaps.useMutation({
    onSuccess: (result) => {
      toast({ title: `Linked ${result.linked} partner${result.linked === 1 ? "" : "s"}`, description: "These are now resolved as one canonical identity." });
      utils.partners.adminFindUnlinkedPartnerOverlaps.invalidate();
    },
    onError: (err) => toast({ title: "Could not link partners", description: err.message, variant: "destructive" }),
  });

  const autoLinkInstitutionOverlapsMutation = trpc.institutions.adminAutoLinkUnambiguousInstitutionOverlaps.useMutation({
    onSuccess: (result) => {
      toast({ title: `Linked ${result.linked} institution${result.linked === 1 ? "" : "s"}`, description: "These are now resolved as one canonical identity." });
      utils.institutions.adminFindUnlinkedInstitutionOverlaps.invalidate();
    },
    onError: (err) => toast({ title: "Could not link institutions", description: err.message, variant: "destructive" }),
  });

  const rejectOrganizationMutation = trpc.businesses.adminRejectOrganization.useMutation({
    onSuccess: () => {
      toast({ title: "Registration rejected" });
      utils.businesses.adminListBusinesses.invalidate();
    },
    onError: (err) => toast({ title: "Could not reject registration", description: err.message, variant: "destructive" }),
  });

  const verifyMutation = trpc.businesses.adminVerifyBusiness.useMutation({
    onSuccess: () => {
      toast({ title: "Business verified" });
      utils.businesses.adminListBusinesses.invalidate();
    },
    onError: (err) => toast({ title: "Could not verify business", description: err.message, variant: "destructive" }),
  });

  const approveClaimMutation = trpc.businesses.adminApproveClaim.useMutation({
    onSuccess: () => {
      toast({ title: "Claim approved" });
      utils.businesses.adminListClaims.invalidate();
      utils.businesses.adminListBusinesses.invalidate();
    },
    onError: (err) => toast({ title: "Could not approve claim", description: err.message, variant: "destructive" }),
  });

  const moderateMutation = trpc.businesses.adminModerateFeedback.useMutation({
    onSuccess: () => {
      toast({ title: "Feedback moderated" });
      utils.businesses.adminListFeedback.invalidate();
    },
    onError: (err) => toast({ title: "Could not moderate feedback", description: err.message, variant: "destructive" }),
  });

  return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Business Directory Admin</h1>
          <p className="text-muted-foreground font-bold uppercase text-xs tracking-widest">Manage claims, verification, and feedback moderation</p>
        </header>

        <Tabs defaultValue="businesses" className="space-y-6">
          <TabsList className="bg-muted p-1 rounded-xl">
            <TabsTrigger value="businesses" className="font-black uppercase tracking-widest text-[10px] px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              All Businesses
            </TabsTrigger>
            <TabsTrigger value="claims" className="font-black uppercase tracking-widest text-[10px] px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              Claim Requests
            </TabsTrigger>
            <TabsTrigger value="feedback" className="font-black uppercase tracking-widest text-[10px] px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              Feedback Moderation
            </TabsTrigger>
            <TabsTrigger value="duplicates" className="font-black uppercase tracking-widest text-[10px] px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm">
              Duplicate Identities {(() => { const n = (ckmOverlaps?.length ?? 0) + (partnerOverlaps?.length ?? 0) + (institutionOverlaps?.length ?? 0) + (ckmInternalDuplicates?.length ?? 0) + (businessInternalDuplicates?.length ?? 0) + (institutionInternalDuplicates?.length ?? 0); return n > 0 ? `(${n})` : ""; })()}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="businesses" className="space-y-4">
            {loadingBusinesses ? <div className="p-8 text-center">Loading businesses...</div> : businessesError ? (
              <AdminLoadError label="businesses" onRetry={refetchBusinesses} />
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {businesses?.map((b) => (
                  <Card key={b.id} className="border-border shadow-none">
                    <CardContent className="p-6 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-muted rounded-2xl flex items-center justify-center">
                          <Store className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-black uppercase tracking-tight">{b.name}</h3>
                            {b.claimStatus === 'verified' && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
                            {!b.isActive && b.claimStatus === 'pending' && (
                              <Badge className="bg-amber-100 text-amber-700 font-black uppercase text-[9px]">New submission</Badge>
                            )}
                          </div>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{b.category} • {b.area}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="font-black uppercase text-[10px]">{b.claimStatus}</Badge>
                        {b.claimStatus !== 'verified' && b.claimStatus !== 'rejected' && (
                          <>
                            <Button
                              size="sm"
                              className="font-black uppercase tracking-widest text-[10px] h-8 px-4"
                              onClick={() => verifyMutation.mutate({ id: b.id })}
                              disabled={verifyMutation.isPending}
                            >
                              Verify
                            </Button>
                            {!b.isActive && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-rose-200 text-rose-700 hover:bg-rose-50 font-black uppercase tracking-widest text-[10px] h-8 px-4"
                                onClick={() => rejectOrganizationMutation.mutate({ id: b.id })}
                                disabled={rejectOrganizationMutation.isPending}
                              >
                                Reject
                              </Button>
                            )}
                          </>
                        )}
                        <Button variant="ghost" size="icon-sm" disabled title="No further actions available yet for this business" aria-label="More actions"><MoreVertical className="w-4 h-4" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="claims" className="space-y-4">
            {loadingClaims ? <div className="p-8 text-center">Loading claims...</div> : claimsError ? (
              <AdminLoadError label="claim requests" onRetry={refetchClaims} />
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {claims?.length === 0 ? (
                  <div className="p-12 text-center bg-muted rounded-3xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                    No pending claim requests
                  </div>
                ) : (
                  claims?.map((c) => (
                    <Card key={c.id} className="border-border shadow-none">
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <UserCheck className="w-5 h-5 text-muted-foreground" />
                            <div className="text-xs font-black uppercase tracking-tight">Claim for ID: {c.businessProfileId}</div>
                          </div>
                          <Badge className={c.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}>
                            {c.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-foreground font-medium bg-muted p-4 rounded-xl border border-border">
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
                            <Button variant="outline" size="sm" disabled title="Claim rejection isn't built on the backend yet" className="font-black uppercase tracking-widest text-[10px] h-9 px-6">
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
            {loadingFeedback ? <div className="p-8 text-center">Loading feedback...</div> : feedbackError ? (
              <AdminLoadError label="feedback" onRetry={refetchFeedback} />
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {feedback?.map((f) => (
                  <Card key={f.id} className="border-border shadow-none">
                    <CardContent className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-4 h-4 text-muted-foreground" />
                          <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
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

          <TabsContent value="duplicates" className="space-y-4">
            <p className="text-xs text-muted-foreground max-w-2xl">
              These organizations exist as separate, independently-authored records in both the commercial business directory and HAKI's government/regulatory registry — the same real-world organization represented twice. Linking them resolves the duplicate into one canonical identity without merging or altering either record.
            </p>
            {loadingOverlaps ? <div className="p-8 text-center">Checking for duplicate identities...</div> : (
              (ckmOverlaps?.length ?? 0) === 0 ? (
                <div className="p-12 text-center bg-muted rounded-3xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                  No unresolved duplicate identities found
                </div>
              ) : (
                <div className="space-y-4">
                  <Button
                    className="bg-purple-600 font-black uppercase tracking-widest text-[10px] h-9 px-6"
                    onClick={() => autoLinkOverlapsMutation.mutate()}
                    disabled={autoLinkOverlapsMutation.isPending}
                  >
                    <Link2 className="w-3 h-3 mr-2" /> Link all {ckmOverlaps?.length} unambiguous match{ckmOverlaps?.length === 1 ? "" : "es"}
                  </Button>
                  <div className="grid grid-cols-1 gap-4">
                    {ckmOverlaps?.map((pair) => (
                      <Card key={`${pair.businessProfileId}-${pair.ckmOrganisationId}`} className="border-border shadow-none">
                        <CardContent className="p-6 flex items-center justify-between">
                          <div>
                            <h3 className="font-black uppercase tracking-tight">{pair.name}</h3>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">business_profiles:{pair.businessSlug} &harr; ckm_organisations:{pair.ckmSlug}</p>
                          </div>
                          <Badge variant="outline" className="font-black uppercase text-[10px] border-purple-200 text-purple-700">Unambiguous match</Badge>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )
            )}

            <p className="text-xs text-muted-foreground max-w-2xl pt-4">
              These partner directory records exist as separate, independently-authored organizations in the business directory or the government/regulatory registry too.
            </p>
            {loadingPartnerOverlaps ? <div className="p-8 text-center">Checking partner directory for duplicate identities...</div> : (
              (partnerOverlaps?.length ?? 0) === 0 ? (
                <div className="p-12 text-center bg-muted rounded-3xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                  No unresolved partner duplicate identities found
                </div>
              ) : (
                <div className="space-y-4">
                  <Button
                    className="bg-purple-600 font-black uppercase tracking-widest text-[10px] h-9 px-6"
                    onClick={() => autoLinkPartnerOverlapsMutation.mutate()}
                    disabled={autoLinkPartnerOverlapsMutation.isPending}
                  >
                    <Link2 className="w-3 h-3 mr-2" /> Link all {partnerOverlaps?.length} unambiguous partner match{partnerOverlaps?.length === 1 ? "" : "es"}
                  </Button>
                  <div className="grid grid-cols-1 gap-4">
                    {partnerOverlaps?.map((pair) => (
                      <Card key={`${pair.partnerId}-${pair.linkType}-${pair.targetId}`} className="border-border shadow-none">
                        <CardContent className="p-6 flex items-center justify-between">
                          <div>
                            <h3 className="font-black uppercase tracking-tight">{pair.name}</h3>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                              service_partners:{pair.partnerSlug} &harr; {pair.linkType === "business_profile" ? "business_profiles" : "ckm_organisations"}:{pair.targetSlug}
                            </p>
                          </div>
                          <Badge variant="outline" className="font-black uppercase text-[10px] border-purple-200 text-purple-700">Unambiguous match</Badge>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )
            )}

            <p className="text-xs text-muted-foreground max-w-2xl pt-4">
              These institutions were seeded independently of the commercial business directory, with no cross-reference between them — the same real-world organization represented twice.
            </p>
            {loadingInstitutionOverlaps ? <div className="p-8 text-center">Checking institutions for duplicate identities...</div> : (
              (institutionOverlaps?.length ?? 0) === 0 ? (
                <div className="p-12 text-center bg-muted rounded-3xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                  No unresolved institution duplicate identities found
                </div>
              ) : (
                <div className="space-y-4">
                  <Button
                    className="bg-purple-600 font-black uppercase tracking-widest text-[10px] h-9 px-6"
                    onClick={() => autoLinkInstitutionOverlapsMutation.mutate()}
                    disabled={autoLinkInstitutionOverlapsMutation.isPending}
                  >
                    <Link2 className="w-3 h-3 mr-2" /> Link all {institutionOverlaps?.length} unambiguous institution match{institutionOverlaps?.length === 1 ? "" : "es"}
                  </Button>
                  <div className="grid grid-cols-1 gap-4">
                    {institutionOverlaps?.map((pair) => (
                      <Card key={`${pair.institutionId}-${pair.businessProfileId}`} className="border-border shadow-none">
                        <CardContent className="p-6 flex items-center justify-between">
                          <div>
                            <h3 className="font-black uppercase tracking-tight">{pair.name}</h3>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">institutions:{pair.institutionSlug} &harr; business_profiles:{pair.businessSlug}</p>
                          </div>
                          <Badge variant="outline" className="font-black uppercase text-[10px] border-purple-200 text-purple-700">Unambiguous match</Badge>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )
            )}

            <p className="text-xs text-muted-foreground max-w-2xl pt-4">
              These rows appear twice within the SAME table — not two different sources describing one organization, but one source containing the same real-world organization as two separate records. Merging them means moving every child record from one row onto the other, which is a bigger, more destructive operation than linking across tables — review and merge these by hand rather than with a bulk action.
            </p>
            {(loadingCkmInternalDuplicates || loadingBusinessInternalDuplicates || loadingInstitutionInternalDuplicates) ? (
              <div className="p-8 text-center">Checking for duplicates within each table...</div>
            ) : (
              (() => {
                const groups = [
                  ...(ckmInternalDuplicates ?? []).map((g) => ({ ...g, table: "ckm_organisations" })),
                  ...(businessInternalDuplicates ?? []).map((g) => ({ ...g, table: "business_profiles" })),
                  ...(institutionInternalDuplicates ?? []).map((g) => ({ ...g, table: "institutions" })),
                ];
                return groups.length === 0 ? (
                  <div className="p-12 text-center bg-muted rounded-3xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
                    No duplicate rows found within any single table
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {groups.map((group) => (
                      <Card key={`${group.table}-${group.name}`} className="border-border shadow-none">
                        <CardContent className="p-6">
                          <div className="flex items-center justify-between">
                            <h3 className="font-black uppercase tracking-tight">{group.name}</h3>
                            <Badge variant="outline" className="font-black uppercase text-[10px] border-amber-200 text-amber-700">{group.table}: {group.rows.length} rows</Badge>
                          </div>
                          <p className="mt-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                            {group.rows.map((r) => r.slug).join("  ↔  ")}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                );
              })()
            )}
          </TabsContent>
        </Tabs>
      </div>
  );
}
