import React from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Users, MessageSquare, ShieldCheck, ArrowRight, BarChart3, Clock } from "lucide-react";
import { format } from "date-fns";

export default function ParticipationHub() {
  const { data: pulses, isLoading } = trpc.participation.listOpenPulses.useQuery();

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <Users className="w-3 h-3" />
            Civic Participation
          </div>
          <h1 className="text-3xl font-black uppercase tracking-tight">Community Pulse</h1>
          <p className="text-slate-500 text-lg">
            Share your experience. Help Haki Navigator gather ground-truth data to advocate for better services.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            icon={<MessageSquare className="w-5 h-5 text-blue-600" />}
            label="Open Consultations"
            value={pulses?.length.toString() || "0"}
          />
          <StatCard 
            icon={<ShieldCheck className="w-5 h-5 text-emerald-600" />}
            label="Privacy Guaranteed"
            value="100%"
          />
          <StatCard 
            icon={<BarChart3 className="w-5 h-5 text-purple-600" />}
            label="Citizen Driven"
            value="Impact"
          />
        </div>

        <section className="space-y-4">
          <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-2">
            Active Pulses
            <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-100">Live</Badge>
          </h2>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="h-48 bg-slate-100 animate-pulse rounded-2xl"></div>
              ))}
            </div>
          ) : !pulses || pulses.length === 0 ? (
            <Card className="border-dashed border-2 py-12 text-center">
              <CardContent>
                <Users className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-700">No active pulses right now</h3>
                <p className="text-slate-500 text-sm">Check back soon for new opportunities to participate.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {pulses.map(pulse => (
                <PulseCard key={pulse.id} pulse={pulse} />
              ))}
            </div>
          )}
        </section>

        <section className="bg-slate-900 rounded-3xl p-8 text-white overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="relative z-10 space-y-4 max-w-lg">
            <h2 className="text-2xl font-black uppercase tracking-tight">Our Methodology</h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              Haki Navigator uses privacy-preserving aggregation. We never share individual responses with government agencies. We only publish anonymized, high-level data when participation reaches a safe threshold.
            </p>
            <div className="flex gap-4 pt-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-400">
                <ShieldCheck className="w-4 h-4" />
                Encrypted
              </div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-400">
                <Users className="w-4 h-4" />
                Anonymized
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <Card className="border-slate-200 shadow-none">
      <CardContent className="p-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center">
          {icon}
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
          <p className="text-xl font-black">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function PulseCard({ pulse }: { pulse: any }) {
  return (
    <Card className="hover:border-blue-200 transition-colors shadow-none overflow-hidden border-slate-200">
      <div className="flex flex-col md:flex-row">
        <div className="p-6 flex-1 space-y-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] uppercase font-bold py-0">
              {pulse.mode.replace("_", " ")}
            </Badge>
            {pulse.collectionWindowEnd && (
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Closes {format(new Date(pulse.collectionWindowEnd), "MMM d, yyyy")}
              </span>
            )}
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-black uppercase tracking-tight">{pulse.title}</h3>
            <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
              {pulse.description}
            </p>
          </div>
          <div className="flex items-center gap-4 pt-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <Users className="w-4 h-4" />
              {pulse.responseCount} participants
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <ShieldCheck className="w-4 h-4" />
              Anonymous
            </div>
          </div>
        </div>
        <div className="bg-slate-50 p-6 flex flex-col justify-center border-t md:border-t-0 md:border-l border-slate-200 min-w-[200px]">
          <Link href={`/participation/${pulse.slug}`}>
            <Button className="w-full gap-2 font-bold uppercase tracking-wider text-xs h-11">
              Participate
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <p className="text-[10px] text-center text-slate-400 mt-3 font-medium">
            Takes ~3 minutes
          </p>
        </div>
      </div>
    </Card>
  );
}
