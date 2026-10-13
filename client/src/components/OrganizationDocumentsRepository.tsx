import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CircleAlert, Download, ExternalLink, FileText, Search, X } from "lucide-react";

interface OrganizationDocumentsRepositoryProps {
  profile: Record<string, unknown>;
  documents?: Array<Record<string, unknown>>;
  onAskHaki?: (query: string) => void;
  onSelectService?: (serviceName: string) => void;
}

type PublishedDocument = {
  id: number | string;
  title: string;
  type: string;
  summary: string | null;
  version: string | null;
  documentUrl: string | null;
  sourceUrl: string | null;
  publishedAt: Date | null;
};

const textValue = (value: unknown) => typeof value === "string" && value.trim() ? value : null;

export function OrganizationDocumentsRepository({ documents = [], onAskHaki }: OrganizationDocumentsRepositoryProps) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const records = useMemo<PublishedDocument[]>(() => documents.map((document) => ({
    id: (document.id as number | string | undefined) ?? crypto.randomUUID(),
    title: textValue(document.title) ?? "Untitled document",
    type: textValue(document.documentType) ?? "document",
    summary: textValue(document.summary),
    version: textValue(document.versionLabel),
    documentUrl: textValue(document.documentUrl),
    sourceUrl: textValue(document.sourceUrl),
    publishedAt: document.publishedAt ? new Date(document.publishedAt as string) : null,
  })), [documents]);
  const types = useMemo(() => [...new Set(records.map((document) => document.type))].sort(), [records]);
  const filtered = useMemo(() => records.filter((document) => {
    const search = query.trim().toLowerCase();
    return (selectedType === "all" || document.type === selectedType)
      && (!search || [document.title, document.type, document.summary ?? ""].some((value) => value.toLowerCase().includes(search)));
  }), [query, records, selectedType]);
  const hasFilters = Boolean(query || selectedType !== "all");
  const clear = () => { setQuery(""); setSelectedType("all"); };

  // Real feedback, live: a flat grid of every document read as "a pile of
  // files," not something that tells a visitor what they actually need
  // (eligibility requirements vs. a compliance filing vs. a downloadable
  // form are different questions). Grouped by the document's own real
  // `documentType` -- whatever types this organization actually has on
  // file, never an invented fixed taxonomy -- so each group reads as its
  // own answer to one real question.
  const grouped = useMemo(() => {
    const map = new Map<string, PublishedDocument[]>();
    for (const document of filtered) {
      const list = map.get(document.type) ?? [];
      list.push(document);
      map.set(document.type, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  return <section className="space-y-5" aria-label="Organization requirements and documents">
    <Card className="rounded-2xl border-slate-200 shadow-sm"><CardContent className="p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-900 text-white"><FileText className="h-4 w-4" /></span><div><h2 className="text-lg font-black text-slate-900">Requirements & documents</h2><p className="text-xs text-slate-500">Only source-verified publications are available here.</p></div></div><Badge variant="outline" className="w-fit border-slate-200 bg-slate-50 text-slate-700">{records.length} published</Badge></div><div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]"><label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9 pr-9" placeholder="Search published documents" />{query && <button aria-label="Clear document search" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X className="h-4 w-4" /></button>}</label><select value={selectedType} onChange={(event) => setSelectedType(event.target.value)} className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700"><option value="all">All document types</option>{types.map((type) => <option key={type} value={type}>{type}</option>)}</select></div></CardContent></Card>
    {filtered.length === 0 ? <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50 shadow-none"><CardContent className="p-10 text-center"><CircleAlert className="mx-auto h-9 w-9 text-slate-400" /><h3 className="mt-3 text-base font-bold text-slate-800">{records.length ? "No documents match these filters" : "No source-verified documents are published"}</h3><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{records.length ? "Try adjusting the filters to review this organization’s available publications." : "Hakuna hati iliyothibitishwa iliyochapishwa kwa sasa. This page does not substitute documents from another organization."}</p>{hasFilters && <Button variant="outline" className="mt-4" onClick={clear}>Clear filters</Button>}</CardContent></Card> : <div className="space-y-8">{grouped.map(([type, docs]) => (
      <div key={type}>
        <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-slate-500"><FileText className="h-4 w-4" />{type}<span className="font-normal normal-case text-slate-400">({docs.length})</span></h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">{docs.map((document) => <Card key={document.id} className="rounded-2xl border-slate-200 shadow-sm"><CardContent className="p-5"><h3 className="text-base font-black text-slate-900">{document.title}</h3>{document.summary && <p className="mt-3 text-sm leading-6 text-slate-600">{document.summary}</p>}<div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">{document.version && <span>Version {document.version}</span>}{document.publishedAt && !Number.isNaN(document.publishedAt.getTime()) && <span>Published {document.publishedAt.toLocaleDateString()}</span>}</div><div className="mt-5 flex flex-wrap gap-3">{document.documentUrl && <a href={document.documentUrl} target="_blank" rel="noopener noreferrer"><Button size="sm">Open document <Download className="ml-2 h-3.5 w-3.5" /></Button></a>}{document.sourceUrl && <a href={document.sourceUrl} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="outline">Source <ExternalLink className="ml-2 h-3.5 w-3.5" /></Button></a>}{onAskHaki && <button onClick={() => onAskHaki(`What does ${document.title} require?`)} className="text-xs font-bold text-[#075bca] hover:underline">Ask about this document</button>}</div></CardContent></Card>)}</div>
      </div>
    ))}</div>}
  </section>;
}
