import { Link } from "wouter";
import { ArrowRight, Calendar, MapPin, Briefcase, GraduationCap, Banknote, Award, FileText, HeartHandshake, Wrench, Sparkles, type LucideIcon } from "lucide-react";
import { useHomeLiveStats } from "@/hooks/useHomeLiveStats";

const TYPE_ICON: Record<string, LucideIcon> = {
  job: Briefcase,
  training: GraduationCap,
  scholarship: GraduationCap,
  loan: Banknote,
  grant: Banknote,
  award: Award,
  tender: FileText,
  volunteer: HeartHandshake,
  fellowship: Award,
  service: Wrench,
};

/**
 * Real opportunities (opportunities table via opportunity.list), not a
 * hardcoded "Jobs / Grants / Tenders" marketing tile set -- the previous
 * home page had no Opportunities surface at all despite /opportunities
 * being a real, populated destination.
 */
export function OpportunitiesRail() {
  const stats = useHomeLiveStats();
  const items = stats.opportunities.slice(0, 8);

  return (
    <section aria-labelledby="opportunities-heading" className="container py-6 sm:py-14 border-t border-border/60">
      <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5 flex-wrap">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-primary mb-1.5 sm:mb-2">
            <span className="rounded border border-primary/20 bg-primary/10 px-1 py-px text-[9px]" aria-hidden="true">OP</span>
            Opportunities
          </p>
          <h2 id="opportunities-heading" className="font-display text-xl sm:text-2xl font-bold text-foreground">
            Funding, work and training, open now.
          </h2>
        </div>
        <Link href="/opportunities" className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
          View all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {stats.isLoading ? (
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-40 w-64 shrink-0 rounded-2xl skeleton" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="text-sm text-muted-foreground">No open opportunities listed right now. Check back soon.</p>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {items.map((opp: any) => {
            const Icon = TYPE_ICON[opp.type] ?? Sparkles;
            return (
              <Link
                key={opp.id}
                href={`/opportunities?type=${opp.type}`}
                className="group shrink-0 w-64 rounded-2xl border border-border bg-card p-4 flex flex-col justify-between hover:border-primary/40 hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                      <Icon className="h-3 w-3" />
                      {opp.type}
                    </span>
                    {opp.amount && (
                      <span className="text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 truncate max-w-[90px]">
                        {opp.amount}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-sm text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                    {opp.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 truncate">{opp.provider}</p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-border/50 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {opp.county || "Nationwide"}
                  </span>
                  {opp.deadline && (
                    <span className="flex items-center gap-1 shrink-0 font-medium">
                      <Calendar className="h-3 w-3" />
                      {opp.deadline}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
