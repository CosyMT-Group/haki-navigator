import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ShieldCheck,
  Plus,
  Clock,
  FileText,
  Activity,
  UserPlus,
  Play,
  Square,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminOfficialConsultations() {
  const { toast } = useToast();
  const utils = trpc.useContext();
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    verifiedIssuerId: 1, // Default for now
    verifiedIssuerName: "",
    mandateSource: "",
    governanceApprovalRef: ""
  });

  const { data: consultations, isLoading, isError, refetch } = trpc.participation.adminListConsultations.useQuery();

  const createMutation = trpc.participation.adminCreateOfficialConsultation.useMutation({
    onSuccess: () => {
      toast({ title: "Consultation created" });
      setIsCreating(false);
      utils.participation.adminListConsultations.invalidate();
    },
    onError: (err) => toast({ title: "Could not create consultation", description: err.message, variant: "destructive" }),
  });

  const openMutation = trpc.participation.adminOpenOfficialConsultation.useMutation({
    onSuccess: () => {
      toast({ title: "Consultation opened" });
      utils.participation.adminListConsultations.invalidate();
    },
    onError: (err) => toast({ title: "Could not open consultation", description: err.message, variant: "destructive" }),
  });

  const closeMutation = trpc.participation.adminCloseOfficialConsultation.useMutation({
    onSuccess: () => {
      toast({ title: "Consultation closed" });
      utils.participation.adminListConsultations.invalidate();
    },
    onError: (err) => toast({ title: "Could not close consultation", description: err.message, variant: "destructive" }),
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Official Consultations</h1>
            <p className="text-muted-foreground font-bold uppercase text-xs tracking-widest">Manage high-stakes verified issuer consultations</p>
          </div>
          <Button onClick={() => setIsCreating(true)} className="font-black uppercase tracking-wider w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-2" /> New Consultation
          </Button>
        </header>

        {isCreating && (
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase">Create Official Consultation</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest">Consultation Title</label>
                  <Input 
                    value={formData.title} 
                    onChange={e => setFormData({...formData, title: e.target.value})}
                    placeholder="e.g., Draft National Land Policy Review"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest">Verified Issuer Name</label>
                  <Input 
                    value={formData.verifiedIssuerName} 
                    onChange={e => setFormData({...formData, verifiedIssuerName: e.target.value})}
                    placeholder="e.g., Ministry of Lands"
                    required
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-[10px] font-black uppercase tracking-widest">Description</label>
                  <Textarea 
                    value={formData.description} 
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    placeholder="Full details of the consultation..."
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest">Mandate Source</label>
                  <Input 
                    value={formData.mandateSource} 
                    onChange={e => setFormData({...formData, mandateSource: e.target.value})}
                    placeholder="e.g., Constitution Article 67"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest">Governance Approval Ref</label>
                  <Input 
                    value={formData.governanceApprovalRef} 
                    onChange={e => setFormData({...formData, governanceApprovalRef: e.target.value})}
                    placeholder="e.g., CAB-RES-2026-45"
                    required
                  />
                </div>
                <div className="md:col-span-2 flex justify-end gap-2">
                  <Button type="button" variant="ghost" onClick={() => setIsCreating(false)}>Cancel</Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    Create Draft
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 gap-6">
          {isLoading ? <div className="p-12 text-center">Loading consultations...</div> : isError ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
              <AlertTriangle className="w-6 h-6 text-destructive" />
              <div>
                <p className="text-sm font-bold text-foreground">Couldn't load consultations right now.</p>
                <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there are none.</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5 font-black uppercase tracking-widest text-[10px]">
                <RotateCcw className="w-3.5 h-3.5" />
                Try again
              </Button>
            </div>
          ) : consultations?.length === 0 ? (
            <div className="p-12 text-center bg-muted rounded-3xl border border-dashed border-border text-muted-foreground font-bold uppercase text-xs">
              No official consultations yet
            </div>
          ) : (
            consultations?.map((c) => (
              <Card key={c.id} className="border-border shadow-none overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge className={
                          c.status === 'open' ? 'bg-emerald-600' :
                          c.status === 'closed' ? 'bg-foreground text-background' :
                          'bg-amber-600'
                        }>
                          {c.status}
                        </Badge>
                        <Badge variant="outline" className="border-blue-200 text-blue-700 dark:border-blue-800 dark:text-blue-400 font-black uppercase text-[10px]">
                          <ShieldCheck className="w-3 h-3 mr-1" /> Official
                        </Badge>
                      </div>
                      <h3 className="text-xl font-black uppercase tracking-tight">{c.title}</h3>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        Issuer: {c.verifiedIssuerName} • Mandate: {c.mandateSource}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {c.status === 'draft' && (
                        <Button 
                          size="sm" 
                          className="bg-emerald-600 font-black uppercase tracking-widest text-[10px] h-9"
                          onClick={() => openMutation.mutate({ id: c.id })}
                          disabled={openMutation.isPending}
                        >
                          <Play className="w-3 h-3 mr-2" /> Open
                        </Button>
                      )}
                      {c.status === 'open' && (
                        <Button 
                          size="sm" 
                          variant="destructive"
                          className="font-black uppercase tracking-widest text-[10px] h-9"
                          onClick={() => closeMutation.mutate({ id: c.id })}
                          disabled={closeMutation.isPending}
                        >
                          <Square className="w-3 h-3 mr-2" /> Close
                        </Button>
                      )}
                      <Button variant="outline" size="sm" disabled title="Question management UI isn't built yet" className="font-black uppercase tracking-widest text-[10px] h-9">
                        <FileText className="w-3 h-3 mr-2" /> Questions
                      </Button>
                      <Button variant="outline" size="sm" disabled title="Audit log viewer isn't built yet (backend already records these events)" className="font-black uppercase tracking-widest text-[10px] h-9">
                        <Activity className="w-3 h-3 mr-2" /> Audit
                      </Button>
                      <Button variant="outline" size="sm" disabled title="Offline entry form isn't built yet (backend already supports recording these)" className="font-black uppercase tracking-widest text-[10px] h-9">
                        <UserPlus className="w-3 h-3 mr-2" /> Offline Entry
                      </Button>
                    </div>
                  </div>
                  <div className="bg-muted px-6 py-3 border-t border-border flex items-center justify-between">
                    <div className="flex gap-6">
                      <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                        <Clock className="w-3 h-3" />
                        Started: {c.collectionWindowStart ? new Date(c.collectionWindowStart).toLocaleDateString() : 'N/A'}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                        <FileText className="w-3 h-3" />
                        Ref: {c.governanceApprovalRef}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
  );
}
