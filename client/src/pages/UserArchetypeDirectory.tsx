/**
 * Volume I — Chapter 4: User Archetype Directory
 *
 * Route: /archetypes  (list)
 * Route: /archetypes/:slug  (detail)
 *
 * This page presents the canonical 30-archetype register as a public reference.
 * It is a capability and needs reference — NOT an identity classifier.
 * Haki Navigator does not infer, classify, or persist a user's archetype
 * from their browsing behaviour.
 */
import React, { useState } from "react";
import { useRoute } from "wouter";
import AppLayout from "@/components/AppLayout";
import ContextualBackButton from "@/components/ContextualBackButton";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Users,
  Search,
  ChevronRight,
  Info,
  Wifi,
  Volume2,
  Eye,
  Accessibility,
  Globe,
  Briefcase,
  Leaf,
  Shield,
  UserCheck,
} from "lucide-react";

// ── Group metadata ────────────────────────────────────────────────────────────

const GROUP_META: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  life_stage: { label: "Life Stage", icon: <UserCheck className="w-4 h-4" />, color: "bg-blue-50 text-blue-700 border-blue-100" },
  economic_role: { label: "Economic Role", icon: <Briefcase className="w-4 h-4" />, color: "bg-amber-50 text-amber-700 border-amber-100" },
  sector: { label: "Sector", icon: <Leaf className="w-4 h-4" />, color: "bg-emerald-50 text-emerald-700 border-emerald-100" },
  mobility: { label: "Mobility", icon: <Globe className="w-4 h-4" />, color: "bg-sky-50 text-sky-700 border-sky-100" },
  professional: { label: "Professional", icon: <Shield className="w-4 h-4" />, color: "bg-violet-50 text-violet-700 border-violet-100" },
  accessibility: { label: "Accessibility", icon: <Accessibility className="w-4 h-4" />, color: "bg-rose-50 text-rose-700 border-rose-100" },
  civic: { label: "Civic", icon: <Users className="w-4 h-4" />, color: "bg-indigo-50 text-indigo-700 border-indigo-100" },
};

const ACCESSIBILITY_FLAG_META: Record<string, { label: string; icon: React.ReactNode }> = {
  screen_reader: { label: "Screen Reader", icon: <Eye className="w-3 h-3" /> },
  large_text: { label: "Large Text", icon: <Eye className="w-3 h-3" /> },
  low_literacy: { label: "Low Literacy", icon: <Info className="w-3 h-3" /> },
  offline: { label: "Offline", icon: <Wifi className="w-3 h-3" /> },
  voice_navigation: { label: "Voice Nav", icon: <Volume2 className="w-3 h-3" /> },
  assisted_entry: { label: "Assisted Entry", icon: <UserCheck className="w-3 h-3" /> },
  simplified_language: { label: "Simplified Language", icon: <Info className="w-3 h-3" /> },
  high_contrast: { label: "High Contrast", icon: <Eye className="w-3 h-3" /> },
};

// ── Detail view ───────────────────────────────────────────────────────────────

