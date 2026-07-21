import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { API_BASE_URL, api } from "@/services/api";
import { AppLayout } from "@/components/layout/AppLayout";
import { GlassCard, SectionHeader } from "@/components/ui-blocks";
import { CheckCircle2, XCircle } from "lucide-react";

const CHECKS = [
  { key: "root", label: "GET /", path: "/" },
  { key: "league", label: "GET /league-table", path: "/league-table" },
  { key: "teams", label: "GET /teams", path: "/teams" },
  { key: "matches", label: "GET /matches", path: "/matches" },
  { key: "momentum", label: "GET /momentum", path: "/momentum" },
];

async function probe(path: string) {
  const t = performance.now();
  try {
    const res = await api.get(path, { timeout: 5000 });
    return { ok: true, ms: Math.round(performance.now() - t), status: res.status };
  } catch (e: any) {
    return { ok: false, ms: Math.round(performance.now() - t), status: 0, error: e?.message };
  }
}

export const Route = createFileRoute("/api-health")({
  component: ApiHealthPage,
  head: () => ({ meta: [{ title: "API Health — MomentumIQ" }] }),
});

function ApiHealthPage() {
  const { data, isFetching, refetch } = useQuery({
    queryKey: ["health-all"],
    queryFn: async () => {
      const out: Record<string, Awaited<ReturnType<typeof probe>>> = {};
      await Promise.all(CHECKS.map(async (c) => { out[c.key] = await probe(c.path); }));
      return out;
    },
    refetchInterval: 20000,
  });

  return (
    <AppLayout>
      <SectionHeader
        title="API Health"
        subtitle={`Monitoring FastAPI backend at ${API_BASE_URL}`}
        right={
          <button onClick={() => refetch()} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
            {isFetching ? "Checking…" : "Re-run checks"}
          </button>
        }
      />
      <div className="grid gap-3">
        {CHECKS.map((c) => {
          const r = data?.[c.key];
          const ok = r?.ok;
          return (
            <GlassCard key={c.key} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {ok ? <CheckCircle2 className="text-secondary" size={18} /> : <XCircle className="text-destructive" size={18} />}
                <div>
                  <div className="font-semibold">{c.label}</div>
                  <div className="text-xs text-muted-foreground">{r?.error ?? `HTTP ${r?.status ?? "—"}`}</div>
                </div>
              </div>
              <div className="text-sm text-muted-foreground font-mono">{r?.ms ?? "—"} ms</div>
            </GlassCard>
          );
        })}
      </div>
    </AppLayout>
  );
}
