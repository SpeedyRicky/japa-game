// Sends clean wins to the Clean Japa board and reads the top of it. OFF unless all three are set at build time:
//   NEXT_PUBLIC_CLEAN_BOARD=on  NEXT_PUBLIC_SUPABASE_URL=...  NEXT_PUBLIC_SUPABASE_ANON_KEY=...
// (database: docs/clean-japa-board.sql). The offline file and the Android app are built with it off.
// Sends only: the anonymous id, the route id, and a public name (the username only if the player opted in).
import { boardName, type BoardRow } from "../../game/board";
import type { RouteId } from "../../game/types";

const ON = process.env.NEXT_PUBLIC_CLEAN_BOARD === "on";
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const QUEUE = "japa.board.queue.v1";
const SHOW = "japa.board.showName.v1";
const ID_KEY = "japa.anon.v1";

export const boardEnabled = () => Boolean(ON && URL_ && KEY);

export function showUsername(): boolean {
  try { return localStorage.getItem(SHOW) === "1"; } catch { return false; }
}
export function setShowUsername(on: boolean) {
  try { localStorage.setItem(SHOW, on ? "1" : "0"); } catch { /* storage blocked */ }
}

function playerId(): string {
  try {
    let id = localStorage.getItem(ID_KEY);
    if (!id) { id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`; localStorage.setItem(ID_KEY, id); }
    return id;
  } catch { return "anon"; }
}

function optedOut(): boolean {
  try {
    const n = navigator as Navigator & { globalPrivacyControl?: boolean };
    return n.doNotTrack === "1" || n.globalPrivacyControl === true || localStorage.getItem("japa.noStats") === "1";
  } catch { return false; }
}

const rpc = (fn: string, body: object) => fetch(`${URL_}/rest/v1/rpc/${fn}`, {
  method: "POST", keepalive: true,
  headers: { "Content-Type": "application/json", apikey: KEY!, Authorization: `Bearer ${KEY}` },
  body: JSON.stringify(body),
});

type Pending = { route: RouteId; name: string };
const readQueue = (): Pending[] => { try { return JSON.parse(localStorage.getItem(QUEUE) ?? "[]") as Pending[]; } catch { return []; } };
const writeQueue = (q: Pending[]) => { try { localStorage.setItem(QUEUE, JSON.stringify(q.slice(-30))); } catch { /* ignore */ } };

/** Sends anything waiting (wins made offline). Never throws. */
export async function flushBoard() {
  if (!boardEnabled() || optedOut()) return;
  const q = readQueue();
  if (!q.length) return;
  const left: Pending[] = [];
  for (const p of q) {
    try {
      const r = await rpc("japa_submit_clean_win", { p_player: playerId(), p_route: p.route, p_name: p.name });
      if (!r.ok && r.status >= 500) left.push(p);
    } catch { left.push(p); }
  }
  writeQueue(left);
}

/** A route won cleanly: queue it and try to send. */
export function submitCleanWin(route: RouteId, username: string | undefined) {
  if (!boardEnabled() || optedOut()) return;
  const name = boardName(playerId(), username, showUsername());
  writeQueue([...readQueue().filter((p) => p.route !== route), { route, name }]);
  void flushBoard();
}

/** The top of the board, or null when it's off or unreachable. */
export async function fetchBoard(): Promise<BoardRow[] | null> {
  if (!boardEnabled()) return null;
  try {
    const r = await rpc("japa_clean_board", { p_limit: 50 });
    if (!r.ok) return null;
    const rows = (await r.json()) as { name: string; clean_routes: number; last_win: string }[];
    return rows.map((x) => ({ name: x.name, cleanRoutes: x.clean_routes, lastWin: x.last_win }));
  } catch { return null; }
}
