"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Glasses, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import {
  DEFAULT_AVATAR, HAIRSTYLES, HEADWEAR, OUTFITS, SKIN_TONES, OUTFIT_COLORS, HAIR_COLORS,
  type Avatar, type HairStyle, type Headwear,
} from "@/game/profile";
import { PlayerAvatar3D, type PlayerAvatarPose } from "@/app/components/three/PlayerAvatar3D";

const KEY = "japa.avatar.demo.v1";
const SKIN_NAMES = ["Deep umber", "Dark cocoa", "Warm mahogany", "Chestnut", "Caramel", "Golden brown"];
const HAIR_NAMES: Record<HairStyle, string> = { "low-cut": "Low cut", afro: "Afro", braids: "Braids", bun: "Bun", bald: "Bald" };
const HEAD_NAMES: Record<Headwear, string> = { none: "None", gele: "Gele", fila: "Fila", headwrap: "Headwrap", beanie: "Beanie" };
const subscribeHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

const POSES: { id: PlayerAvatarPose; label: string }[] = [
  { id: "idle", label: "Idle" }, { id: "walk", label: "Walk" }, { id: "run", label: "Run" },
  { id: "sit", label: "Sit" }, { id: "talk", label: "Talk" }, { id: "wave", label: "Wave" },
  { id: "cheer", label: "Celebrate" }, { id: "slump", label: "Disappointed" },
];

function loadAvatar(): Avatar {
  if (typeof window === "undefined") return DEFAULT_AVATAR;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_AVATAR;
    const value = JSON.parse(raw) as Avatar;
    return value?.skin && value?.hair && value?.outfit ? value : DEFAULT_AVATAR;
  } catch { return DEFAULT_AVATAR; }
}

