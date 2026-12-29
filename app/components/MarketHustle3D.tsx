"use client";

import { JapaCanvas } from "./three/JapaCanvas";
import { MarketHustleScene } from "./three/MarketHustleScene";

type MarketMode = "quick" | "watch" | "mayhem";

/** Market Hustle now uses the shared R3F renderer; scoring and challenge logic stay in MarketHustle.tsx. */
export function MarketHustle3D({ mode, round }: { mode: MarketMode; round: number }) {
  return (
    <div className="relative mt-5 overflow-hidden rounded-2xl border border-orange-200/25 bg-[#b98a59]">
      <JapaCanvas className="h-64 w-full sm:h-[300px]" cameraPosition={[0, 7.1, 14]} background={mode === "mayhem" ? "#d48a4d" : "#e7b77a"}>
        <MarketHustleScene mode={mode} round={round} />
      </JapaCanvas>
      <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/20 bg-black/45 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-white">
        Oja market · 3D
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/45 px-3 py-1.5 text-[10px] font-semibold text-white/90">
        Drag to look around · Day {round + 1}
      </div>
    </div>
  );
}
