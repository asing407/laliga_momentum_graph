import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { endpoints } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { GlassCard, SectionHeader, Skeleton, ErrorState, AnimatedNumber, MomentumBadge } from "@/components/ui-blocks";
import { ArrowRight, Trophy, Flame, Target, Shield, Sparkles, Database, Layers, Server, Radio, LayoutDashboard } from "lucide-react";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <AppLayout>
      <Hero />
      <div className="mt-10">
        <TopCards />
      </div>
    </AppLayout>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border">
      <div className="absolute inset-0 opacity-60"
           style={{ background: "radial-gradient(1200px 400px at 20% -10%, rgba(56,189,248,0.25), transparent 60%), radial-gradient(800px 300px at 90% 10%, rgba(34,197,94,0.18), transparent 60%)" }} />
      <div className="relative px-6 py-12 md:px-12 md:py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <Sparkles size={12} className="text-primary" />
          Powered by StatsBomb · Medallion Architecture
        </div>
        <h1 className="mt-5 font-display text-5xl md:text-7xl font-bold tracking-tight">
          Momentum<span className="text-primary">IQ</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base md:text-lg text-muted-foreground">
          Advanced Football Analytics Platform powered by StatsBomb Medallion Architecture.
          Minute-by-minute momentum, xThreat, xG and league-wide performance intelligence.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/league-table" className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:opacity-90">
            Open League Table <ArrowRight size={16} />
          </Link>
          <Link to="/match-analysis" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-white/5">
            View Momentum Graph
          </Link>
        </div>

        <Pipeline />
      </div>
    </section>
  );
}

function Pipeline() {
  const stages = [
    { label: "Bronze", desc: "Raw StatsBomb ingest", icon: Database, color: "from-amber-700 to-amber-500" },
    { label: "Silver", desc: "Cleansed & modeled", icon: Layers, color: "from-slate-400 to-slate-200" },
    { label: "Gold", desc: "Curated analytics", icon: Trophy, color: "from-yellow-500 to-yellow-300" },
    { label: "REST API", desc: "FastAPI + PostgreSQL", icon: Server, color: "from-primary to-cyan-300" },
    { label: "Dashboard", desc: "MomentumIQ UI", icon: LayoutDashboard, color: "from-secondary to-emerald-300" },
  ];
  return (
    <div className="mt-10 grid grid-cols-2 md:grid-cols-5 gap-3">
      {stages.map((s, i) => (
        <div key={s.label} className="relative">
          <div className="glass-card rounded-2xl p-4 h-full">
            <div className={`h-9 w-9 rounded-lg grid place-items-center bg-gradient-to-br ${s.color} text-black/80`}>
              <s.icon size={18} />
            </div>
            <div className="mt-3 font-semibold">{s.label}</div>
            <div className="text-xs text-muted-foreground">{s.desc}</div>
          </div>
          {i < stages.length - 1 && (
            <div className="hidden md:block absolute top-1/2 -right-2 -translate-y-1/2 z-10">
              <div className="h-6 w-6 rounded-full bg-background border border-border grid place-items-center overflow-hidden">
                <div className="h-2 w-2 rounded-full bg-primary" style={{ animation: "pulse-dot 1.4s ease-in-out infinite" }} />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function TopCards() {
  const league = useQuery({ queryKey: ["league-table"], queryFn: endpoints.leagueTable });
  const momentum = useQuery({ queryKey: ["momentum"], queryFn: endpoints.momentum });

  const leader = league.data?.[0];
  const bestAttack = league.data?.slice().sort((a, b) => b.goals_for - a.goals_for)[0];
  const bestDefence = league.data?.slice().sort((a, b) => a.goals_against - b.goals_against)[0];
  const streak = league.data?.slice().sort((a, b) => b.wins - a.wins)[0];
  const topMomentum = momentum.data?.[0];

  const loading = league.isLoading || momentum.isLoading;
  const err = league.error || momentum.error;

  return (
    <>
      <SectionHeader title="Today at a glance" subtitle="Live signals from the latest matchweek" />
      {err ? (
        <ErrorState error={err} onRetry={() => { league.refetch(); momentum.refetch(); }} />
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard icon={Trophy} label="League Leader" value={leader?.team ?? "—"} sub={`${leader?.points ?? 0} pts`} accent="text-warning" />
          <StatCard icon={Flame} label="Highest Momentum" value={topMomentum?.team ?? "—"} sub={topMomentum ? <MomentumBadge value={topMomentum.momentum} /> : "—"} accent="text-primary" />
          <StatCard icon={Target} label="Best Attack" value={bestAttack?.team ?? "—"} sub={`${bestAttack?.goals_for ?? 0} GF`} accent="text-secondary" />
          <StatCard icon={Shield} label="Best Defence" value={bestDefence?.team ?? "—"} sub={`${bestDefence?.goals_against ?? 0} GA`} accent="text-primary" />
          <StatCard icon={Flame} label="Most Wins" value={streak?.team ?? "—"} sub={<><AnimatedNumber value={streak?.wins ?? 0} /> wins</>} accent="text-warning" />
        </div>
      )}
    </>
  );
}

function StatCard({ icon: Icon, label, value, sub, accent }: any) {
  return (
    <GlassCard>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</div>
        <Icon size={16} className={accent} />
      </div>
      <div className="mt-3 text-lg font-semibold truncate">{value}</div>
      <div className="text-sm text-muted-foreground mt-1">{sub}</div>
    </GlassCard>
  );
}