export default function AvatarDemoPage() {
  const hydrated = useSyncExternalStore(subscribeHydration, clientSnapshot, serverSnapshot);
  const [avatar, setAvatar] = useState<Avatar>(loadAvatar);
  const [pose, setPose] = useState<PlayerAvatarPose>("idle");
  const [turn, setTurn] = useState(0);
  const [applied, setApplied] = useState(false);
  useEffect(() => { if (hydrated) window.localStorage.setItem(KEY, JSON.stringify(avatar)); }, [avatar, hydrated]);
  const label = useMemo(() => [
    HAIR_NAMES[avatar.hair], OUTFITS.find((o) => o.id === avatar.outfit)?.label,
    HEAD_NAMES[avatar.headwear], avatar.glasses ? "Glasses" : null,
  ].filter(Boolean).join(" · "), [avatar]);
  const patch = <K extends keyof Avatar>(key: K, value: Avatar[K]) => { setAvatar((a) => ({ ...a, [key]: value })); setApplied(false); };
  function applyToJapa() {
    try {
      const raw = window.localStorage.getItem("japa.profile.v1");
      if (!raw) return;
      const profile = JSON.parse(raw) as { version?: number; avatar?: Avatar } & Record<string, unknown>;
      if (profile.version !== 1 || !profile.avatar) return;
      profile.avatar = avatar;
      window.localStorage.setItem("japa.profile.v1", JSON.stringify(profile));
      setApplied(true);
    } catch { setApplied(false); }
  }

  return (
    <main className="min-h-screen bg-[#080b12] text-white">
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-zinc-300 hover:text-white"><ArrowLeft size={16}/> Back to Japa</Link>
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">Japa · 3D Avatar Studio</span>
        <button onClick={() => { setAvatar(DEFAULT_AVATAR); setPose("idle"); }} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-xs"><RotateCcw size={14}/> Reset</button>
      </header>
      <div className="mx-auto grid max-w-6xl gap-5 p-4 sm:p-8 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#23394a] via-[#172b38] to-[#10151d]">
          <div className="flex items-center justify-between px-5 pt-5">
            <div><p className="text-[10px] font-bold uppercase tracking-[0.24em] text-emerald-300">Live character preview</p><h1 className="mt-1 text-xl font-black">Your Japa character</h1></div>
            <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-200">REAL 3D MODEL</span>
          </div>
          <div className="relative mx-auto h-[430px] w-full max-w-[520px] sm:h-[520px]">
            <PlayerAvatar3D avatar={avatar} pose={pose} rotation={turn * 0.42}/>
            <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-2">
              <button onClick={() => setTurn((v) => v - 1)} className="rounded-full border border-white/20 bg-black/40 px-4 py-2 text-xs backdrop-blur">↶ Turn</button>
              <button onClick={() => setTurn((v) => v + 1)} className="rounded-full border border-white/20 bg-black/40 px-4 py-2 text-xs backdrop-blur">Turn ↷</button>
            </div>
          </div>
          <div className="border-t border-white/10 p-4">
            <div className="mb-3 flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Animation preview</span><span className="text-xs text-emerald-300">{pose.toUpperCase()}</span></div>
            <div className="flex flex-wrap gap-2">{POSES.map((p) => <button key={p.id} onClick={() => setPose(p.id)} className={`rounded-full px-3 py-2 text-xs font-semibold transition ${pose === p.id ? "bg-emerald-400 text-zinc-950" : "bg-white/10 text-zinc-200 hover:bg-white/20"}`}>{p.label}</button>)}</div>
          </div>
        </section>
        <section className="space-y-4">
          <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
            <div className="mb-4 flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">Character creator</p><h2 className="mt-1 text-lg font-bold">Build your look</h2></div><Sparkles className="text-amber-300"/></div>
            <div className="space-y-5">
              <div><h3 className="mb-2 text-sm font-semibold">Skin tone</h3><div className="flex flex-wrap gap-2">{SKIN_TONES.map((c,i)=><button key={c} aria-label={SKIN_NAMES[i]} title={SKIN_NAMES[i]} onClick={()=>patch("skin",c)} className={`h-9 w-9 rounded-full border-2 ${avatar.skin===c?"border-white ring-2 ring-emerald-300":"border-white/20"}`} style={{backgroundColor:c}}/>)}</div></div>
              <div><h3 className="mb-2 text-sm font-semibold">Hairstyle</h3><div className="flex flex-wrap gap-2">{HAIRSTYLES.map((h)=><button key={h.id} onClick={()=>patch("hair",h.id)} className={`rounded-xl border px-3 py-2 text-xs ${avatar.hair===h.id?"border-emerald-300 bg-emerald-300/10 text-emerald-200":"border-white/10 bg-white/5 text-zinc-300"}`}>{h.label}</button>)}</div><div className="mt-3 flex gap-2">{HAIR_COLORS.map((c)=><button key={c} onClick={()=>patch("hairColor",c)} className={`h-7 w-7 rounded-full border-2 ${avatar.hairColor===c?"border-white":"border-white/20"}`} style={{backgroundColor:c}} aria-label="Hair colour"/>)}</div></div>
              <div><h3 className="mb-2 text-sm font-semibold">Clothing</h3><div className="flex flex-wrap gap-2">{OUTFITS.map((o)=><button key={o.id} onClick={()=>patch("outfit",o.id)} className={`rounded-xl border px-3 py-2 text-xs ${avatar.outfit===o.id?"border-emerald-300 bg-emerald-300/10 text-emerald-200":"border-white/10 bg-white/5 text-zinc-300"}`}>{o.label}</button>)}</div><div className="mt-3 flex gap-2">{OUTFIT_COLORS.map((c)=><button key={c} onClick={()=>patch("outfitColor",c)} className={`h-7 w-7 rounded-full border-2 ${avatar.outfitColor===c?"border-white":"border-white/20"}`} style={{backgroundColor:c}} aria-label="Outfit colour"/>)}</div></div>
              <div><h3 className="mb-2 text-sm font-semibold">Headwear & accessories</h3><div className="flex flex-wrap gap-2">{HEADWEAR.map((h)=><button key={h.id} onClick={()=>patch("headwear",h.id)} className={`rounded-xl border px-3 py-2 text-xs ${avatar.headwear===h.id?"border-emerald-300 bg-emerald-300/10 text-emerald-200":"border-white/10 bg-white/5 text-zinc-300"}`}>{h.label}</button>)}<button onClick={()=>patch("glasses",!avatar.glasses)} className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs ${avatar.glasses?"border-emerald-300 bg-emerald-300/10 text-emerald-200":"border-white/10 bg-white/5 text-zinc-300"}`}><Glasses size={14}/> Glasses</button></div></div>
            </div>
            <p className="mt-5 rounded-xl bg-black/25 p-3 text-xs leading-relaxed text-zinc-300">{label}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3"><button onClick={applyToJapa} className="rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-bold text-zinc-950 hover:bg-emerald-300">Apply look to my Japa profile</button><p className="text-xs text-emerald-300">{applied ? "Applied. Return to Japa and refresh to see this look." : "Studio look is saved on this device."}</p></div>
          </div>
          <div className="rounded-2xl border border-sky-300/20 bg-sky-300/5 p-4 text-xs leading-relaxed text-sky-100/80"><strong className="text-sky-100">Prototype note:</strong> This studio uses Japa’s existing production player GLB and shared avatar-dressing system. Run and sit use lightweight procedural clips generated at runtime from the player’s existing 12-bone rig. They are local to the app and work offline. Offline use is supported when the app’s standalone asset bundle is installed.</div>
        </section>
      </div>
    </main>
  );
}
