"use client";

import { useState } from "react";
import { JapaCanvas } from "@/app/components/three/JapaCanvas";
import { R3FFilmStage } from "@/app/components/three/R3FFilmStage";
import type { SetKind } from "@/app/components/film/Sets";

const ENVIRONMENTS: { id: SetKind; label: string }[] = [
  { id: "lagos-street", label: "Lagos street" },
  { id: "toronto-street", label: "Toronto street" },
  { id: "bedroom", label: "Lagos bedroom" },
  { id: "canada-room", label: "Canadian bedroom" },
  { id: "living-room", label: "Living room" },
  { id: "office", label: "Government office" },
  { id: "agent-office", label: "Travel agent office" },
  { id: "airport", label: "Airport" },
  { id: "cafe", label: "Café" },
  { id: "boardroom", label: "Boardroom" },
  { id: "warehouse", label: "Warehouse" },
  { id: "church", label: "Church" },
];

export default function ThreeDLabPage() {
  const [environment, setEnvironment] = useState<SetKind>("lagos-street");
  return (
    <main className="min-h-screen space-y-5 bg-zinc-950 px-4 py-8 text-white">
      <div className="mx-auto max-w-5xl space-y-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Japa environment preview</p>
        <h1 className="text-3xl font-black">Japa 3D world lab</h1>
        <p className="max-w-2xl text-sm leading-6 text-zinc-300">This preview uses the existing environment builders, GLB character models and animation clips through the shared React Three Fiber renderer.</p>
        <div className="flex flex-wrap gap-2">
          {ENVIRONMENTS.map((item) => (
            <button key={item.id} type="button" onClick={() => setEnvironment(item.id)}
              aria-pressed={environment === item.id}
              className={`rounded-full border px-3 py-2 text-xs font-semibold ${environment === item.id ? "border-amber-300 bg-amber-300/15 text-amber-100" : "border-white/15 bg-white/5 text-zinc-300"}`}>
              {item.label}
            </button>
          ))}
        </div>
        <JapaCanvas className="h-[420px] w-full overflow-hidden rounded-2xl border border-white/10" cameraPosition={[0, 3.5, 9]} background="#a9b8c9">
          <R3FFilmStage kind={environment} />
        </JapaCanvas>
        <p className="text-xs text-zinc-500">Engineering preview only. The existing story engine remains authoritative; this lab does not change player progress or rewards.</p>
      </div>
    </main>
  );
}
