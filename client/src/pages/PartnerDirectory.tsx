import React, { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { keepPreviousData } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useLocation, useSearch } from "wouter";
import {
  Search,
  MapPin,
  ShieldCheck,
  Star,
  ArrowRight,
  Building2,
  Filter,
  Phone,
  Clock,
  AlertTriangle,
  RefreshCw
} from "lucide-react";
import { cn } from "@/lib/utils";

const partnerTypes = [
  { value: "all", label: "All Partners" },
  { value: "legal_aid", label: "Legal Aid" },
  { value: "medical", label: "Medical" },
  { value: "government_agency", label: "Government" },
  { value: "ngo", label: "NGO" },
];

export default function PartnerDirectory() {
  const [, navigate] = useLocation();
  const initialSearchParams = useSearch();
  const [search, setSearch] = useState("");
  // Search is debounced before it reaches the server query (same pattern as
  // TaxonomyNav.tsx / ResourceHub.tsx) -- previously every keystroke fired a
  // fresh request and flashed the whole grid back to skeletons.
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const [type, setType] = useState(() => new URLSearchParams(initialSearchParams).get("type") || "all");
  const [county, setCounty] = useState(() => new URLSearchParams(initialSearchParams).get("county") || "all");
  const [onlyVerified, setOnlyVerified] = useState(() => new URLSearchParams(initialSearchParams).get("verified") === "1");
  const [showFilters, setShowFilters] = useState(false);

  const kenyaCounties = ["all", "Nairobi", "Mombasa", "Kisumu", "Nakuru", "Uasin Gishu", "Kiambu", "Machakos"];

  // Type/county/verified round-trip through the URL so refresh, back/forward,
  // and shared links preserve the filter set. Free-text search deliberately
  // stays out of the URL (see the debounce note above) to avoid a URL write
  // -- and the shell's per-navigation route transition -- on every keystroke.
  function syncFiltersToUrl(next: { type?: string; county?: string; verified?: boolean }) {
    const params = new URLSearchParams();
    const t = next.type ?? type;
    const c = next.county ?? county;
    const v = next.verified ?? onlyVerified;
    if (t !== "all") params.set("type", t);
    if (c !== "all") params.set("county", c);
    if (v) params.set("verified", "1");
    const qs = params.toString();
    navigate(`/partners${qs ? `?${qs}` : ""}`, { replace: true });
  }

  const { data: rawPartners, isLoading, isError, refetch } = trpc.partners.listPartners.useQuery({
    search: debouncedSearch || undefined,
    partnerType: type === "all" ? undefined : type,
    county: county === "all" ? undefined : county
  }, { placeholderData: keepPreviousData });

  const partners = React.useMemo(() => {
    if (!rawPartners) return [];
    if (!onlyVerified) return rawPartners;
    return rawPartners.filter((p: any) => p.partner?.isVerified);
  }, [rawPartners, onlyVerified]);

  return (

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-600 uppercase tracking-wider">
            <Building2 className="w-3 h-3" />
            Verified Support Network
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Service Partner Directory</h1>
            <p className="text-muted-foreground text-sm sm:text-base max-w-2xl">
              Connect with verified legal, medical, and administrative partners across Kenya.
            </p>
          </div>
        </header>

        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by partner name or service..." 
              className="pl-10 h-12"
              value={search}
              onChange={(e: any) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select
              className="h-12 px-4 rounded-lg border border-border bg-background text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500/20"
              value={type}
              onChange={(e) => { setType(e.target.value); syncFiltersToUrl({ type: e.target.value }); }}
            >
              {partnerTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(v => !v)}
              className="h-12 gap-2 cursor-pointer"
            >
              <Filter className="w-4 h-4" />
              More Filters {county !== "all" || onlyVerified ? "•" : ""}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="p-4 rounded-2xl bg-muted border border-border space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-muted-foreground tracking-wider">Geographic & Verification Filter</span>
              {(county !== "all" || type !== "all" || onlyVerified) && (
                <button
                  onClick={() => {
                    setCounty("all");
                    setType("all");
                    setOnlyVerified(false);
                  }}
                  className="text-xs font-bold text-emerald-600 hover:underline"
                >
                  Reset All Filters
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-muted-foreground mb-1.5 block uppercase">County Location</label>
                <select
                  value={county}
                  onChange={(e) => setCounty(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-border bg-background text-xs font-medium"
                >
                  {kenyaCounties.map(c => <option key={c} value={c}>{c === "all" ? "All Counties" : c}</option>)}
                </select>
              </div>
              <div className="flex items-center pt-5">
                <label className="flex items-center gap-2 text-xs font-bold text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyVerified}
                    onChange={(e) => setOnlyVerified(e.target.checked)}
                    className="rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  Show verified partners only
                </label>
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-64 bg-muted animate-pulse rounded-2xl"></div>
            ))}
          </div>
        ) : !partners || partners.length === 0 ? (
          <EmptyStateCard
            icon={Building2}
            title="No partners found"
            description="Try adjusting your search or filters."
            className="py-20"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {partners.map((item) => (
              <PartnerCard key={item.partner.id} item={item as any} />
            ))}
          </div>
        )}
      </div>

  );
}

function PartnerCard({ item }: { item: any }) {
  const { partner, primaryLocation, avgRating } = item;

  return (
    <Card className="group hover:border-emerald-200 transition-all shadow-none overflow-hidden border-border flex flex-col">
      <CardHeader className="p-5 space-y-4 flex-1">
        <div className="flex justify-between items-start">
          <div className="w-12 h-12 rounded-xl bg-muted border border-border flex items-center justify-center overflow-hidden">
            {partner.logoUrl ? (
              <img src={partner.logoUrl} alt={partner.name} className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <Building2 className="w-6 h-6 text-muted-foreground" />
            )}
          </div>
          {partner.isVerified && (
            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none gap-1 py-0.5">
              <ShieldCheck className="w-3 h-3" />
              Verified
            </Badge>
          )}
        </div>

        <div className="space-y-1">
          <Badge variant="outline" className="text-[10px] uppercase font-bold py-0 text-muted-foreground">
            {partner.partnerType.replace("_", " ")}
          </Badge>
          <h3 className="text-lg font-black uppercase tracking-tight line-clamp-2 group-hover:text-emerald-700 transition-colors">
            {partner.name}
          </h3>
        </div>

        <div className="space-y-2">
          {primaryLocation && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
              {primaryLocation.county}, {primaryLocation.address}
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            {avgRating ? parseFloat(avgRating).toFixed(1) : "No reviews"}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 pt-0">
        <div className="pt-4 border-t border-border flex items-center justify-between">
          <div className="flex gap-2">
            {primaryLocation?.phone && (
              <a
                href={`tel:${primaryLocation.phone}`}
                title={`Call ${primaryLocation.phone}`}
                className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-muted-foreground hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
          </div>
          <Link href={`/partners/${partner.slug}`}>
            <Button size="sm" variant="ghost" className="text-xs font-bold uppercase tracking-wider gap-1 hover:bg-emerald-50 hover:text-emerald-700">
              View Profile
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
