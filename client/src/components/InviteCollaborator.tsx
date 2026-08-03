/**
 * InviteCollaborator — workspace team management panel.
 *
 * Usage:
 *   <InviteCollaborator workspaceId={id} isOwner={true} />
 *
 * Features:
 * - Lists current workspace members with role badge, join date, and remove button
 * - Invite-by-email form with role selector (collaborator / advisor / reviewer)
 * - Owner-only: invite and remove actions are hidden for non-owners
 * - Inline error and success feedback
 * - Auto-refreshes member list after invite or remove
 */
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Users,
  UserPlus,
  UserMinus,
  Mail,
  Crown,
  Shield,
  Eye,
  Handshake,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type MemberRole = "owner" | "collaborator" | "advisor" | "reviewer";
type InviteRole = "collaborator" | "advisor" | "reviewer";

const INVITE_ROLE_OPTIONS: Array<{ value: InviteRole; label: string; description: string; icon: React.ReactNode }> = [
  {
    value: "collaborator",
    label: "Collaborator",
    description: "Can view and update tasks, add evidence",
    icon: <Handshake className="h-3.5 w-3.5" />,
  },
  {
    value: "advisor",
    label: "Advisor",
    description: "Can view all stages and add notes",
    icon: <Shield className="h-3.5 w-3.5" />,
  },
  {
    value: "reviewer",
    label: "Reviewer",
    description: "Read-only access to review progress",
    icon: <Eye className="h-3.5 w-3.5" />,
  },
];

function roleBadgeColor(role: MemberRole): string {
  switch (role) {
    case "owner": return "bg-primary/10 text-primary border-primary/20";
    case "collaborator": return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800";
    case "advisor": return "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-800";
    case "reviewer": return "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-950/30 dark:text-slate-400 dark:border-slate-800";
  }
}

function roleIcon(role: MemberRole) {
  switch (role) {
    case "owner": return <Crown className="h-3 w-3" />;
    case "collaborator": return <Handshake className="h-3 w-3" />;
    case "advisor": return <Shield className="h-3 w-3" />;
    case "reviewer": return <Eye className="h-3 w-3" />;
  }
}

// ─── Member Row ───────────────────────────────────────────────────────────────

interface MemberRowProps {
  member: {
    id: number;
    userId: number;
    role: string;
    userName: string | null;
    userEmail: string | null;
    createdAt: Date;
  };
  isOwner: boolean;
  currentUserId?: number;
  onRemove: (memberId: number, displayName: string) => void;
  isRemoving: boolean;
}

function MemberRow({ member, isOwner, currentUserId, onRemove, isRemoving }: MemberRowProps) {
  const role = member.role as MemberRole;
  const displayName = member.userName ?? member.userEmail ?? `User #${member.userId}`;
  const isCurrentUser = member.userId === currentUserId;
  const canRemove = isOwner && role !== "owner" && !isCurrentUser;

  return (
    <div className="flex items-center gap-3 py-2.5 px-3 rounded-xl border border-border/60 bg-background">
      {/* Avatar placeholder */}
      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
        <span className="text-xs font-semibold text-primary">
          {(member.userName ?? member.userEmail ?? "?").charAt(0).toUpperCase()}
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-medium text-foreground truncate">
            {displayName}
            {isCurrentUser && (
              <span className="ml-1 text-[10px] text-muted-foreground font-normal">(you)</span>
            )}
          </p>
          <span className={cn(
            "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold flex-shrink-0",
            roleBadgeColor(role)
          )}>
            {roleIcon(role)}
            {role.charAt(0).toUpperCase() + role.slice(1)}
          </span>
        </div>
        {member.userEmail && member.userName && (
          <p className="text-[11px] text-muted-foreground truncate">{member.userEmail}</p>
        )}
        <p className="text-[10px] text-muted-foreground mt-0.5">
          Joined {new Date(member.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}
        </p>
      </div>

      {canRemove && (
        <button
          onClick={() => onRemove(member.id, displayName)}
          disabled={isRemoving}
          className="flex-shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-colors disabled:opacity-50"
          aria-label={`Remove ${displayName} from workspace`}
          title="Remove from workspace"
        >
          {isRemoving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <UserMinus className="h-3.5 w-3.5" />
          )}
        </button>
      )}
    </div>
  );
}

// ─── Invite Form ──────────────────────────────────────────────────────────────

interface InviteFormProps {
  workspaceId: number;
  onSuccess: () => void;
}

