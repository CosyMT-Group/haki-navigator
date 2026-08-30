import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Building2,
  ShieldCheck,
  UserPlus,
  Search,
  ShieldAlert,
  MoreHorizontal,
  X,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminInstitutions() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: institutions, isLoading, isError, refetch } = trpc.institutions.adminListInstitutions.useQuery();
  const verifyMutation = trpc.institutions.adminVerifyInstitution.useMutation({
    onSuccess: () => refetch(),
    onError: (err) => toast.error(`Could not verify institution: ${err.message}`),
  });
  // Real backend capability that had zero frontend entry point -- the
  // "Assign" button below rendered but did nothing.
  const assignMutation = trpc.institutions.adminAssignAdmin.useMutation({
    onSuccess: () => { toast.success("Admin assigned."); refetch(); },
    onError: (err) => toast.error(`Could not assign admin: ${err.message}`),
  });

  const filtered = (institutions ?? []).filter((inst: any) => {
    const matchSearch =
      !search ||
      inst.name.toLowerCase().includes(search.toLowerCase()) ||
      inst.institutionType.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || inst.institutionType === typeFilter;
    const matchStatus =
      statusFilter === "all" ||
      (statusFilter === "verified" && inst.isVerified) ||
      (statusFilter === "pending" && !inst.isVerified);
    return matchSearch && matchType && matchStatus;
  });

  const institutionTypes = Array.from(
    new Set((institutions ?? []).map((i: any) => i.institutionType))
  ).sort() as string[];

  if (isLoading) {
    return (
        <div className="p-8 animate-pulse space-y-4">
          <div className="h-12 w-3/4 bg-muted rounded" />
          <div className="h-64 bg-muted rounded" />
        </div>
    );
  }

  // A load failure previously fell straight through to the table's own
  // "No institutions match your filters" empty row.
  if (isError) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
          <AlertTriangle className="w-6 h-6 text-destructive" />
          <div>
            <p className="text-sm font-medium text-foreground">Couldn't load institutions right now.</p>
            <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign there's nothing here.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Institutional Governance</h1>
            <p className="text-muted-foreground text-lg">
              Manage verified institution profiles and administrative access.
            </p>
          </div>
          <Button
            disabled
            title="Institution registration isn't built yet -- institutions currently enter the system via the citizen-facing organization directory, not this admin flow."
            className="h-12 bg-foreground text-background hover:bg-foreground/90 font-bold uppercase tracking-wider gap-2"
          >
            <Building2 className="w-5 h-5" />
            Register Institution
          </Button>
        </header>

        <Card className="border-border shadow-xl shadow-muted overflow-hidden">
          <CardHeader className="p-0 border-b border-border">
            <div className="p-4 flex flex-col md:flex-row gap-3 items-start md:items-center justify-between bg-muted">
              {/* Search */}
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or type..."
                  className="pl-10 bg-background"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filters */}
              <div className="flex gap-2 flex-wrap">
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="h-9 w-44 bg-background text-xs font-semibold">
                    <SelectValue placeholder="All Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {institutionTypes.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 w-44 bg-background text-xs font-semibold">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Result count */}
              <p className="text-xs text-muted-foreground whitespace-nowrap">
                {filtered.length} of {institutions?.length ?? 0} institutions
              </p>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border">
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Institution</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Type</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Status</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Admin User</th>
                    <th className="px-6 py-4 text-right" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-sm text-muted-foreground">
                        No institutions match your filters.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((inst: any) => (
                      <tr key={inst.id} className="hover:bg-muted/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center text-muted-foreground">
                              <Building2 className="w-5 h-5" />
                            </div>
                            <div className="font-bold text-foreground">{inst.name}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant="secondary" className="text-[10px] font-bold py-0 uppercase">
                            {inst.institutionType.replace(/_/g, " ")}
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
                            <div className="text-xs font-bold text-muted-foreground">User ID: {inst.adminUserId}</div>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={assignMutation.isPending}
                              onClick={() => {
                                const userIdInput = prompt("Enter the numeric user ID to assign as this institution's admin:");
                                const userId = userIdInput ? Number(userIdInput) : NaN;
                                if (userIdInput && Number.isFinite(userId)) {
                                  assignMutation.mutate({ id: inst.id, adminUserId: userId });
                                } else if (userIdInput) {
                                  toast.error("Enter a valid numeric user ID.");
                                }
                              }}
                              className="h-7 text-[10px] font-black uppercase text-rose-600 hover:text-rose-700 hover:bg-rose-50 gap-1 px-2"
                            >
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
                                disabled={verifyMutation.isPending}
                                className="h-8 bg-emerald-600 hover:bg-emerald-700 font-bold uppercase text-[10px] tracking-wider"
                              >
                                {verifyMutation.isPending ? "Verifying…" : "Verify"}
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled title="No further actions available yet for this institution">
                              <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
  );
}
