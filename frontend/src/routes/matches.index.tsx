import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { endpoints } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { GlassCard, SectionHeader, Skeleton, ErrorState, EmptyState } from "@/components/ui-blocks";
import { ArrowRight, CalendarDays } from "lucide-react";

export const Route = createFileRoute("/matches/")({
  component: MatchesPage,
  head: () => ({ meta: [{ title: "Matches — MomentumIQ" }] }),
});

function MatchesPage() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["matches"], queryFn: endpoints.matches });
  const [q, setQ] = useState("");
  const rows = (data ?? []).filter((m) =>
    !q || m.home_team.toLowerCase().includes(q.toLowerCase()) || m.away_team.toLowerCase().includes(q.toLowerCase())
  );
  return (
    <AppLayout>
      <SectionHeader
        title="Matches"
        subtitle="All fixtures and results"
        right={<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter fixtures…" className="bg-card border border-border rounded-lg px-3 py-2 text-sm" />}
      />
      {error ? <ErrorState error={error} onRetry={refetch} />
        : isLoading ? <Skeleton className="h-96" />
        : !rows.length ? <EmptyState title="No matches" />
        : (
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((m) => (
              <Link key={m.match_id} to="/matches/$id" params={{ id: String(m.match_id) }}>
                <GlassCard className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <CalendarDays size={12} /> {new Date(m.date).toLocaleDateString()} · {m.competition ?? "Match"}
                    </div>
                    <div className="mt-2 font-semibold">
                      {m.home_team} <span className="text-primary mx-2 font-mono">{m.home_score} - {m.away_score}</span> {m.away_team}
                    </div>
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
