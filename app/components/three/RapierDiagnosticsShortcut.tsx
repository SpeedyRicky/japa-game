"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { RapierFallingBox } from "./RapierFallingBox";

export function RapierDiagnosticsShortcut() {
  const [active, setActive] = useState(() => typeof window !== "undefined" && window.location.hash === "#japa-physics-test");
  useEffect(() => {
    const sync = () => setActive(window.location.hash === "#japa-physics-test");
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  if (!active) return null;
  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-zinc-950/95 p-4 text-white sm:p-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Japa device diagnostics</p>
            <h2 className="mt-1 text-2xl font-black">Rapier physics test</h2>
            <p className="mt-1 text-sm text-zinc-400">Checks local WASM startup and collision behaviour in the installed app.</p></div>
          <button type="button" onClick={() => { window.location.hash = ""; }} aria-label="Close diagnostics" className="rounded-full border border-white/15 p-2 text-zinc-300 hover:text-white"><X className="h-4 w-4" /></button>
        </div>
        <RapierFallingBox />
        <p className="text-xs text-zinc-500">Open the app online once, then enable Airplane Mode and reopen this screen. Physics should work without a network connection.</p>
      </div>
    </div>
  );
}