function ArchetypeDetail({ slug }: { slug: string }) {
  const { data, isLoading, error } = trpc.userArchetypes.detail.useQuery({ slug });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="h-64 bg-slate-100 animate-pulse rounded-3xl" />
        </div>
      </AppLayout>
    );
  }

  if (error || !data) {
    return (
      <AppLayout>
        <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
          <ContextualBackButton fallbackHref="/archetypes" />
          <p className="text-slate-500">Archetype not found.</p>
        </div>
      </AppLayout>
    );
  }

  const groupMeta = GROUP_META[data.group] ?? { label: data.group, icon: <Users className="w-4 h-4" />, color: "bg-slate-50 text-slate-700 border-slate-100" };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        <ContextualBackButton fallbackHref="/archetypes" />

        {/* Header */}
        <header className="space-y-4">
          <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider border ${groupMeta.color}`}>
            {groupMeta.icon}
            {groupMeta.label}
          </div>
          <h1 className="text-4xl font-black uppercase tracking-tight">{data.label}</h1>
          <p className="text-slate-500 text-lg leading-relaxed">{data.description}</p>
          <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-amber-900 leading-relaxed">
              <span className="font-black uppercase tracking-wider mr-2">Capability Reference:</span>
              This archetype describes navigation needs and capabilities — it is not an identity label. Haki Navigator does not classify or infer your archetype from your behaviour.
            </p>
          </div>
        </header>

        {/* Primary Needs */}
        <section className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Primary Needs</h2>
          <div className="flex flex-wrap gap-2">
            {data.primaryNeeds.map((need) => (
              <Badge key={need} variant="secondary" className="rounded-full text-xs font-medium">
                {need}
              </Badge>
            ))}
          </div>
        </section>

        {/* Capabilities */}
        <section className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Platform Capabilities</h2>
          <div className="flex flex-wrap gap-2">
            {data.primaryCapabilities.map((cap) => (
              <Badge key={cap} variant="outline" className="rounded-full text-xs font-medium border-emerald-200 text-emerald-700 bg-emerald-50">
                {cap}
              </Badge>
            ))}
          </div>
        </section>

        {/* Constraints */}
        <section className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Known Constraints</h2>
          <ul className="space-y-2">
            {data.constraints.map((c) => (
              <li key={c} className="flex items-start gap-2 text-sm text-slate-600">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                {c}
              </li>
            ))}
          </ul>
        </section>

        {/* Preferred Interactions */}
        <section className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Preferred Interaction Modes</h2>
          <div className="flex flex-wrap gap-2">
            {data.preferredInteractions.map((mode) => (
              <Badge key={mode} variant="outline" className="rounded-full text-xs font-medium">
                {mode}
              </Badge>
            ))}
          </div>
        </section>

        {/* Accessibility Flags */}
        {data.accessibilityFlags.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Accessibility Considerations</h2>
            <div className="flex flex-wrap gap-2">
              {data.accessibilityFlags.map((flag) => {
                const meta = ACCESSIBILITY_FLAG_META[flag];
                return (
                  <Badge key={flag} variant="outline" className="rounded-full text-xs font-medium border-rose-200 text-rose-700 bg-rose-50 flex items-center gap-1">
                    {meta?.icon}
                    {meta?.label ?? flag}
                  </Badge>
                );
              })}
            </div>
          </section>
        )}

        {/* Supported Intents */}
        <section className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-widest text-slate-400">Supported Navigation Intents</h2>
          <div className="flex flex-wrap gap-2">
            {data.supportedIntentSlugs.map((intent) => (
              <a key={intent} href={`/intents/${intent}`}>
                <Badge variant="outline" className="rounded-full text-xs font-medium border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 cursor-pointer transition-colors">
                  {intent}
                </Badge>
              </a>
            ))}
          </div>
        </section>
      </div>
    </AppLayout>
  );
}

// ── List view ─────────────────────────────────────────────────────────────────

export default function UserArchetypeDirectory() {
  const [, params] = useRoute("/archetypes/:slug");
  const slug = params?.slug;

  // If a slug is in the URL, show the detail view
  if (slug) {
    return <ArchetypeDetail slug={slug} />;
  }

  return <ArchetypeList />;
}

// ── Accessibility Mappings view ──────────────────────────────────────────────
function AccessibilityMappingsView() {
  const [selectedFlag, setSelectedFlag] = useState<string | null>(null);
  const { data, isLoading } = trpc.userArchetypes.list.useQuery({ limit: 30, offset: 0 });

  const allArchetypes = data?.items ?? [];

  // Build flag → archetypes map
  const flagMap: Record<string, typeof allArchetypes> = {};
  for (const archetype of allArchetypes) {
    for (const flag of archetype.accessibilityFlags) {
      if (!flagMap[flag]) flagMap[flag] = [];
      flagMap[flag].push(archetype);
    }
  }

  const flags = Object.keys(flagMap).sort();
  const displayFlags = selectedFlag ? [selectedFlag] : flags;

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 bg-slate-100 animate-pulse rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8" role="region" aria-label="Accessibility mappings by flag">
      {/* Flag filter pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by accessibility flag">
        <button
          onClick={() => setSelectedFlag(null)}
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider border transition-colors ${
            selectedFlag === null
              ? "bg-rose-600 text-white border-rose-600"
              : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
          }`}
          aria-pressed={selectedFlag === null}
        >
          All flags ({flags.length})
        </button>
        {flags.map((flag) => {
          const meta = ACCESSIBILITY_FLAG_META[flag];
          return (
            <button
              key={flag}
              onClick={() => setSelectedFlag(selectedFlag === flag ? null : flag)}
              className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider border transition-colors flex items-center gap-1 ${
                selectedFlag === flag
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
              }`}
              aria-pressed={selectedFlag === flag}
            >
              {meta?.icon}
              {meta?.label ?? flag} ({flagMap[flag]?.length ?? 0})
            </button>
          );
        })}
      </div>

      {/* Flag sections */}
      {displayFlags.map((flag) => {
        const meta = ACCESSIBILITY_FLAG_META[flag];
        const archetypes = flagMap[flag] ?? [];
        return (
          <section key={flag} aria-labelledby={`flag-${flag}`}>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex items-center gap-2 rounded-full bg-rose-50 border border-rose-200 px-3 py-1">
                {meta?.icon}
                <span id={`flag-${flag}`} className="text-xs font-black uppercase tracking-wider text-rose-700">
                  {meta?.label ?? flag}
                </span>
              </div>
              <span className="text-xs text-slate-400">{archetypes.length} archetype{archetypes.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {archetypes.map((item) => {
                const groupMeta = GROUP_META[item.group] ?? { label: item.group, icon: <Users className="w-3 h-3" />, color: "bg-slate-50 text-slate-700 border-slate-100" };
                return (
                  <a
                    key={item.slug}
                    href={`/archetypes/${item.slug}`}
                    className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all group bg-white"
                    aria-label={`View ${item.label} archetype detail`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold border ${groupMeta.color}`}>
                          {groupMeta.icon}
                          {groupMeta.label}
                        </span>
                      </div>
                      <p className="text-sm font-black uppercase tracking-tight group-hover:text-indigo-700 transition-colors truncate">
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors shrink-0 mt-1" />
                  </a>
                );
              })}
            </div>
          </section>
        );
      })}

      {flags.length === 0 && (
        <div className="text-center py-16">
          <Accessibility className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No accessibility mappings found.</p>
        </div>
      )}
    </div>
  );
}

