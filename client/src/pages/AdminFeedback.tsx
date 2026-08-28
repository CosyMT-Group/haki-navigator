import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { ContextualBackButton } from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LifeBuoy,
  Star,
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare,
  ChevronRight,
  BarChart3
} from "lucide-react";
import { format } from "date-fns";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

const priorityColors: Record<string, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-amber-100 text-amber-700",
  urgent: "bg-rose-100 text-rose-700",
};

const statusColors: Record<string, string> = {
  open: "bg-blue-100 text-blue-700",
  in_progress: "bg-amber-100 text-amber-700",
  resolved: "bg-emerald-100 text-emerald-700",
  closed: "bg-muted text-muted-foreground",
};

const statusIcons: Record<string, React.ReactNode> = {
  open: <AlertCircle className="w-3 h-3" />,
  in_progress: <Clock className="w-3 h-3" />,
  resolved: <CheckCircle2 className="w-3 h-3" />,
  closed: <CheckCircle2 className="w-3 h-3" />,
};

export default function AdminFeedback() {
  const [, navigate] = useLocation();
  const { data: tickets, isLoading: ticketsLoading, refetch } = trpc.support.adminListTickets.useQuery();
  const { data: feedbackItems, isLoading: feedbackLoading } = trpc.support.adminListFeedback.useQuery();

  const resolveMutation = trpc.support.adminResolveTicket.useMutation({ onSuccess: () => refetch() });
  const updateMutation = trpc.support.adminUpdateTicket.useMutation({ onSuccess: () => refetch() });

  const openCount = tickets?.filter((t: any) => t.status === "open").length ?? 0;
  const inProgressCount = tickets?.filter((t: any) => t.status === "in_progress").length ?? 0;
  const resolvedCount = tickets?.filter((t: any) => t.status === "resolved").length ?? 0;
  const avgRating = feedbackItems && feedbackItems.length > 0
    ? (feedbackItems.reduce((sum: number, f: any) => sum + (f.rating ?? 5), 0) / feedbackItems.length).toFixed(1)
    : "—";

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-4">
          <ContextualBackButton fallbackHref="/admin" />
          <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-600 uppercase tracking-wider">
            <LifeBuoy className="w-3 h-3" />
            Admin Panel
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Feedback & Support</h1>
            <p className="text-muted-foreground text-lg">Manage support tickets and review platform feedback.</p>
          </div>
        </header>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Open Tickets", value: openCount, color: "text-blue-600" },
            { label: "In Progress", value: inProgressCount, color: "text-amber-600" },
            { label: "Resolved", value: resolvedCount, color: "text-emerald-600" },
            { label: "Avg Rating", value: avgRating, color: "text-violet-600" },
          ].map(({ label, value, color }) => (
            <Card key={label} className="border-border shadow-none">
              <CardContent className="p-5 text-center space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{label}</p>
                <p className={cn("text-3xl font-black", color)}>{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="tickets">
          <TabsList className="bg-muted p-1 rounded-xl">
            <TabsTrigger value="tickets" className="rounded-lg font-bold uppercase text-xs tracking-wider">
              Support Tickets
            </TabsTrigger>
            <TabsTrigger value="feedback" className="rounded-lg font-bold uppercase text-xs tracking-wider">
              Platform Feedback
            </TabsTrigger>
          </TabsList>

          {/* Tickets Tab */}
          <TabsContent value="tickets" className="mt-6 space-y-3">
            {ticketsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 bg-muted animate-pulse rounded-2xl" />
              ))
            ) : !tickets || tickets.length === 0 ? (
              <div className="py-20 text-center space-y-3 border-2 border-dashed border-border rounded-3xl">
                <LifeBuoy className="w-12 h-12 text-muted-foreground/40 mx-auto" />
                <p className="text-muted-foreground font-bold">No support tickets yet</p>
              </div>
            ) : (
              tickets.map((ticket: any) => (
                <Card key={ticket.id} className="border-border shadow-none hover:border-rose-200 transition-all">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={cn("text-[10px] font-bold uppercase gap-1", statusColors[ticket.status] || "bg-muted text-muted-foreground")}>
                            {statusIcons[ticket.status]}
                            {ticket.status.replace("_", " ")}
                          </Badge>
                          <Badge className={cn("text-[10px] font-bold uppercase", priorityColors[ticket.priority] || "bg-muted text-muted-foreground")}>
                            {ticket.priority}
                          </Badge>
                          <span className="text-[10px] font-bold text-muted-foreground uppercase">{ticket.category}</span>
                        </div>
                        <h3 className="font-black uppercase tracking-tight text-sm truncate">{ticket.subject}</h3>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">
                          Ticket #{ticket.id} • {format(new Date(ticket.createdAt!), "MMM d, yyyy")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {ticket.status === "open" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs font-bold uppercase border-amber-200 text-amber-700 hover:bg-amber-50"
                            onClick={() => updateMutation.mutate({ id: ticket.id, status: "in_progress" })}
                          >
                            Start
                          </Button>
                        )}
                        {(ticket.status === "open" || ticket.status === "in_progress") && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-xs font-bold uppercase border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            onClick={() => resolveMutation.mutate({ id: ticket.id })}
                          >
                            Resolve
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs font-bold uppercase gap-1 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => navigate(`/support/tickets/${ticket.id}`)}
                        >
                          View
                          <ChevronRight className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Feedback Tab */}
          <TabsContent value="feedback" className="mt-6 space-y-3">
            {feedbackLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 bg-muted animate-pulse rounded-2xl" />
              ))
            ) : !feedbackItems || feedbackItems.length === 0 ? (
              <div className="py-20 text-center space-y-3 border-2 border-dashed border-border rounded-3xl">
                <Star className="w-12 h-12 text-muted-foreground/40 mx-auto" />
                <p className="text-muted-foreground font-bold">No feedback submitted yet</p>
              </div>
            ) : (
              feedbackItems.map((item: any) => (
                <Card key={item.id} className="border-border shadow-none">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="flex gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={cn(
                                  "w-4 h-4",
                                  i < item.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"
                                )}
                              />
                            ))}
                          </div>
                          {item.category && (
                            <Badge variant="outline" className="text-[10px] font-bold uppercase text-muted-foreground">
                              {item.category}
                            </Badge>
                          )}
                          {item.isPublic && (
                            <Badge className="bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase border-none">
                              Public
                            </Badge>
                          )}
                        </div>
                        {item.comment && (
                          <p className="text-sm text-muted-foreground leading-relaxed">{item.comment}</p>
                        )}
                        <p className="text-[10px] font-bold text-muted-foreground uppercase">
                          {format(new Date(item.createdAt!), "MMM d, yyyy")}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
