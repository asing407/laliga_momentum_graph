import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { GlassCard, SectionHeader, Skeleton, ErrorState, EmptyState } from "@/components/ui-blocks";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/match-analysis")({
  component: MatchAnalysisIndex,
  head: () => ({ meta: [{ title: "Match Analysis — MomentumIQ" }] }),
});

function MatchAnalysisIndex() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["matches"], queryFn: endpoints.matches });
  return (
    <AppLayout>
      <SectionHeader title="Match Analysis" subtitle="Pick a match to inspect its momentum chart and stats" />
      {error ? <ErrorState error={error} onRetry={refetch} />
        : isLoading ? <Skeleton className="h-96" />
        : !data?.length ? <EmptyState title="No matches available" />
        : (
          <div className="grid gap-3 md:grid-cols-2">
            {data.map((m) => (
              <Link key={m.match_id} to="/matches/$id" params={{ id: String(m.match_id) }}>
                <GlassCard className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs text-muted-foreground">{new Date(m.date).toLocaleDateString()} · {m.competition ?? "Match"}</div>
                    <div className="mt-2 font-semibold">{m.home_team} <span className="text-primary mx-2 font-mono">{m.home_score}-{m.away_score}</span> {m.away_team}</div>
                  </div>
                  <ArrowRight size={16} className="text-muted-foreground" />
                </GlassCard>
              </Link>
            ))}
          </div>
        )}
    </AppLayout>
  );
}
