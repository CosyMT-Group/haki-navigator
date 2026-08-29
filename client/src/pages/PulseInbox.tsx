import React from "react";
import { trpc } from "@/lib/trpc";
import { useRealtimeFeed } from "@/hooks/useRealtimeFeed";
import PulseCard from "@/components/PulseCard";
import { Button } from "@/components/ui/button";
import { Plus, MessageSquare, Info, Filter, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";

export default function PulseInbox() {
  const [, navigate] = useLocation();
  const { data: pulses, isLoading } = trpc.participation.listOpenPulses.useQuery();

  // A newly opened pulse should appear without a manual refresh.
  const utils = trpc.useContext();
  useRealtimeFeed(["pulses"], () => {
    utils.participation.listOpenPulses.invalidate();
  });

  return (

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-primary font-black uppercase tracking-widest text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              Informal Feedback — Not Official Consultation
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tighter uppercase leading-none">
              Community Pulse
            </h1>
            <p className="text-muted-foreground max-w-xl text-sm font-medium">
              Share your thoughts on community-led initiatives and view collective sentiment.
              These are informal surveys used to gauge public opinion.
            </p>
          </div>

          <Button
            className="gap-2 font-black uppercase text-xs h-11 px-6 shadow-lg shadow-primary/20"
            onClick={() => navigate("/pulse/create")}
          >
            <Plus className="w-4 h-4" />
            Create a Pulse
          </Button>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-4 p-4 bg-muted rounded-2xl border border-border">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search active community pulses..."
              className="pl-10 h-11 bg-background border-border"
            />
          </div>
          <Button variant="outline" className="gap-2 h-11 px-4 font-bold text-xs uppercase">
            <Filter className="w-4 h-4" />
            Filter
          </Button>
        </div>

        {/* Pulse Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-muted animate-pulse border border-border" />
            ))}
          </div>
        ) : pulses && pulses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pulses.map((pulse: any) => (
              <PulseCard key={pulse.id} pulse={pulse} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center space-y-4 bg-muted rounded-3xl border-2 border-dashed border-border">
            <div className="w-16 h-16 rounded-full bg-background flex items-center justify-center text-muted-foreground">
              <MessageSquare className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-black uppercase tracking-tight text-lg">No Active Pulses</h3>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                There are currently no active community pulses to participate in. Why not create one?
              </p>
            </div>
            <Button
              variant="outline"
              className="mt-4 font-black uppercase text-xs"
              onClick={() => navigate("/pulse/create")}
            >
              Start the first pulse
            </Button>
          </div>
        )}

        {/* Disclaimer Footer */}
        <div className="p-6 bg-amber-50 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-900/50 flex gap-4">
          <Info className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="space-y-1">
            <h4 className="font-black text-xs uppercase text-amber-900 dark:text-amber-200 tracking-wider">Legal Disclaimer</h4>
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed font-medium">
              Community Pulse is an informal feedback tool. Responses collected here are NOT part of any official government 
              public participation process under the Constitution of Kenya. For official consultations, please visit the 
              <strong> Official Consultations</strong> section.
            </p>
          </div>
        </div>
      </div>

  );
}
