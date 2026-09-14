import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { CalendarClock, Loader2, MapPin, Globe2, Check, X } from "lucide-react";

function formatDateRange(start: string | Date, end?: string | Date | null) {
  const s = new Date(start);
  const sStr = s.toLocaleString("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  if (!end) return sStr;
  const e = new Date(end);
  return `${sStr} – ${e.toLocaleString("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`;
}

function EventRow({ event }: { event: any }) {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const [notes, setNotes] = useState("");
  const [showRejectNotes, setShowRejectNotes] = useState(false);

  const moderate = trpc.businessEvents.adminModerate.useMutation({
    onSuccess: (_result, variables) => {
      toast({ title: variables.decision === "approved" ? "Event approved" : "Event rejected" });
      utils.businessEvents.adminListPending.invalidate();
    },
    onError: (err) => toast({ title: "Could not update event", description: err.message, variant: "destructive" }),
  });

  return (
    <Card className="border-border shadow-none">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm">{event.title}</h3>
              <Badge variant="outline" className="text-[9px] uppercase text-muted-foreground">{event.eventType}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">{event.organizationName}</p>
            {event.description && <p className="text-xs text-foreground/80 line-clamp-2">{event.description}</p>}
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-1">
              <span className="flex items-center gap-1"><CalendarClock className="w-3 h-3" />{formatDateRange(event.scheduledStart, event.scheduledEnd)}</span>
              {event.isVirtual ? (
                <span className="flex items-center gap-1"><Globe2 className="w-3 h-3" />Virtual</span>
              ) : (
                (event.venueName || event.county) && (
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{event.venueName}{event.venueName && event.county ? ", " : ""}{event.county}</span>
                )
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              disabled={moderate.isPending}
              onClick={() => moderate.mutate({ id: event.id, decision: "approved" })}
            >
              <Check className="w-3.5 h-3.5 mr-1" /> Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-rose-700 border-rose-200 hover:bg-rose-50"
              disabled={moderate.isPending}
              onClick={() => setShowRejectNotes((v) => !v)}
            >
              <X className="w-3.5 h-3.5 mr-1" /> Reject
            </Button>
          </div>
        </div>

        {showRejectNotes && (
          <div className="flex items-center gap-2 pt-1 border-t border-border">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Reason for rejection (shown to the submitting organization)"
              className="text-xs min-h-16"
            />
            <Button
              size="sm"
              variant="destructive"
              disabled={moderate.isPending}
              onClick={() => moderate.mutate({ id: event.id, decision: "rejected", notes: notes.trim() || undefined })}
            >
              {moderate.isPending ? "Sending…" : "Confirm reject"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminEvents() {
  const { data: events, isLoading } = trpc.businessEvents.adminListPending.useQuery();

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-primary" />
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Event Review</h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Organization-submitted events awaiting approval before they appear publicly under Opportunities.
        </p>
      </header>

      {isLoading && <Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />}
      {!isLoading && (events ?? []).length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-12">No events awaiting review.</p>
      )}
      <div className="space-y-4">
        {(events ?? []).map((event: any) => (
          <EventRow key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}
