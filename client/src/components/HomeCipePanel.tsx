import { trpc } from "@/lib/trpc";
import { Link, useLocation } from "wouter";
import { Users, ArrowRight, Clock, ChevronRight, Vote, CheckCircle2 } from "lucide-react";
import { Badge } from "./ui/badge";

export function HomeCipePanel() {
  const [, navigate] = useLocation();
  const { data: consultations, isLoading, isError } = trpc.cipe.listConsultations.useQuery({});

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-emerald-500/20 bg-card p-4 space-y-3 animate-pulse h-full" aria-label="Loading public participation">
        <div className="h-6 w-40 bg-muted rounded" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted/60 rounded-xl" />)}
        </div>
      </div>
    );
  }

  const publishedConsultations = consultations || [];
  const items = publishedConsultations.slice(0, 3);
  const openCount = publishedConsultations.length;

  return (
    <div className="space-y-2.5 flex flex-col h-full" aria-labelledby="home-participation-heading">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Users className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="home-participation-heading" className="font-display font-black text-xs sm:text-sm uppercase tracking-wider text-foreground truncate">
              PUBLIC PARTICIPATION
            </h2>
            <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 truncate">
              Constitution Arts. 10, 118 & 196 Public Participation Engine
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Badge aria-label={`${openCount} open consultations`} className="bg-red-600 text-white font-black text-xs h-6 min-w-[24px] px-1.5 rounded-full flex items-center justify-center shadow-xs whitespace-nowrap">
            {openCount}
          </Badge>
          <Link href="/cipe" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 flex items-center gap-0.5 whitespace-nowrap">
            <span>Explore All</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/20 p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between flex-1">
        <div>
          {isError ? (
            <div className="p-6 text-center space-y-1">
              <p className="text-xs font-semibold text-foreground">Participation information is temporarily unavailable.</p>
              <p className="text-xs text-muted-foreground">Open the participation hub to retry when you have a connection.</p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-6 text-center space-y-1">
              <p className="text-xs font-semibold text-foreground">No open consultations right now.</p>
              <p className="text-xs text-muted-foreground">Check back later or explore published participation records.</p>
            </div>
          ) : (
            <div className="divide-y divide-emerald-500/10">
              {items.map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigate(`/cipe/${c.slug}`)}
                  className="w-full text-left py-3 px-1.5 flex items-center justify-between gap-3 group hover:bg-emerald-500/10 dark:hover:bg-emerald-900/30 rounded-xl transition-all focus-visible:bg-emerald-500/10"
                  aria-label={`Open consultation: ${c.title}`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 mt-1.5 shrink-0 shadow-xs" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground group-hover:text-emerald-700 dark:group-hover:text-emerald-300 line-clamp-1 leading-snug">
                        {c.title}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                        <span className="font-medium text-emerald-800 dark:text-emerald-300 truncate">{c.verifiedIssuerName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-0.5 whitespace-nowrap">
                          <Clock className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                          Closes {new Date(c.collectionWindowEnd).toLocaleDateString("en-GB", { month: "short", day: "numeric" })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2.5 mt-2 border-t border-emerald-500/20 flex items-center justify-between text-xs">
          <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
            {openCount > 0 ? "Open public consultations" : "Participation archive"}
          </span>
          <Link href="/polls" className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1">
            <Vote className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Intelligent Polls</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
