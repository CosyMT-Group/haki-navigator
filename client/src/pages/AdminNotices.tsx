import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { Plus, Edit, Send, XCircle, AlertCircle, AlertTriangle, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Real categories the notices.notices table actually supports (schema
// comment: "levy" | "regulation" | "gazette" | "tender" | "policy" |
// "court_order" | "county" | "other") -- grouped here only for the admin's
// benefit when choosing an audience; the underlying data model is the same
// one table either way, not two separate systems. "regulation"/"levy"/
// "tender" are what the citizen-facing Notices page's tab=business filter
// already reads (server/routers/notices.ts listNotices).
const CITIZEN_CATEGORIES = [
  { value: "gazette", label: "Gazette Notice" },
  { value: "policy", label: "Policy" },
  { value: "court_order", label: "Court Order" },
  { value: "county", label: "County Notice" },
  { value: "other", label: "Other (Citizens)" },
];
const BUSINESS_CATEGORIES = [
  { value: "regulation", label: "Regulation" },
  { value: "levy", label: "Levy / Tax" },
  { value: "tender", label: "Tender" },
];

function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-+|-+$)/g, "");
}

const EMPTY_FORM = {
  audience: "citizens" as "citizens" | "business",
  sourceId: "",
  title: "",
  category: "gazette",
  headline: "",
  plainLanguageSummary: "",
  originalUrl: "",
  publicationDate: "",
  effectiveDate: "",
  deadlineDate: "",
  affectedGroups: "",
  whatChanged: "",
  whatToDoNext: "",
};

function CreateNoticeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [form, setForm] = useState(EMPTY_FORM);
  const { data: sources } = trpc.notices.getSourceList.useQuery();

  const createMutation = trpc.notices.adminCreateNotice.useMutation({
    onSuccess: () => {
      toast({ title: "Notice created as a draft", description: "Review it, then publish when ready." });
      utils.notices.adminListNotices.invalidate();
      setForm(EMPTY_FORM);
      onOpenChange(false);
    },
    onError: (err) => toast({ title: "Could not create notice", description: err.message, variant: "destructive" }),
  });

  const set = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const categories = form.audience === "citizens" ? CITIZEN_CATEGORIES : BUSINESS_CATEGORIES;

  const canSubmit = form.sourceId && form.title.trim().length > 2 && form.headline.trim().length > 2;

  const handleSubmit = () => {
    if (!canSubmit) return;
    createMutation.mutate({
      sourceId: Number(form.sourceId),
      title: form.title.trim(),
      slug: `${slugify(form.title)}-${Date.now().toString(36)}`,
      category: form.category,
      headline: form.headline.trim(),
      plainLanguageSummary: form.plainLanguageSummary.trim() || undefined,
      originalUrl: form.originalUrl.trim() || undefined,
      publicationDate: form.publicationDate || undefined,
      effectiveDate: form.effectiveDate || undefined,
      deadlineDate: form.deadlineDate || undefined,
      affectedGroups: form.affectedGroups.trim() || undefined,
      whatChanged: form.whatChanged.trim() || undefined,
      whatToDoNext: form.whatToDoNext.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle>Create official notice</DialogTitle>
          <DialogDescription>
            Publish a real government announcement, sourced from an official body (e.g. Kenya Gazette) or any other valid government source.
            Saved as a draft first — review and publish separately.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, audience: "citizens", category: CITIZEN_CATEGORIES[0].value }))}
              className={`p-3 rounded-xl border text-left text-xs font-bold ${form.audience === "citizens" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
            >
              For Citizens
              <p className="font-medium text-muted-foreground text-[10px] mt-0.5">Gazette, policy, court orders, county notices</p>
            </button>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, audience: "business", category: BUSINESS_CATEGORIES[0].value }))}
              className={`p-3 rounded-xl border text-left text-xs font-bold ${form.audience === "business" ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
            >
              For Businesses
              <p className="font-medium text-muted-foreground text-[10px] mt-0.5">Regulations, levies, tenders</p>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Official source *</label>
              <select
                value={form.sourceId}
                onChange={(e) => setForm((p) => ({ ...p, sourceId: e.target.value }))}
                className="w-full h-10 px-3 rounded-md border border-border bg-background text-sm"
              >
                <option value="">Select a source…</option>
                {(sources ?? []).map((s: any) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full h-10 px-3 rounded-md border border-border bg-background text-sm"
              >
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Title *</label>
            <Input value={form.title} onChange={set("title")} placeholder="e.g. Gazette Notice No. 1234 of 2026" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Headline *</label>
            <Input value={form.headline} onChange={set("headline")} placeholder="One-line summary shown in the notice list" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Plain-language summary</label>
            <Textarea value={form.plainLanguageSummary} onChange={set("plainLanguageSummary")} className="min-h-20" placeholder="What this notice means, in plain language" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Publication date</label>
              <Input type="date" value={form.publicationDate} onChange={set("publicationDate")} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Effective date</label>
              <Input type="date" value={form.effectiveDate} onChange={set("effectiveDate")} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Deadline (if any)</label>
              <Input type="date" value={form.deadlineDate} onChange={set("deadlineDate")} />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Original source URL</label>
            <Input value={form.originalUrl} onChange={set("originalUrl")} placeholder="https://kenyalaw.org/... or the source's own page" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Who is affected</label>
            <Input value={form.affectedGroups} onChange={set("affectedGroups")} placeholder="e.g. Registered SACCOs, boda boda operators" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">What to do next</label>
            <Textarea value={form.whatToDoNext} onChange={set("whatToDoNext")} className="min-h-16" placeholder="Concrete next step for the reader" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!canSubmit || createMutation.isPending} onClick={handleSubmit}>
            {createMutation.isPending ? "Saving…" : "Save as draft"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function AdminNotices() {
  const { data: notices, isLoading, isError, refetch } = trpc.notices.adminListNotices.useQuery();
  const { toast } = useToast();
  const utils = trpc.useContext();
  const [createOpen, setCreateOpen] = useState(false);

  const publishMutation = trpc.notices.adminPublishNotice.useMutation({
    onSuccess: () => {
      toast({ title: "Notice published successfully" });
      utils.notices.adminListNotices.invalidate();
      // Publishing changes the citizen-facing unread count and list too --
      // without this, an admin's own badge (and anyone else's, once their
      // 8s poll catches up) stayed stuck at the pre-publish number.
      utils.notices.getUnreadCount.invalidate();
      utils.notices.listNotices.invalidate();
      utils.notifications.getUnreadCounts.invalidate();
      utils.notifications.listNotifications.invalidate();
    },
    onError: (err) => toast({ title: "Could not publish notice", description: err.message, variant: "destructive" }),
  });

  const retractMutation = trpc.notices.adminRetractNotice.useMutation({
    onSuccess: () => {
      toast({ title: "Notice retracted" });
      utils.notices.adminListNotices.invalidate();
      utils.notices.getUnreadCount.invalidate();
      utils.notices.listNotices.invalidate();
    },
    onError: (err) => toast({ title: "Could not retract notice", description: err.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="p-8 animate-pulse space-y-4"><div className="h-10 w-full bg-muted rounded"></div></div>;

  // A load failure previously fell straight through to the table's own
  // "No notices found" empty row -- indistinguishable from a genuinely
  // empty notice list, which is a real risk for an admin queue (drafts
  // awaiting review silently invisible).
  if (isError) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
          <AlertTriangle className="w-6 h-6 text-destructive" />
          <div>
            <p className="text-sm font-medium text-foreground">Couldn't load notices right now.</p>
            <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign the queue is empty.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight">Manage Notices</h1>
            <p className="text-sm text-muted-foreground">Create, review, and publish official notices for citizens and businesses.</p>
          </div>
          <Button className="gap-2" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" />
            Create Notice
          </Button>
        </div>

        <div className="border rounded-xl overflow-hidden bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted">
                <TableHead className="text-[10px] font-bold uppercase">Status</TableHead>
                <TableHead className="text-[10px] font-bold uppercase">Notice Title</TableHead>
                <TableHead className="text-[10px] font-bold uppercase">Category</TableHead>
                <TableHead className="text-[10px] font-bold uppercase">Pub Date</TableHead>
                <TableHead className="text-[10px] font-bold uppercase text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notices?.map((notice) => (
                <TableRow key={notice.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge variant={notice.isPublished ? "default" : "secondary"} className="text-[9px] px-1.5 py-0 w-fit">
                        {notice.isPublished ? "Published" : "Draft"}
                      </Badge>
                      <span className="text-[9px] text-muted-foreground uppercase font-bold">
                        {notice.verificationStatus.replace("_", " ")}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-md">
                    <p className="text-xs font-bold line-clamp-1">{notice.title}</p>
                    <p className="text-[10px] text-muted-foreground">slug: {notice.slug}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[9px] uppercase">{notice.category}</Badge>
                  </TableCell>
                  <TableCell className="text-[10px] font-medium">
                    {notice.publicationDate ? format(new Date(notice.publicationDate), "MMM d, yyyy") : "N/A"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon-sm" disabled title="Full edit form not yet built -- use publish/retract below" aria-label="Edit notice">
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      {!notice.isPublished ? (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => publishMutation.mutate({ id: notice.id })}
                          disabled={publishMutation.isPending}
                          aria-label="Publish notice"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            const reason = prompt("Enter reason for retraction:");
                            if (reason) retractMutation.mutate({ id: notice.id, reason });
                          }}
                          disabled={retractMutation.isPending}
                          aria-label="Retract notice"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {(!notices || notices.length === 0) && (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center">
                    <div className="flex flex-col items-center justify-center text-muted-foreground">
                      <AlertCircle className="w-8 h-8 mb-2" />
                      <p className="text-sm font-medium">No notices found</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <CreateNoticeDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}
