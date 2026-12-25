// The Clean Japa board: routes won without a single shady move (the same rule as the "Clean hands" badge).
// Pure rules here; sending and fetching live in app/launch/board.ts, which is off until switched on.
import type { GameState, RouteId } from "./types";

/** Choice labels that count as a shady move anywhere in a run. */
export const SHADY = /FRAUD|MISREP|SCAM|BOUGHT|PAID_FOR|PAY_TO_PLAY|INFLATED|FAKE|HAZARD|CASH/i;

/** Won, with no shady choice on the way. */
export const cleanWin = (run: GameState) =>
  run.outcome?.result === "win" && !run.history.some((h) => SHADY.test(h.label ?? ""));

/** The name shown when a player hasn't chosen to show their username: stable for the same anonymous id. */
export function anonName(playerId: string): string {
  let h = 0;
  for (const ch of playerId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `Japa Traveller #${String(h % 10000).padStart(4, "0")}`;
}

const BLOCKED = /fuck|shit|bitch|cunt|nigg|pussy|dick|ashawo|olodo|mumu|ode\b|werey|oloshi|bastard|idiot|rape|sex/i;

/** A username fit for a public board, or null (then the anonymous name is shown). */
export function publicName(username: string | undefined): string | null {
  const name = (username ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 24 || !/^[\p{L}\p{N} _.'-]+$/u.test(name) || BLOCKED.test(name)) return null;
  return name;
}

/** The name the board shows: the username only if the player opted in and it passes the filter. */
export const boardName = (playerId: string, username: string | undefined, showUsername: boolean) =>
  (showUsername ? publicName(username) : null) ?? anonName(playerId);

export interface BoardRow { name: string; cleanRoutes: number; lastWin: string }

/** One player's clean wins, by route (what the board counts), from finished runs. */
export function cleanRoutes(runs: Partial<Record<RouteId, GameState>>): RouteId[] {
  return (Object.entries(runs) as [RouteId, GameState | undefined][]).filter(([, r]) => r && cleanWin(r)).map(([id]) => id);
}
