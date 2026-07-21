import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";

async function ping() {
  try {
    await api.get("/", { timeout: 4000 });
    return true;
  } catch {
    try {
      await api.get("/league-table", { timeout: 4000 });
      return true;
    } catch {
      return false;
    }
  }
}

export function ApiStatus() {
  const { data, isLoading } = useQuery({
    queryKey: ["api-health"],
    queryFn: ping,
    refetchInterval: 15000,
    retry: false,
  });
  const online = !!data;
  return (
    <div className="hidden md:flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-lg border border-border bg-card">
      <span
        className={`h-2 w-2 rounded-full ${online ? "bg-secondary" : "bg-destructive"}`}
        style={{ animation: "pulse-dot 1.6s ease-in-out infinite" }}
      />
      <span className="text-muted-foreground">
        {isLoading ? "Checking API…" : online ? "API Connected" : "Backend Offline"}
      </span>
    </div>
  );
}
