import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Building2, CircleAlert, ExternalLink, MapPin, Phone, Search, X } from "lucide-react";

interface OrganizationLocationsNetworkProps {
  profile: Record<string, unknown>;
  locations?: Array<Record<string, unknown>>;
  onAskHaki?: (query: string) => void;
  onSelectService?: (serviceName: string) => void;
}

type CanonicalLocation = {
  id: number | string;
  name: string;
  type: string;
  address: string | null;
  town: string | null;
  county: string | null;
  phone: string | null;
  email: string | null;
  openingHours: string | null;
  verificationStatus: string;
};

const asString = (value: unknown) => typeof value === "string" && value.trim() ? value : null;

export function OrganizationLocationsNetwork({ locations = [], onAskHaki }: OrganizationLocationsNetworkProps) {
  const [query, setQuery] = useState("");
  const [county, setCounty] = useState("all");

  const records = useMemo<CanonicalLocation[]>(() => locations.map((location) => ({
    id: (location.id as number | string | undefined) ?? crypto.randomUUID(),
    name: asString(location.locationName) ?? "Unnamed location",
    type: asString(location.locationType) ?? "Location",
    address: asString(location.address),
    town: asString(location.town),
    county: asString(location.county),
    phone: asString(location.phone),
    email: asString(location.email),
    openingHours: asString(location.openingHours),
    verificationStatus: asString(location.verificationStatus) ?? "unverified",
  })), [locations]);

  const counties = useMemo(() => [...new Set(records.flatMap((location) => location.county ? [location.county] : []))].sort(), [records]);
  const filtered = useMemo(() => records.filter((location) => {
    const search = query.trim().toLowerCase();
    return (county === "all" || location.county === county)
      && (!search || [location.name, location.type, location.address ?? "", location.town ?? "", location.county ?? ""].some((value) => value.toLowerCase().includes(search)));
  }), [county, query, records]);

  const hasFilters = Boolean(query || county !== "all");
  const clearFilters = () => { setQuery(""); setCounty("all"); };

  return (
    <section className="space-y-5" aria-label="Organization locations and access points">
      <Card className="rounded-2xl border-slate-200 bg-slate-950 text-white shadow-sm">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10"><Building2 className="h-4 w-4" /></span><div><h2 className="text-lg font-black">Locations & access</h2><p className="text-xs text-slate-300">Only locations stored for this organization are shown.</p></div></div>
            <Badge className="w-fit border border-white/15 bg-white/10 text-white">{records.length} published</Badge>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
            <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="border-white/10 bg-white text-slate-900 pl-9 pr-9" placeholder="Search published locations" />{query && <button aria-label="Clear location search" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X className="h-4 w-4" /></button>}</label>
            <select value={county} onChange={(event) => setCounty(event.target.value)} className="h-10 rounded-md border border-white/20 bg-slate-900 px-3 text-sm text-white"><option value="all">All counties</option>{counties.map((item) => <option key={item} value={item}>{item}</option>)}</select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50 shadow-none"><CardContent className="p-10 text-center"><CircleAlert className="mx-auto h-9 w-9 text-slate-400" /><h3 className="mt-3 text-base font-bold text-slate-800">{records.length ? "No locations match these filters" : "No verified locations are published"}</h3><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{records.length ? "Try adjusting the filters to review the available organization locations." : "Hakuna eneo lililothibitishwa lililochapishwa kwa sasa. No substitute branch network has been generated."}</p>{hasFilters && <Button variant="outline" className="mt-4" onClick={clearFilters}>Clear filters</Button>}</CardContent></Card>
      ) : <div className="grid gap-4 md:grid-cols-2">{filtered.map((location) => {
        const address = [location.address, location.town, location.county].filter(Boolean).join(", ");
        return <Card key={location.id} className="rounded-2xl border-slate-200 shadow-sm"><CardContent className="p-5"><div className="flex items-start justify-between gap-3"><div><Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-700">{location.type}</Badge><h3 className="mt-3 text-base font-black text-slate-900">{location.name}</h3></div><Badge className={location.verificationStatus === "verified" ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}>{location.verificationStatus}</Badge></div><div className="mt-4 space-y-2 text-sm text-slate-600">{address ? <p className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{address}</p> : <p>Address not published.</p>}{location.openingHours && <p>Hours: {location.openingHours}</p>}{location.phone && <a className="flex gap-2 font-semibold text-[#075bca] hover:underline" href={`tel:${location.phone}`}><Phone className="h-4 w-4" />{location.phone}</a>}</div><div className="mt-5 flex flex-wrap gap-3">{address && <a href={`https://maps.google.com/?q=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer"><Button variant="outline" size="sm">Directions <ExternalLink className="ml-2 h-3.5 w-3.5" /></Button></a>}{onAskHaki && <button onClick={() => onAskHaki(`How do I access ${location.name}?`)} className="text-xs font-bold text-[#075bca] hover:underline">Ask about access</button>}</div></CardContent></Card>;
      })}</div>}
    </section>
  );
}
