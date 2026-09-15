import React, { useEffect, useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown, Loader2, X } from "lucide-react";

/**
 * Editor for an organization's SECONDARY ecosystem classifications --
 * the "Classification Law" from the MASTER KENYA ORGANIZATION & ECOSYSTEM
 * CLASSIFICATION spec (e.g. a bank that also finances agriculture: primary
 * Finance, secondary Agriculture). The primary classification itself is
 * set by TaxonomyCascadeSelect above this component in the form and is
 * shown here read-only -- this editor only adds/removes additional,
 * top-level-ecosystem secondary tags via the real organization_classifications
 * table (organizations.getOrganizationClassifications/setOrganizationClassifications),
 * the same table every real count/browse/search endpoint reads. Secondary
 * classification is scoped to the 28 top-level ecosystems, matching every
 * worked example in the spec -- not arbitrary taxonomy depth.
 *
 * setOrganizationClassifications replaces the ENTIRE classification set for
 * the organization, so every save includes the existing primary row(s)
 * unchanged alongside the current secondary set -- never just the
 * secondaries alone, which would silently delete the primary classification.
 */
interface OrganizationClassificationEditorProps {
  organizationId: number;
}

type TaxonomyNode = { id: number; slug: string; parentSlug: string | null; label: string };

export function OrganizationClassificationEditor({ organizationId }: OrganizationClassificationEditorProps) {
  const classificationsQuery = trpc.organizations.getOrganizationClassifications.useQuery(
    { organizationId },
    { enabled: !!organizationId }
  );
  const { data: fullTree } = trpc.organizations.getTaxonomyTree.useQuery();
  const setClassifications = trpc.organizations.setOrganizationClassifications.useMutation();

  const tree: TaxonomyNode[] = (fullTree as TaxonomyNode[]) ?? [];
  const nodeById = useMemo(() => new Map(tree.map((t) => [t.id, t])), [tree]);
  const topLevelEcosystems = useMemo(() => tree.filter((t) => t.parentSlug === null), [tree]);

  const primaryRows = useMemo(
    () => (classificationsQuery.data ?? []).filter((c: any) => c.isPrimary),
    [classificationsQuery.data]
  );
  const existingSecondaryRows = useMemo(
    () => (classificationsQuery.data ?? []).filter((c: any) => !c.isPrimary),
    [classificationsQuery.data]
  );

  // Draft secondary node ids -- resyncs from the server whenever the
  // underlying data changes and there's no unsaved edit in progress.
  const [draftSecondaryIds, setDraftSecondaryIds] = useState<number[] | null>(null);
  useEffect(() => {
    if (draftSecondaryIds === null && classificationsQuery.data) {
      setDraftSecondaryIds(existingSecondaryRows.map((r: any) => r.taxonomyNodeId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classificationsQuery.data]);

  const currentSecondaryIds = draftSecondaryIds ?? existingSecondaryRows.map((r: any) => r.taxonomyNodeId);
  const isDirty =
    draftSecondaryIds !== null &&
    JSON.stringify([...draftSecondaryIds].sort()) !== JSON.stringify(existingSecondaryRows.map((r: any) => r.taxonomyNodeId).sort());

  // A top-level ecosystem the primary classification already belongs to
  // (walked up from the primary's exact node) is excluded from the
  // secondary picker -- tagging the same ecosystem as both primary and
  // secondary would be redundant, not real signal.
  const primaryTopLevelId = useMemo(() => {
    let cursor = primaryRows[0] ? nodeById.get(primaryRows[0].taxonomyNodeId) : undefined;
    let guard = 0;
    while (cursor?.parentSlug && guard++ < 20) {
      const parent = tree.find((t) => t.slug === cursor!.parentSlug);
      if (!parent) break;
      cursor = parent;
    }
    return cursor?.id;
  }, [primaryRows, nodeById, tree]);

  const availableToAdd = topLevelEcosystems.filter(
    (eco) => eco.id !== primaryTopLevelId && !currentSecondaryIds.includes(eco.id)
  );

  function addSecondary(id: number) {
    setDraftSecondaryIds([...currentSecondaryIds, id]);
  }
  function removeSecondary(id: number) {
    setDraftSecondaryIds(currentSecondaryIds.filter((x) => x !== id));
  }
  function cancelEdit() {
    setDraftSecondaryIds(existingSecondaryRows.map((r: any) => r.taxonomyNodeId));
  }
  async function save() {
    const payload = [
      ...primaryRows.map((r: any) => ({ taxonomyNodeId: r.taxonomyNodeId, isPrimary: true })),
      ...currentSecondaryIds.map((id) => ({ taxonomyNodeId: id, isPrimary: false })),
    ];
    await setClassifications.mutateAsync({ organizationId, classifications: payload });
    await classificationsQuery.refetch();
    setDraftSecondaryIds(null);
  }

  if (classificationsQuery.isLoading || !fullTree) {
    return (
      <div className="flex h-10 items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading classifications…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {primaryRows.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Primary: <span className="font-semibold text-foreground">{nodeById.get(primaryRows[0].taxonomyNodeId)?.label ?? "—"}</span>
          {" "}— change this via Sector → Category → Sub-category above.
        </p>
      )}

      <div className="flex flex-wrap gap-1.5">
        {currentSecondaryIds.length === 0 && (
          <span className="text-xs text-muted-foreground">No secondary ecosystems added.</span>
        )}
        {currentSecondaryIds.map((id) => {
          const node = nodeById.get(id);
          return (
            <Badge key={id} variant="secondary" className="gap-1 pl-2.5 pr-1.5 py-1 font-semibold">
              {node?.label ?? `#${id}`}
              <button
                type="button"
                onClick={() => removeSecondary(id)}
                aria-label={`Remove ${node?.label ?? "classification"}`}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          );
        })}
      </div>

      {availableToAdd.length > 0 && (
        <div className="relative w-full sm:w-72">
          <select
            value=""
            onChange={(e) => {
              const id = Number(e.target.value);
              if (id) addSecondary(id);
            }}
            className="w-full h-9 px-3 rounded-md border border-border bg-background text-xs appearance-none focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">Add a secondary ecosystem…</option>
            {availableToAdd.map((eco) => (
              <option key={eco.id} value={eco.id}>{eco.label}</option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>
      )}

      {isDirty && (
        <div className="flex gap-2">
          <Button type="button" size="sm" onClick={save} disabled={setClassifications.isPending}>
            {setClassifications.isPending ? "Saving…" : "Save secondary ecosystems"}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={cancelEdit} disabled={setClassifications.isPending}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}

export default OrganizationClassificationEditor;
