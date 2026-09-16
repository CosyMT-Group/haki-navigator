import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

const STORAGE_PREFIX = "haki_service_progress_";

function readLocalSlugs(): string[] {
  if (typeof window === "undefined") return [];
  const slugs: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith(STORAGE_PREFIX)) {
      const slug = key.slice(STORAGE_PREFIX.length);
      if (slug) slugs.push(slug);
    }
  }
  return slugs;
}

export interface LocalServiceProgress {
  slug: string;
  name: string;
  completedCount: number;
  totalSteps: number;
}

/**
 * Scans this device's localStorage for per-service step-completion state
 * (written by ServiceDetail.tsx's Track panel, under
 * `haki_service_progress_<slug>`) and resolves each slug's real
 * name/step-count via the public ckm.getService procedure -- no new
 * backend, no auth required. This is how a guest sees their in-progress
 * services on My Journeys / Profile without a DB-backed journey record.
 *
 * Only services with at least one completed step are surfaced -- merely
 * opening a service page also writes an (empty) progress key, and treating
 * every visited page as "in progress" would clutter this indefinitely.
 */
export function useLocalServiceProgress() {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    setSlugs(readLocalSlugs());
  }, []);

  const results = trpc.useQueries((t) => slugs.map((slug) => t.ckm.getService({ slug })));

  const progress: LocalServiceProgress[] = slugs
    .map((slug, i): LocalServiceProgress | null => {
      const service = results[i]?.data as any;
      const totalSteps: number = service?.workflow?.steps?.length ?? 0;
      if (!service || totalSteps === 0) return null;
      let completedCount = 0;
      try {
        const saved = localStorage.getItem(`${STORAGE_PREFIX}${slug}`);
        completedCount = saved ? (JSON.parse(saved) as unknown[]).length : 0;
      } catch {
        completedCount = 0;
      }
      if (completedCount === 0) return null;
      return { slug, name: service.name as string, completedCount, totalSteps };
    })
    .filter((p): p is LocalServiceProgress => p !== null);

  const isLoading = slugs.length > 0 && results.some((r) => r.isLoading);

  return { progress, isLoading };
}
