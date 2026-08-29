import React, { useState, useRef, useEffect } from "react";
import { useRoute } from "wouter";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  MessageCircle,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  User,
  ShieldCheck,
  LifeBuoy
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
export default function TicketDetail() {
  const [, params] = useRoute("/support/tickets/:id");
  const ticketId = params?.id ? parseInt(params.id) : null;
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data, isLoading, isError, refetch } = trpc.support.getTicket.useQuery(
    { id: ticketId || 0 },
    { enabled: !!ticketId }
  );

  const replyMutation = trpc.support.replyToTicket.useMutation({
    onSuccess: () => {
      setMessage("");
      toast.success("Reply sent to Haki Support.");
      void refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Unable to send your reply. Please try again.");
    },
  });

  const [message, setMessage] = useState("");

  const handleSend = () => {
    const trimmedMessage = message.trim();
    if (!ticketId || !trimmedMessage || replyMutation.isPending) return;

    replyMutation.mutate({ ticketId, message: trimmedMessage });
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [data?.messages]);

  if (isLoading) return <div className="p-8 animate-pulse space-y-4"><div className="h-12 w-3/4 bg-muted rounded"></div></div>;
  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-center px-4">
        <AlertTriangle className="w-6 h-6 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">Couldn't load this ticket.</p>
          <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign the ticket doesn't exist.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" />
          Try again
        </Button>
      </div>
    );
  }
  if (!data) return <div className="p-8 text-center">Ticket not found</div>;

  const { ticket, messages } = data;
  const canReply = ticket.status === "open" || ticket.status === "in_progress";

  return (

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 flex flex-col h-[calc(100vh-120px)]">
        <div className="flex items-center justify-between shrink-0">
          <ContextualBackButton fallbackHref="/support" />
          <Badge className={cn(
            "uppercase text-[10px] font-bold px-3 py-1",
            ticket.status === "open" ? "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300" :
            ticket.status === "in_progress" ? "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300" :
            "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
          )}>
            {ticket.status.replace("_", " ")}
          </Badge>
        </div>

        <Card className="border-border shadow-none shrink-0">
          <CardHeader className="p-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase">Ticket #{ticket.id}</span>
                <span className="text-muted-foreground/50">•</span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase">{ticket.category}</span>
              </div>
              <h1 className="text-2xl font-black uppercase tracking-tight">{ticket.subject}</h1>
            </div>
          </CardHeader>
        </Card>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto space-y-6 pr-2 scrollbar-thin scrollbar-thumb-border"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "flex gap-4 max-w-[85%]",
                msg.isAdminMessage ? "mr-auto" : "ml-auto flex-row-reverse"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                msg.isAdminMessage ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              )}>
                {msg.isAdminMessage ? <LifeBuoy className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
              <div className="space-y-1">
                <div className={cn(
                  "p-4 rounded-2xl text-sm leading-relaxed shadow-sm",
                  msg.isAdminMessage ? "bg-card border border-border text-foreground rounded-tl-none" : "bg-foreground text-background rounded-tr-none"
                )}>
                  {msg.message}
                </div>
                <p className={cn(
                  "text-[10px] font-bold text-muted-foreground uppercase",
                  msg.isAdminMessage ? "text-left" : "text-right"
                )}>
                  {format(new Date(msg.createdAt!), "MMM d, h:mm a")}
                  {msg.isAdminMessage && <span className="ml-2 text-primary">• Haki Support</span>}
                </p>
              </div>
            </div>
          ))}
        </div>

        <Card className="border-border shadow-xl shadow-foreground/5 shrink-0">
          <CardContent className="p-3 flex gap-2">
            <Textarea
              placeholder={canReply ? "Type your message here..." : "This ticket is no longer open for replies."}
              className="min-h-[60px] resize-none border-none focus-visible:ring-0 p-3 text-sm"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={!canReply || replyMutation.isPending}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && canReply) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <Button
              className="h-auto px-6 font-bold uppercase tracking-wider"
              onClick={handleSend}
              disabled={!canReply || !message.trim() || replyMutation.isPending}
              aria-label="Send reply"
            >
              <Send className="w-4 h-4" />
            </Button>
          </CardContent>
          {!canReply && (
            <CardFooter className="px-4 pb-3 pt-0 text-xs font-medium text-muted-foreground">
              This ticket is {ticket.status.replace("_", " ")} and no longer accepts replies.
            </CardFooter>
          )}
        </Card>
      </div>

  );
}
