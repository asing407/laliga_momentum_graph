import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { GlassCard, SectionHeader, Skeleton, ErrorState, EmptyState, FormDots, MomentumBadge } from "@/components/ui-blocks";
import { TeamLogo } from "./league-table";

export const Route = createFileRoute("/form")({
  component: FormPage,
  head: () => ({ meta: [{ title: "Form Analysis — MomentumIQ" }] }),
});

function FormPage() {
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["momentum"], queryFn: endpoints.momentum });
  return (
    <AppLayout>
      <SectionHeader title="Form Analysis" subtitle="Last 5 results and trend for every club" />
      {error ? <ErrorState error={error} onRetry={refetch} />
        : isLoading ? <Skeleton className="h-96" />
        : !data?.length ? <EmptyState title="No form data" />
        : (
          <div className="grid gap-3">
            {data.map((t) => (
              <GlassCard key={t.team_id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 text-center font-mono text-muted-foreground">#{t.rank}</div>
                  <TeamLogo name={t.team} logo={t.logo} />
                  <div className="font-semibold">{t.team}</div>
                </div>
                <div className="flex items-center gap-6">
                  <FormDots form={t.last_5 ?? []} />
                  <MomentumBadge value={t.momentum} />
                </div>
              </GlassCard>
            ))}
          </div>
        )}
    </AppLayout>
  );
}
