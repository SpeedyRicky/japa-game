"use client";

// On phones the header keeps the basics (Pathways, sound) and a More button; everything else opens as a list in a
// sheet from the bottom of the screen. Wider screens show every button in the header, as before.
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Menu, X } from "lucide-react";

const WIDE = "(min-width: 640px)";

/** true on screens wide enough to show every header button. */
export function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(WIDE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

/** The More button and its list. The items stay mounted only while the list is open. */
export function MoreMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-300/60 hover:text-white">
        <Menu className="h-3.5 w-3.5" /> More
      </button>
      {open ? (
        // No transform or blur on the sheet, so the full-screen pop-ups opened from its buttons still cover the screen.
        <div className="fixed inset-0 z-40 flex items-end bg-black/70" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="More" onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border-t border-white/15 bg-zinc-950 px-4 pt-3"
            style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" aria-hidden />
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-200/80">More</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close"
                className="rounded-full p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <div className="more-list flex flex-col gap-2">{children}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
