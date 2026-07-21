import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  Table2,
  TrendingUp,
  Users,
  CalendarDays,
  Activity,
  LineChart,
  Radio,
  Search,
  Moon,
} from "lucide-react";
import { ApiStatus } from "@/components/ApiStatus";

const nav = [
  { to: "/league-table", label: "League Table", icon: Table2 },
  // { to: "/momentum", label: "Momentum Rankings", icon: TrendingUp },
  { to: "/teams", label: "Team Explorer", icon: Users },
  { to: "/matches", label: "Matches", icon: CalendarDays },
  { to: "/match-analysis", label: "Match Analysis", icon: Activity },
  { to: "/form", label: "Momentum Rankings", icon: LineChart },
  { to: "/api-health", label: "API Health", icon: Radio },
] as const;

export function AppLayout({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex md:w-64 shrink-0 flex-col border-r border-border bg-[#0B1220]">
        <Link to="/" className="px-6 pt-6 pb-8 block">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary to-secondary grid place-items-center font-bold text-primary-foreground">M</div>
            <div>
              <div className="font-display text-lg font-semibold leading-none">FootballMomentum</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">Analytics Platform</div>
            </div>
          </div>
        </Link>
        <nav className="flex-1 px-3 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = path === to || path.startsWith(to + "/");
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-primary/10 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 text-[11px] text-muted-foreground border-t border-border">
          Powered by <span className="text-foreground">StatsBomb</span>
          <div>Medallion Architecture</div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 md:px-8 h-16">
            <div className="relative flex-1 max-w-xl">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                placeholder="Search Team..."
                className="w-full bg-card border border-border rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <select className="hidden sm:block bg-card border border-border rounded-lg px-3 py-2 text-sm">
              <option>2015-16</option>
              {/* <option>2023-24</option>
              <option>2022-23</option> */}
            </select>
            <select className="hidden sm:block bg-card border border-border rounded-lg px-3 py-2 text-sm">
              <option>LaLiga</option>
              {/* <option>Premier League</option>
              <option>Serie A</option>
              <option>Bundesliga</option> */}
            </select>
            <ApiStatus />
            {/* <button className="p-2 rounded-lg border border-border bg-card hover:bg-white/5" aria-label="Theme">
              <Moon size={16} />
            </button> */}
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
