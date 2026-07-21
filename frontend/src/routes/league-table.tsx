import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { endpoints, type LeagueRow } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { GlassCard, SectionHeader, Skeleton, ErrorState, EmptyState, MomentumBadge, exportToCsv } from "@/components/ui-blocks";
import { ArrowUpDown, Download } from "lucide-react";

export const Route = createFileRoute("/league-table")({
  component: LeagueTablePage,
  head: () => ({ meta: [{ title: "League Table — MomentumIQ" }] }),
});

type SortKey = keyof LeagueRow;

function LeagueTablePage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["league-table"],
    queryFn: endpoints.leagueTable,
  });
  const [sortKey, setSortKey] = useState<SortKey>("position");
  const [asc, setAsc] = useState(true);
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    if (!data) return [];
    const filtered = q ? data.filter((r) => r.team.toLowerCase().includes(q.toLowerCase())) : data;
    return [...filtered].sort((a: any, b: any) => {
      const va = a[sortKey]; const vb = b[sortKey];
      if (typeof va === "number" && typeof vb === "number") return asc ? va - vb : vb - va;
      return asc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }, [data, sortKey, asc, q]);

  const toggle = (k: SortKey) => { if (sortKey === k) setAsc(!asc); else { setSortKey(k); setAsc(true); } };

  return (
    <AppLayout>
      <SectionHeader
        title="League Table"
        subtitle="Standings, form and momentum for every club"
        right={
          <div className="flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter team…" className="bg-card border border-border rounded-lg px-3 py-2 text-sm" />
            <button onClick={() => exportToCsv("league-table.csv", rows as any)} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm hover:bg-white/5">
              <Download size={14} /> CSV
            </button>
          </div>
        }
      />
      {error ? <ErrorState error={error} onRetry={refetch} />
        : isLoading ? <Skeleton className="h-96" />
        : !rows.length ? <EmptyState title="No teams yet" hint="The API returned an empty league table." />
        : (
        <GlassCard className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/5 text-muted-foreground uppercase text-[11px] tracking-wider">
                <tr>
                  {([
                    ["position", "#"],
                    ["team", "Team"],
                    ["played", "P"],
                    ["wins", "W"],
                    ["draws", "D"],
                    ["losses", "L"],
                    ["goals_for", "GF"],
                    ["goals_against", "GA"],
                    ["goal_difference", "GD"],
                    ["points", "Pts"],
                    // ["momentum", "Momentum"],
                  ] as [SortKey, string][]).map(([k, l]) => (
                    <th key={k} className="px-4 py-3 text-left cursor-pointer select-none" onClick={() => toggle(k)}>
                      <span className="inline-flex items-center gap-1">{l}<ArrowUpDown size={11} className="opacity-50" /></span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.team_id} className="border-t border-border hover:bg-white/[0.03] transition-colors">
                    <td className="px-4 py-3 font-mono">{r.position}</td>
                    <td className="px-4 py-3">
                      <Link to="/teams/$id" params={{ id: String(r.team_id) }} className="flex items-center gap-3 hover:text-primary">
                        <TeamLogo name={r.team} logo={r.logo} />
                        <span className="font-medium">{r.team}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">{r.played}</td>
                    <td className="px-4 py-3 text-secondary">{r.wins}</td>
                    <td className="px-4 py-3">{r.draws}</td>
                    <td className="px-4 py-3 text-destructive">{r.losses}</td>
                    <td className="px-4 py-3">{r.goals_for}</td>
                    <td className="px-4 py-3">{r.goals_against}</td>
                    <td className="px-4 py-3">{r.goal_difference > 0 ? `+${r.goal_difference}` : r.goal_difference}</td>
                    <td className="px-4 py-3 font-semibold">{r.points}</td>
                    {/* <td className="px-4 py-3"><MomentumBadge value={r.momentum} /></td> */}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </AppLayout>
  );
}

export function TeamLogo({ name, logo }: { name: string; logo?: string }) {
  if (logo) return <img src={logo} alt={name} className="h-6 w-6 rounded-full bg-white/5 object-contain" />;
  const initial = name?.[0] ?? "?";
  return <div className="h-6 w-6 rounded-full bg-gradient-to-br from-primary/60 to-secondary/60 grid place-items-center text-[10px] font-bold text-black">{initial}</div>;
}
