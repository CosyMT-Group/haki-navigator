import React from "react";
import AppLayout from "@/components/AppLayout";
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
import { format } from "date-fns";
import { Plus, Edit, Send, XCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminNotices() {
  const { data: notices, isLoading } = trpc.notices.adminListNotices.useQuery();
  const { toast } = useToast();
  const utils = trpc.useContext();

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
    }
  });

  const retractMutation = trpc.notices.adminRetractNotice.useMutation({
    onSuccess: () => {
      toast({ title: "Notice retracted" });
      utils.notices.adminListNotices.invalidate();
      utils.notices.getUnreadCount.invalidate();
      utils.notices.listNotices.invalidate();
    }
  });

  if (isLoading) return <AppLayout><div className="p-8 animate-pulse space-y-4"><div className="h-10 w-full bg-slate-100 rounded"></div></div></AppLayout>;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight">Manage Notices</h1>
            <p className="text-sm text-slate-500">Create, review, and publish official notices.</p>
          </div>
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            Create Notice
          </Button>
        </div>

        <div className="border rounded-xl overflow-hidden bg-white">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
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
                      <span className="text-[9px] text-slate-400 uppercase font-bold">
                        {notice.verificationStatus.replace("_", " ")}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-md">
                    <p className="text-xs font-bold line-clamp-1">{notice.title}</p>
                    <p className="text-[10px] text-slate-400">slug: {notice.slug}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[9px] uppercase">{notice.category}</Badge>
                  </TableCell>
                  <TableCell className="text-[10px] font-medium">
                    {notice.publicationDate ? format(new Date(notice.publicationDate), "MMM d, yyyy") : "N/A"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      {!notice.isPublished ? (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-7 w-7 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => publishMutation.mutate({ id: notice.id })}
                        >
                          <Send className="w-3.5 h-3.5" />
                        </Button>
                      ) : (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            const reason = prompt("Enter reason for retraction:");
                            if (reason) retractMutation.mutate({ id: notice.id, reason });
                          }}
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
                    <div className="flex flex-col items-center justify-center text-slate-400">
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
    </AppLayout>
  );
}
