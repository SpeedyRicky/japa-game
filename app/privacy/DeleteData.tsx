"use client";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteAllData } from "../launch/wipe";

/** Deletes everything the game keeps on this device, after one confirmation. */
export function DeleteData() {
  const [state, setState] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  if (state === "done") return <p role="status" className="rounded-xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">Done. Everything the game kept on this device is deleted.</p>;
  return state === "confirm" || state === "busy" ? (
    <div className="rounded-xl border border-red-400/40 bg-red-400/10 p-4">
      <p className="text-sm text-red-100">This deletes your profile, saves, Japa Points, endings, settings and the songs you added. It can&apos;t be undone.</p>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={state === "busy"} onClick={async () => { setState("busy"); await deleteAllData(); setState("done"); }}
          className="rounded-full bg-red-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{state === "busy" ? "Deleting…" : "Yes, delete everything"}</button>
        <button type="button" onClick={() => setState("idle")} className="rounded-full border border-white/20 px-4 py-2 text-sm text-zinc-200">Cancel</button>
      </div>
    </div>
  ) : (
    <button type="button" onClick={() => setState("confirm")}
      className="inline-flex items-center gap-2 rounded-full border border-red-400/50 px-4 py-2 text-sm font-semibold text-red-200 hover:bg-red-400/10">
      <Trash2 className="h-4 w-4" /> Delete all my data
    </button>
  );
}
