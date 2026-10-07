import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CheckCircle2, CircleAlert, Layers, Search, X, ScrollText } from "lucide-react";
import { trpc } from "@/lib/trpc";

const REQUIREMENT_TYPE_LABELS: Record<string, string> = {
  document: "Document", identity: "Identity", qualification: "Qualification", age: "Age",
  location: "Location", membership: "Membership", payment: "Payment", approval: "Approval",
  consent: "Consent", certification: "Certification", previous_action: "Prior step", other: "Other",
};

// Section 7.2 (requirements consolidation) — ONE requirements section per
// offering, never two. The structured, jurisdiction/channel/date-aware
// engine (Gate 13) takes priority whenever real data exists for it. The
// legacy flat business_service_offerings.requirements list (unstructured,
// no live write path anywhere in the codebase — offerings have no
// create/edit procedure at all, so this data can only be read, never grow)
// is shown ONLY as a fallback when no structured requirements exist for
// that offering, clearly labeled as general/non-jurisdiction-specific
// rather than duplicated alongside the structured ones. Renders nothing at
// all when neither source has data — no fabrication either way.
function OfferingRequirementsPanel({ offeringId, legacyRequirements }: { offeringId: number | string; legacyRequirements: string[] }) {
  const { data, isLoading } = trpc.businesses.getApplicableRequirements.useQuery(
    { offeringId: Number(offeringId) },
    { enabled: typeof offeringId === "number" || !Number.isNaN(Number(offeringId)) }
  );

  if (isLoading) return null;

  const hasStructured = Boolean(data && data.dataStatus !== "unavailable" && data.groups.length > 0);

  if (hasStructured) {
    return (
      <div>
        <dt className="flex items-center gap-1.5 font-bold uppercase tracking-wide text-slate-500">
          <ScrollText className="h-3 w-3" /> Requirements ({data!.jurisdictionCode})
        </dt>
        <dd className="mt-1.5 space-y-2 text-slate-700">
          {data!.groups.map((group, i) => (
            <div key={group.alternativeGroupId ?? `single-${i}`}>
              {group.requirements.length > 1 && <p className="text-[10px] font-bold uppercase text-slate-400">One of:</p>}
              {group.requirements.map((req: any) => (
                <div key={req.id} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <div>
                    <span>{req.title}</span>
                    <Badge variant="outline" className="ml-1.5 text-[9px] uppercase text-slate-500">{REQUIREMENT_TYPE_LABELS[req.requirementType] ?? req.requirementType}</Badge>
                    {req.isOptional && <Badge variant="outline" className="ml-1 text-[9px] uppercase text-amber-600">Optional</Badge>}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </dd>
      </div>
    );
  }

  if (legacyRequirements.length > 0) {
    return (
      <div>
        <dt className="font-bold uppercase tracking-wide text-slate-500">General requirements</dt>
        <dd className="mt-1 space-y-1 text-slate-700">
          {legacyRequirements.map((requirement) => (
            <span key={requirement} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />{requirement}</span>
          ))}
        </dd>
      </div>
    );
  }

  return null;
}

interface AdaptiveProductsServicesCatalogueProps {
  profile: Record<string, unknown>;
  offerings?: Array<Record<string, unknown>>;
  onTabTitleDetermined?: (title: string) => void;
  onAskHaki?: (query: string) => void;
}

type CatalogueOffering = {
  id: number | string;
  type: "product" | "service";
  name: string;
  category: string | null;
  description: string | null;
  availability: string | null;
  requirements: string[];
  relatedDocuments: string[];
  imageUrl: string | null;
};

const readStringList = (value: unknown) => Array.isArray(value)
  ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
  : [];

export function AdaptiveProductsServicesCatalogue({
  profile,
  offerings = [],
  onTabTitleDetermined,
  onAskHaki,
}: AdaptiveProductsServicesCatalogueProps) {
  const businessProfileId = typeof profile?.id === "number" ? profile.id : undefined;
  // Silent, best-effort activity signal for the Organization Intelligence
  // Center -- a failed log must never interrupt someone browsing offerings.
  const trackEventMutation = trpc.analytics.trackEvent.useMutation();
  const trackServiceClick = (offeringId: CatalogueOffering["id"], offeringName: string) => {
    if (!businessProfileId) return;
    trackEventMutation.mutate({
      eventType: "service_clicked",
      entityType: "business_profile",
      entityId: businessProfileId,
      metadata: { offeringId, offeringName },
    });
  };
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | "product" | "service">("all");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const catalogue = useMemo<CatalogueOffering[]>(() => offerings.map((offering) => ({
    id: (offering.id as number | string | undefined) ?? crypto.randomUUID(),
    type: offering.offeringType === "product" ? "product" : "service",
    name: typeof offering.offeringName === "string" ? offering.offeringName : "Untitled offering",
    category: typeof offering.category === "string" && offering.category.trim() ? offering.category : null,
    description: typeof offering.description === "string" && offering.description.trim() ? offering.description : null,
    availability: typeof offering.availability === "string" && offering.availability.trim() ? offering.availability : null,
    requirements: readStringList(offering.requirements),
    relatedDocuments: readStringList(offering.relatedDocuments),
    imageUrl: typeof offering.imageUrl === "string" && offering.imageUrl.trim() ? offering.imageUrl : null,
  })), [offerings]);

  const hasProducts = catalogue.some((offering) => offering.type === "product");
  const hasServices = catalogue.some((offering) => offering.type === "service");
  const title = hasProducts && !hasServices ? "Products" : hasServices && !hasProducts ? "Services" : "Products & services";

  useEffect(() => {
    onTabTitleDetermined?.(title);
  }, [onTabTitleDetermined, title]);

  const categories = useMemo(() => [...new Set(catalogue.flatMap((offering) => offering.category ? [offering.category] : []))].sort(), [catalogue]);
  const filtered = useMemo(() => catalogue.filter((offering) => {
    const query = searchQuery.trim().toLowerCase();
    return (selectedType === "all" || offering.type === selectedType)
      && (selectedCategory === "all" || offering.category === selectedCategory)
      && (!query || [offering.name, offering.category ?? "", offering.description ?? "", ...offering.requirements].some((value) => value.toLowerCase().includes(query)));
  }), [catalogue, searchQuery, selectedCategory, selectedType]);

  const hasFilters = Boolean(searchQuery || selectedType !== "all" || selectedCategory !== "all");
  const clearFilters = () => {
    setSearchQuery("");
    setSelectedType("all");
    setSelectedCategory("all");
  };

  return (
    <section className="space-y-5" aria-label="Organization products and services">
      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-white"><Layers className="h-4 w-4" /></span>
                <div>
                  <h2 className="text-lg font-black text-slate-900">{title}</h2>
                  <p className="text-xs text-slate-500">Published directly from this organization’s canonical service records.</p>
                </div>
              </div>
            </div>
            <Badge variant="outline" className="w-fit border-slate-200 bg-slate-50 text-slate-700">{catalogue.length} published</Badge>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="pl-9 pr-9" placeholder="Search published offerings" />
              {searchQuery && <button aria-label="Clear offering search" onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"><X className="h-4 w-4" /></button>}
            </label>
            <select value={selectedType} onChange={(event) => setSelectedType(event.target.value as "all" | "product" | "service")} className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700">
              <option value="all">All types</option>
              {hasProducts && <option value="product">Products</option>}
              {hasServices && <option value="service">Services</option>}
            </select>
            <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700">
              <option value="all">All categories</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50 shadow-none">
          <CardContent className="p-10 text-center">
            <CircleAlert className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-slate-800">{catalogue.length ? "No published offerings match these filters" : "No verified products or services are published"}</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{catalogue.length ? "Try adjusting the filters to review this organization’s available records." : "Hakuna bidhaa au huduma zilizothibitishwa zilizochapishwa kwa sasa. This profile will not substitute another organization’s catalogue."}</p>
            {hasFilters && <Button variant="outline" className="mt-4" onClick={clearFilters}>Clear filters</Button>}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((offering) => (
            <Card key={offering.id} className="overflow-hidden rounded-2xl border-slate-200 shadow-sm" onClick={() => trackServiceClick(offering.id, offering.name)}>
              {offering.imageUrl && (
                <img
                  src={offering.imageUrl}
                  alt={offering.name}
                  className="h-40 w-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
              )}
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="outline" className="border-slate-200 bg-slate-50 capitalize text-slate-700">{offering.type}</Badge>
                    <h3 className="mt-3 text-base font-black text-slate-900">{offering.name}</h3>
                  </div>
                  {offering.category && <span className="max-w-32 text-right text-xs font-semibold text-slate-500">{offering.category}</span>}
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{offering.description ?? "A detailed description has not been published by this organization."}</p>
                <dl className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-xs">
                  {offering.availability && <div><dt className="font-bold uppercase tracking-wide text-slate-500">Access</dt><dd className="mt-1 text-slate-700">{offering.availability}</dd></div>}
                  {typeof offering.id === "number" ? (
                    <OfferingRequirementsPanel offeringId={offering.id} legacyRequirements={offering.requirements} />
                  ) : (
                    offering.requirements.length > 0 && <div><dt className="font-bold uppercase tracking-wide text-slate-500">General requirements</dt><dd className="mt-1 space-y-1 text-slate-700">{offering.requirements.map((requirement) => <span key={requirement} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />{requirement}</span>)}</dd></div>
                  )}
                </dl>
                {onAskHaki && <button onClick={() => onAskHaki(`Tell me about ${offering.name}`)} className="mt-5 text-xs font-bold text-[#075bca] hover:underline">Ask about this offering</button>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