// ── List view ─────────────────────────────────────────────────────────────────
function ArchetypeList() {
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeView, setActiveView] = useState<"directory" | "accessibility">("directory");

  const { data: groups } = trpc.userArchetypes.listGroups.useQuery();
  const { data, isLoading } = trpc.userArchetypes.list.useQuery({
    group: selectedGroup as any ?? undefined,
    limit: 30,
    offset: 0,
  });

  const filtered = (data?.items ?? []).filter((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.primaryNeeds.some((n) => n.toLowerCase().includes(q))
    );
  });

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-10">
        {/* Header */}
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 uppercase tracking-wider">
            <Users className="w-3 h-3" />
            Volume I — Chapter 4
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-black uppercase tracking-tight">User Archetype Directory</h1>
            <p className="text-slate-500 text-lg max-w-2xl">
              The 30 canonical user archetypes that define Haki Navigator's service coverage. This is a capability and needs reference — not an identity classifier.
            </p>
          </div>
          <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-amber-900 leading-relaxed">
              Haki Navigator does not infer, classify, or persist your archetype from browsing behaviour. These archetypes describe the range of human needs the platform is designed to serve.
            </p>
          </div>
          {/* View toggle */}
          <div className="flex gap-2" role="tablist" aria-label="Archetype directory views">
            <button
              role="tab"
              aria-selected={activeView === "directory"}
              onClick={() => setActiveView("directory")}
              className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider border transition-colors flex items-center gap-1.5 ${
                activeView === "directory"
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Archetype Directory
            </button>
            <button
              role="tab"
              aria-selected={activeView === "accessibility"}
              onClick={() => setActiveView("accessibility")}
              className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider border transition-colors flex items-center gap-1.5 ${
                activeView === "accessibility"
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-white text-slate-600 border-slate-200 hover:border-rose-300"
              }`}
            >
              <Accessibility className="w-3.5 h-3.5" />
              Accessibility Mappings
            </button>
          </div>
        </header>

        {/* Accessibility Mappings view */}
        {activeView === "accessibility" && <AccessibilityMappingsView />}

        {/* Directory view */}
        {activeView === "directory" && <>
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search archetypes by name or need..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 rounded-2xl border-slate-200 font-medium"
          />
        </div>

        {/* Group filter */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedGroup === null ? "default" : "outline"}
            size="sm"
            className="rounded-full font-bold uppercase tracking-wider text-xs"
            onClick={() => setSelectedGroup(null)}
          >
            All ({data?.total ?? 30})
          </Button>
          {(groups ?? []).map((g) => {
            const meta = GROUP_META[g.group];
            return (
              <Button
                key={g.group}
                variant={selectedGroup === g.group ? "default" : "outline"}
                size="sm"
                className="rounded-full font-bold uppercase tracking-wider text-xs flex items-center gap-1"
                onClick={() => setSelectedGroup(selectedGroup === g.group ? null : g.group)}
              >
                {meta?.icon}
                {meta?.label ?? g.group} ({g.count})
              </Button>
            );
          })}
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              {filtered.length} archetype{filtered.length !== 1 ? "s" : ""}
              {selectedGroup ? ` in ${GROUP_META[selectedGroup]?.label ?? selectedGroup}` : ""}
              {searchQuery ? ` matching "${searchQuery}"` : ""}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((item) => {
                const groupMeta = GROUP_META[item.group] ?? { label: item.group, icon: <Users className="w-4 h-4" />, color: "bg-slate-50 text-slate-700 border-slate-100" };
                return (
                  <a key={item.slug} href={`/archetypes/${item.slug}`} className="block group">
                    <Card className="h-full border-slate-200 shadow-none hover:border-indigo-300 hover:shadow-sm transition-all rounded-3xl overflow-hidden">
                      <CardContent className="p-6 space-y-4 h-full flex flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <Badge variant="outline" className={`rounded-full text-xs font-bold uppercase tracking-wider border flex items-center gap-1 ${groupMeta.color}`}>
                            {groupMeta.icon}
                            {groupMeta.label}
                          </Badge>
                          {item.accessibilityFlags.length > 0 && (
                            <Badge variant="outline" className="rounded-full text-xs border-rose-100 text-rose-600 bg-rose-50">
                              <Accessibility className="w-3 h-3 mr-1" />
                              {item.accessibilityFlags.length}
                            </Badge>
                          )}
                        </div>
                        <div className="flex-1 space-y-2">
                          <h3 className="font-black uppercase tracking-tight text-sm group-hover:text-indigo-700 transition-colors">
                            {item.label}
                          </h3>
                          <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                            {item.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-xs text-slate-400">{item.primaryNeeds.length} primary needs</span>
                          <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 transition-colors" />
                        </div>
                      </CardContent>
                    </Card>
                  </a>
                );
              })}
            </div>
            {filtered.length === 0 && (
              <div className="text-center py-16 space-y-2">
                <p className="text-slate-400 font-medium">No archetypes found.</p>
                <p className="text-xs text-slate-300">Try a different search term or group filter.</p>
              </div>
            )}
          </>
        )}
        </> /* end directory view */}
      </div>
    </AppLayout>
  );
}
