// Mid-run saves: every route's run, for the signed-in player. Pure: browser storage lives in Game.tsx.
import type { AppState } from "./machine";
import type { GameState, RouteId, ScenarioDatabase } from "./types";

export const SAVE_VERSION = 1;

export interface SaveFile {
  version: number;
  /** Version of scenarios.json the runs were made with; a content update can invalidate a run. */
  content: string;
  username: string;
  activeRoute: RouteId;
  runs: Partial<Record<RouteId, GameState>>;
  /** Checksum of the runs, so a half-written or hand-edited save is detected instead of crashing the game. */
  sum?: string;
  /** Routes opened by wins (outside the checksum: losing it only re-locks routes until a finished run is replayed). */
  unlocked?: RouteId[];
}

/** FNV-1a, 32-bit: a fast integrity check (not security: anything stored on the player's device can be edited). */
export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

const sumOf = (activeRoute: RouteId, runs: SaveFile["runs"]) => checksum(JSON.stringify([activeRoute, runs]));
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** Reject malformed state before it reaches the reducer or rendering tree. */
function validRun(value: unknown, route: RouteId, db: ScenarioDatabase): value is GameState {
  if (!isRecord(value)) return false;
  const run = value as unknown as GameState;
  if (run.activeRoute !== route || typeof run.currentSceneId !== "string" ||
      typeof run.currentLocation !== "string" || !db.scenes[run.currentSceneId] ||
      db.scenes[run.currentSceneId].route !== route) return false;

  const coreNumbers = ["energy", "walletCad", "walletNgn", "desperation", "timeRemainingDays", "streetCred"] as const;
  if (!coreNumbers.every((key) => typeof run[key] === "number" && Number.isFinite(run[key]))) return false;
  if (!isRecord(run.routeStats) || !Object.values(run.routeStats).every(
    (n) => n === undefined || (typeof n === "number" && Number.isFinite(n)),
  )) return false;
  if (!isRecord(run.flags) || !Object.values(run.flags).every((flag) => typeof flag === "boolean")) return false;
  if (!Array.isArray(run.history) || !run.history.every((entry) =>
    isRecord(entry) && typeof entry.sceneId === "string" &&
    (entry.answer === undefined || typeof entry.answer === "string") &&
    (entry.label === undefined || typeof entry.label === "string"),
  )) return false;
  return true;
}

export function makeSave(db: ScenarioDatabase, state: AppState): SaveFile | null {
  if (!state.profile) return null;
  return {
    version: SAVE_VERSION, content: db.meta.version, username: state.profile.username,
    activeRoute: state.activeRoute, runs: state.runs, sum: sumOf(state.activeRoute, state.runs),
    unlocked: state.unlocked ?? [],
  };
}

/** Read only runs that are structurally safe and still match today's scenario content. */
export function readSave(
  db: ScenarioDatabase,
  raw: unknown,
  username: string,
): { activeRoute: RouteId; runs: Partial<Record<RouteId, GameState>>; unlocked: RouteId[] } | null {
  if (!isRecord(raw)) return null;
  const s = raw as Partial<SaveFile>;
  if (s.version !== SAVE_VERSION || s.username !== username ||
      s.content !== db.meta.version || !isRecord(s.runs) ||
      typeof s.activeRoute !== "string" || !db.routes[s.activeRoute as RouteId]) return null;

  if (s.sum !== undefined && (typeof s.sum !== "string" || s.sum !== sumOf(s.activeRoute as RouteId, s.runs))) return null;

  const runs: Partial<Record<RouteId, GameState>> = {};
  for (const [key, value] of Object.entries(s.runs)) {
    const route = key as RouteId;
    const cfg = db.routes[route];
    if (!cfg || cfg.status !== "playable" || !validRun(value, route, db)) continue;
    runs[route] = value;
  }
  if (!Object.keys(runs).length) return null;

  const activeRoute = runs[s.activeRoute as RouteId] ? s.activeRoute as RouteId : Object.keys(runs)[0] as RouteId;
  const unlocked = Array.isArray(s.unlocked)
    ? s.unlocked.filter((r): r is RouteId => typeof r === "string" && db.routes[r as RouteId]?.status === "playable")
    : [];
  return { activeRoute, runs, unlocked };
}
