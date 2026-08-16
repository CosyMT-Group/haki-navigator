import React from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, Calendar, ArrowRight, MessageSquare, Info } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface PulseCardProps {
  pulse: {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    status: string;
    collectionWindowEnd: Date | string | null;
    responseCount: number;
    minimumAggregationThreshold: number;
    isDemo?: boolean;
  };
}

export default function PulseCard({ pulse }: PulseCardProps) {
  const [, navigate] = useLocation();

  const isClosed = pulse.status === "closed" || pulse.status === "archived";
  const showResponseCount = pulse.responseCount >= pulse.minimumAggregationThreshold;

  return (
    <Card className="hover:border-primary/40 hover:shadow-md transition-all group overflow-hidden border-slate-200">
      <CardHeader className="p-4 pb-2 space-y-3">
        <div className="flex items-center justify-between">
          <Badge 
            variant={isClosed ? "secondary" : "outline"} 
            className={cn(
              "text-[10px] uppercase font-bold tracking-wider px-2 py-0",
              !isClosed && "text-emerald-600 border-emerald-200 bg-emerald-50"
            )}
          >
            {isClosed ? "Closed" : "Open for feedback"}
          </Badge>
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase">
            <Info className="w-3 h-3" />
            Informal Pulse
          </div>
        </div>
        {pulse.isDemo && (
          <Badge variant="secondary" className="w-fit text-[10px] uppercase tracking-wider">
            Demonstration data — not a public mandate
          </Badge>
        )}
        <h3 className="font-black text-lg leading-tight uppercase tracking-tight group-hover:text-primary transition-colors">
          {pulse.title}
        </h3>
      </CardHeader>
      
      <CardContent className="p-4 pt-0 space-y-4">
        <p className="text-sm text-slate-600 line-clamp-2">
          {pulse.description || "No description provided."}
        </p>
        
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-50">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Responses</p>
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-sm font-black">
                {showResponseCount ? pulse.responseCount : "Collecting..."}
              </span>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 uppercase font-bold">Closing Date</p>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-sm font-black">
                {pulse.collectionWindowEnd 
                  ? format(new Date(pulse.collectionWindowEnd), "MMM d, yyyy") 
                  : "Ongoing"}
              </span>
            </div>
          </div>
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0">
        <Button 
          className="w-full gap-2 font-black uppercase text-xs h-10"
          variant={isClosed ? "outline" : "default"}
          onClick={() => navigate(`/pulse/${pulse.slug}`)}
        >
          {isClosed ? "View Results" : "Participate Now"}
          <ArrowRight className="w-4 h-4" />
        </Button>
      </CardFooter>
      
      <div className="bg-slate-50 px-4 py-2 border-t border-slate-100 flex items-center gap-2">
        <MessageSquare className="w-3 h-3 text-slate-400" />
        <p className="text-[9px] text-slate-400 font-medium uppercase tracking-tighter">
          Community feedback only — not an official consultation
        </p>
      </div>
    </Card>
  );
}