function InviteForm({ workspaceId, onSuccess }: InviteFormProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InviteRole>("collaborator");
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const inviteMutation = trpc.founder.inviteCollaborator.useMutation({
    onSuccess: (data) => {
      setEmail("");
      setError(null);
      setSuccessMsg(`${data.invitee.name ?? data.invitee.email} has been added as a ${role}.`);
      setTimeout(() => setSuccessMsg(null), 4000);
      onSuccess();
    },
    onError: (err) => {
      setError(err.message ?? "Failed to invite collaborator. Please try again.");
    },
  });

  const selectedRole = INVITE_ROLE_OPTIONS.find((o) => o.value === role)!;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) { setError("Please enter an email address."); return; }
    setError(null);
    setSuccessMsg(null);
    inviteMutation.mutate({ workspaceId, email: email.trim(), role });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-border/40 mt-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Invite a collaborator
      </p>

      <div className="flex gap-2">
        {/* Email input */}
        <div className="flex-1 relative">
          <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="colleague@example.com"
            className="w-full rounded-lg border border-border bg-background pl-8 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
            required
          />
        </div>

        {/* Role dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowRoleDropdown((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-muted/50 transition-colors whitespace-nowrap"
          >
            {selectedRole.icon}
            {selectedRole.label}
            <ChevronDown className="h-3 w-3 text-muted-foreground" />
          </button>
          {showRoleDropdown && (
            <div className="absolute right-0 top-full mt-1 z-50 w-64 rounded-xl border border-border bg-background shadow-lg overflow-hidden">
              {INVITE_ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => { setRole(opt.value); setShowRoleDropdown(false); }}
                  className={cn(
                    "w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-muted/50 transition-colors",
                    role === opt.value && "bg-primary/5"
                  )}
                >
                  <span className={cn(
                    "mt-0.5 flex-shrink-0",
                    role === opt.value ? "text-primary" : "text-muted-foreground"
                  )}>
                    {opt.icon}
                  </span>
                  <div>
                    <p className={cn("text-sm font-medium", role === opt.value ? "text-primary" : "text-foreground")}>
                      {opt.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{opt.description}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Error / success */}
      {error && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg border border-destructive/30 bg-destructive/5">
          <AlertCircle className="h-3.5 w-3.5 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}
      {successMsg && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/60 dark:border-emerald-800/40 dark:bg-emerald-950/20">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-700 dark:text-emerald-400">{successMsg}</p>
        </div>
      )}

      <Button
        type="submit"
        size="sm"
        className="gap-1.5"
        disabled={inviteMutation.isPending || !email.trim()}
      >
        {inviteMutation.isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <UserPlus className="h-3.5 w-3.5" />
        )}
        Send invite
      </Button>

      <p className="text-[10px] text-muted-foreground">
        The person must already have a Haki Navigator account. They will be added immediately (no email notification yet).
      </p>
    </form>
  );
}

// ─── InviteCollaborator ───────────────────────────────────────────────────────

interface InviteCollaboratorProps {
  workspaceId: number;
  /** True if the current user is the workspace owner */
  isOwner: boolean;
  currentUserId?: number;
}

export default function InviteCollaborator({ workspaceId, isOwner, currentUserId }: InviteCollaboratorProps) {
  const [removingId, setRemovingId] = useState<number | null>(null);
  const utils = trpc.useUtils();

  const membersQuery = trpc.founder.getWorkspaceMembers.useQuery(
    { workspaceId },
    { staleTime: 30 * 1000 }
  );

  const removeMutation = trpc.founder.removeCollaborator.useMutation({
    onSuccess: () => {
      setRemovingId(null);
      utils.founder.getWorkspaceMembers.invalidate({ workspaceId });
    },
    onError: () => setRemovingId(null),
  });

  const handleRemove = (memberId: number, displayName: string) => {
    if (!confirm(`Remove ${displayName} from this workspace? They will lose access immediately.`)) return;
    setRemovingId(memberId);
    removeMutation.mutate({ workspaceId, memberId });
  };

  const handleInviteSuccess = () => {
    utils.founder.getWorkspaceMembers.invalidate({ workspaceId });
  };

  const members = membersQuery.data ?? [];

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground">Team</h3>
        <span className="inline-flex items-center rounded-full border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          {members.length} {members.length === 1 ? "member" : "members"}
        </span>
      </div>

      {/* Members list */}
      {membersQuery.isLoading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => <div key={i} className="h-16 rounded-xl skeleton" />)}
        </div>
      ) : members.length > 0 ? (
        <div className="space-y-2">
          {members.map((m) => (
            <MemberRow
              key={m.id}
              member={{
                ...m,
                createdAt: new Date(m.createdAt),
              }}
              isOwner={isOwner}
              currentUserId={currentUserId}
              onRemove={handleRemove}
              isRemoving={removingId === m.id}
            />
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground italic px-1">No team members yet.</p>
      )}

      {/* Invite form — owner only */}
      {isOwner && (
        <InviteForm workspaceId={workspaceId} onSuccess={handleInviteSuccess} />
      )}
    </div>
  );
}
