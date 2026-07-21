import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  GlassCard,
  Skeleton,
  ErrorState,
  MomentumBadge,
  FormDots,
  AnimatedNumber,
} from "@/components/ui-blocks";
import { TeamLogo } from "./league-table";

export const Route = createFileRoute("/teams/$id")({
  component: TeamDetailPage,
  head: () => ({
    meta: [{ title: "Team — MomentumIQ" }],
  }),
});

function TeamDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["team", id],
    queryFn: () => endpoints.team(id),
  });

  const teamMatches = useQuery({
    queryKey: ["team-matches", id],
    queryFn: () => endpoints.teamMatches(id),
  });

  return (
    <AppLayout>
      {error ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isLoading || !data ? (
        <Skeleton className="h-64" />
      ) : (
        <>
          <section
            className="relative overflow-hidden rounded-3xl border border-border p-8"
            style={{
              background:
                "radial-gradient(600px 200px at 10% 0%, rgba(56,189,248,0.25), transparent 60%), linear-gradient(180deg, #1E293B, #0F172A)",
            }}
          >
            <div className="flex items-center gap-5">
              <div className="h-20 w-20 rounded-2xl bg-white/5 grid place-items-center">
                <TeamLogo name={data.name} logo={data.logo} />
              </div>

              <div>
                <div className="text-xs uppercase tracking-widest text-muted-foreground">
                  {data.position
                    ? `Position #${data.position}`
                    : "Team profile"}
                </div>

                <h1 className="text-4xl md:text-5xl font-display font-bold">
                  {data.name}
                </h1>

                {data.momentum != null && (
                  <div className="mt-2">
                    <MomentumBadge value={data.momentum} />
                  </div>
                )}
              </div>
            </div>
          </section>

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            <Stat label="Goals" value={data.goals ?? 0} />
            <Stat
              label="Wins"
              value={data.wins ?? 0}
              accent="text-secondary"
            />
            <Stat label="Draws" value={data.draws ?? 0} />
            <Stat
              label="Losses"
              value={data.losses ?? 0}
              accent="text-destructive"
            />
          </div>

          {data.recent_form?.length ? (
            <GlassCard className="mt-6">
              <div className="text-xs uppercase text-muted-foreground mb-3">
                Recent Form
              </div>

              <FormDots form={data.recent_form} />
            </GlassCard>
          ) : null}

          <GlassCard className="mt-6">
            <div className="text-xs uppercase text-muted-foreground mb-4">
              Season Fixtures
            </div>

            <div className="space-y-3">
              {teamMatches.data?.map((match) => {
                const homeWon = match.home_score > match.away_score;
                const awayWon = match.away_score > match.home_score;

                return (
                  <div
                    key={match.match_id}
                    className="
                    grid
                    grid-cols-[1fr_auto_1fr]
                    items-center
                    rounded-2xl
                    border
                    border-border
                    px-6
                    py-5
                    cursor-pointer
                    hover:bg-muted
                    transition
                    "
                    onClick={() => {
                      navigate({
                        to: "/matches/$id",
                        params: {
                          id: String(match.match_id),
                        },
                      });
                    }}
                  >
                    <div
                      className={`text-left truncate text-lg ${
                        homeWon
                          ? "font-bold text-red"
                          : "font-medium "
                      }`}
                    >
                      {match.home_team}
                    </div>

                    <div className="px-10 text-2xl font-bold tabular-nums">
                      {match.home_score} - {match.away_score}
                    </div>

                    <div
                      className={`text-right truncate text-lg ${
                        awayWon
                          ? "font-bold text-green"
                          : "font-medium "
                      }`}
                    >
                      {match.away_team}
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </>
      )}
    </AppLayout>
  );
}

function Stat({
  label,
  value,
  accent = "",
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <GlassCard>
      <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
        {label}
      </div>

      <div
        className={`mt-2 text-3xl font-display font-bold ${accent}`}
      >
        <AnimatedNumber value={value} />
      </div>
    </GlassCard>
  );
}