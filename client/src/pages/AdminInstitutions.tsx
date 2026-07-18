import React from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Building2, 
  ShieldCheck, 
  UserPlus, 
  Search, 
  ArrowRight,
  ShieldAlert,
  MoreHorizontal
} from "lucide-react";
import { Input } from "@/components/ui/input";

export default function AdminInstitutions() {
  const { data: institutions, isLoading, refetch } = trpc.institutions.adminListInstitutions.useQuery();
  const verifyMutation = trpc.institutions.adminVerifyInstitution.useMutation({
    onSuccess: () => refetch()
  });

  if (isLoading) return <AppLayout><div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-slate-200 rounded"></div></div></AppLayout>;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-4xl font-black uppercase tracking-tight">Institutional Governance</h1>
            <p className="text-slate-500 text-lg">Manage verified institution profiles and administrative access.</p>
          </div>
          <Button className="h-12 bg-slate-900 hover:bg-slate-800 font-bold uppercase tracking-wider gap-2">
            <Building2 className="w-5 h-5" />
            Register Institution
          </Button>
        </header>

        <Card className="border-slate-200 shadow-xl shadow-slate-100 overflow-hidden">
          <CardHeader className="p-0 border-b border-slate-200">
            <div className="p-4 flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-50">
              <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input placeholder="Search institutions..." className="pl-10 bg-white" />
              </div>
              <div className="flex gap-2">
                <Badge variant="outline" className="bg-white">All Types</Badge>
                <Badge variant="outline" className="bg-white">Verification Pending</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Institution</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Type</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Admin User</th>
                    <th className="px-6 py-4 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {institutions?.map((inst) => (
                    <tr key={inst.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div className="font-bold text-slate-900">{inst.name}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="secondary" className="text-[10px] font-bold py-0 uppercase">
                          {inst.institutionType.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        {inst.isVerified ? (
                          <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-black uppercase">
                            <ShieldCheck className="w-4 h-4" />
                            Verified
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-amber-600 text-[10px] font-black uppercase">
                            <ShieldAlert className="w-4 h-4" />
                            Pending
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {inst.adminUserId ? (
                          <div className="text-xs font-bold text-slate-600">User ID: {inst.adminUserId}</div>
                        ) : (
                          <Button variant="ghost" size="sm" className="h-7 text-[10px] font-black uppercase text-rose-600 hover:text-rose-700 hover:bg-rose-50 gap-1 px-2">
                            <UserPlus className="w-3 h-3" />
                            Assign
                          </Button>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          {!inst.isVerified && (
                            <Button 
                              size="sm" 
                              onClick={() => verifyMutation.mutate({ id: inst.id })}
                              className="h-8 bg-emerald-600 hover:bg-emerald-700 font-bold uppercase text-[10px] tracking-wider"
                            >
                              Verify
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="w-4 h-4 text-slate-400" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
