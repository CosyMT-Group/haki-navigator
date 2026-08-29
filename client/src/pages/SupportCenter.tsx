import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "wouter";
import {
  LifeBuoy,
  MessageCircle,
  Plus,
  History,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  FileQuestion,
  Headphones,
  Settings,
  ShieldQuestion
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const categories = [
  { value: "technical", label: "Technical Issue", icon: Settings },
  { value: "legal_content", label: "Legal Content", icon: FileQuestion },
  { value: "roadmap_help", label: "Roadmap Help", icon: Headphones },
  { value: "partnership", label: "Partnership", icon: ShieldQuestion },
  { value: "other", label: "Other", icon: MessageCircle },
];

export default function SupportCenter() {
  const [view, setView] = useState<"overview" | "create">("overview");
  const { toast } = useToast();

  const { data: tickets, isLoading, isError, refetch } = trpc.support.listMyTickets.useQuery();

  const createMutation = trpc.support.createTicket.useMutation({
    onSuccess: () => {
      toast({ title: "Support ticket created" });
      setView("overview");
    },
    onError: (err) => {
      toast({ title: "Couldn't submit your ticket", description: err.message || "Please try again.", variant: "destructive" });
    },
  });
  const isPending = createMutation.isPending;

  const [formData, setFormData] = useState({
    subject: "",
    category: "other",
    message: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  return (

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary uppercase tracking-wider">
            <LifeBuoy className="w-3 h-3" />
            Support Center
          </div>
          <div className="flex justify-between items-end gap-4">
            <div className="space-y-2">
              <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">How can we help?</h1>
              <p className="text-muted-foreground text-sm sm:text-base">
                Submit a ticket or browse your support history.
              </p>
            </div>
            {view === "overview" && (
              <Button onClick={() => setView("create")} className="h-12 font-bold uppercase tracking-wider gap-2">
                <Plus className="w-5 h-5" />
                New Ticket
              </Button>
            )}
          </div>
        </header>

        {view === "create" ? (
          <Card className="border-border shadow-xl shadow-foreground/5">
            <form onSubmit={handleSubmit}>
              <CardHeader>
                <h2 className="text-xl font-black uppercase tracking-tight">Create Support Ticket</h2>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Subject</label>
                  <Input
                    required
                    placeholder="Briefly describe the issue"
                    value={formData.subject}
                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Category</label>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setFormData({...formData, category: cat.value})}
                        className={cn(
                          "p-3 rounded-xl border-2 flex flex-col items-center gap-2 transition-all",
                          formData.category === cat.value
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:border-primary/30"
                        )}
                      >
                        <cat.icon className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase text-center">{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Message</label>
                  <Textarea
                    required
                    placeholder="Tell us more about your request..."
                    className="min-h-[150px]"
                    value={formData.message}
                    onChange={(e) => setFormData({...formData, message: e.target.value})}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setView("overview")} className="h-12 uppercase font-bold tracking-wider">
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending} className="flex-1 h-12 font-bold uppercase tracking-wider">
                  {isPending ? "Submitting..." : "Submit Ticket"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        ) : (
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <History className="w-4 h-4" />
              Your Support History
            </h3>

            {isLoading ? (
              <div className="space-y-4">
                {[1, 2].map(i => (
                  <div key={i} className="h-24 bg-muted animate-pulse rounded-2xl"></div>
                ))}
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 py-16 text-center px-4">
                <AlertTriangle className="w-6 h-6 text-destructive" />
                <div>
                  <p className="text-sm font-medium text-foreground">Couldn't load your support history.</p>
                  <p className="text-xs text-muted-foreground mt-0.5">This is a connection problem, not a sign you have no tickets.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Try again
                </Button>
              </div>
            ) : !tickets || tickets.length === 0 ? (
              <EmptyStateCard
                icon={MessageCircle}
                title="No tickets found"
                description="Need help? Create a new support ticket above."
                className="border-2 border-dashed rounded-3xl py-20"
              />
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {tickets.map((ticket) => (
                  <TicketCard key={ticket.id} ticket={ticket} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

  );
}

function TicketCard({ ticket }: { ticket: any }) {
  const statusConfig: Record<string, any> = {
    open: { color: "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300", icon: Clock },
    in_progress: { color: "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300", icon: AlertCircle },
    resolved: { color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300", icon: CheckCircle2 },
    closed: { color: "bg-muted text-muted-foreground", icon: Clock },
  };

  const config = statusConfig[ticket.status] || statusConfig.open;
  const StatusIcon = config.icon;

  return (
    <Card className="hover:border-primary/30 transition-colors shadow-none border-border overflow-hidden">
      <Link href={`/support/tickets/${ticket.id}`}>
        <div className="p-5 flex items-center justify-between cursor-pointer group">
          <div className="flex items-center gap-4">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", config.color)}>
              <StatusIcon className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[9px] uppercase font-bold py-0">
                  {ticket.category}
                </Badge>
                <span className="text-[10px] text-muted-foreground font-bold uppercase">
                  #{ticket.id}
                </span>
              </div>
              <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">
                {ticket.subject}
              </h3>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-muted-foreground/50 group-hover:text-primary transition-all group-hover:translate-x-1" />
        </div>
      </Link>
    </Card>
  );
}
