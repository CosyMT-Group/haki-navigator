import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  MapPin, 
  Store, 
  ShieldCheck, 
  ShieldAlert, 
  ChevronRight, 
  Filter,
  ArrowRight
} from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

export default function BusinessDirectory() {
  const [search, setSearch] = useState("");
  const { data: businesses, isLoading } = trpc.businesses.searchBusinesses.useQuery({ query: search });

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 uppercase tracking-wider">
            <Store className="w-3 h-3" />
            Business Directory
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-4xl font-black uppercase tracking-tight">Verified Services</h1>
              <p className="text-slate-500 text-lg">Connect with businesses and professionals across the ecosystem.</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="h-12 font-bold uppercase tracking-wider gap-2">
                <Filter className="w-4 h-4" />
                Filters
              </Button>
            </div>
          </div>
        </header>

        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input 
            placeholder="Search by name, trading name, or category..." 
            className="h-14 pl-12 bg-white border-slate-200 rounded-2xl text-lg shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-48 bg-slate-100 animate-pulse rounded-3xl"></div>
            ))}
          </div>
        ) : !businesses || businesses.length === 0 ? (
          <div className="py-20 text-center space-y-4">
            <Store className="w-16 h-16 text-slate-200 mx-auto" />
            <h3 className="text-xl font-bold text-slate-700">No businesses found</h3>
            <p className="text-slate-500">Try adjusting your search terms.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {businesses.map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function BusinessCard({ business }: { business: any }) {
  return (
    <Card className="group hover:border-indigo-200 transition-all shadow-none border-slate-200 overflow-hidden rounded-3xl">
      <Link href={`/directory/${business.slug}`}>
        <div className="p-6 space-y-4 cursor-pointer">
          <div className="flex justify-between items-start">
            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
              <Store className="w-6 h-6" />
            </div>
            {business.claimStatus === "verified" ? (
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none gap-1 py-0.5 text-[10px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 fill-emerald-500" />
                Verified
              </Badge>
            ) : business.claimStatus === "claimed" ? (
              <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none gap-1 py-0.5 text-[10px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 fill-blue-500" />
                Claimed
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] font-bold py-0 text-slate-400 border-slate-200">
                Unclaimed
              </Badge>
            )}
          </div>
          
          <div className="space-y-1">
            <h3 className="text-lg font-black uppercase tracking-tight group-hover:text-indigo-600 transition-colors">
              {business.tradingName || business.name}
            </h3>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
              <MapPin className="w-3.5 h-3.5" />
              {business.area}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="text-[9px] font-bold py-0 uppercase">
              {business.category}
            </Badge>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs font-black uppercase tracking-widest text-slate-400 group-hover:text-indigo-600 transition-colors">
            View Profile
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </Link>
    </Card>
  );
}
