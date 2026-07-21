import axios from "axios";

export const API_BASE_URL =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_API_BASE_URL) ||
  "http://localhost:8000";

console.log("API URL =", API_BASE_URL);
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});


api.interceptors.response.use(
  (r) => r,
  (err) => {
    // Normalize errors
    const msg =
      err?.response?.data?.detail ||
      err?.response?.data?.message ||
      err?.message ||
      "Request failed";
    return Promise.reject(new Error(msg));
  }
);

// Typed endpoints
export type LeagueRow = {
  position: number;
  team_id: string | number;
  team: string;
  logo?: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
  momentum: number;
};

export type Team = {
  team_id: string | number;
  name: string;
  logo?: string;
  founded?: number;
  stadium?: string;
  country?: string;
};

export type TeamDetail = Team & {
  position?: number;
  momentum?: number;
  goals?: number;
  wins?: number;
  draws?: number;
  losses?: number;
  recent_form?: ("W" | "D" | "L")[];
};

export type Match = {
  match_id: string | number;
  date: string;
  competition?: string;
  home_team: string;
  away_team: string;
  home_team_id?: string | number;
  away_team_id?: string | number;
  home_score: number;
  away_score: number;
  status?: string;
};

export type MatchDetail = Match & {

  home_possession?: number
  away_possession?: number;

  home_shots?: number
  away_shots?: number

  home_shots_on_target?: number
  away_shots_on_target?: number

  home_yellow_cards?: number
  away_yellow_cards?: number

  home_red_cards?: number
  away_red_cards?: number

  timeline?: Array<{
  minute:number
  type:string
  team:string
  player?:string
  detail?:string
  }>

}

export type MatchEvent = {
  minute: number;
  event_type: string;
  team_id: number;
  detail?: any;

};


export type MatchMomentumPoint = {
  match_id: number;
  minute: number;
  home_team_id: number;
  away_team_id: number;
  home_momentum: number;
  away_momentum: number;
};

export type TeamMatch = {

  match_id:number;
  date:string;

  home_team:string;
  away_team:string;

  home_score:number;
  away_score:number;

}

export const endpoints = {
  leagueTable: () => api.get<LeagueRow[]>("/league-table").then((r) => r.data),
  teams: () => api.get<Team[]>("/teams").then((r) => r.data),
  team: (id: string | number) => api.get<TeamDetail>(`/team/${id}`).then((r) => r.data),
  matches: () => api.get<Match[]>("/matches").then((r) => r.data),
  teamMatches:(id:string|number)=>
    api
      .get<TeamMatch[]>(`/team-matches/${id}`)
      .then((r)=>r.data),
  match: (id: string | number) => api.get<MatchDetail>(`/match/${id}`).then((r) => r.data),
  momentum: () => api.get<MomentumRanking[]>("/momentum").then((r) => r.data),
  matchMomentum: (id: string | number) =>
    api
      .get<MatchMomentumPoint[]>(`/match-momentum/${id}`)
      .then((r) => r.data),
  events: (id: string | number) =>
    api
      .get<MatchEvent[]>(`/events/${id}`)
      .then((r) => r.data),
  health: () => api.get("/", { timeout: 4000 }).then((r) => r.status === 200),
};
