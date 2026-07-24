import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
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
  Square
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ContextualBackButton } from "@/components/ContextualBackButton";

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

  const { data: consultations, isLoading } = trpc.participation.adminListConsultations.useQuery();
  
  const createMutation = trpc.participation.adminCreateOfficialConsultation.useMutation({
    onSuccess: () => {
      toast({ title: "Consultation created" });
      setIsCreating(false);
      utils.participation.adminListConsultations.invalidate();
    }
  });

  const openMutation = trpc.participation.adminOpenOfficialConsultation.useMutation({
    onSuccess: () => {
      toast({ title: "Consultation opened" });
      utils.participation.adminListConsultations.invalidate();
    }
  });

  const closeMutation = trpc.participation.adminCloseOfficialConsultation.useMutation({
    onSuccess: () => {
      toast({ title: "Consultation closed" });
      utils.participation.adminListConsultations.invalidate();
    }
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <ContextualBackButton fallbackHref="/admin" />
        <header className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-4xl font-black uppercase tracking-tight">Official Consultations</h1>
            <p className="text-slate-500 font-bold uppercase text-xs tracking-widest">Manage high-stakes verified issuer consultations</p>
          </div>
          <Button onClick={() => setIsCreating(true)} className="bg-blue-600 font-black uppercase tracking-wider">
            <Plus className="w-4 h-4 mr-2" /> New Consultation
          </Button>
        </header>

        {isCreating && (
          <Card className="border-blue-200 bg-blue-50/30">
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
                  <Button type="submit" className="bg-blue-600" disabled={createMutation.isPending}>
                    Create Draft
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 gap-6">
          {isLoading ? <div className="p-12 text-center">Loading consultations...</div> : (
            consultations?.map((c) => (
              <Card key={c.id} className="border-slate-200 shadow-none overflow-hidden">
                <CardContent className="p-0">
                  <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge className={
                          c.status === 'open' ? 'bg-emerald-600' :
                          c.status === 'closed' ? 'bg-slate-600' :
                          'bg-amber-600'
                        }>
                          {c.status}
                        </Badge>
                        <Badge variant="outline" className="border-blue-200 text-blue-700 font-black uppercase text-[10px]">
                          <ShieldCheck className="w-3 h-3 mr-1" /> Official
                        </Badge>
                      </div>
                      <h3 className="text-xl font-black uppercase tracking-tight">{c.title}</h3>
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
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
                      <Button variant="outline" size="sm" className="font-black uppercase tracking-widest text-[10px] h-9">
                        <FileText className="w-3 h-3 mr-2" /> Questions
                      </Button>
                      <Button variant="outline" size="sm" className="font-black uppercase tracking-widest text-[10px] h-9">
                        <Activity className="w-3 h-3 mr-2" /> Audit
                      </Button>
                      <Button variant="outline" size="sm" className="font-black uppercase tracking-widest text-[10px] h-9">
                        <UserPlus className="w-3 h-3 mr-2" /> Offline Entry
                      </Button>
                    </div>
                  </div>
                  <div className="bg-slate-50 px-6 py-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex gap-6">
                      <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        <Clock className="w-3 h-3" /> 
                        Started: {c.collectionWindowStart ? new Date(c.collectionWindowStart).toLocaleDateString() : 'N/A'}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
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
    </AppLayout>
  );
}
