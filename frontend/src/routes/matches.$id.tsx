import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  GlassCard,
  Skeleton,
  ErrorState,
  EmptyState,
} from "@/components/ui-blocks";
import { MomentumChart } from "@/components/MomentumChart";

export const Route = createFileRoute("/matches/$id")({
  component: MatchDetailPage,
  head: () => ({
    meta: [{ title: "Match Analysis — MomentumIQ" }],
  }),
});

function MatchDetailPage() {
  const { id } = Route.useParams();

  const match = useQuery({
    queryKey: ["match", id],
    queryFn: () => endpoints.match(id),
  });

  const momentum = useQuery({
    queryKey: ["match-momentum", id],
    queryFn: () => endpoints.matchMomentum(id),
  });

  const events = useQuery({
    queryKey: ["events", id],
    queryFn: () => endpoints.events(id),
  });

  


  return (
    <AppLayout>
      {match.error ? (
        <ErrorState
          error={match.error}
          onRetry={match.refetch}
        />
      ) : match.isLoading || !match.data ? (
        <Skeleton className="h-40" />
      ) : (
        <MatchHeader m={match.data} />
      )}

      <div className="mt-6">
        {momentum.error ? (
          <ErrorState
            error={momentum.error}
            onRetry={momentum.refetch}
          />
        ) : momentum.isLoading || !momentum.data ? (
          <Skeleton className="h-[460px]" />
        ) : !momentum.data.length ? (
          <EmptyState title="No momentum data for this match" />
        ) : (
          <MomentumChart
            data={momentum.data}
            events={events.data ?? []}
          />
        )}
      </div>

      {match.data && (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatBox
            label="Possession"
            home={match.data.home_possession}
            away={match.data.away_possession}
            suffix="%"
          />

          <StatBox
            label="Shots"
            home={match.data.home_shots}
            away={match.data.away_shots}
          />

          <StatBox
            label="Yellow Cards"
            home={match.data.home_yellow_cards}
            away={match.data.away_yellow_cards}
          />

          <StatBox
            label="Red Cards"
            home={match.data.home_red_cards}
            away={match.data.away_red_cards}
          />
        </div>
      )}

      

      {events.data?.length ? (
        <GlassCard className="mt-6">
          <div className="text-xs uppercase text-muted-foreground mb-4">
            Match Events
          </div>

          <div className="space-y-3">
            {events.data.map((event, index) => {
              const getIcon = (event: any) => {

                if (
                  event.event_type === "Bad Behaviour" &&
                  event.detail?.bad_behaviour?.card?.name === "Yellow Card"
                ) {
                  return "🟨";
                }

                if (
                  event.event_type === "Bad Behaviour" &&
                  event.detail?.bad_behaviour?.card?.name === "Red Card"
                ) {
                  return "🟥";
                }

                switch (event.event_type) {
                  case "Shot":
                    return "⚽";

                  case "Substitution":
                    return "🔄";

                  default:
                    return "•";
                }
              };

              const getLabel = (event: any) => {

                if (
                  event.event_type === "Bad Behaviour" &&
                  event.detail?.bad_behaviour?.card?.name === "Yellow Card"
                ) {
                  return "Yellow Card";
                }

                if (
                  event.event_type === "Bad Behaviour" &&
                  event.detail?.bad_behaviour?.card?.name === "Red Card"
                ) {
                  return "Red Card";
                }

                switch (event.event_type) {
                  case "Shot":
                    return "Goal";

                  case "Substitution":
                    return "Substitution";

                  default:
                    return event.event_type;
                }
              };

              return (
                <div
                  key={index}
                  className="flex items-center gap-4 border-b border-border pb-2"
                >
                  <span className="text-xl">
                    {getIcon(event)}
                  </span>

                  <span className="font-semibold w-12">
                    {event.minute}'
                  </span>

                  <span className="text-sm">
                    {getLabel(event)}
                  </span>
                </div>
              );
            })}
          </div>
        </GlassCard>
      ) : null}
    </AppLayout>
  );
}

function MatchHeader({ m }: { m: any }) {
  return (
    <section className="glass-card rounded-3xl p-6 md:p-8">
      <div className="text-xs text-muted-foreground uppercase tracking-widest">
        {m.competition ?? "Match"} ·{" "}
        {new Date(m.date).toLocaleString()}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex-1 text-right">
          <div className="text-lg md:text-2xl font-semibold">
            {m.home_team}
          </div>
        </div>

        <div className="text-4xl md:text-6xl font-display font-bold px-4">
          <span className="text-primary">
            {m.home_score}
          </span>

          <span className="text-muted-foreground">
            {" "}
            –{" "}
          </span>

          <span className="text-destructive">
            {m.away_score}
          </span>
        </div>

        <div className="flex-1">
          <div className="text-lg md:text-2xl font-semibold">
            {m.away_team}
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-muted-foreground mt-2">
        {m.status ?? "Full Time"}
      </div>
    </section>
  );
}

function StatBox({
  label,
  home,
  away,
  suffix = "",
  decimals = 0,
}: {
  label: string;
  home?: number;
  away?: number;
  suffix?: string;
  decimals?: number;
}) {
  const total = (home ?? 0) + (away ?? 0);

  const pct =
    total > 0 ? ((home ?? 0) / total) * 100 : 50;

  const fmt = (v?: number) =>
    v == null ? "—" : v.toFixed(decimals) + suffix;

  return (
    <GlassCard>
      <div className="text-[11px] uppercase tracking-widest text-muted-foreground text-center">
        {label}
      </div>

      <div className="mt-2 flex items-center justify-between text-lg font-semibold">
        <span className="text-primary">
          {fmt(home)}
        </span>

        <span className="text-destructive">
          {fmt(away)}
        </span>
      </div>

      <div className="mt-2 h-1.5 rounded-full bg-border overflow-hidden flex">
        <div
          className="bg-primary h-full"
          style={{ width: `${pct}%` }}
        />

        <div
          className="bg-destructive h-full"
          style={{ width: `${100 - pct}%` }}
        />
      </div>
    </GlassCard>
  );
}