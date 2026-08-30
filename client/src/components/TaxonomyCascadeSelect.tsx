import React, { useMemo, useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { ChevronDown, Loader2 } from "lucide-react";

/**
 * A real, data-driven N-level cascading taxonomy picker -- the exact depth
 * depends on how deep the selected sector's real structure actually goes,
 * per the frontend-orchestration directive ("if Government requires four
 * or five levels, expose those levels; if another sector only requires two
 * or three, do not force unnecessary fields"). Each level's options come
 * from organizations.getTaxonomyChildren -- never a hardcoded array.
 * Selecting a different value at any level resets every level below it,
 * so an invalid stale downstream selection can never survive a parent
 * change.
 */
interface TaxonomyCascadeSelectProps {
  value: string | null; // the deepest currently-selected node's slug
  onChange: (deepestSlug: string | null) => void;
  disabled?: boolean;
}

type TaxonomyChild = { id: number; slug: string; label: string; description: string | null; level: number; isLeaf: boolean };

function LevelSelect({
  parentSlug, selectedSlug, onSelect, placeholder,
}: {
  parentSlug: string | null;
  selectedSlug: string | null;
  onSelect: (slug: string, isLeaf: boolean) => void;
  placeholder: string;
}) {
  const { data, isLoading } = trpc.organizations.getTaxonomyChildren.useQuery({ parentSlug });
  const options = (data ?? []) as TaxonomyChild[];

  if (isLoading) {
    return (
      <div className="w-full h-10 px-3 rounded-md border border-border bg-muted flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading options…
      </div>
    );
  }
  if (options.length === 0) return null;

  return (
    <div className="relative">
      <select
        value={selectedSlug ?? ""}
        onChange={(e) => {
          const opt = options.find((o) => o.slug === e.target.value);
          if (opt) onSelect(opt.slug, opt.isLeaf);
        }}
        className="w-full h-10 px-3 rounded-md border border-border bg-background text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.slug} value={o.slug}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
    </div>
  );
}

export function TaxonomyCascadeSelect({ value, onChange, disabled }: TaxonomyCascadeSelectProps) {
  // The chain of selected slugs, root to deepest -- e.g.
  // ["government-public-administration", "government-national-ministries"].
  // Rebuilt from `value` when it changes externally (e.g. form reset), and
  // otherwise driven by the user picking at each level.
  const [chain, setChain] = useState<string[]>(value ? [value] : []);

  // Real ancestor-aware resync: if `value` is set externally (edit mode
  // loading an existing organization's classification) we only have the
  // deepest slug, not the whole chain -- getTaxonomyTree is a cheap, full
  // flat fetch, used here only to reconstruct the ancestor chain once.
  type TreeNode = { slug: string; parentSlug: string | null };
  const { data: fullTree } = trpc.organizations.getTaxonomyTree.useQuery(undefined, { enabled: !!value && chain.length <= 1 });
  useEffect(() => {
    if (!value || !fullTree) return;
    const bySlug = new Map<string, TreeNode>((fullTree as TreeNode[]).map((t) => [t.slug, t]));
    const rebuilt: string[] = [];
    let cursor = bySlug.get(value);
    let guard = 0;
    while (cursor && guard++ < 20) {
      rebuilt.unshift(cursor.slug);
      cursor = cursor.parentSlug ? bySlug.get(cursor.parentSlug) : undefined;
    }
    if (rebuilt.length > 0) setChain(rebuilt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullTree]);

  function selectAt(levelIndex: number, slug: string, isLeaf: boolean) {
    const newChain = [...chain.slice(0, levelIndex), slug];
    setChain(newChain);
    onChange(slug);
  }

  // One LevelSelect per depth already chosen, plus one more offering the
  // next level down -- disappears naturally once a leaf is reached (no
  // children exist to offer).
  const levels = useMemo(() => {
    const rows: Array<{ parentSlug: string | null; selectedSlug: string | null; levelIndex: number }> = [];
    rows.push({ parentSlug: null, selectedSlug: chain[0] ?? null, levelIndex: 0 });
    for (let i = 0; i < chain.length; i++) {
      rows.push({ parentSlug: chain[i]!, selectedSlug: chain[i + 1] ?? null, levelIndex: i + 1 });
    }
    return rows;
  }, [chain]);

  const LEVEL_LABELS = ["Sector", "Category", "Sub-category", "Type", "Specialization"];

  return (
    <div className={disabled ? "opacity-50 pointer-events-none space-y-3" : "space-y-3"}>
      {levels.map((lvl) => (
        <div key={lvl.levelIndex} className="space-y-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {LEVEL_LABELS[lvl.levelIndex] ?? `Level ${lvl.levelIndex + 1}`}
          </label>
          <LevelSelect
            parentSlug={lvl.parentSlug}
            selectedSlug={lvl.selectedSlug}
            onSelect={(slug, isLeaf) => selectAt(lvl.levelIndex, slug, isLeaf)}
            placeholder={lvl.levelIndex === 0 ? "Select a sector…" : "Select (optional)…"}
          />
        </div>
      ))}
    </div>
  );
}
