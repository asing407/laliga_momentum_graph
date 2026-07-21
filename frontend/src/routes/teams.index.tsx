import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { endpoints } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { GlassCard, SectionHeader, Skeleton, ErrorState, EmptyState } from "@/components/ui-blocks";
import { TeamLogo } from "./league-table";

export const Route = createFileRoute("/teams/")({
  component: TeamsPage,
  head: () => ({ meta: [{ title: "Team Explorer — MomentumIQ" }] }),
});

function TeamsPage() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["teams"], queryFn: endpoints.teams });
  const [q, setQ] = useState("");
  const rows = (data ?? []).filter((t) => t.name?.toLowerCase().includes(q.toLowerCase()));
  return (
    <AppLayout>
      <SectionHeader
        title="Team Explorer"
        subtitle="Every club powering this season"
        right={<input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search team…" className="bg-card border border-border rounded-lg px-3 py-2 text-sm" />}
      />
      {error ? <ErrorState error={error} onRetry={refetch} />
        : isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
        ) : !rows.length ? <EmptyState title="No teams" hint="/teams returned no data." />
        : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rows.map((t) => (
              <Link key={t.team_id} to="/teams/$id" params={{ id: String(t.team_id) }}>
                <GlassCard className="cursor-pointer h-full">
                  <div className="flex items-center gap-3">
                    <TeamLogo name={t.name} logo={t.logo} />
                    <div>
                      <div className="font-semibold">{t.name}</div>
                      <div className="text-xs text-muted-foreground">{t.stadium ?? t.country ?? "Club profile"}</div>
                    </div>
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        )}
    </AppLayout>
  );
}
