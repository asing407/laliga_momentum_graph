import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { GlassCard, SectionHeader, Skeleton, ErrorState, EmptyState, MomentumBadge, FormDots, exportToCsv } from "@/components/ui-blocks";
import { TeamLogo } from "./league-table";
import { TrendingDown, TrendingUp, Download } from "lucide-react";

export const Route = createFileRoute("/momentum")({
  component: MomentumPage,
  head: () => ({ meta: [{ title: "Momentum Rankings — MomentumIQ" }] }),
});

function MomentumPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["momentum"],
    queryFn: endpoints.momentum,
  });
  return (
    <AppLayout>
      <SectionHeader
        title="Momentum Rankings"
        subtitle="Teams ranked by current form momentum, possession and expected goals"
        right={data && (
          <button onClick={() => exportToCsv("momentum-rankings.csv", data as any)} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm hover:bg-white/5">
            <Download size={14} /> CSV
          </button>
        )}
      />
      {error ? <ErrorState error={error} onRetry={refetch} />
        : isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
          </div>
        ) : !data?.length ? <EmptyState title="No momentum data" hint="/momentum returned an empty payload." />
        : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.map((t) => (
              <GlassCard key={t.team_id}>
                <div className="flex items-center justify-between">
                  <div className="text-xs text-muted-foreground">Rank</div>
                  <div className="text-3xl font-display font-bold text-primary">#{t.rank}</div>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <TeamLogo name={t.team} logo={t.logo} />
                  <div className="font-semibold">{t.team}</div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  <div>
                    <div className="text-[10px] uppercase text-muted-foreground">Momentum</div>
                    <div className="mt-1"><MomentumBadge value={t.momentum} /></div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-muted-foreground">Trend</div>
                    <div className={`mt-1 inline-flex items-center gap-1 font-mono ${t.trend >= 0 ? "text-secondary" : "text-destructive"}`}>
                      {t.trend >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                      {t.trend >= 0 ? "+" : ""}{t.trend.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase text-muted-foreground">Avg xG</div>
                    <div className="mt-1 font-mono">{t.avg_xg?.toFixed(2)}</div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] uppercase text-muted-foreground">Last 5</div>
                    <div className="mt-1"><FormDots form={t.last_5 ?? []} /></div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase text-muted-foreground">Avg Poss.</div>
                    <div className="mt-1 font-mono">{t.avg_possession?.toFixed(1)}%</div>
                  </div>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
    </AppLayout>
  );
}
