import { RapierFallingBox } from "@/app/components/three/RapierFallingBox";

export default function PhysicsLabPage() {
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-3xl space-y-5">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Japa engineering test</p>
        <h1 className="text-3xl font-black">R3F + Rapier physics lab</h1>
        <p className="text-sm leading-6 text-zinc-300">A small isolated test route. It does not change story state, rewards, or player progress.</p>
        <RapierFallingBox />
      </div>
    </main>
  );
}
