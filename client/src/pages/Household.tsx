import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Users, Plus, Trash2, ArrowRight, User, Loader2, AlertTriangle } from "lucide-react";
import { getLoginUrl } from "@/const";

const RELATIONSHIPS = [
  "Spouse", "Child", "Parent", "Sibling", "Grandparent", "Grandchild",
  "Aunt/Uncle", "Niece/Nephew", "Cousin", "Guardian", "Dependent", "Other"
];

export default function Household() {
  const { isAuthenticated, loading } = useAuth();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newMember, setNewMember] = useState({ memberName: "", relationship: "", dateOfBirth: "" });

  const membersQuery = trpc.household.listMembers.useQuery(undefined, { enabled: isAuthenticated });
  const addMutation = trpc.household.addMember.useMutation({
    onSuccess: () => {
      membersQuery.refetch();
      setShowAddDialog(false);
      setNewMember({ memberName: "", relationship: "", dateOfBirth: "" });
      toast.success("Household member added.");
    },
    onError: () => toast.error("Failed to add member."),
  });
  const removeMutation = trpc.household.removeMember.useMutation({
    onSuccess: () => {
      membersQuery.refetch();
      toast.success("Member removed.");
    },
    onError: () => toast.error("Failed to remove member."),
  });

  if (loading) {
    return (

        <div className="container py-12 max-w-xl mx-auto space-y-4">
          <div className="h-16 rounded-2xl skeleton" />
          <div className="h-48 rounded-2xl skeleton" />
        </div>

    );
  }

  if (!isAuthenticated) {
    return (

        <div className="container py-20 max-w-md mx-auto text-center space-y-4">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/8">
              <Users className="h-8 w-8 text-primary" />
            </div>
          </div>
          <h1 className="font-display text-2xl font-semibold">Household</h1>
          <p className="text-muted-foreground">
            Sign in to manage journeys on behalf of family members and dependants.
          </p>
          <Button
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => (window.location.href = getLoginUrl("/household"))}
          >
            Sign in
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

    );
  }

  const members = membersQuery.data ?? [];

  return (
    <>
      <div className="container py-8 max-w-xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold text-foreground">Household</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage journeys on behalf of family members and dependants.
            </p>
          </div>
          <Button
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={() => setShowAddDialog(true)}
          >
            <Plus className="h-4 w-4" />
            Add member
          </Button>
        </div>

        {/* Explainer */}
        <div className="rounded-xl bg-primary/5 border border-primary/15 px-4 py-3 text-sm text-foreground">
          <p className="font-medium mb-1">Delegated Access</p>
          <p className="text-muted-foreground text-xs leading-relaxed">
            You can navigate journeys on behalf of household members — such as registering a child's birth,
            managing a parent's pension, or handling a dependent's healthcare. All actions are logged against your account.
          </p>
        </div>

        {/* Members list */}
        {membersQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => <div key={i} className="h-20 rounded-xl skeleton" />)}
          </div>
        ) : membersQuery.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 py-10 text-center px-4">
            <AlertTriangle className="w-6 h-6 text-destructive" />
            <div>
              <p className="text-sm font-medium text-foreground">Couldn't load your household.</p>
              <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign it's empty.</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => membersQuery.refetch()}>Try again</Button>
          </div>
        ) : members.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <div className="flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <Users className="h-7 w-7 text-muted-foreground" />
              </div>
            </div>
            <p className="font-semibold text-foreground">No household members yet</p>
            <p className="text-sm text-muted-foreground">
              Add a family member to navigate journeys on their behalf.
            </p>
            <Button variant="outline" className="gap-2" onClick={() => setShowAddDialog(true)}>
              <Plus className="h-4 w-4" />
              Add first member
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {members.map((member: any) => (
              <Card key={member.id} className="border-border">
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/8">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">{member.memberName}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="secondary" className="text-xs">{member.relationship}</Badge>
                        {member.dateOfBirth && (
                          <span className="text-xs text-muted-foreground">
                            DOB: {member.dateOfBirth}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => removeMutation.mutate({ memberId: member.id })}
                    disabled={removeMutation.isPending}
                    aria-label="Remove household member"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add member dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Household Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input
                value={newMember.memberName}
                onChange={(e) => setNewMember((m) => ({ ...m, memberName: e.target.value }))}
                placeholder="e.g. Jane Mwangi"
              />
            </div>
            <div className="space-y-2">
              <Label>Relationship</Label>
              <Select
                value={newMember.relationship}
                onValueChange={(v) => setNewMember((m) => ({ ...m, relationship: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  {RELATIONSHIPS.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date of Birth (optional)</Label>
              <Input
                type="date"
                value={newMember.dateOfBirth}
                onChange={(e) => setNewMember((m) => ({ ...m, dateOfBirth: e.target.value }))}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => addMutation.mutate(newMember)}
                disabled={!newMember.memberName || !newMember.relationship || addMutation.isPending}
              >
                {addMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add member
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
