// Error logging: every crash goes to the console and, when analytics is switched on (.env.example), to the
// analytics provider as an "error" event: where it happened and the first line of the message, nothing personal.
import { track } from "./analytics";

let sent = 0;
export function reportError(where: string, err: unknown) {
  console.error(`[japa] ${where}`, err);
  if (sent++ > 20) return; // one bad loop shouldn't flood the stats
  const msg = err instanceof Error ? err.message : String(err);
  track("error", { where, message: msg.split("\n")[0].slice(0, 120) });
}

/** Catches errors no component handled (window errors and rejected promises). Once per page. */
export function watchErrors() {
  if (typeof window === "undefined" || (window as { __japaErrors?: boolean }).__japaErrors) return;
  (window as { __japaErrors?: boolean }).__japaErrors = true;
  window.addEventListener("error", (e) => reportError("window", e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => reportError("promise", e.reason));
}
