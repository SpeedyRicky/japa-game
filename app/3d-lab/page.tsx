"use client";
import { RapierFallingBox } from "../components/three/RapierFallingBox";
export default function ThreeLabPage(){
 return <main className="min-h-screen bg-zinc-950 px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-3xl">
  <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Japa development diagnostics</p>
  <h1 className="mt-2 text-3xl font-black">3D physics check</h1>
  <p className="mt-2 text-sm leading-6 text-zinc-400">Use this screen to validate Rapier WASM and WebGL on a real device. It is not part of the player-facing story.</p>
  <div className="mt-8"><RapierFallingBox/></div>
 </div></main>;
}