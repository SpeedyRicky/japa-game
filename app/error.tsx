"use client";
// Shown when something on the page crashes: your progress is saved on this device, so "Try again" is safe.
import { useEffect } from "react";
import { reportError } from "./launch/errors";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => reportError("page", error), [error]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-200/80">Wahala</p>
      <h1 className="text-2xl font-black text-white">Something broke on our side.</h1>
      <p className="text-sm leading-6 text-zinc-400">Your progress is saved on this device. Try again, and if it keeps happening, reload the page.</p>
      <div className="flex gap-2">
        <button type="button" onClick={reset} className="rounded-full bg-amber-300 px-5 py-2 text-sm font-bold text-zinc-950">Try again</button>
        <button type="button" onClick={() => window.location.reload()} className="rounded-full border border-white/20 px-5 py-2 text-sm font-semibold text-zinc-200">Reload</button>
      </div>
    </main>
  );
}
